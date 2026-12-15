'use strict'
// Deterministic art fixtures: decisions come from a fresh in-memory core, no save or engine.
const {Game,LEVELS,isLocked,URGENT_RATIO}=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
require('../opening/gallery.js')
const rush=require('../../../../B04/v0.0.1/pressure/source/tracks.json').rush
const samples={}
for(const n of [1,2,4,33,42,47,51,56,73,80,99]){
 const r=OpeningData.cases['L'+n],l=LEVELS[n-1],g=new Game(l,r.seed,'challenge')
 assert.equal(l.targetScore,r.goal)
 const pkg={id:801,belt:n===51?1:0,zone:n===1?1:0,kind:n===4?'fragile':n===42?'return':[33,47].includes(n)?'urgent':'normal',progress:n===51?.29:.48,graced:false,dragging:true,revealed:true,scanningLeft:0}
 if(n===47)pkg.zone=4
 g.belt.push(pkg)
 const start=pkg.progress
 g.releaseToBelt(pkg.id)
 const grace=start-pkg.progress
 g.releaseToBelt(pkg.id);assert.equal(pkg.progress,start-grace)
 if(n!==51)pkg.progress=.5
 const at=n===42?g.disposeReturn(pkg.id):g.place(pkg.id,pkg.zone)
 assert(at.accepted)
 const s=samples[n]={grace,urgent:+(g.beltTime*URGENT_RATIO).toFixed(3),gain:at.gain,packGain:at.packGain||0,wrap:Math.round(l.rescueInterval*1000)}
 assert(s.urgent>0)
 if(n===4){
  assert(isLocked(g.zones[0]));g.advanceRescue(l.rescueInterval+.001)
  assert.equal(g.packEvents.length,1);s.packGain=g.packEvents[0].gain
 }
 if(n===56){
  assert.deepEqual(rush.events.filter(a=>a.pack).map(a=>a.points),[2480,2440,3240])
  // Overlay an independently verified two-item flower column. Its rescue
  // never ships and cannot change the original B04 receipt or chain.
  const guard=new Game({...l,prefill:[{zone:3,kinds:['normal','fragile']}]},r.seed,'challenge')
  const flowers=guard.zones[3],items=guard.sortTheme.zones[3].items
  s.flowers=flowers.items.map(pkg=>12+items.findIndex(item=>item.name===pkg.itemName))
  assert(s.flowers.every(k=>k>=12&&k<16))
  guard.advanceRescue(l.rescueInterval-.001);assert(isLocked(flowers))
  guard.advanceRescue(.002);assert(!isLocked(flowers)&&!guard.packs)
  assert(rush.frames.every(a=>a.counts[3]===2))
  s.track=rush
 }
 if(n===99||n===80){
  const start=n===99?116.4:76.4,duration=n===99?14000:6000
  const stall=r.events.find(e=>e.kind==='stall')
  assert.equal(+(stall.sec-start).toFixed(1),.6)
  s.speeds=[]
  for(let ms=0;ms<=duration;ms+=10){
   g.time=start+ms/1000
   const paused=ms>=600&&ms<3600,speed=paused?0:1/g.beltTime
   if(!s.speeds.length||speed!==s.speeds.at(-1)[1])s.speeds.push([ms,speed,g.waveRate])
  }
 }
}
fs.writeFileSync(__dirname+'/fixtures.js','globalThis.B15Samples='+JSON.stringify(samples)+';\n')
console.log(Object.values(samples).map(({gain,packGain,speeds})=>[gain,packGain,speeds]))
