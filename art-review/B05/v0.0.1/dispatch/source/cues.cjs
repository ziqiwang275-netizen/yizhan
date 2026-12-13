'use strict'
// Build-time probes of isolated, staged examples. No imports from the view,
// persistence or platform. Only the resulting illustration cues enter the HTML.
const assert=require('node:assert/strict')
const {out}=require('./plates.cjs')
const core=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const {Game,getLevel,isLocked}=core
const make=(n=7,combo=0)=>{
 const g=new Game(getLevel(n),204)
 g.zones.forEach(z=>z.items.length=0)
 g.combo=combo
 return g
}
let next=100
function item(kind,zone=0,progress=.26){
 return {id:next++,kind,zone,progress,belt:0,dragging:false,graced:false,revealed:kind!=='obscured',scanningLeft:0}
}
const stock=(g,z,count,locked=false)=>{
 for(let i=0;i<count;i++)g.zones[z].items.push(item(locked&&i===count-1?'fragile':'normal',z))
}
const snapshot=g=>({score:g.score,combo:g.combo,packs:g.packs,overflow:g.overflow,helper:g.helperLeft})
function probe(){
 const result={levels:{},vip:[],clear:[],group:[],crew:[]}
 for(const n of [7,8,10,33,42]){
  const g=make(n),l=g.level
  const event=l.events[0],at=event.at*l.duration
  g.time=at
  result.levels[n]={duration:l.duration,goal:l.targetScore,at,travel:g.beltTime,rescue:l.rescueInterval}
 }
 for(const z of [0,1,2,3]){
  const g=make(7,10)
  stock(g,0,3);stock(g,1,1);stock(g,2,1,true)
  const b=item('vip');g.belt.push(b)
  const r=g.place(b.id,z)
  result.vip.push({...snapshot(g),accepted:r.accepted,placement:r.gain,bonus:g.packEvents[0]?.vipBonus||0})
  assert.equal(r.accepted,z!==2)
  const clear=make(7,3)
  stock(clear,0,2);stock(clear,1,2,true);stock(clear,3,1)
  const use=clear.useProp('clear',z)
  result.clear.push({...snapshot(clear),ok:use.ok,left:clear.propLeft('clear')})
  assert.equal(use.ok,z!==2)
 }
 for(const [n,locked]of [[3,false],[2,true],[0,false]]){
  const g=make(8,3)
  stock(g,0,n,locked)
  g.time=result.levels[8].at-.01;g.update(.011)
  result.group.push({...snapshot(g),remaining:g.zones[0].items.length})
 }
 assert.deepEqual(result.group.map(s=>s.packs),[1,0,0])
 {
  const g=make(7)
  stock(g,1,1,true);stock(g,2,1,true)
  g.time=30-.01;g.update(.01);assert(g.isUrged(1)&&!g.isUrged(2))
  g.update(1.581);assert(!isLocked(g.zones[1])&&isLocked(g.zones[2]))
  assert(g.wrap(2).ok)
  g.update(.401);assert(!isLocked(g.zones[2]))
 }
 {
  const g=make(33),heavy=item('overweight',2),scan=item('obscured',1),rush=item('urgent',3)
  rush.urgentTotal=4.552;rush.urgentLeft=2.4
  g.belt.push(heavy,scan,rush);assert(g.weigh(heavy.id).ok)
  assert(g.scan(scan.id).ok);assert(g.useProp('breath').ok)
  g.update(.801)
  assert(scan.revealed&&rush.urgentLeft===2.4&&g.scaleSlot===null)
  result.breath={...snapshot(g),left:g.propLeft('breath'),stall:core.BREATH_DURATION,flow:6}
  g.update(5.2);assert(!g.inFlow&&g.stalled)
  g.update(4);assert(!g.stalled&&rush.urgentLeft<2.4)
 }
 {
  const g=make(42),held=item('normal',4)
  held.dragging=true;g.belt.push(held)
  assert(g.useProp('helper').ok)
  assert.equal(g.helperLeft,5)
  for(const [kind,z]of [['obscured',1],['overweight',3],['return',0],['normal',0],['normal',2]]){
   const b=item(kind,z);g.belt.push(b);g.update(.01)
   assert(g.belt.includes(held)&&!g.belt.includes(b))
   result.crew.push({...snapshot(g),kind,z})
  }
  assert.equal(g.helperLeft,0)
 }
 {
  const g=make(7,3)
  g.buffs={...g.buffs,clerkInterval:1.8}
  const b=item('normal',1),skip=item('large',2)
  g.belt.push(skip,b);g.clerkTimer=1.799;g.update(.01)
  assert.equal(g.combo,3);assert(g.belt.includes(skip)&&!g.belt.includes(b))
  result.clerk=snapshot(g)
 }
 const day=Array.from({length:28},(_,i)=>core.buildDailyLevel('2026-12-'+String(i+1).padStart(2,'0'))).find(a=>a.theme.id==='night_rush')
 result.day=day.dateKey
 for(const g of [make(),new Game(day.level,day.seed,'daily')]){
  stock(g,1,1);g.time=12;g.overflow=3;g.belt.push(item('normal'))
  const n=g.zones[1].items.length;g.update(.01)
  assert(g.canRevive&&g.revive()&&g.belt.length===0&&g.overflow===0&&g.stalled)
  assert.equal(g.zones[1].items.length,n)
  g.update(6.001);assert(!g.stalled&&!g.canRevive)
 }
 result.revive=core.REVIVE_BREATH_DURATION
 return result
}
module.exports={probe}
if(require.main===module){
 const result=probe()
 out('source/cues.json',JSON.stringify(result,null,2)+'\n')
 console.log(result.vip,result.crew,result.day)
}
