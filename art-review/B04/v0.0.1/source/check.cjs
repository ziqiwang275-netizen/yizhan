'use strict'
const {fx,layouts,im,load,createCanvas,out}=require('./render.cjs')
const assert=require('node:assert/strict')
const report={sampled:0,groups:0,reduced:0,maxParticles:0,maxTickets:0,refills:0}
async function run(){
 await load()
 for(const o of layouts){
  const c=createCanvas(o.W,o.H),g=c.getContext('2d')
  const paint=(id,t,low=false)=>{
   const m=fx.snapshot(o,id,t,low),r=fx.render(g,im,m,t,low)
   assert(r.particles<=36&&r.tickets<=2)
   report.sampled++
   report.maxParticles=Math.max(report.maxParticles,r.particles)
   report.maxTickets=Math.max(report.maxTickets,r.tickets)
   if(low){report.reduced++;assert.equal(r.particles+r.stamps,0)}
   return r
  }
  // Compare pixels of the slot where the new box lands with an identical
  // state drawn without a retiring pack. The new box must be unobscured.
  for(const low of [false,true]){
   for(const t of [1500,1530,1560,1595,1660]){
    const m=fx.snapshot(o,'refill',t,low)
    const [x,y,w,h]=o.layout.cells[0][0].map(Math.floor)
    const crop=()=>{
     fx.render(g,im,m,t,low)
     return Buffer.from(g.getImageData(x,y,w,h).data)
    }
    const before=crop()
    m.events=m.events.filter(e=>e.kind!=='pack')
    assert(crop().equals(before),'old seal overlaps refill '+o.id)
    report.refills++
   }
   for(const t of [839,840,910,940,1030,1040,1100,1140,1170,1290,1350,1459,1460,1461,1540,1610,1660]){
    const r=paint('many',t,low)
    assert(r.main<=1&&r.tickets<=1)
    if(t===1140){assert.equal(r.tickets,1);assert.equal(r.stamps,low?0:1);assert.equal(r.points,2465)}
    if(t>=1460)assert.equal(r.tickets,0,'group score reappeared')
    report.groups++
   }
   for(const t of [360,425,510,1030,1199,1200,1270,1341,1440,1499,1500,1520,1540,1640,1820,2180,2250,2460,3410,3720]){
    const r=paint('dispatch',t,low)
    if(t===1200)assert.deepEqual(r.counts,[0,1,2])
    if(t===1341)assert.equal(r.main,low?0:1)
    if(t===1500){assert.equal(r.points,1729);assert.equal(r.stamps,low?0:1)}
    if(t===1820)assert.equal(r.main+r.particles+r.tickets,0)
   }
   for(const id of ['wrong','cancel','lock','teach']){
    for(const t of [1129,1131,1270,1400,2210]){
     const r=paint(id,t,low)
     assert.equal(r.tickets+r.main+r.particles,0)
     assert.equal(r.points,1560)
     assert.deepEqual(r.counts,[2,1,2])
    }
   }
  }
  // Hit testing stays in touch coordinates, even if the lifted drawing is offset.
  const m=fx.controls(o,'manual')
  const pos=fx.belt(m,m.boxes[2],0)
  fx.grab(m,2,0,pos.x,pos.y)
  for(const [i,[x,y,w,h]] of o.layout.targets.entries()){
   for(const [px,py] of [[x+1,y+1],[x+w-1,y+h-1]]){
    fx.move(m,181,px,py)
    assert.equal(m.drag.target,i)
    const pose=fx.held(m,181)
    assert(pose.x-pose.w*.53>=0&&pose.x+pose.w*.53<=o.W)
    assert(Math.abs(pose.angle)<=Math.PI/45)
    assert.equal(Math.abs(fx.held(m,261).angle),0)
   }
  }
  // Explicit concurrency budget: three results in different columns; no more
  // than two score labels. All gains remain in the score, none is queued.
  const n=fx.controls(o,'manual')
  n.counts=[0,0,0]
  for(const zone of [0,1,2])fx.accept(n,zone,10*zone,fx.resolve(n,zone,.22,10*zone))
  const burst=fx.render(g,im,n,115,false)
  assert.equal(burst.tickets,2);assert.equal(burst.particles,6)
  assert.equal(n.score,1560+19+25+25)
  assert.equal(fx.render(g,im,n,515,false).tickets,0)
  report.maxTickets=Math.max(report.maxTickets,burst.tickets)
 }
 console.log(report)
 out('source/checks.json',JSON.stringify(report,null,2)+'\n')
}
run().catch(e=>{console.error(e);process.exitCode=1})
