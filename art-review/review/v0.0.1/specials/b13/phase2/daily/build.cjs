'use strict'
const {fs,path,root,layout,modules,bytes,embedded,save,json,csv,assert}=require('./trace.cjs')
const sharp=require('sharp'),crypto=require('node:crypto')
const {scenes,demands}=require('./demands.json')
const {atlases}=require('../../atlas/atlases.json')
const sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const webp={lossless:true,effort:5}
const folder={promo:'/mobile/promo.webp',fresh:'/fresh/market/mobile/fresh.webp',mega:'/mega/mobile/mega.webp',night:'/night/mobile/night.webp'}
const size=(n)=>Math.ceil(n/4)*4
const unique=v=>[...new Set(v)].sort()
async function main(){
 const data=embedded(),units={},requests={},resources={}
 fs.mkdirSync(path.join(__dirname,'textures'),{recursive:true})
 for(const [id,m]of Object.entries(demands)){
  const match=/^(mega|night|fresh|promo)(Symbol|Plaque)(\d+)$/.exec(m.key)
  let buf=bytes(data,m.key),strategy='保留原尺寸',source='B06e/'+data.keys[m.key],locked=!!m.partial
  if(m.crop){
   const [x,y,w,h]=m.crop
   const atlas=atlases.find(a=>a.path.endsWith('/'+(id.startsWith('dayView')?'windows':'props')+'.webp'))
   assert.equal(atlas.sha256,sha(buf))
   assert(atlas.slices.some(s=>s.x===x&&s.y===y&&s.w===w&&s.h===h))
   buf=await sharp(buf).extract({left:x-2,top:y-2,width:w+4,height:h+4}).webp(webp).toBuffer()
   source=atlas.path+'#'+m.crop.join(',')
   strategy='单题卡片，四边保留2像素扩边';locked=true
  }else if(match){
   const [,theme,type,n]=match,atlas=atlases.find(a=>a.path.endsWith(folder[theme]))
   const s=atlas.slices.find(v=>v.id===type.toLowerCase()+n)
   const input=fs.readFileSync(path.join(root,atlas.path))
   assert.equal(sha(input),atlas.sha256)
   buf=await sharp(input).extract({left:s.x,top:s.y,width:s.w,height:s.h}).webp(webp).toBuffer()
   assert(s.w>=m.view[0]*3&&s.h>=m.view[1]*3)
   source=atlas.path+'#'+s.id;strategy='复用主题图集分件';locked=true
  }
  const hash=sha(buf)
  const req=requests[hash]??={ids:[],width:0,height:0,buf,locked:false}
  units[id]={source,strategy,desired:m.view}
  req.ids.push(id);req.width=Math.max(req.width,m.view[0]);req.height=Math.max(req.height,m.view[1])
  req.locked||=locked
 }
 for(const r of Object.values(requests)){
  const m=await sharp(r.buf).metadata()
  const factor=Math.max(r.width*3/m.width,r.height*3/m.height)
  let buf=r.buf
  if(!r.locked&&factor<.90){
   const width=size(m.width*factor)
   buf=await sharp(buf).resize({width}).webp(webp).toBuffer()
   for(const id of r.ids)units[id].strategy='按全档峰值保留3倍像素'
  }
  const {width,height}=await sharp(buf).metadata()
  if(!r.locked&&factor<.90)assert(width>=r.width*3&&height>=r.height*3)
  const sha256=sha(buf),f='textures/'+sha256.slice(0,24)+'.webp'
  if(resources[f])assert.equal(sha256,resources[f].sha256)
  else{save(f,buf);resources[f]={width,height,bytes:buf.length,rgba8:width*height*4,sha256}}
  for(const id of r.ids)units[id].file=f
 }
 const sum=(list,k)=>list.reduce((v,f)=>v+resources[f][k],0)
 const entries=[]
 for(const s of scenes){
  const {all,core,...entry}=s
  const keys={},clips={}
  for(const id of all)(id.includes('/')?clips:keys)[id]=units[id].file
  const files=unique(all.map(id=>units[id].file)),coreFiles=unique(core.map(id=>units[id].file))
  assert.equal(Object.keys(clips).filter(k=>k.startsWith('dayView/')).length,1)
  assert(all.every(k=>!/(Parcel|Symbol|Plaque)[0-9]+$/.test(k)||k.startsWith(s.theme)))
  entries.push({...entry,keys,clips,files,coreFiles,bytes:sum(files,'bytes'),rgba8:sum(files,'rgba8'),coreBytes:sum(coreFiles,'bytes'),coreRGBA8:sum(coreFiles,'rgba8')})
 }
 const manifest={version:'v0.0.1',layout,modules,resources,scenes:entries}
 json('manifest.json',manifest)
 csv('sources.csv',[['调用键','来源','选材规则','原大最大宽','原大最大高','候选路径','宽px','高px','文件字节','RGBA8字节','SHA256'],...Object.entries(units).map(([key,u])=>{
  const {width,height,bytes,rgba8,sha256}=resources[u.file]
  return [key,u.source,u.strategy,...u.desired,u.file,width,height,bytes,rgba8,sha256]
 })])
 csv('budget.csv',[['题目','窗口','原入场及播放文件字节','原解码字节含附加缓存','现入场及播放文件字节','现入场及播放解码字节','现含暂停文件字节','现含暂停解码字节','原底图文件字节（另计）','原底图解码字节（另计）','入场及播放文件数','含暂停文件数'],...entries.map(e=>[e.key,e.window,e.originalCoreBytes,e.originalCoreRGBA8+e.originalCache,e.coreBytes,e.coreRGBA8,e.bytes,e.rgba8,e.plateBytes,e.plateRGBA8,e.coreFiles.length,e.files.length])])
 console.log('assets',Object.keys(resources).length,'refs',Object.keys(units).length)
 console.table(entries.filter(e=>e.window==='430x932').map(e=>[e.id,e.originalCoreBytes,e.coreBytes,e.bytes,e.coreRGBA8,e.rgba8]))
}
main().catch(e=>{console.error(e);process.exitCode=1})
