'use strict'
// All checks run on local review fixtures. No Cocos scene or platform is loaded.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const assert=require('node:assert/strict')
const {pathTo,b06,file,layouts,groups,actions}=require('./layout.cjs')
const {load,draw,promo,modes,scale}=require('./render.cjs')
const {Game,getLevel,buildDailyLevel,PROP_LIMIT,REVIVE_BREATH_DURATION,DAILY_WAVE_SECONDS}=
 require(path.join(b06,'../../B04/v0.0.1/pressure/source/core.cjs'))
const emitted=require('../layouts.json')
const round=n=>Math.round(n*100)/100
const write=(f,a)=>fs.writeFileSync(pathTo(f),JSON.stringify(a,null,2)+'\n')
function fixture(d){
 const daily=d.mode==='daily',bundle=daily?buildDailyLevel(d.dateKey):null
 const lv=daily?bundle.level:getLevel(d.level)
 if(daily){
  assert.equal(bundle.seed,d.seed)
  assert.equal(bundle.seedTag,d.seedTag)
  assert.equal(bundle.theme.id,d.sampleId)
  assert.equal(d.wave,1+Math.floor(d.seconds/DAILY_WAVE_SECONDS))
 }else{
  assert.equal(d.goal,lv.targetScore)
  assert.equal(d.passLine,Math.ceil(lv.targetScore*.6))
 }
 const g=new Game(lv,d.seed??204,d.mode)
 Object.assign(g,{score:d.score,packs:d.packed,time:daily?d.seconds:lv.duration-d.seconds,overflow:d.overflow,combo:d.combo})
 let uid=200
 const parcel=(zone,kind='normal')=>({id:++uid,kind,zone,belt:0,progress:.41,dragging:false,graced:false,revealed:kind!=='obscured',scanningLeft:0})
 for(const [i,z]of g.zones.entries())z.items=Array.from({length:d.counts[i]},()=>parcel(i))
 g.belt=[parcel(1),parcel(3),parcel(2,daily?'obscured':'normal'),parcel(0),parcel(daily?2:1)]
 assert.equal(g.overflowLimit,d.limit)
 assert.equal(g.slotsPerZone,d.rows)
 assert.equal(g.zones.length,d.cols)
 return g
}
function verifyRules(){
 const result=[]
 for(const [start,finish]of [['burst','saved'],['dailyBurst','dailySaved']]){
  const d=emitted[start][0],n=emitted[finish][0],g=fixture(d)
  const stored=structuredClone(g.zones.map(z=>z.items))
  g.update(0)
  assert(g.settlement?.failed&&g.canRevive)
  assert.equal(g.belt.length,5)
  if(d.mode==='challenge')assert.equal(g.settlement.shortfall,d.shortfall)
  assert(g.revive())
  assert.equal(g.phase,'playing')
  assert(!g.canRevive&&g.revived)
  assert.equal(g.stallLeft,REVIVE_BREATH_DURATION)
  assert.deepEqual([g.belt.length,g.overflow,g.stallLeft],[0,n.overflow,n.stallLeft])
  assert.deepEqual([g.score,g.packs,g.combo],[n.score,n.packed,n.combo])
  assert.deepEqual(g.zones.map(z=>z.items),stored)
  assert.deepEqual(g.zones.map(z=>z.items.length),n.counts)
  result.push({start,finish,score:g.score,remaining:n.stallLeft,counts:n.counts,shortfall:d.shortfall})
 }
 const a=fixture(emitted.emptyShelf[0])
 for(const z of a.zones)assert.equal(a.useProp('clear',z.index).reason,'nothing_to_clear')
 assert.equal(a.propLeft('clear'),1)
 const b=fixture(emitted.limit[0])
 for(let i=0;i<PROP_LIMIT.breath;i++)assert(b.useProp('breath').ok)
 assert.equal(b.useProp('breath').reason,'limit')
 assert.equal(b.propLeft('breath'),0)
 return result
}
// Compare decoded output against a rendering of the same empty cells, then
// compare the entire cell rectangles before WebP quantisation for burst pairs.
function mae(a,b,d,rect){
 const [x,y,w,h]=rect,W=d.W*scale
 const left=Math.ceil(x*scale),right=Math.floor((x+w)*scale)
 const top=Math.ceil(y*scale),bottom=Math.floor((y+h)*scale)
 assert(left>=0&&top>=0&&right<=W&&bottom<=d.H*scale&&right>left&&bottom>top)
 let sum=0
 for(let row=top;row<bottom;row++){
  for(let k=4*(row*W+left),end=4*(row*W+right);k<end;k+=4){
   sum+=Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])
  }
 }
 return sum/((right-left)*(bottom-top)*3)
}
function centerBox(q){return [q.x-q.w*.28,q.y-q.h*.28,q.w*.56,q.h*.56]}
function inside([x,y,w,h],d){
 return x>=0&&y>=0&&w>0&&h>0&&x+w<=d.W&&y+h<=d.H-d.bottom
}
function compareShelf(key,i,raw,empty,summary){
 const d=emitted[key][i],o=groups[key][i],fx=d.mode==='challenge'?promo.fx:modes.fx
 const counts=[]
 for(const [z,col]of d.cells.entries()){
  let count=0
  const [a,b,w,h]=d.targets[z]
  assert(inside(d.targets[z],d))
  for(const [j]of col.entries()){
   const q=fx.place(o,z,j)
   assert(q.x>=a&&q.x<a+w&&q.y>b&&q.y<b+h)
   const delta=mae(raw,empty,d,centerBox(q))
   if(delta>16){count++;summary.occupiedMin=Math.min(delta,summary.occupiedMin)}
   else summary.blankMax=Math.max(delta,summary.blankMax)
   assert.equal(delta>16,j<d.counts[z],key+' '+d.id+' '+z+'/'+j+' delta '+delta)
   summary.cells++
  }
  counts.push(count)
 }
 assert.deepEqual(counts,d.counts)
}
function checkTransfer(start,finish,i){
 const a=emitted[start][i],b=emitted[finish][i]
 const alarm=draw(start,i),saved=draw(finish,i),empty=draw(start,i,true)
 const prev=Buffer.from(alarm.c.data()),next=Buffer.from(saved.c.data()),bare=Buffer.from(empty.c.data())
 assert.equal(alarm.packages,5)
 assert.equal(saved.packages,0)
 assert(b.stopRect&&inside(b.stopRect,b))
 const [x,y,w,h]=b.stopRect
 assert(y>b.hud.y+b.hud.h&&y+h<b.sy&&Math.abs(x+w/2-b.W/2)<.01)
 for(const field of ['score','combo','packed','seconds','goal','counts','mode','theme','dock','level','cells','limit','wave'])assert.deepEqual(a[field],b[field])
 for(const col of a.cells)for(const rect of col)assert.equal(mae(prev,next,a,rect),0)
 for(const rect of a.heads)assert.equal(mae(prev,next,a,rect),0)
 const lane=groups[start][i].lanes[0]
 // Full width from above the queue down to the foot line, staying above
 // the emergency / stopped markers on the side of the track.
 const band=[0,lane.cy-lane.boxW*.50,a.W,lane.boxW*.94]
 assert.equal(mae(bare,next,a,band),0)
 let minDelta=255
 for(let n=-2;n<=2;n++){
  const box=centerBox({x:(.5+n*.169)*a.W,y:lane.cy,w:lane.boxW,h:lane.boxW*.891})
  minDelta=Math.min(minDelta,mae(prev,next,a,box))
 }
 assert(minDelta>15)
 return {start,finish,id:a.id,headersAndCellsMatch:true,clearLaneMatchesEmpty:true,minParcelDelta:round(minDelta)}
}
// Run each receipt separately from the original sample, using the real
// local item types in the control fixture. Check rendered differences too.
function verifyReceipt(key,i,src,base,empty){
 const before=emitted.challenge[i],after=emitted[key][i]
 const [prop,zone]=actions[key],g=fixture(before)
 const use=g.useProp(prop,zone)
 assert(use.ok)
 const cleared=prop==='clear'
 assert.deepEqual(after.receipt,{prop,zone:zone??null,gain:g.score-before.score,count:cleared?before.counts[zone]:0})
 assert.deepEqual(after.counts,g.zones.map(z=>z.items.length))
 assert.deepEqual([after.score,after.combo,after.packed],[g.score,g.combo,g.packs])
 assert.deepEqual([after.hud.score,after.hud.combo,after.hud.packed],[g.score,g.combo,g.packs])
 assert.equal(after.packed,before.packed+Number(cleared))
 assert.equal(after.shortfall,after.passLine-after.score)
 if(cleared){
  assert.equal(g.packEvents.length,1)
  assert.equal(g.packEvents[0].zone,zone)
  assert.equal(g.packEvents[0].count,before.counts[zone])
  assert.equal(g.packEvents[0].gain,after.receipt.gain)
  assert(after.counts[zone]===0&&after.receipt.gain>0)
 }
 for(const field of ['mode','level','goal','seconds','overflow','targets','labels','pause'])assert.deepEqual(before[field],after[field])
 const {W,hud,sy,s}=after
 // The queue stays still behind the success receipt.
 assert.equal(mae(src,base,after,[0,hud.y+hud.h,W,sy-hud.y-hud.h]),0)
 const scoreArea=[0,hud.y,W*.24,hud.h]
 if(cleared)assert(mae(src,base,after,scoreArea)>1)
 else assert.equal(mae(src,base,after,[0,hud.y,W,hud.h]),0)
 for(const [z,col]of after.cells.entries()){
  assert.equal(mae(src,base,after,after.heads[z]),0)
  for(const cell of col)assert.equal(mae(src,z===zone?empty:base,after,cell),0)
 }
 for(const item of after.dock){
  assert.equal(item.amount,g.propLeft(item.id))
  assert.equal(item.state,item.amount?'normal':'empty')
  if(item.id!==prop){assert.equal(mae(src,base,after,item.rect),0);continue}
  const [x,y,w,h]=item.rect,r=Math.min(24*s,h*.38)
  const cx=x+w-r*.53,cy=y+r*.37
  assert(mae(src,base,after,[cx-r*.3,cy-r*.27,r*.6,r*.54])>2)
  if(!cleared)assert.equal(mae(src,base,after,[x,y+h*.42,w,h*.58]),0)
 }
 return {key,id:after.id,amounts:after.dock.map(it=>it.amount),score:g.score,packed:g.packs,counts:after.counts,...after.receipt}
}
async function main(){
 assert.deepEqual(emitted,JSON.parse(JSON.stringify(layouts,(_,v)=>typeof v==='number'?+v.toFixed(6):v)))
 assert.equal(Object.keys(emitted).length,16)
 const audit={scale,quality:96,files:0,bytes:0,cells:0,blankMax:0,occupiedMin:255,sourceMAEMax:0,core:verifyRules(),transfers:[],receipts:[],images:[]}
 await load()
 for(let i=0;i<4;i++){
  const empty=Buffer.from(draw('emptyShelf',i).c.data())
  const base=Buffer.from(draw('challenge',i).c.data())
  for(const [key,set]of Object.entries(emitted)){
   assert.equal(set.length,4)
   const d=set[i],o=groups[key][i]
   assert(inside(d.pause,d)&&d.pause[2]>=48&&d.pause[3]>=48)
   assert(d.pause[1]>=d.inset+43)
   assert.equal(d.dock.length,d.mode==='relax'?0:3)
   if(d.mode!=='relax')for(const item of d.dock){
    const spent=actions[key]?.[0]===item.id
    assert.equal(item.amount,key==='limit'&&item.id==='breath'?0:PROP_LIMIT[item.id]-Number(spent))
    assert(inside(item.rect,d))
   }
   if(key==='challenge')assert(d.counts.includes(0)&&d.counts.filter(Boolean).length>=2)
   const rel=file(key,d),data=fs.readFileSync(pathTo(rel)),meta=await sharp(data).metadata()
   assert.deepEqual([meta.width,meta.height,meta.format,meta.hasAlpha],[d.W*scale,d.H*scale,'webp',false])
   const raw=await sharp(data).ensureAlpha().raw().toBuffer()
   const src=Buffer.from(draw(key,i).c.data())
   const error=mae(raw,src,d,[0,0,d.W,d.H])
   assert(error<5,key+' '+d.id+' encode error '+error)
   audit.sourceMAEMax=Math.max(audit.sourceMAEMax,error)
   let stockless=empty
   if(d.mode!=='challenge'){
    const c=modes.createCanvas(meta.width,meta.height)
    c.getContext('2d').drawImage(modes.im[o.plate],0,0,meta.width,meta.height)
    stockless=Buffer.from(c.data())
   }
   compareShelf(key,i,raw,stockless,audit)
   if(actions[key])audit.receipts.push(verifyReceipt(key,i,src,base,empty))
   if(key==='limit'){
    assert.equal(mae(src,base,d,[0,0,d.W,d.tray-2]),0)
    assert(mae(src,base,d,d.dock[0].rect)>10)
    for(const other of d.dock.slice(1))assert.equal(mae(src,base,d,other.rect),0)
   }
   audit.files++;audit.bytes+=data.length
   audit.images.push({rel,width:meta.width,height:meta.height,bytes:data.length,mae:round(error)})
  }
  for(const [a,b]of [['burst','saved'],['dailyBurst','dailySaved']])audit.transfers.push(checkTransfer(a,b,i))
 }
 for(const k of ['occupiedMin','blankMax','sourceMAEMax'])audit[k]=round(audit[k])
 assert.equal(audit.files,64)
 assert.equal(audit.receipts.length,20)
 assert.equal(fs.readdirSync(pathTo('plates')).filter(n=>n.endsWith('.webp')).length,audit.files)
 write('checks.json',audit)
 const {images,transfers,receipts,...summary}=audit
 console.log(summary,transfers.length,'burst / revive pairs',receipts.length,'receipts')
}
main().catch(e=>{console.error(e);process.exitCode=1})
