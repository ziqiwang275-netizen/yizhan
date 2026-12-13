'use strict'
// Repaint the empty furniture from the approved layer painters. No plate crops.
const {fs,assert,sharp,file,save,hash,rel,local,prefix,json,get,windows,c,bench,art,selection,groups,names,apis,original,refs}=require('./common.cjs')
const chapter=art('shared','chapters.cjs'),{letter}=art('shared','clay.cjs')
const b3=get('../b03/manifest'),b4=get('../b04/manifest')
const existing=new Map(selection.base.map(t=>[t.sha256,{...t,origin:'B13'}]))
for(const m of [b3,b4])for(const [file,r]of Object.entries(m.textures))existing.set(r.sha256,{...r,file})
const originals=new Map(refs.map(r=>[hash(fs.readFileSync(local(r[1]))),r[1]]))
assert.equal(originals.size,44)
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
   textures[id]={width,height,bytes:enc.length,rgba8:width*height*4,sha256,quality:q,origin:'B05'}
   bytesIndex.set(sha256,id)
  }
  seen.set(key,id)
 }
 e.parts.push({role,file:id,src:[pad,pad,iw,ih],dst})
}



// Read the lighting callbacks from the same approved B06 source as the daily plate.
const lighting=fs.readFileSync(local(prefix('B06')+'modes/source/evening.cjs'),'utf8')
const festival=new Function(lighting.slice(lighting.indexOf('function windowWash'),lighting.indexOf('const blueHour'))+';return festival')()
const cache=new Map()
async function base(e){
 const {group,family,window,o}=e,{W,H,sy,shelfEnd:bottom}=o
 const template=b3.entries.find(t=>t.window===window&&t.level===(o.twin?56:2))
 const props=b4.entries.find(t=>t.group==='one'&&t.window===window)
 assert.deepEqual(template.o.dock,o.dock)
 e.dock=o.dock;e.labels=template.labels.normal
 const cached=cache.get(e.source)
 if(cached){
  for(const k of ['sy','shelfEnd','layout'])assert.deepEqual(o[k],cached.o[k])
  // Shared furniture does not imply identical parcel order, spacing or speed.
  const rails=v=>v.lanes.map(({foot,beltH,cy,boxW})=>[foot,beltH,cy,boxW])
  assert.deepEqual(rails(o),rails(cached.o))
  e.parts=cached.parts
  return
 }
 cache.set(e.source,e)
 function share(from,roles,desk=false){
  for(const role of roles){
   const p=from.parts.find(p=>p.role===role)
   assert(p,role)
   const r=b4.textures[p.file]||b3.textures[p.file]
   assert.equal(hash(fs.readFileSync(local(p.file))),r.sha256)
   textures[p.file]=r
   e.parts.push({...p,desk})
  }
 }
 const fresh=family==='returns'||family==='dual',daily=family==='daily'
 const promo=daily||family==='rush'||family==='weigh',theme=fresh?'fresh':promo?'promo':null
 const market=art('B06','fresh/market/source/window.cjs').layers
 const afternoon=art('B06','afternoon/scene.cjs').layers
 const ground=paint(o,g=>{
  if(fresh){market.木柜(g,o);market.社区街道(g,o);market.配送窗(g,o)}
  else if(daily){afternoon.wood(g,o,festival);afternoon.courtyard(g,o,festival)}
  else if(promo){afternoon.wood(g,o);afternoon.courtyard(g,o);afternoon.light(g,o)}
  else{bench.wall(g,o);bench.street(g,o)}
  bench.desk(g,o)
  const rack=c.shelf.rack(g,{...o.rack,labels:Array(o.rack.cols).fill(''),counts:[],warn:false})
  for(const k of ['heads','cells','boxW','targets'])assert.deepEqual(rack[k],o.layout[k])
 })
 const top=o.hud.y
 if(theme){
  await store(e,'transom',ground,[0,0,W,top],1.25)
  await store(e,'window',ground,[0,top,W,sy-top],1.25)
  {
   await store(e,'canopy',paint(o,g=>(fresh?market.薄荷篷:afternoon.awning)(g,o)),undefined,1.5)
   await store(e,'display',paint(o,g=>(fresh?market.花束与保温箱:afternoon.stock)(g,o)),undefined,1.75)
  }
 }else{
  // The shorter B05 boxes change the road horizon and the position of the van.
  await store(e,'transom',ground,[0,0,W,top],1.5)
  await store(e,'window',ground,[0,top,W,sy-top],1.5)
 }
 for(const [i,l]of o.lanes.entries())await store(e,i?'lowerRail':'upperRail',paint(o,g=>bench.track(g,o,l)),undefined,1.5)
 const cut=round(o.layout.cells[0].at(-1)[1]-1)
 await store(e,'headers',ground,[0,sy,W,cut-sy],2)
 await store(e,'shelves',ground,[0,cut,W,bottom-cut],1.5)
 const ink=paint(o,g=>{
  if(theme)chapter.signs(g,o,theme)
  else for(const [i,[x,y,w,h]]of o.layout.heads.entries()){
   const word=o.rack.labels[i],size=min(h*.631,w*.84/word.length,29)*.98
   letter(g,word,x+w/2,y+h*.474,size,c.ink)
  }
 })
 const [,y,,h]=trim(ink)
 const edges=[0,...o.layout.heads.slice(1).map(v=>round(v[0])),W]
 for(let i=0;i<o.rack.cols;i++)await store(e,'ink'+i,ink,[edges[i],y,edges[i+1]-edges[i],h],2,98)
 share(template,o.twin?['worktop','board']:['worktop'])
 share(template,['dock0','dock1','dock2'])
 if(e.desk||group==='lessons'&&!o.twin)share(props,['tape','stamp','contact'],!!e.desk)
}
async function main(){
 await c.load();await chapter.loadTheme('promo');await chapter.loadTheme('fresh')
 const keys={},data={},used=new Set()
 for(const group of Object.keys(groups)){
  const {data:{imgs,layouts,...extra}}=original(group)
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
   textures[f]??={width,height,bytes:buf.length,rgba8:width*height*4,sha256,origin:t?.origin||'B05'}
   bytesIndex.set(sha256,f);keys[group][k]=f
  }
  for(const [family,arr]of Object.entries(group==='wrap'?{base:layouts}:layouts))for(const o of arr){
   const {W,H,id:window}=o,key=family+window
   const e={group,family,window,W,H,key,o,source:plates[key],desk:plates['desk'+window],parts:[]}
   assert(e.source&&windows.includes(window))
   await base(e);entries.push(e)
  }
 }
 assert.equal(used.size,44);assert.equal(cache.size,40)
 json('manifest',{groups:names,windows,entries,textures,keys,data,apis})
 console.log(entries.length,Object.keys(textures).length)
}
main().catch(e=>{console.error(e);process.exitCode=1})
