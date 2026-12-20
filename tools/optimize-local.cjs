'use strict'
// A04：仅重编码图集。默认只审计。--png <7z> 写回更小的 PNG，--stage <cwebp> 在 temp 内生成独立构建输入。
// 需要 Node 22.2+、项目美术工具使用的 sharp。仅在构建副本中切换三张图集的容器。
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib')
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict')
const sharp=require('sharp')
const {atlasPath,bundles}=require('./clay-paths.cjs')
const root=path.resolve(__dirname,'..')
const groups=Object.values(bundles).flat()
const webp=new Set(['night','mega','book'])
function u32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,bytes){
 const body=Buffer.concat([Buffer.from(name),bytes])
 return Buffer.concat([u32(bytes.length),body,u32(z.crc32(body))])
}
function scanlines(png){
 const data=[]
 for(let i=8;i<png.length;){
  const len=png.readUInt32BE(i),kind=png.toString('ascii',i+4,i+8)
  assert(['IHDR','pHYs','IDAT','IEND'].includes(kind),'发现额外 PNG 元数据，停止重编码')
  if(kind==='IDAT')data.push(png.subarray(i+8,i+8+len))
  i+=12+len
 }
 return Buffer.concat(data)
}
async function verify(a,b){
 const decode=file=>sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const x=await decode(a),y=await decode(b)
 assert.equal(x.info.width,y.info.width)
 assert.equal(x.info.height,y.info.height)
 assert(x.data.equals(y.data),'RGBA 不一致')
 return x.data.length/4
}
async function repack(input,key,zipTool,work){
 const filtered=await sharp(input).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
 const data=scanlines(filtered),raw=z.inflateSync(data)
 const file=path.join(work,key+'.raw'),archive=path.join(work,key+'.zip')
 fs.writeFileSync(file,raw)
 execFileSync(zipTool,['a','-tzip','-mm=Deflate','-mx9','-mfb=258','-mpass=12',archive,file],{windowsHide:true})
 return wrap(input,data,fs.readFileSync(archive))
}
function wrap(input,data,zip){
 assert.equal(zip.readUInt32LE(0),0x04034b50)
 assert.equal(zip.readUInt16LE(8),8)
 const p=30+zip.readUInt16LE(26)+zip.readUInt16LE(28)
 const compressed=Buffer.concat([data.subarray(0,2),zip.subarray(p,p+zip.readUInt32LE(18)),data.subarray(-4)])
 assert(z.inflateSync(compressed).equals(z.inflateSync(data)))
 scanlines(input)
 const start=input.indexOf('IDAT')-4
 assert(start>=33)
 return Buffer.concat([input.subarray(0,start),chunk('IDAT',compressed),chunk('IEND',Buffer.alloc(0))])
}
async function main(){
 const [mode,tool]=process.argv.slice(2)
 assert(!mode||(['--png','--stage'].includes(mode)&&tool&&fs.existsSync(tool)))
 const stage=mode==='--stage'
 if(mode)fs.mkdirSync(path.join(root,'temp'),{recursive:true})
 const work=mode?fs.mkdtempSync(path.join(root,'temp','a04-')):null
 const dest=stage?path.join(work,'proj'):null
 if(stage){
  fs.mkdirSync(dest)
  for(const part of ['assets','settings','package.json','tsconfig.json']){
   fs.cpSync(path.join(root,part),path.join(dest,part),{recursive:true,filter:f=>
    !groups.some(k=>webp.has(k)&&(f===atlasPath(k)||f===atlasPath(k)+'.meta'))})
  }
 }
 for(const k of groups){
  const file=atlasPath(k),input=fs.readFileSync(file)
  let result=input
  if(mode==='--png'){
   const packed=await repack(input,k,tool,work)
   if(packed.length<input.length)result=packed
  }
  if(stage&&webp.has(k)){
   const name=path.join(dest,path.relative(root,file)).replace(/\.png$/,'.webp')
   execFileSync(tool,['-quiet','-lossless','-exact','-m','6','-q','100',file,'-o',name],{windowsHide:true})
   result=fs.readFileSync(name)
   const meta=JSON.parse(fs.readFileSync(file+'.meta'))
   meta.files=meta.files.map(x=>x==='.png'?'.webp':x)
   fs.writeFileSync(name+'.meta',JSON.stringify(meta,null,2))
  }
  const pixels=await verify(input,result)
  if(mode==='--png'&&result!==input)fs.writeFileSync(file,result)
  console.log(k,input.length,result.length,pixels)
 }
 if(stage)console.log('Creator project:',dest)
}
module.exports={verify,wrap,scanlines}
if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1})
