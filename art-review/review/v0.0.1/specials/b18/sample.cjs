'use strict'
// Sample the same isolated, no-upgrade run as the Opening gallery. No game writes.
const {Game,LEVELS}=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const assert=require('node:assert/strict')
require('../opening/gallery.js')
function samples(){
 const rows={}
 for(const n of [1,2,3,4,14,24,33,42,51]){
  const r=OpeningData.cases['L'+n],g=new Game(LEVELS[n-1],r.seed,'challenge')
  function step(ms){for(let i=0;i<ms;i+=10)g.update(.01)}
  step(r.lesson.ms)
  const p=g.belt.find(b=>b.id===r.lesson.id)
  assert.equal(r.belt.find(b=>b.id===p.id).kind,p.kind)
  const a=rows[n]={zone:p.zone,steps:[]}
  function capture(){
   a.steps.push({score:g.score,combo:g.combo,packed:g.packs})
  }
  if(n===14){assert(g.scan(p.id).ok);step(600);assert(p.revealed)}
  if(n===24){assert(g.weigh(p.id).ok);step(800);assert(!g.scaleSlot)}
  else if(n===42)assert(g.disposeReturn(p.id).accepted)
  else assert(g.place(p.id,p.zone).accepted)
  capture()
  if(n===4){assert(g.wrap(p.zone).ok);step(400);capture()}
  if(n===2){
   step(2200)
   const b=g.belt.find(b=>b.zone===0)
   assert(b);a.extra={id:b.id,zone:b.zone,lane:b.belt,p:b.progress}
   assert(g.place(b.id,b.zone).accepted);capture()
  }
  if(a.steps.at(-1).packed)assert.equal(g.zones[a.extra?.zone??p.zone].items.length,0)
 }
 return rows
}
module.exports=samples
if(require.main===module)process.stdout.write("'use strict'\nglobalThis.TrainingSamples="+JSON.stringify(samples(),null,1)+'\n')
