'use strict'
const {load,render,save,assert}=require('./source.cjs')
const report={runs:0,frames:0,grabs:0,clips:0,scores:[],peakParticles:0,peakLeads:0,clockChecks:0}
const {mid}=SortMotion,missing=new Set()
async function run(id,i,low){
 const v=await load(id,i),c=v.practice,s=c.s,{W,H}=v.o
 v.low=low
 v.trace=(_,t)=>{for(const ch of t)if(!B17Face.chars.includes(ch))missing.add(ch)}
 function frame(dt=0){
  UI17.advance(v,dt);render(v,false,1).width=1;report.frames++
  const a=c.stats
  if(!a)return
  report.peakParticles=Math.max(report.peakParticles,a.particles)
  report.peakLeads=Math.max(report.peakLeads,a.leads)
  assert(a.leads<=1&&a.particles<=36)
  if(low)assert.equal(a.particles,0)
  for(const clock of a.clocks){
   assert(!a.faces.concat(v.o.layout.heads).some(r=>SortPaint.overlaps(clock,r)),id+' timer')
   report.clockChecks++
  }
  for(const {id:key,rect:[x,y,w,h]}of v.targets){
   assert(w>=44&&h>=44&&x>=0&&y>=0&&x+w<=W+.01&&y+h<=H+.01,id+' '+key+' '+[x,y,w,h])
  }
 }
 frame()
 if(id==='L4'){frame(720);frame(1330);assert.equal(s.phase,'intro');frame(1630);assert.equal(s.phase,'drag')}
 if(id==='L14'){
  assert.equal(s.phase,'scan');c.keyboard();frame(599);assert.equal(s.phase,'scanning')
  assert.equal(c.touch,null);frame(1);assert.equal(s.phase,'drag')
 }
 for(let j=0;j<(id==='L2'?2:id==='L56'?3:1);j++){
  assert(c.begin(mid(c.touch)))
  for(const p of [[0,0],[W,0],[W,H],[0,H],[0,v.o.sy],[W,v.o.sy]]){
   c.move(p);frame(150)
   const [x,y,w,h]=SortPaint.bounds(c.b.pos)
   assert(x>=0&&y>=0&&x+w<=W&&y+h<=H)
   assert(!v.o.layout.heads.some(r=>SortPaint.overlaps([x,y,w,h],r)),id+' sign')
   report.clips++
  }
  c.cancel();frame(60)
  assert(s.back);assert.equal(s.error,'cancel')
  const {x,y}=c.b.pos
  assert(c.begin([x,y]));frame()
  assert(!s.back&&!s.error)
  assert(Math.hypot(c.b.pos.x-x,c.b.pos.y-y)<.1,'jump '+id)
  report.grabs++
  c.move(mid(c.goal));frame(165)
  c.end();frame()
  if(id==='L24'){frame(799);assert.equal(s.phase,'weighing');frame(1)}
  if(id==='L56'){
   if(!j){
    frame(100);frame(100);frame(60);frame(40)
    assert.equal(c.stats.ticket.sum,8160);assert.equal(c.frame.packed,16)
    frame(550);assert.equal(c.stats.ticket,null)
   }else frame(900)
  }else{
   if(s.phase==='flight'){frame(144);assert.equal(s.phase,'flight');frame(1)}
   if(id==='L4'){
    assert.equal(s.phase,'wrap');assert.equal(c.frame.packed,0)
    c.keyboard();frame(399);assert.equal(s.phase,'wrapping');frame(1)
   }
   frame(60);frame(240);frame(405)
  }
 }
 assert.equal(s.phase,'done')
 assert.deepEqual(v.targets.map(t=>t.id),['repeat','nextDrill','pause'])
 report.scores.push([id,i,low,c.frame.score,c.frame.packed])
 report.runs++;global.gc?.()
}
;(async()=>{
 for(let i=0;i<4;i++)for(const id of Training18.ids){
  for(const low of [false,true])await run(id,i,low)
  assert.deepEqual(report.scores.at(-1).slice(3),report.scores.at(-2).slice(3))
 }
 console.log({...report,scores:report.scores.slice(0,2),missing:[...missing]})
 assert.equal(missing.size,0)
 save('../b18/checks.json',JSON.stringify(report,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1})
