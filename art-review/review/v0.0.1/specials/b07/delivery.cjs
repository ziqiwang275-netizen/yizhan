'use strict'
// Trace images drawn for each preset. Keep mock-only dependencies separate.
const {fs,local,prefix,file,rel,save,json,read,assert,unique,rows,hash,createCanvas,windows,groups,csv,sum,rgba,sharp,cut}=require('./common.cjs')
const {ui,board,manifest,gallery,chart,screen,data,route,init,open,inspect}=require('./samples.cjs')
const final=read('../final/selection'),sourceIndex=groups(rows('../files'),r=>r[10])
const selected=new Map(final.base.map(t=>[t.sha256,t]))
const {entries,textures}=manifest,assets={},renderSets={},inputs={},index={},demand={}
const fresh=Object.keys(textures).filter(f=>textures[f].origin==='B07')
function resolve(img,k,group){
 if(group==='promo'&&k==='scanZone2')k='parcel2'
 if(group==='promo'&&/^(parcel|symbol|plaque)\d$/.test(k)){
  const part=final.routes.find(r=>r.source===prefix('B06')+'mobile/promo.webp'&&r.id===k)
  assert(part,k)
  return {file:part.page,src:part.xywh}
 }
 if(k==='bigFace1')return {compose:'food'}
 assert(img.src,group+'/'+k)
 const digest=hash(img.src),match=selected.get(digest)
 const orig=sourceIndex.get(digest)?.find(r=>!r[2].includes('/plates/'))
 assert(orig&&!orig[2].includes('/proof'),group+'/'+k)
 if(match)return {file:match.file}
 const path=orig[2]
 const owners=final.base.filter(t=>t.sources.some(s=>s.endsWith(path)))
 if(owners.length===1)return {file:owners[0].file,input:path}
 if(path.startsWith(prefix('B02')+'tokens/png/')){
  const token=path.replace('tokens/png/','mobile/tokens/').replace(/\.png$/,'.webp')
  assert(final.base.some(t=>t.file===token),path)
  return {file:token,input:path}
 }
 // Same theme, same role. For shared plaques the final page and bounds must agree.
 const mark=path.replace('/png/','/mobile/')
 const opts=final.routes.filter(r=>r.input===path||r.input===mark)
 const part=opts.find(r=>r.id.startsWith('parcel'))||opts[0]
 assert(part,'No candidate for '+k+' '+path)
 if(!part.id.startsWith('parcel'))assert(opts.every(p=>p.slot===part.slot),path)
 return {file:part.page,src:part.xywh,input:path}
}
function buildIndex(im,group){
 const result=new Map()
 function put(k,pic){
  if(!result.has(pic))result.set(pic,[])
  result.get(pic).push(k)
 }
 for(const [k,pic] of Object.entries(im)){
  if(k==='atlas'||/_\d+x\d+$/.test(k))continue
  if(k.endsWith('Signs'))for(const [sub,q] of Object.entries(pic))put(k+'.'+sub,q)
  else put(k,pic)
 }
 return result
}
function capture(a,i,n){
 const {e}=route(a,i),group=a.group,variant=e.group==='dialogs'?(e.set==='challenge'?'promo':'modes'):null
 const use={ui:[],stock:[]},drawn=new Set(),c=createCanvas(e.W*2,e.H*2),g=c.getContext('2d'),old=g.drawImage
 const textureSet=new Set(e.parts.map(p=>p.file))
 g.drawImage=function(pic,...args){drawn.add(pic);return old.call(this,pic,...args)}
 const view=inspect(a,i,2,{},c)
 g.drawImage=old
 function register(part,group,key,img){
  const ref=group+'/'+key
  if(!inputs[ref])inputs[ref]=resolve(img,key,group)
  use[part].push(ref)
  if(inputs[ref].compose)for(const k of ['foodPaper','promoSymbol1'])register(part,group,k,board.modes.im[k])
 }
 const background=new Set(Object.values(require('./samples.cjs').art))
 for(const pic of drawn){
  if(background.has(pic))continue
  const cat=index[group].has(pic)?group:variant
  assert(cat&&index[cat].has(pic),group+'/'+a.name)
  for(const k of index[cat].get(pic))register(cat===group?'ui':'stock',cat,k,pic)
 }
 const r=renderSets[n+'_'+i]={entry:entries.indexOf(e),ui:unique(use.ui),stock:unique(use.stock)}
 const files=unique([...r.ui,...r.stock].map(k=>inputs[k].file).filter(Boolean))
 assert(!files.some(f=>f.includes('/plates/')))
 demand[n+'_'+i]={files:unique([...textureSet,...files]),targets:view.info.targets,passes:view.passes}
}
async function cold(){
 const swaps=[],daily=rows('daily-reuse')
 const props=prefix('B03')+'mobile/atlas.webp'
 const page=await rgba(local(props))
 const atlas=final.base.find(x=>x.file===props)
 assert.equal(hash(fs.readFileSync(local(props))),atlas.sha256)
 for(const [k,p] of Object.entries(inputs)){
  if(!p.src)continue
  let pic=daily.find(r=>r[1]===p.file&&r[2]===String(p.src))?.[0]
  if(p.file===props){
   const [x,y,w,h]=p.src,name='props/'+k.split('/')[1]+'.webp'
   const raw=cut(page,{x,y,w,h})
   const encoded=await sharp(raw,{raw:{width:w,height:h,channels:4}}).webp({lossless:true}).toBuffer()
   assert((await rgba(encoded)).data.equals(raw))
   save(name,encoded)
   pic=rel(file(name))
   assets[pic]={width:w,height:h,bytes:encoded.length,rgba8:w*h*4,sha256:hash(encoded),origin:'B07 仅道具冷开'}
  }
  if(!pic)continue
  assert(assets[pic]||final.base.some(r=>r.file===pic))
  swaps.push([k,pic,p.file,p.src.join(',')])
  inputs[k]={file:pic,resident:{file:p.file,src:p.src},input:p.input}
 }
 for(const [id,r] of Object.entries(renderSets)){
  const d=demand[id],e=entries[r.entry]
  d.files=unique([...e.parts.map(p=>p.file),...[...r.ui,...r.stock].map(k=>inputs[k].file).filter(Boolean)])
 }
 csv('swaps',[['绘制键','冷开单图','已有整页时复用','原切片 xywh'],...swaps])
}
function costs(paths){
 return [paths.length,...['bytes','rgba8'].map(k=>paths.reduce((n,f)=>n+assets[f][k],0))]
}
function delivery(){
 const candidates=[['底层纹理路径','来源','宽','高','字节','RGBA8','引用场景数','用途','SHA256']]
 for(const [f,t] of Object.entries(textures)){
  const refs=entries.filter(e=>e.parts.some(p=>p.file===f)),roles=unique(refs.flatMap(e=>e.parts.filter(p=>p.file===f).map(p=>p.role)))
  candidates.push([f,t.origin==='B07'?'新增候选':'复用终审',t.width,t.height,t.bytes,t.rgba8,refs.length,roles.join(' / '),t.sha256])
  if(t.origin==='B07')assert(!selected.has(t.sha256))
  else assert.equal(selected.get(t.sha256).file,f)
  assets[f]=t
 }
 csv('textures',candidates)
 for(const {file:f}of Object.values(inputs)){
  if(!f||assets[f])continue
  const buf=fs.readFileSync(local(f)),sha256=hash(buf),pick=selected.get(sha256),r=sourceIndex.get(sha256)?.[0]
  const width=pick?.width||+r[6],height=pick?.height||+r[7]
  assets[f]={width,height,bytes:buf.length,rgba8:width*height*4,sha256,origin:pick?'终审':'原绘制器校样'}
 }
 const table=[['预览编号','分组','窗口','状态','场景参考','底层件数','底层字节','底层RGBA8','含绘制依赖文件数','引用字节','引用RGBA8','切片与合成缓冲RGBA8','热区数','回绘次数']]
 const touch=[['预览编号','窗口','状态','动作','说明','可用','x','y','宽','高']]
 for(const [id,row]of Object.entries(demand)){
  const a=gallery[id.split('_')[0]],r=renderSets[id],e=entries[r.entry]
  const crops=new Map([...r.ui,...r.stock].map(key=>{const {file,src,compose}=inputs[key];return [compose||file+'#'+src,src?src[2]*src[3]*4:compose?264*220*4:0]}))
  const state=chart[e.key+'_'+e.window]
  row.labelBuffer=state&&e.key!=='easy'?Math.max(...state.o.layout.heads.map(([x,y,w,h])=>(Math.ceil(w)+3)*(Math.ceil(h)+3)*16)):0
  row.scratch=[...crops.values()].reduce((x,y)=>x+y,0)+row.labelBuffer
  table.push([id,e.group,e.window,a.name,e.source,...costs(unique(e.parts.map(p=>p.file))),...costs(row.files),
   row.scratch,row.targets.length,row.passes])
  for(const t of row.targets)touch.push([id,e.window,a.name,t.act,t.caption||t.label,t.enabled,...t.rect])
 }
 csv('budgets',table);csv('targets',touch)
 const catalog=[['合成参考','分组','状态','窗口','原字节','分层字节','原RGBA8','分层RGBA8','绘制层数','分件取用顺序','参考SHA256']]
 for(const e of entries){
  assert(e.bytes<e.beforeBytes&&e.rgba8<e.beforeRGBA8,e.source)
  catalog.push([e.source,e.group,e.key,e.window,e.beforeBytes,e.bytes,e.beforeRGBA8,e.rgba8,e.parts.length,e.parts.map(p=>p.file).join(' | '),e.sha256])
 }
 csv('resolution',catalog)
 const cost=Object.values(demand).map(t=>costs(t.files)[2]+t.scratch)
 const pending=rows('references').filter(r=>r[2].startsWith('保留参考')&&r[0]!=='B07')
 const summary={references:entries.length,byGroup:{},old:costsOld(entries),layers:costs(Object.keys(textures)),additional:costs(fresh),
  order:['件','文件字节','RGBA8 字节'],peakLayers:Math.max(...entries.map(e=>e.rgba8)),peakWithFixtures:Math.max(...cost),
  gallery:gallery.length,routes:table.length-1,targets:touch.length-1,otherReferences:pending.length,
  props:costs(Object.keys(assets).filter(f=>assets[f].origin==='B07 仅道具冷开')),all:costs(Object.keys(assets)),
  reviewOnly:Object.keys(assets).filter(f=>assets[f].origin==='原绘制器校样')}
 for(const [k,list]of groups(entries,e=>e.group))summary.byGroup[k]={old:costsOld(list),
  layers:costs(unique(list.flatMap(e=>e.parts.map(t=>t.file)))),peak:Math.max(...list.map(e=>e.rgba8))}
 assert.deepEqual(summary.reviewOnly,[])
 json('delivery',{version:manifest.version,summary,assets,inputs,renderSets,demand})
 const bundle={entries,inputs,renderSets,gallery,chart,screen,data,windows,atlas:ui.levels.im.atlas}
 save('gallery.js','globalThis.B07Gallery='+JSON.stringify(bundle).replaceAll('<','\\u003c')+'\n')
 console.log(JSON.stringify(summary))
}
function costsOld(list){return [list.length,sum(list,'beforeBytes'),sum(list,'beforeRGBA8')]}
async function main(){
 await init()
 for(const [k,r]of Object.entries({...ui,promo:board.promo,modes:board.modes}))index[k]=buildIndex(r.im,k)
 for(const i of windows.keys()){
  await open(i)
  gallery.forEach((a,n)=>capture(a,i,n))
  console.log(windows[i])
 }
 await cold();delivery()
}
main().catch(e=>{console.error(e);process.exitCode=1})
