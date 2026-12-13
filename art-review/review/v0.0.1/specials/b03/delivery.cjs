'use strict'
const {fs,path,prefix,local,file,rel,get,save,windows,hash,sharp,assert,json,csv,selection,scripts,modules,createCanvas,loadImage,unique}=require('./common.cjs')
const {samples,emitCues}=require('./samples.cjs'),draw=require('./draw.js')
const {entries,textures}=get('manifest'),assets={...textures},routes={},details={},inputs={},trial={}
const q={entries,samples,routes,trial,windows},ui={},candidates=selection.base
function approved(name,source){
 const row=candidates.filter(t=>t.file===source||t.sources.some(s=>s.endsWith('/'+source))).sort((a,b)=>a.rgba8-b.rgba8)[0]
 assert(row,'Unresolved '+name+' '+source)
 const {file,width,height,sha256,bytes,rgba8}=row
 assets[file]={width,height,sha256,bytes,rgba8,origin:'终审'}
 inputs[name]=file
}
async function mobile(k,source){
 const fileName='textures/'+k+'.webp'
 const {data,info:{width,height}}=await sharp(local(source)).resize({width:216,withoutEnlargement:true}).webp({lossless:true}).toBuffer({resolveWithObject:true})
 const sha256=hash(data),match=candidates.find(t=>t.sha256===sha256)
 if(match){approved(k,match.file);return}
 save(fileName,data)
 const f=rel(file(fileName));inputs[k]=f
 assets[f]={source,width,height,bytes:data.length,rgba8:width*height*4,sha256,origin:'B03 移动小图'}
}
async function prepare(){
 for(const [j,m] of modules.entries()){
  const dir=path.dirname(local('art-review/'+scripts[j]))
  for(const [k,f]of Object.entries(m.files)){
   if(['meterCup','weighHeavy','rtnMail','rtnError','rtnCheck','weighLock','weighCross'].includes(k))continue
   approved(k,rel(path.resolve(dir,f)))
  }
 }
 for(let i=0;i<6;i++)approved('fresh_'+i,prefix('B03')+'packages/fresh_'+i+'.png')
 for(let i=0;i<3;i++)await mobile('region_'+i,prefix('B03')+'packages/region_'+i+'.png')
 approved('freshFoot',prefix('B01')+'foundation/lighting/png/contact.png')
 await mobile('regionFoot',prefix('B01')+'png/parts/box_shadow.png')
 for(const [k,f]of Object.entries(inputs))ui[k]=await loadImage(local(f))
}
const sum=(files,k)=>files.reduce((n,f)=>n+assets[f][k],0)
const cost=files=>({count:files.length,bytes:sum(files,'bytes'),rgba8:sum(files,'rgba8')})
function targets(e){
 const {o}=e
 return [...o.hits.map(t=>({id:t.id,label:t.name,rect:t.rect})),
  ...o.layout.targets.map((rect,i)=>({id:'column'+i,label:o.rack.labels[i],rect})),
  ...o.lanes.flatMap((l,j)=>l.positions.map((p,n)=>({id:'lane'+j+'-'+n,label:o.rack.labels[l.order[n]],circle:[p*o.W,l.cy,o.W*94/1080]})))]
}
async function map(e,index,screens){
 const src=screens.find(v=>v.level===e.level&&v.id===e.window),i=windows.indexOf(e.window)
 const data=Buffer.from(src.plate.split(',')[1],'base64')
 e.preview={bytes:data.length,sha256:hash(data),rgba8:e.W*e.H*16}
 const imageSet={}
 for(const p of e.parts)if(!imageSet[p.file])imageSet[p.file]=await loadImage(local(p.file))
 const scene=createCanvas(2*e.W,2*e.H),g=scene.getContext('2d');g.scale(2,2)
 e.hits=targets(e)
 for(const s of samples.filter(t=>t.level===e.level)){
  const id=s.id+'_'+i,deps={}
  const icons=new Proxy(ui,{get:(t,k)=>{
   const name=k==='contact'?(e.o.twin?'freshFoot':'regionFoot'):k
   assert(t[name],id+' '+k)
   deps[k]=inputs[name];return t[name]
  }})
  draw.paint(g,e,s,{...imageSet,ui:icons})
  const files=unique([...e.parts.filter(p=>draw.include(p,s)).map(p=>p.file),...Object.values(deps)])
  routes[id]={entry:index,files,ui:deps}
  details[id]={id,level:e.level,window:e.window,title:s.title,...cost(files)}
 }
 const load=['hero','moving','pause'].map(n=>routes['L'+e.level+'-'+n+'_'+i])
 const files=unique(load.flatMap(r=>r.files))
 trial[e.id]={files,...cost(files)}
}
async function main(){
 emitCues();require('./cues.js')
 await prepare()
 const html=fs.readFileSync(local(prefix('B03')+'index.html'),'utf8')
 const raw=html.match(/<script id="data" type="application\/json">([^]*?)<\/script>/)[1]
 const {screens}=JSON.parse(raw)
 assert.equal(screens.length,12)
 for(const [j,e]of entries.entries())await map(e,j,screens)
 const ids=unique(Object.values(routes).flatMap(r=>r.files)),used=new Set(ids)
 for(const f in assets)if(!used.has(f)){
  assert(!textures[f],f)
  delete assets[f]
 }
 for(const k of Object.keys(inputs))if(!used.has(inputs[k]))delete inputs[k]
 assert.equal(new Set(ids.map(f=>assets[f].sha256)).size,ids.length)
 const peak=Object.values(details).sort((a,b)=>b.rgba8-a.rgba8)[0]
 const stats={samples:samples.length,views:Object.keys(details).length,peak,art:cost(ids),split:cost(Object.keys(textures)),trialPeak:Math.max(...Object.values(trial).map(t=>t.rgba8)),
  origins:Object.fromEntries(unique(ids.map(f=>assets[f].origin)).map(name=>[name,cost(ids.filter(f=>assets[f].origin===name))]))}
 const summary=[['关卡','窗口','原稿路径','原3倍PNG字节','原预览2倍WebP字节','原预览RGBA8','首图底景与提示纹理字节','首图底景与提示RGBA8','首图含动态层字节','首图含动态层RGBA8','试拖常驻纹理字节','试拖常驻RGBA8','首图底景与提示分件路径','原稿指纹']]
 const points=[['关卡','窗口','编号','名称','形状','左或圆心x','上或圆心y','宽或半径','高']]
 for(const e of entries){
  const r=details['L'+e.level+'-hero_'+windows.indexOf(e.window)],l=trial[e.id]
  summary.push([e.level,e.window,e.source,e.beforeBytes,e.preview.bytes,e.preview.rgba8,e.bytes,e.rgba8,r.bytes,r.rgba8,l.bytes,l.rgba8,unique(e.parts.filter(p=>!p.role.startsWith('empty')).map(p=>p.file)).join(' | '),e.sha256])
  for(const t of e.hits)points.push([e.level,e.window,t.id,t.label,t.rect?'矩形':'抓取圆',...(t.rect||t.circle)])
 }
 csv('targets',points);csv('resolution',summary)
 csv('textures',[['纹理路径','来源','宽','高','文件字节','RGBA8','状态引用次数','SHA256'],...ids.map(f=>{
  const t=assets[f];return [f,t.origin,t.width,t.height,t.bytes,t.rgba8,Object.values(routes).filter(r=>r.files.includes(f)).length,t.sha256]
 })])
 csv('budgets',[['预览编号','窗口','关卡','状态','文件数','字节','RGBA8'],...Object.values(details).map(t=>[t.id,t.window,t.level,t.title,t.count,t.bytes,t.rgba8])])
 json('delivery',{version:'v0.0.1',stats,assets,inputs,routes,trial,details})
 save('gallery.js','globalThis.SortGallery='+JSON.stringify(q).replaceAll('<','\\u003c')+'\n')
 console.log(stats)
}
main().catch(e=>{console.error(e);process.exitCode=1})
