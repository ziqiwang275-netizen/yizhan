'use strict'
// A04：仅重编码图集。默认只审计。--png <7z> 写回更小的 PNG，--stage <cwebp> 在 temp 内生成独立构建输入。
// 微信使用 --stage <libdeflate动态库> wechatgame，保留 PNG。需要 Python 3，无需 cwebp。
// 需要 Node 22.2+、项目美术工具使用的 sharp。仅在构建副本中切换容器。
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
// 仅修改微信构建副本。保留首屏资源布局，通用图集去掉与 entry 完全相同的分件。
async function compactWechat(dest,libdeflate){
 const engine=path.join(dest,'settings/v2/packages/engine.json')
 const settings=JSON.parse(fs.readFileSync(engine))
 const modules=settings.modules.configs[settings.modules.globalConfigKey]
 for(const id of ['animation','particle-2d','profiler','intersection-2d','mask','rich-text']){
  modules.cache[id]._value=false
  modules.includeModules=modules.includeModules.filter(key=>key!==id)
 }
 fs.writeFileSync(engine,JSON.stringify(settings,null,2))
 const index=path.join(dest,'assets/resources/clay/frames.json')
 const frames=JSON.parse(fs.readFileSync(index))
 const out=path.join(dest,path.relative(root,atlasPath('common')))
 const decode=file=>sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const src=await decode(out),entry=await decode(atlasPath('entry'))
 const width=1280,rows=[],packed={}
 let height=0
 const items=Object.entries(frames.common).sort((a,b)=>b[1][3]-a[1][3])
 for(const [key,[,,w,h,...offset]] of items){
  if(frames.entry[key])continue
  let row=rows.find(r=>r.x+w+2<=width && r.h>=h)
  if(!row){row={x:0,y:height,h};rows.push(row);height+=h+2}
  assert(row.x+w+2<=width && height<=2048,key)
  packed[key]=[row.x+1,row.y+1,w,h,...offset]
  row.x+=w+2
 }
 // 双线性采样会读到边界外一个像素，连同透明像素的 RGB 一起复制并逐行核验。
 const raw=Buffer.alloc(width*height*4)
 function transfer(target){
  for(const [key,[x,y,w,h,...offset]] of items){
   const [u,v,...dims]=packed[key]??frames.entry[key]
   assert.deepEqual(dims,[w,h,...offset],key)
   const image=packed[key]?target:entry
   const stride=packed[key]?width:entry.info.width
   for(let i=-1;i<=h;i++){
    const from=((y+i)*src.info.width+x-1)*4,to=((v+i)*stride+u-1)*4
    const line=src.data.subarray(from,from+(w+2)*4)
    if(!image)line.copy(raw,to)
    else assert(line.equals(image.data.subarray(to,to+line.length)),key+' RGBA 不一致')
   }
  }
 }
 transfer(null)
 const png=await sharp(raw,{raw:{width,height,channels:4}}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
 // 仅重压 IDAT。使用现有 libdeflate 的最高等级，逐字节核对解压后的扫描行。
 const input=z.inflateSync(scanlines(png))
 const compressed=execFileSync('python3',['-c',`
import ctypes as c,sys
lib=c.CDLL(sys.argv[1])
lib.libdeflate_alloc_compressor.restype=c.c_void_p
compressor=c.c_void_p(lib.libdeflate_alloc_compressor(12))
if not compressor: raise MemoryError()
data=sys.stdin.buffer.read()
out=c.create_string_buffer(len(data))
encode=lib.libdeflate_zlib_compress
encode.argtypes=[c.c_void_p,c.c_char_p,c.c_size_t,c.c_void_p,c.c_size_t]
encode.restype=c.c_size_t
n=encode(compressor,data,len(data),out,len(out))
if not n: raise ValueError("PNG compression failed")
sys.stdout.buffer.write(out.raw[:n])
`,path.resolve(libdeflate)],{input,maxBuffer:input.length})
 assert(z.inflateSync(compressed).equals(input))
 fs.writeFileSync(out,Buffer.concat([png.subarray(0,png.indexOf('IDAT')-4),chunk('IDAT',compressed),chunk('IEND',Buffer.alloc(0))]))
 transfer(await decode(out))
 frames.common=packed
 fs.writeFileSync(index,JSON.stringify(frames))
 console.log('wechat common',items.length,Object.keys(packed).length,fs.statSync(out).size)
}
async function main(){
 const [mode,tool,platform]=process.argv.slice(2)
 if(mode==='--stage'&&platform==='wechatgame')webp.clear()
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
 if(stage&&platform==='wechatgame')await compactWechat(dest,tool)
 if(stage)console.log('Creator project:',dest)
}
module.exports={verify,wrap,scanlines}
if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1})
