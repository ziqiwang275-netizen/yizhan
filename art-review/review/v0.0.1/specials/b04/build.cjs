'use strict'
const {fs,assert,sharp,file,save,hash,rel,local,prefix,json,get,windows,c,bench,b4,art,selection,b11,pressure,groups}=require('./common.cjs')
const chapter=art('shared','chapters.cjs'),m=get('../b03/manifest')
const existing=new Map(selection.base.map(t=>[t.sha256,{...t,origin:'B13'}]))
for(const [file,r]of Object.entries(m.textures))existing.set(r.sha256,{...r,file})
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
   const name='textures/'+e.window+'/'+role+'_'+e.group+'.webp'
   id=rel(file(name))
   const width=iw+2*pad,height=ih+2*pad
   assert(max(width,height)<=2048&&!textures[id])
   save(name,enc)
   textures[id]={width,height,bytes:enc.length,rgba8:width*height*4,sha256,quality:q,origin:'B04'}
   bytesIndex.set(sha256,id)
  }
  seen.set(key,id)
 }
 e.parts.push({role,file:id,src:[pad,pad,iw,ih],dst})
}


function chrome(g,o){
 const {W}=o,{hud,block}=c
   const {y:top,h}=o.hud,H0=Math.max(48,Math.round(h*.61))
   // Keep B03 top chrome and placard; use the same cream block under the live type.
   const a=Math.round(W*.246),b=Math.round(W*.478),cc=Math.round(W*.65),d=W-54
   const th=h-H0-5,sh=Math.min(26,th-1)
   const ty=top+H0+3+(th-sh)/2
   const clock=Math.min(H0*.43,(d-cc)*.325)
   g.save();g.beginPath();g.rect(0,0,W,top+H0+2)
   g.rect(W*.32,top+H0+2,W*.36,h-H0);g.clip()
   o.pause=hud.draw(g,{...o.hud,score:0,combo:0}).pause
   g.restore()
   g.save();g.beginPath()
   g.rect(11,top+5,a-13,H0*.46)
   g.rect(a+2,top+3,b-a-4,H0-8)
   g.rect(cc+clock+5,top+6,d-cc-clock-7,H0-12)
   g.clip()
   block(g,4,top,W-8,H0,H0*.46,'cream',H0*.074)
   g.restore()
   o.info={H0,a,b,cc,d,clock,ty,sh,tw:Math.round(W*.36)-14}
}
// Retain the approved blue-hour wash while separating the awning and cold box.
function evening(){
 const f=local(prefix('B06')+'modes/source/evening.cjs')
 const source=fs.readFileSync(f,'utf8')
 const section=source.slice(source.indexOf('function windowWash'),source.indexOf('function draw('))
 assert(section.includes('const blueHour='))
 return new Function(section+';return blueHour')()
}
async function make(group,o){
 const {W,H,id:window,sy,shelfEnd,tray,s,deskH}=o
 const twin=group==='six'||group==='daily',first=group==='first'
 const b=m.entries.find(v=>v.level===(twin?56:2)&&v.window===window)
 for(const k of ['lanes','sy','shelfEnd','tray'])assert.deepEqual(o[k],b.o[k])
 const dock=first?o.hits:o.dock
 assert.deepEqual(dock,b.o.dock)
 const e={group,window,W,H,o,parts:[],labels:b.labels.normal,dock}
 const use=(...names)=>{
  for(const role of names){
   const pieces=b.parts.filter(p=>p.role===role)
   assert(pieces.length,role)
   for(const p of pieces){
    const f=p.file,r=m.textures[f]
    assert.equal(hash(fs.readFileSync(local(f))),r.sha256)
    textures[f]=r;e.parts.push(p)
   }
  }
 }
 if(group==='daily'){
  const sky=evening(),scene=art('B06','fresh/market/source/window.cjs').layers
  const base=paint(o,g=>{
   scene.木柜(g,o);scene.社区街道(g,o,sky);scene.配送窗(g,o,sky);bench.desk(g,o)
   const rack=c.shelf.rack(g,{...o.rack,labels:Array(4).fill(''),counts:[],warn:false})
   for(const k of ['heads','cells','boxW','targets'])assert.deepEqual(rack[k],o.layout[k])
  })
  const top=o.hud.y,cut=round(o.layout.cells[0].at(-1)[1]-1)
  await store(e,'transom',base,[0,0,W,top],1.5)
  await store(e,'window',base,[0,top,W,sy-top],1.5)
  use('canopy','cooler','upperRail','lowerRail')
  await store(e,'headers',base,[0,sy,W,cut-sy])
  await store(e,'shelves',base,[0,cut,W,shelfEnd-cut],1.5)
  await store(e,'symbols',paint(o,g=>chapter.signs(g,o,'fresh')),undefined,2,98)
  use('worktop','board')
 }else{
  assert.deepEqual(o.layout.heads,b.o.layout.heads)
  assert.deepEqual(o.layout.cells,b.o.layout.cells)
  if(twin)use('transom','window','canopy','cooler','upperRail','lowerRail','headers','tier','foot','worktop','board','symbols')
  else use('window','worktop','upperRail','headers','shelves','ink0','ink1','ink2')
 }
 if(group==='six'){
  for(const d of o.devices)await store(e,d.id,paint(o,g=>chapter.device(g,d)))
 }else{
  const y=tray-8*s
  if(!twin)use('tape','stamp')
  else{
   await store(e,'tape',paint(o,g=>c.stand(g,'tape',W*.783,y,61*s,min(55*s,deskH-12))))
   await store(e,'stamp',paint(o,g=>c.stand(g,'stamp',W*.902,y+1,39*s,min(59*s,deskH-11))))
  }
  await store(e,'contact',paint(o,g=>c.center(g,c.im.contact,o.actor.x,y-1,min(103*s,deskH*1.14),8*s)))
 }
 use('dock0','dock1','dock2')
 if(first)await store(e,'chrome',paint(o,g=>chrome(g,{...o})),undefined,2,98)
 entries.push(e)
}
async function sprites(imgs){
 const refs={}
 for(const [k,url]of Object.entries(imgs)){
  if(/\d+x\d+$/.test(k))continue
  assert(url.startsWith('data:image/'))
  const buf=Buffer.from(url.split(',')[1],'base64'),sha256=hash(buf)
  const t=existing.get(sha256),{width,height,format}=await sharp(buf).metadata()
  assert(max(width,height)<=2048)
  let f=bytesIndex.get(sha256)||t?.file
  if(!f){
   const name='sprites/'+k+'.'+format
   f=rel(file(name));assert(!textures[f]);save(name,buf)
  }
  assert.equal(hash(fs.readFileSync(local(f))),sha256)
  textures[f]??={width,height,bytes:buf.length,rgba8:width*height*4,sha256,origin:t?.origin||'B04'}
  bytesIndex.set(sha256,f);refs[k]=f
 }
 return refs
}
async function main(){
 await c.load();await chapter.loadTheme('fresh');await chapter.loadDevices()
 const standard=b11.data.standard
 assert.deepEqual(pressure.tracks,b4('pressure/source/tracks.json'))
 assert.deepEqual(pressure.layouts,b4('pressure/source/layouts.json'))
 assert.deepEqual(standard.layouts,b4('source/windows.json'))
 for(const group of Object.keys(groups))for(const o of group==='first'?standard.layouts:pressure.layouts[group])await make(group,o)
 const keys={standard:await sprites(standard.imgs),pressure:await sprites(pressure.imgs)}
 json('manifest',{groups,windows,entries,textures,keys,tracks:pressure.tracks})
 console.log(entries.length,Object.keys(textures).length)
}
main().catch(e=>{console.error(e);process.exitCode=1})
