'use strict'
const {sharp,assert,fs,path,local,hash,at,save,out,csv,p1,unique,sum,rgba,cut,verifyEdge,gap}=require('./source.cjs')
const pages=[],routes=[],slots=[],seen=new Map(),pending=new Map(),sources=[]
const bucket=new Map(),byId=new Map(),four=n=>Math.ceil(n/4)*4
const get=(id,group)=>bucket.get(id).filter(k=>k.id.startsWith(group))
function arrange(name,lines){
 const list=[]
 let y=4,width=0
 for(const row of lines){
  let x=4,h=0
  for(const r of row){
   const s={...r,x,y}
   list.push(s)
   x+=s.w+8;h=Math.max(h,s.h)
  }
  assert(row.length,name)
  width=Math.max(width,x-4);y+=h+8
 }
 pending.set(name,{width:four(width),height:four(y-4),list})
}
function grid(name,items,n){
 const lines=[]
 for(let i=0;i<items.length;i+=n)lines.push(items.slice(i,i+n))
 arrange(name,lines)
}
function layout(){
 // Ownership follows co-residency. Fresh never pays for the cross-theme beauty marks.
 grid('plaques',bucket.get('plaques'),3)
 grid('marks',bucket.get('marks'),3)
 grid('toys',bucket.get('toys'),3)
 grid('tea',bucket.get('tea'),1)
 const p=get('promo','parcel'),icons=get('promo','symbol'),carton=get('promo','carton')[0]
 arrange('promo',[get('promo','paper'),p.slice(0,4),[...p.slice(4),...icons]])
 const a=pending.get('promo')
 for(const r of a.list)if(!r.id.startsWith('paper'))r.x+=carton.w+8
 a.list.push({...carton,x:4,y:172})
 for(const name of ['fresh','night','mega']){
  grid(name,[...get(name,'parcel'),...get(name,'symbol')],name==='night'?5:6)
 }
 grid('levels-360-controls',bucket.get('controls'),4)
 for(const key of [...bucket.keys()].filter(k=>k.startsWith('levels-'))){
  const pieces=bucket.get(key),items=prefix=>pieces.find(s=>s.id===prefix)
  const lines=[[items('station')]]
  if(!key.startsWith('levels-360'))lines.push(['nav','off','back','status'].map(items))
  for(const state of ['passed','current','level','chapter'])lines.push([items(state),items('wide_'+state)])
  arrange(key,lines)
 }
}
function owner(a,s){
 if(a.path.includes('/levels/'))return s.duplicateGroup?'controls':'levels-'+path.basename(a.path,'.webp')
 if(!s.duplicateGroup)return path.basename(a.path,'.webp')
 if(s.usage==='列牌底板')return 'plaques'
 if(s.key==='milk_tea')return 'tea'
 if(['lipstick','gamepad','pets'].includes(s.key))return 'toys'
 assert(['beauty','digital','clothing'].includes(s.key));return 'marks'
}
function validate(rows,w,h,pad){
 assert(Math.max(w,h)<=2048)
 let minGap=Infinity
 for(const [i,r] of rows.entries()){
  assert(r.x>=pad&&r.y>=pad&&r.x+r.w+pad<=w&&r.y+r.h+pad<=h)
  for(const q of rows.slice(0,i))minGap=Math.min(minGap,gap(r,q))
 }
 assert(minGap>=8)
 return Number.isFinite(minGap)?minGap:null
}
async function load(){
 for(const a of p1){
  const file=fs.readFileSync(local(a.path)),im=await rgba(file)
  assert.equal(hash(file),a.sha256);assert.deepEqual([im.w,im.h],[a.width,a.height])
  assert.equal(validate(a.slices,im.w,im.h,a.pad),a.minGap)
  const keep=a.path.includes('/B03/')||a.path.includes('/modes/')
  const page=keep?{id:'keep-'+path.basename(a.path,'.webp'),path:a.path,width:im.w,height:im.h,
    pad:a.pad,bytes:file.length,rgba8:im.w*im.h*4,sha256:a.sha256,gap:a.minGap,encoding:a.compression,items:[]}:null
  if(page)pages.push(page)
  for(const s of a.slices){
   const full=cut(im,s,a.pad),key=s.w+'x'+s.h+':'+hash(cut(im,s))
   assert.equal(hash(cut(im,s)),s.rgbaSha256)
   verifyEdge(im,s,a.pad,a.compression.includes('Q94'))
   const r={...s,input:s.source,source:a.path,theme:a.theme,recipe:a.recipe,metadata:a.metadata,slot:key}
   routes.push(r)
   if(seen.has(key)){
    const u=seen.get(key)
    assert(s.duplicateGroup&&s.duplicateGroup===u.group)
    assert.equal(hash(full),u.edge,'matching interior but distinct border')
    continue
   }
   const item={slot:key,w:s.w,h:s.h,edge:hash(full),group:s.duplicateGroup,id:s.id}
   seen.set(key,item)
   if(keep)page.items.push({...item,x:s.x,y:s.y})
   else{
    assert.equal(a.pad,2)
    const group=owner(a,s)
    if(!bucket.has(group))bucket.set(group,[])
    bucket.get(group).push({...item,full})
   }
  }
 }
}
async function bake(){
 for(const [id,{width,height,list}] of pending){
  const gap=validate(list,width,height,2),raw=Buffer.alloc(width*height*4)
  for(const {x,y,w,h,full}of list){
   const n=(w+4)*4
   for(let j=0;j<h+4;j++)full.copy(raw,4*((y-2+j)*width+x-2),j*n,(j+1)*n)
  }
  // Encoder effort is not monotonic on sparse sheets. Compare two lossless streams.
  const encode=effort=>sharp(raw,{raw:{width,height,channels:4}}).webp({lossless:true,effort}).toBuffer()
  const [five,six]=await Promise.all([encode(5),encode(6)])
  const data=five.length<six.length?five:six
  const file='pages/'+id+'.webp'
  save(file,data)
  const im=await rgba(fs.readFileSync(local(at(file))))
  assert.deepEqual([im.w,im.h],[width,height])
  for(const s of list){
   assert.equal(hash(cut(im,s,2)),s.edge,s.id);verifyEdge(im,s,2)
  }
  pages.push({id,path:at(file),width,height,pad:2,bytes:data.length,rgba8:width*height*4,
   sha256:hash(data),gap,encoding:'WebP 无损',effort:data===five?5:6,items:list.map(({full,...s})=>s)})
 }
}
function publish(){
 for(const p of pages)for(const r of p.items){
  assert(!byId.has(r.slot))
  const v={key:r.slot,page:p.path,id:p.id,xywh:[r.x,r.y,r.w,r.h],pad:p.pad,edge:r.edge}
  byId.set(r.slot,v);slots.push(v)
 }
 for(const r of routes){
  const to=byId.get(r.slot)
  assert(to);r.original=[r.x,r.y,r.w,r.h];r.page=to.page;r.xywh=to.xywh
  delete r.x;delete r.y
 }
 assert.equal(routes.length,236);assert.equal(slots.length,206)
 for(const a of p1){
  const used=unique(routes.filter(r=>r.source===a.path).map(r=>r.page))
  const pick=pages.filter(p=>used.includes(p.path))
  assert(used.length&&pick.length===used.length,a.path)
  const row={theme:a.theme,source:a.path,pages:used,wasBytes:a.bytes,bytes:sum(pick,'bytes'),wasRGBA8:a.rgba8,
   rgba8:sum(pick,'rgba8'),wasCache:a.previewCopyBytes}
  assert(row.rgba8<=a.rgba8&&row.bytes<=a.bytes,a.path)
  sources.push(row)
 }
 const summary={sourcePages:p1.length,pages:pages.length,slots:slots.length,requests:routes.length,
  changed:pending.size,wasBytes:sum(p1,'bytes'),bytes:sum(pages,'bytes'),wasRGBA8:sum(p1,'rgba8'),rgba8:sum(pages,'rgba8')}
 out('atlas',{version:'v0.0.1',origin:'top-left xywh, excluding extruded border',summary,pages:pages.map(({items,...p})=>({...p,count:items.length})),slots,routes,sources})
 csv('atlas-pages',[['页ID','候选路径','编码','宽','高','字节','RGBA8字节','扩边','最小框距','独立矩形','SHA-256'],
  ...pages.map(p=>[p.id,p.path,p.encoding,p.width,p.height,p.bytes,p.rgba8,p.pad,p.gap??'单片',p.items.length,p.sha256])])
 csv('atlas-slots',[['原页','主题','原切片','语义键','条目','名称','用途','原框','新页','新框','共享组','锚点','入柜锚点','原九宫格','切片可见像素SHA-256','来源坐标','源脚本','原分件或依据','锚点依据','手机逻辑尺寸'],
  ...routes.map(r=>[r.source,r.theme,r.id,r.key,r.catalogId,r.label,r.usage,r.original,r.page,r.xywh,r.duplicateGroup,r.pivot??'原稿未单独绘制',r.rackPivot,r.nineSliceSource,r.rgbaSha256,r.metadata,r.recipe,r.input||r.inputs?.join(' | '),r.anchorSource,r.logicalSize])])
 csv('atlas-costs',[['原页','原路径','新页数','原文件字节','新文件字节','净节约字节','原RGBA8','新RGBA8','净节约RGBA8','原解包副本另计','新页路径'],
  ...sources.map(s=>[s.theme,s.source,s.pages.length,s.wasBytes,s.bytes,s.wasBytes-s.bytes,s.wasRGBA8,s.rgba8,s.wasRGBA8-s.rgba8,s.wasCache,s.pages.join(' | ')])])
 console.log(summary)
 console.table(sources.map(a=>[a.theme,a.pages.length,a.wasBytes-a.bytes,a.wasRGBA8-a.rgba8]))
}
;(async()=>{await load();layout();await bake();publish()})().catch(e=>{console.error(e);process.exitCode=1})
