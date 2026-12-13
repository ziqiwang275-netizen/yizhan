'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {api,open,canvas,windows,local}=require('./offline.cjs')
const {read,b06,json,configs}=require('./source.cjs')
const base={...api}
for(const {folder}of Object.values(configs))vm.runInNewContext(read(b06(folder+'source/scene.js')),base)
const report={hz:60,ms:api.ShopReview.period,masks:[],scenes:[],lamps:[],reveal:[],under:{files:0,bytes:0,maxLocalRGBA8:0}}
const digests=new Set()
const bytes=c=>Buffer.from(c.data())
const joins=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1]
function mask(view){
 const {o,layer,theme}=view,{W,H,hud,inset}=o
 const [x,y,w,h]=layer.box
 const area=[x,y,w,h],notch=[.32*W,0,.36*W,inset]
 assert(x>=0&&x+w<=W&&y>=0&&y+h<hud.y&&hud.y<H)
 for(const shape of [notch,o.wx,o.dy])assert(!joins(area,shape))
 const id=theme+'-'+o.id
 const file=fs.readFileSync(local('under/'+id+'.webp'))
 const digest=crypto.createHash('sha256').update(file).digest('hex')
 assert(!digests.has(digest));digests.add(digest)
 assert.equal(view.im.background.width,w*3);assert.equal(view.im.background.height,h*3)
 report.under.files++;report.under.bytes+=file.length
 const partBytes=(theme==='night'?[view.im.lamp0,view.im.lamp1]:[view.im.grip,view.im.tote])
  .reduce((n,v)=>n+4*v.width*v.height,0)
 report.under.maxLocalRGBA8=Math.max(report.under.maxLocalRGBA8,w*h*9*4*(theme==='night'?2:3)+partBytes)
 const {g,c}=canvas(W,hud.y+6,1)
 const bounds=[W,hud.y,-1,-1]
 let drawn=0,peak=0,maxTravel=0
 const frames=report.hz*report.ms/1000
 for(let i=0;i<frames;i++){
  g.clearRect(0,0,c.width,c.height)
  const ms=i*1000/report.hz,pose=api.ShopWind.sample(theme,ms)
  const d=Math.min(65*o.s,o.hud.y-12*o.s)
  if(theme==='night'){
   maxTravel=Math.max(maxTravel,10*o.s*Math.max(Math.abs(Math.sin(pose.a)),Math.abs(Math.sin(pose.b))))
  }else{
   assert(Math.abs(pose.jaw-pose.load)*d/256<.23,'grip slips')
   assert(182-168-pose.jaw>=3.5,'jaw disconnects')
   maxTravel=Math.max(maxTravel,pose.load*d/256)
  }
  layer.draw(g,ms,1)
  const buf=c.data()
  let pixels=0
  for(let j=3;j<buf.length;j+=4){
   if(!buf[j])continue
   const u=(j>>2)%W,v=Math.floor((j>>2)/W)
   assert(u>=x&&u<x+w&&v>=y&&v<y+h,'layer leaked')
   bounds[0]=Math.min(bounds[0],u);bounds[1]=Math.min(bounds[1],v)
   bounds[2]=Math.max(bounds[2],u);bounds[3]=Math.max(bounds[3],v)
   pixels++
  }
  if(pixels)drawn++
  peak=Math.max(peak,pixels)
 }
 assert(drawn>80&&drawn<frames*.64)
 assert(maxTravel>2&&maxTravel<3.25)
 report.masks.push({id,frames,drawn,peak,bounds,travelPx:+maxTravel.toFixed(3),hudY:hud.y,sha256:digest})
}
// Track each moving centre on a 2x composite. Luma here is an 8-bit screen
// sample, not a clinical test or a measurement of physical display luminance.
function lampLight({o:{W,s,id},plate,layer}){
 const {c,g}=canvas(W,60),span=[[255,0],[255,0]]
 const pts=require('./under/anchors.json').night[id].origin
 for(let i=0;i<report.hz*report.ms/1000;i++){
  const ms=i*1000/report.hz,{a,b}=api.ShopWind.sample('night',ms)
  g.drawImage(plate,0,0,2*W,120,0,0,W,60);layer.draw(g,ms,1)
  const buf=c.data()
  for(const [j,[x,y]]of pts.entries()){
   const angle=j?b:a
   const ix=Math.round(2*(x-10*s*Math.sin(angle))),iy=Math.round(2*(y-10*s*(1-Math.cos(angle))))
   let sum=0
   for(let u=ix-2;u<ix+2;u++)for(let v=iy-2;v<iy+2;v++){
    const k=4*(v*2*W+u)
    sum+=(.2126*buf[k]+.7152*buf[k+1]+.0722*buf[k+2])/16
   }
   span[j]=[Math.min(span[j][0],sum),Math.max(span[j][1],sum)]
  }
 }
 for(const [lo,hi]of span)assert(lo>=240&&hi-lo<=6,'unexpected lamp pulse')
 report.lamps.push({window:id,luma:span.map(pair=>pair.map(n=>+n.toFixed(2)))})
}
function reveal(view){
 for(const low of [false,true]){
  const trial=api.ShopTrial(view),{g}=canvas(view.o.W,view.o.H)
  const show=ms=>view.draw(g,view.peak,{...trial.frame(ms,low),low})
  const tap=show(0).state
  assert.equal(tap.step,'hidden')
  assert(trial.begin(10,tap.box.x,tap.box.y,tap.neighbors))
  trial.end(40,low)
  const before=show(639)
  assert(!before.state.visible&&!trial.waiting&&!before.changed)
  const at=show(640)
  assert(at.state.visible&&trial.waiting&&!at.changed)
  assert(trial.begin(640,at.state.box.x,at.state.box.y,at.state.neighbors))
  const grab=show(640)
  assert.equal(grab.state.step,'drag');assert.equal(grab.state.box.x,at.state.box.x)
  report.reveal.push({window:view.o.id,low,tapToDragMs:600})
 }
}
function artwork(view){
 const {id,o,daily,theme,q,peak,im,alarm,first,weight,scan,pack}=view
 const {c,g}=canvas(o.W,o.H)
 const render=(t,opts={})=>{
  const f=view.draw(g,t,opts)
  return {img:bytes(c),...f}
 }
 // Separate, unadapted B06 code. The same samples, art dependencies and view size.
 const ref=daily?base.ModesFX:theme==='night'?base.NightFX:base.MegaFX
 function source(t,pass,low){
  const state=ref.render(g,im,o,id,t,low,{interactive:!daily&&!pass})
  return {state,img:bytes(c)}
 }
 const start=source(daily?0:scan?q.scan:q.start,false,false).img
 const at=render(peak)
 assert(start.equals(render(0).img));assert(start.equals(render(report.ms).img))
 assert(at.img.equals(render(peak+report.ms).img))
 assert(start.equals(render(peak,{level:0}).img))
 assert(start.equals(at.img)===alarm)
 assert(source(daily?0:scan?q.scan:q.start,false,true).img.equals(render(peak,{low:true}).img))
 const quiet=render(peak,{risk:true})
 assert(!quiet.changed&&quiet.amount===0)
 assert(quiet.img.equals(render(peak,{risk:true,level:0}).img))
 if(o.hud.mode!=='relax')assert(quiet.state.danger)
 if(alarm)assert(quiet.state.urgent&&at.state.danger)
 if(id==='heavy_express')assert.equal(at.amount,.45)
 const a=render(peak,{risk:false}),b=render(peak,{risk:false,level:0})
 assert.deepEqual(a.state,b.state)
 const [x,y,w,h]=view.layer.box
 let changed=0,strong=0
 for(let j=0;j<a.img.length;j+=4){
  if(a.img.readUInt32LE(j)===b.img.readUInt32LE(j))continue
  const u=((j>>2)%(2*o.W))/2,v=Math.floor((j>>2)/(2*o.W))/2
  assert(u>=x&&u<x+w&&v>=y&&v<y+h,'changed pixel outside art region')
  changed++
  if(Math.max(...[0,1,2].map(k=>Math.abs(a.img[j+k]-b.img[j+k])))>=24)strong++
 }
 assert(alarm?changed===0:strong>30,id+' motion mismatch '+strong)
 const stopUntil=q.land+(weight?800:0)+(daily?750:pack?620:360)
 const times=[0,first,first+90,first+180,...(scan?[q.reveal-1,q.reveal,q.start]:[]),
  q.land-40,q.land,q.land+300,...(weight?[q.land+799,q.land+800]:[]),stopUntil,q.duration]
 let last
 for(const ms of times)for(const low of [false,true]){
  const orig=source(ms,true,low),v=render(ms,{pass:true,low})
  assert.equal(JSON.stringify(v.state),JSON.stringify(orig.state))
  const below=2*o.hud.y*2*o.W*4
  assert(orig.img.subarray(below).equals(v.img.subarray(below)))
  if(low||alarm||ms>=first+180&&ms<=stopUntil){
   assert(!v.changed);assert(orig.img.equals(v.img))
  }
  if(ms===first&&!low&&!alarm)assert(v.changed)
  if(scan)assert.equal(v.state.visible,ms>=q.reveal)
  if(weight)assert.equal(v.state.done,ms>=q.land+800)
  if(low)assert.equal(v.state.particles,0)
  if(ms===q.duration){
   if(!low)last=v.state.score
   else assert.equal(last,v.state.score)
  }
 }
 report.scenes.push({id,window:o.id,alarm,peak,changed2x:changed,contrast2x:strong,
  replayFrames:times.length*2,score:last})
}
async function main(){
 for(const win of windows){
  for(const id of Object.keys(api.ShopReview.scenes)){
   const view=await open(win,id)
   if(['open','arrival'].includes(id))mask(view)
   if(id==='open')lampLight(view)
   if(id==='scan')reveal(view)
   artwork(view)
  }
  console.log(win,'ok')
 }
 report.frames=report.masks.reduce((n,s)=>n+s.frames,0)
 report.replays=report.scenes.reduce((n,s)=>n+s.replayFrames,0)
 assert.equal(report.frames,5184);assert.equal(report.replays,640)
 for(const piece of ['lamp0','lamp1','clamp','tote']){
  const file=fs.readFileSync(local('under/'+piece+'.webp'))
  const digest=crypto.createHash('sha256').update(file).digest('hex')
  assert(!digests.has(digest));digests.add(digest)
  report.under.files++;report.under.bytes+=file.length
 }
 assert.equal(digests.size,12)
 json('checks.json',report)
 console.log('Masks',report.frames,'B06 frame comparisons',report.replays,report.under)
}
main().catch(e=>{console.error(e);process.exitCode=1})
