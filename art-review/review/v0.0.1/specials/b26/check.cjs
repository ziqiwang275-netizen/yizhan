'use strict'
const {load,render,assert,save,createCanvas}=require('./source.cjs')
const T=Tour26,M=SortMotion,mid=M.mid
const results={tours:0,stations:0,frames:0,paused:0,regrab:0,peak:0,otherViews:0,peakParticles:0}
const canvas=createCanvas(430,932),g=canvas.getContext('2d')
function draw(v,dt=0){
 if(dt)T.advance(v,dt)
 T.paint(g,v);results.frames++
 if(results.frames%12===0)canvas.data()
 const c=v.practice
 if(!c||!c.stats||v.paused)return
 const {stats,frame:f}=c
 for(const b of f.boxes)for(const h of v.o.layout.heads){
  if(f.hand?.b===b||f.back?.b===b)assert(!SortPaint.overlaps(SortPaint.bounds(b.pos),h),'sign '+v.id)
  if(b.clock)assert(!SortPaint.overlaps(b.clock,h),'timer '+v.id)
 }
 if(stats.ticket)assert(!stats.avoid.some(r=>SortPaint.overlaps(r,stats.ticket.rect)))
 assert(stats.leads<=1)
 if(v.low)assert.equal(stats.particles,0)
 if(c.n===56){
  assert(stats.alert)
  assert(!v.art.o.actor)
  results.peakParticles=Math.max(results.peakParticles,stats.particles)
 }
}
function wait(v,ms){
 while(ms>0){const t=Math.min(40,ms);draw(v,t);ms-=t}
}
function pause(v){
 const s=v.practice.s
 T.perform(v,'pause');draw(v)
 const prev=JSON.stringify(s)
 assert(v.paused&&!v.targets.some(a=>a.id==='practiceAction'))
 draw(v,950)
 assert.equal(JSON.stringify(s),prev)
 T.perform(v,'resume');draw(v)
 results.paused++
}
function drag(v,to,held=false){
 const c=v.practice
 const p=mid(c.touch)
 if(!held)assert(c.begin(p))
 draw(v)
 const before={...c.b.pos}
 draw(v,55)
 if(!held&&!v.low)assert(c.b.pos.h<before.h)
 for(let i=1;i<=9;i++){
  c.move(p.map((a,j)=>a+(to[j]-a)*i/9));draw(v,23)
 }
 draw(v,90)
 c.end();draw(v)
}
async function test(index,low){
 let u=T.preset(),v=await load('home',index,u)
 v.low=low;draw(v)
 assert.equal(T.perform(v,'start'),'levels')
 v=await load('levels',index,u);draw(v)
 assert.equal(T.perform(v,'lv1'),'L1')
 for(const [j,{id,n}]of T.steps.entries()){
  v=await load(id,index,u);v.low=low;draw(v)
  const c=v.practice,s=c.s
  if(n===1){
   c.begin(mid(c.touch));c.cancel();draw(v,140)
   assert.equal(s.misses,0)
   drag(v,mid(v.o.layout.targets[0]))
   assert.equal(s.error,'miss')
   draw(v,66)
   const p=c.b.pos
   assert(c.begin(mid(c.touch)));draw(v)
   assert(Math.hypot(c.b.pos.x-p.x,c.b.pos.y-p.y)<.01)
   assert(!s.error&&!s.back);results.regrab++
   drag(v,mid(c.goal),true)
  }else{
   if(n===4)wait(v,v.art.r.lesson.ms)
   if(n===14){
    c.begin(mid(c.touch));c.move([0,0]);c.end();draw(v)
    assert.equal(s.phase,'scan')
    c.keyboard();draw(v,220);pause(v);wait(v,380)
   }
   if(n===56){
    drag(v,mid(v.o.layout.targets[3]))
    assert.equal(s.error,'locked');wait(v,200)
   }
   drag(v,mid(c.goal))
  }
  if(n===2){
   wait(v,530);assert.equal(s.index,1)
   drag(v,mid(c.goal))
  }
  if(n===4){
   wait(v,155);assert.equal(s.phase,'wrap')
   c.keyboard();draw(v,120);pause(v);wait(v,280)
  }
  if(n===24){wait(v,315);pause(v)}
  if(n===56){
   wait(v,low?32:300)
   assert.equal(c.stats.contact,true)
   pause(v)
   if(low)wait(v,268)
   assert.equal(c.stats.ticket?.sum,8160)
   assert.equal(c.frame.score,56790)
   const first=s.now
   if(index%2===0)wait(v,1720)
   assert(c.begin(mid(c.touch)));draw(v)
   c.move(mid(v.o.layout.targets[0]));draw(v,20)
   if(c.stats.ticket)assert(!SortPaint.overlaps(c.stats.ticket.rect,v.o.layout.targets[0]))
   c.move(mid(c.goal));draw(v,28);c.end();draw(v)
   assert.equal(c.frame.t-c.frame.packs[0].at,300+(s.now-first))
   if(index%2===0)assert(!c.stats.ticket)
   wait(v,320)
   drag(v,mid(c.goal));wait(v,550)
   assert(!c.stats.ticket&&!c.stats.contact)
   assert.equal(c.frame.score,56890);assert.equal(c.frame.packed,16)
   assert.equal(u.visits.at(-1).packs,3);results.peak++
  }else{
   wait(v,1610)
   assert.equal(c.frame.score,TrainingSamples[n].steps.at(-1).score)
  }
  assert.equal(s.phase,'done');assert.equal(u.visits.length,j+1)
  assert.equal(T.perform(v,'nextDrill'),T.steps[j+1]?.id||'slip')
  results.stations++
 }
 v=await load('slip',index,u);v.low=low;draw(v)
 assert.equal(u.visits[0].misses,1)
 assert.equal(u.visits.at(-1).misses,1)
 assert.equal(T.perform(v,'home'),'home')
 assert.equal(T.perform(v,'restartTour'),'L1')
 assert.equal(u.visits.length,0)
 results.tours++
}
;(async()=>{
 for(let i=0;i<4;i++){
  console.log('Checking',OpeningData.windows[i])
  for(const low of [false,true])await test(i,low)
  global.gc?.()
  for(const p of Routes17.pages.filter(p=>!p.n&&!['lesson','rush','rack'].includes(p.id))){
   const v=await load(p.id,i);draw(v);draw(v,280)
   for(const t of v.targets)assert(t.rect.every(Number.isFinite))
   results.otherViews++
   if(results.otherViews%5===0)global.gc?.()
  }
  global.gc?.()
 }
 console.log(results);save('checks.json',JSON.stringify(results,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1})
