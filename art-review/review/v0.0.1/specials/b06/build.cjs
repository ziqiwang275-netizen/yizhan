'use strict'
// Repaint the empty furniture from the approved layer painters. No plate crops.
const {fs,assert,sharp,file,save,hash,rel,local,prefix,json,get,windows,c,bench,art,selection,groups,names,apis,original,refs}=require('./common.cjs')
const chapter=art('shared','chapters.cjs'),{letter}=art('shared','clay.cjs')
const b3=get('../b03/manifest'),b4=get('../b04/manifest')
const existing=new Map(selection.base.map(t=>[t.sha256,{...t,origin:'B13'}]))
for(const m of [b3,b4,get("../b05/manifest")])for(const [file,r]of Object.entries(m.textures))existing.set(r.sha256,{...r,file})
const originals=new Map(refs.map(r=>[hash(fs.readFileSync(local(r[1]))),r[1]]))
assert.equal(originals.size,68)
const pad=2,textures={},entries=[],seen=new Map(),bytesIndex=new Map()
const {min,max,floor,ceil,round}=Math
function paint(o,fn){
 return c.canvas(o.W*3,o.H*3,g=>{g.scale(3,3);fn(g)})
}
function trim(canvas){
 const {width:w,height:h}=canvas,a=canvas.getContext('2d').getImageData(0,0,w,h).data
 let l=w,t=h,r=-1,b=-1
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]){
  l=min(l,x);t=min(t,y);r=max(r,x);b=max(b,y)
 }
 assert(l<=r&&t<=b)
 return [floor(l/3),floor(t/3),ceil((r+1)/3)-floor(l/3),ceil((b+1)/3)-floor(t/3)]
}
async function store(e,role,canvas,dst=trim(canvas),ratio=2,q=95){
 const [x,y,w,h]=dst,iw=round(w*ratio),ih=round(h*ratio)
 assert(dst.every(Number.isInteger)&&w>0&&h>0&&x>=0&&y>=0&&x+w<=e.W&&y+h<=e.H)
 const a=canvas.getContext('2d').getImageData(x*3,y*3,w*3,h*3).data
 const buf=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 const key=[hash(buf),w,h,iw,ih,q].join('/')
 let id=seen.get(key)
 if(!id){
  const enc=await sharp(buf,{raw:{width:w*3,height:h*3,channels:4}})
   .resize(iw,ih,{fit:'fill'}).extend({top:pad,bottom:pad,left:pad,right:pad,extendWith:'copy'})
   .webp({quality:q,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer()
  const sha256=hash(enc)
  id=bytesIndex.get(sha256)
  const shared=existing.get(sha256)
  if(!id&&shared){
   id=shared.file
   const {width,height,bytes,rgba8}=shared
   textures[id]={width,height,bytes,rgba8,sha256,quality:q,origin:shared.origin}
   bytesIndex.set(sha256,id)
  }
  if(!id){
   const name='textures/'+e.window+'/'+role+'_'+e.group+'_'+e.family+'.webp'
   id=rel(file(name))
   const width=iw+2*pad,height=ih+2*pad
   assert(max(width,height)<=2048&&!textures[id])
   save(name,enc)
   textures[id]={width,height,bytes:enc.length,rgba8:width*height*4,sha256,quality:q,origin:'B06'}
   bytesIndex.set(sha256,id)
  }
  seen.set(key,id)
 }
 e.parts.push({role,file:id,src:[pad,pad,iw,ih],dst})
}



const boards={promo:art('B06','afternoon/scene.cjs'),fresh:art('B06','fresh/market/source/window.cjs'),
 night:art('B06','night/source/window.cjs'),mega:art('B06','mega/source/window.cjs')}
const lighting=fs.readFileSync(local(prefix('B06')+'modes/source/evening.cjs'),'utf8')
const {festival,blueHour}=new Function(lighting.slice(lighting.indexOf('function windowWash'),lighting.indexOf('function draw('))+';return {festival,blueHour}')()
const cache=new Map()
async function ambient(e){
 const {family,theme,window,group}=e
 // Only use B12 patches for their own authored window, lighting and theme.
 if(group==='modes'&&!['night_rush','dual_turbo','scan_mystery','heavy_express'].includes(family))return
 const phase=['promo','fresh'].includes(theme)?2:3,dir='../b12/phase'+phase+'/'
 const anchor=get(dir+'under/anchors')[theme+(phase===2&&group==='modes'?'Night':'')][window]
 const moving={night:{lamp0:'under/lamp0.webp',lamp1:'under/lamp1.webp'},mega:{grip:'under/clamp.webp',tote:'under/tote.webp'}}
 const refs={}
 for(const [k,f]of Object.entries({background:anchor.file,...moving[theme]})){
  const id=rel(file(dir+f)),buf=fs.readFileSync(local(id)),sha256=hash(buf)
  const {width,height}=await sharp(buf).metadata()
  const key=bytesIndex.get(sha256)||existing.get(sha256)?.file||id
  textures[key]??={width,height,bytes:buf.length,rgba8:width*height*4,sha256,origin:'B12'}
  bytesIndex.set(sha256,key);refs[k]=key
 }
 e.wind={phase,anchor,refs,peak:{promo:1780,fresh:2680,night:1520,mega:2680}[theme]}
}
async function base(e){
 const {group,family,window,o,theme}=e,{W,H,sy,shelfEnd:bottom,tray,s,deskH}=o
 const template=b3.entries.find(t=>t.window===window&&t.level===(o.twin?56:2))
 const relax=o.hud.mode==='relax'
 e.dock=o.dock;e.labels=relax?[]:template.labels.normal
 if(!relax)assert.deepEqual(template.o.dock,o.dock)
 const cached=cache.get(e.source)
 if(cached){
  for(const k of ['sy','shelfEnd','layout'])assert.deepEqual(o[k],cached.o[k])
  const rails=v=>v.lanes.map(({foot,beltH,cy,boxW})=>[foot,beltH,cy,boxW])
  assert.deepEqual(rails(o),rails(cached.o))
  e.parts=cached.parts;return
 }
 cache.set(e.source,e)
 const layers=boards[theme]?.layers
 const region=theme==='region'
 const ground=paint(o,g=>{
  g.save()
  if(region){bench.wall(g,o);bench.street(g,o)}
  if(theme==='promo'){
   const wash=family==='night_rush'?festival:undefined
   layers.wood(g,o,wash);layers.courtyard(g,o,wash)
   if(!wash)layers.light(g,o)
  }
  if(theme==='fresh'){
   const wash=family==='dual_turbo'?blueHour:undefined
   layers.木柜(g,o);layers.社区街道(g,o,wash);layers.配送窗(g,o,wash)
  }
  if(theme==='mega'){
   layers.木作(g,o);layers.晴天天窗(g,o);layers.拱架与玻璃(g,o)
   layers.远柜与通道(g,o);layers.窗台(g,o)
  }
  if(theme==='night'){
   layers.木作(g,o);layers.靛蓝城市(g,o);layers.远街与灯摊(g,o);layers.台面暖光(g,o)
  }
  g.restore()
  bench.desk(g,o)
  const rack=c.shelf.rack(g,{...o.rack,labels:Array(o.rack.cols).fill(''),counts:[],warn:false})
  for(const k of ['heads','cells','boxW','targets'])assert.deepEqual(rack[k],o.layout[k])
 })
 const top=o.hud.y
 await store(e,'transom',ground,[0,0,W,top],1.5)
 await store(e,'window',ground,[0,top,W,sy-top],1.25)
 const decor={promo:{canopy:'awning',display:'stock'},fresh:{canopy:'薄荷篷',display:'花束与保温箱'},
  night:{wheel:'摩天轮',canopy:'近景摊篷',frame:'窗框',lantern:'暖灯串'},mega:{baskets:'周转筐',arm:'取货臂'}}
 for(const [k,name]of Object.entries(decor[theme]||{}))await store(e,k,paint(o,g=>layers[name](g,o)),undefined,k==='frame'?1:1.5)
 for(const [i,l]of o.lanes.entries())await store(e,i?'lowerRail':'upperRail',paint(o,g=>bench.track(g,o,l)),undefined,1.5)
 const cut=round(o.layout.cells[0].at(-1)[1]-1)
 await store(e,'headers',ground,[0,sy,W,cut-sy],2)
 await store(e,'shelves',ground,[0,cut,W,bottom-cut],1.5)
 if(region)await store(e,'signs',paint(o,g=>{
  for(const [i,[x,y,w,h]]of o.layout.heads.entries()){
   const word=o.rack.labels[i],size=min(h*.631,w*.84/word.length,29)*.98
   letter(g,word,x+w/2,y+h*.474,size,c.ink)
  }
 }),undefined,2,98)
 await store(e,'worktop',ground,[0,bottom,W,H-bottom],1.25)
 const prop=(k,...args)=>store(e,k,paint(o,g=>c.stand(g,...args)))
 if(group==='promo'&&!o.scale){
  await prop('tape','tape',W*.766,tray-7*s,61*s,min(55*s,deskH-12))
  await prop('stamp','stamp',W*.899,tray-6*s,39*s,min(59*s,deskH-11))
 }
 if(group==='modes'||relax){
  const y=tray-8*s
  if(o.scale)await prop('actor','small_left',W*.829,y,79*s,deskH-8)
  else if(o.bin)await prop('actor','avatar',W*.157,y,67*s,deskH-8)
  else{
   await prop('actor',o.short?'small':'desk',W*.155,y,101*s,relax?deskH-4:deskH+1.5*s)
   await prop('tape','tape',W*.783,y,61*s,min(55*s,deskH-12))
   await prop('stamp','stamp',W*.902,y+1,39*s,min(59*s,deskH-11))
  }
 }
 if(!relax)for(const p of template.parts.filter(p=>p.role.startsWith('dock'))){
  textures[p.file]=b3.textures[p.file];e.parts.push(p)
 }
}
async function main(){
 await c.load();for(const board of Object.values(boards))await board.load()
 const keys={},data={},used=new Set()
 for(const group of Object.keys(groups)){
  const {data:{imgs,layouts,keys:aliases,...extra}}=original(group)
  keys[group]={};data[group]=extra
  const plates={}
  for(const [k,url]of Object.entries(imgs)){
   const buf=Buffer.from(url.split(',')[1],'base64'),sha256=hash(buf)
   if(originals.has(sha256)){
    plates[k]=originals.get(sha256);used.add(plates[k]);continue
   }
   assert(!/\d+x\d+$/.test(k),k)
   const t=existing.get(sha256),{width,height,format}=await sharp(buf).metadata()
   assert(max(width,height)<=2048)
   let f=bytesIndex.get(sha256)||t?.file
   if(!f){
    const name='sprites/'+k+'-'+sha256.slice(0,10)+'.'+format
    f=rel(file(name));assert(!textures[f]);save(name,buf)
   }
   assert.equal(hash(fs.readFileSync(local(f))),sha256)
   textures[f]??={width,height,bytes:buf.length,rgba8:width*height*4,sha256,origin:t?.origin||'B06'}
   bytesIndex.set(sha256,f);keys[group][k]=f
  }
  for(const [k,key]of Object.entries(aliases||{}))if(keys[group][key])keys[group][k]=keys[group][key]
  for(const [family,arr]of Object.entries(layouts))for(const o of arr){
   const {W,H,id:window,plate:key}=o
   const e={group,family,window,W,H,key,o,source:plates[key],theme:o.sample?.theme||group,parts:[]}
   assert(e.source&&windows.includes(window),key)
   await base(e);await ambient(e);entries.push(e)
  }
 }
 assert.equal(used.size,68);assert.equal(cache.size,68)
 json('manifest',{groups:names,windows,entries,textures,keys,data,apis})
 console.log(entries.length,Object.keys(textures).length)
}
main().catch(e=>{console.error(e);process.exitCode=1})
