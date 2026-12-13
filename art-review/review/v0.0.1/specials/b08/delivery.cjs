'use strict'
const {fs,path,sharp,local,rel,file,save,get,json,csv,hash,unique,assert,layouts,createCanvas,prefix,rows}=require('./common.cjs')
const {q,samples,station,book,originals,oldPainter,manifest,aim}=require('./samples.cjs')
const base=get('../final/selection').base,assets={...manifest.textures},inputs={},details={}
const registry=rows('../files'),byHash=new Map(base.map(t=>[t.sha256,t]))
const byFile=new Map(base.map(t=>[t.file,t]))
function input(key,img){
 if(key==='wait'||key==='lock')return prefix('B01')+'foundation/icons/png/'+(key==='lock'?key:'waiting')+'.png'
 const code=hash(img.src)
 const f=registry.find(r=>r[10]===code)?.[2]
 assert(f,key)
 return f
}
function mapAsset(k,img){
 const original=input(k,img)
 const short=original.replace('tokens/png/','mobile/tokens/').replace(/\.png$/,'.webp')
 const match=byFile.get(original)||byHash.get(hash(img.src))||base.find(t=>t.sources.some(f=>f.endsWith(original)))||byFile.get(short)
 assert(match,original)
 const {file,width,height,bytes,rgba8,sha256}=match
 assert(!file.includes('/plates/'))
 assets[file]={width,height,bytes,rgba8,sha256,origin:'终审'}
 inputs[k]=file
}
async function prize(){
 // The same heart is a 26px wallet icon and an 85px prize. Keep one texture per page.
 const source=prefix('B02')+'tokens/png/heart.png',name='textures/prize.webp'
 const {data,info}=await sharp(local(source)).resize(240).webp({lossless:true}).toBuffer({resolveWithObject:true})
 const {width,height}=info
 assert(Math.min(width,height)>=2*Math.ceil(85*430/360))
 save(name,data)
 const id=rel(file(name))
 assets[id]={width,height,source,bytes:data.length,rgba8:width*height*4,sha256:hash(data),origin:'B08 签到大奖'}
 inputs.prize=id
}
const total=(ids,k)=>ids.reduce((n,f)=>n+assets[f][k],0)
function capture(i){
 const o=layouts[i],e=q.entries[i]
 const c=createCanvas(o.W*2,o.H*2),g=c.getContext('2d')
 g.scale(2,2)
 const names=new Map([...Object.entries(station.im),...Object.entries(book.im)].map(([k,img])=>[img,k]))
 const old=g.drawImage,used=new Set()
 g.drawImage=function(p,...a){
  const key=names.get(p)
  assert(key,'Unknown dependency')
  if(!/^(stRoom|dailyWindow)/.test(key))used.add(key)
  return old.call(this,p,...a)
 }
 for(const s of samples){
  const id=s.id+'_'+i,theme=s.group==='dailyBoard'?q.D.sortTheme:'region'
  used.clear()
  const targets=aim(oldPainter(s,i)(g)),ui={}
  for(const k of used){
   ui[k]=inputs[k==='stPraise'&&s.group==='checkin'?'prize':k]
   assert(ui[k],k)
  }
  const files=unique([...e.sets[theme].files,...Object.values(ui)])
  const bytes=total(files,'bytes'),rgba8=total(files,'rgba8')
  q.routes[id]={ui,files,theme}
  details[id]={id,window:o.id,group:s.group,title:s.title,bytes,rgba8,targets}
 }
}
async function main(){
 await originals()
 for(const [k,img]of Object.entries({...book.im,...station.im})){
  // The catalog uses a text-only close button. A newly drawn cross must be traced explicitly.
  if(k!=='close'&&!/^(stRoom|dailyWindow)/.test(k))mapAsset(k,img)
 }
 await prize()
 layouts.forEach((_,i)=>capture(i))
 const used=new Set(Object.values(q.routes).flatMap(t=>t.files))
 // Include all five medals on the parts sheet, without inventing leaderboard scores for unused ranks.
 const sheet=q.D.tiers.map(t=>inputs[t.id])
 const extra=sheet.filter(f=>!used.has(f))
 assert(Object.keys(assets).every(f=>used.has(f)||extra.includes(f)),JSON.stringify(Object.keys(assets).filter(f=>!used.has(f)&&!extra.includes(f))))
 const ids=Object.keys(assets)
 assert.equal(new Set(ids.map(f=>assets[f].sha256)).size,ids.length)
 const fresh=ids.filter(k=>assets[k].origin==='B08'),room=Object.keys(manifest.textures)
 const subsets=ids=>({files:ids.length,bytes:total(ids,'bytes'),rgba8:total(ids,'rgba8')})
 const stats={samples:samples.length,views:Object.keys(q.routes).length,targets:Object.values(details).reduce((n,x)=>n+x.targets.length,0),
  room:subsets(room),newRoom:subsets(fresh),normal:subsets(unique(q.entries.flatMap(e=>e.sets.region.files))),
  daily:subsets(unique(q.entries.flatMap(e=>e.sets[q.D.sortTheme].files))),art:subsets(ids),sheetOnly:extra,
  peak:Object.values(details).sort((a,b)=>b.rgba8-a.rgba8)[0].id}
 json('delivery',{version:manifest.version,stats,assets,inputs,routes:q.routes,details})
 save('gallery.js','globalThis.StationGallery='+JSON.stringify(q).replaceAll('<','\\u003c')+'\n')
 csv('textures',[['纹理路径','来源','宽','高','文件字节','RGBA8','引用场景数','SHA256'],...ids.map(f=>{
  const t=assets[f]
  return [f,t.origin,t.width,t.height,t.bytes,t.rgba8,Object.values(q.routes).filter(r=>r.files.includes(f)).length,t.sha256]
 })])
 csv('resolution',[['参考文件','窗口','场景','原整屏文件字节','原整屏RGBA8','分层文件字节','分层RGBA8','分件路径','原整屏SHA256'],
 ...q.entries.flatMap(e=>Object.entries(e.sets).map(([theme,s])=>[e.source,e.window,theme==='region'?'社区经营与图鉴':'每日榜 · 云仓替换高窗',e.beforeBytes,e.beforeRGBA8,s.bytes,s.rgba8,s.files.join(' | '),e.sha256]))])
 csv('budgets',[['预览编号','窗口','页面','状态','主题','文件件数','文件字节','RGBA8','热区数'],...Object.values(details).map(v=>{
  const r=q.routes[v.id];return [v.id,v.window,v.group,v.title,r.theme,r.files.length,v.bytes,v.rgba8,v.targets.length]
 })])
 csv('targets',[['预览编号','窗口','页面','状态','动作','说明','启用','x','y','宽','高'],...Object.values(details).flatMap(d=>d.targets.map(t=>[d.id,d.window,d.group,d.title,t.act,t.label,t.enabled,...t.rect]))])
 console.log(stats)
}
main().catch(e=>{console.error(e);process.exitCode=1})
