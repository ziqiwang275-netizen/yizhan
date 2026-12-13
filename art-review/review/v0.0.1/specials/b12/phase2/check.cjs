'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {api,open,canvas,windows,local}=require('./offline.cjs')
const {read,b06,json,configs}=require('./source.cjs')
const base={...api}
for(const {folder}of Object.values(configs))vm.runInNewContext(read(b06(folder+'source/scene.js')),base)
const report={hz:60,ms:api.ShopReview.period,masks:[],scenes:[],under:{files:0,bytes:0,maxPairRGBA8:0}}
const digests=new Set()
const bytes=c=>Buffer.from(c.data())
const joins=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1]
function mask(view){
 const {o,layer,theme}=view,{W,H,hud,inset}=o
 const [x,y,w,h]=layer.box
 const area=[x,y,w,h],notch=[.32*W,0,.36*W,inset]
 assert(x>=0&&x+w<=W&&y>=0&&y+h<hud.y&&hud.y<H)
 for(const shape of [notch,o.wx,o.dy])assert(!joins(area,shape))
 const id=theme+(view.night?'-night-':'-day-')+o.id
 const file=fs.readFileSync(local('under/'+id+'.webp'))
 const digest=crypto.createHash('sha256').update(file).digest('hex')
 assert(!digests.has(digest));digests.add(digest)
 assert.equal(view.im.background.width,w*3);assert.equal(view.im.background.height,h*3)
 report.under.files++;report.under.bytes+=file.length
 report.under.maxPairRGBA8=Math.max(report.under.maxPairRGBA8,w*h*9*4*2)
 const {g,c}=canvas(W,hud.y+6,1)
 const bounds=[W,hud.y,-1,-1]
 let drawn=0,peak=0
 const frames=report.hz*report.ms/1000
 for(let i=0;i<frames;i++){
  g.clearRect(0,0,c.width,c.height)
  layer.draw(g,i*1000/report.hz,1)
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
 report.masks.push({id,frames,drawn,peak,bounds,hudY:hud.y,sha256:digest})
}
function artwork(view){
 const {id,o,night,theme,q,peak,im,alarm}=view
 const {c,g}=canvas(o.W,o.H)
 const render=(t,opts={})=>{
  const f=view.draw(g,t,opts)
  return {img:bytes(c),...f}
 }
 // Separate, unadapted B06 code. The same samples, art dependencies and view size.
 const ref=night?base.ModesFX:theme==='promo'?base.PromoFX:base.FreshFX
 function source(t,pass,low){
  const state=ref.render(g,im,o,id,t,low,{interactive:!night&&!pass})
  return {state,img:bytes(c)}
 }
 const start=source(night?0:q.start,false,false).img
 const at=render(peak)
 assert(start.equals(render(0).img));assert(start.equals(render(report.ms).img))
 assert(at.img.equals(render(peak+report.ms).img))
 assert(start.equals(render(peak,{level:0}).img))
 assert(start.equals(at.img)===alarm)
 assert(source(night?0:q.start,false,true).img.equals(render(peak,{low:true}).img))
 const quiet=render(peak,{risk:true})
 assert(!quiet.changed&&quiet.amount===0)
 assert(quiet.img.equals(render(peak,{risk:true,level:0}).img))
 if(night)assert(quiet.state.danger)
 let a=render(peak,{risk:false})
 const b=render(peak,{risk:false,level:0})
 assert.deepEqual(a.state,b.state)
 if(alarm){
  assert(a.img.equals(start)&&a.state.danger&&a.amount===0&&!a.changed)
  // Also exercise the otherwise dormant night cloth on a bare window, outside the HUD.
  g.drawImage(view.plate,0,0,o.W,o.H)
  b.img=bytes(c)
  assert(view.layer.draw(g,peak,1))
  a={img:bytes(c)}
 }
 const [x,y,w,h]=view.layer.box
 let changed=0,strong=0
 for(let j=0;j<a.img.length;j+=4){
  if(a.img.readUInt32LE(j)===b.img.readUInt32LE(j))continue
  const u=((j>>2)%(2*o.W))/2,v=Math.floor((j>>2)/(2*o.W))/2
  assert(u>=x&&u<x+w&&v>=y&&v<y+h,'changed pixel outside art region')
  changed++
  if(Math.max(...[0,1,2].map(k=>Math.abs(a.img[j+k]-b.img[j+k])))>=24)strong++
 }
 assert(strong>30,id+' motion missing')
 const times=[0,q.start,q.start+90,q.start+180,q.land-40,q.land,q.land+300,q.duration]
 let last
 for(const ms of times)for(const low of [false,true]){
  const orig=source(ms,true,low),v=render(ms,{pass:true,low})
  assert.equal(JSON.stringify(v.state),JSON.stringify(orig.state))
  const below=2*o.hud.y*2*o.W*4
  assert(orig.img.subarray(below).equals(v.img.subarray(below)))
  if(low||alarm||ms>=q.start+180&&ms<=q.land+300){
   assert(!v.changed);assert(orig.img.equals(v.img))
  }
  if(ms===q.start&&!low&&!alarm)assert(v.changed)
  if(id==='dense'&&ms===q.start){
   assert.equal(v.state.clock.seconds,3)
   const [,top]=v.state.clock.badge
   assert(top>=o.work)
  }
  if(low)assert.equal(v.state.particles,0)
  if(ms===q.duration){
   if(!low)last=v.state.score
   else assert.equal(last,v.state.score)
  }
 }
 report.scenes.push({id,window:o.id,alarm,peak,changed2x:alarm?0:changed,contrast2x:alarm?0:strong,materialOnly2x:alarm?changed:undefined,
  replayFrames:times.length*2,score:last})
}
async function main(){
 for(const win of windows){
  for(const id of Object.keys(api.ShopReview.scenes)){
   const view=await open(win,id)
   if(['five','twin','night_rush','dual_turbo'].includes(id))mask(view)
   artwork(view)
  }
  console.log(win,'ok')
 }
 report.frames=report.masks.reduce((n,s)=>n+s.frames,0)
 report.replays=report.scenes.reduce((n,s)=>n+s.replayFrames,0)
 assert.equal(report.frames,10368);assert.equal(report.replays,512)
 json('checks.json',report)
 console.log('Masks',report.frames,'B06 frame comparisons',report.replays,report.under)
}
main().catch(e=>{console.error(e);process.exitCode=1})
