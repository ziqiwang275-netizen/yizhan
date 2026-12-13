'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {code,data,layouts,local}=require('./build.cjs')
const api={};vm.runInNewContext(code,api)
const {Station}=api,load=u=>loadImage(u.startsWith('data:')?u:local(u))
function timings(){
 const gate=Station.focus()
 assert(!gate.active(0));assert.equal(gate.sample(0),1)
 gate.press(0);gate.release(22,160)
 assert.equal(gate.sample(180),0)
 assert.equal(gate.sample(182),0)
 const recovering=gate.sample(490)
 assert(recovering>0&&recovering<1)
 gate.press(490)
 assert.equal(gate.sample(490),recovering)
 assert.equal(gate.sample(670),0)
 gate.release(1000,620)
 assert.equal(gate.sample(1620),0)
 assert.equal(gate.sample(2380),1)
 for(let t=0;t<=4800;t+=5){
  const {amount}=Station.frame('dispatch',t)
  assert(amount>=0&&amount<=1)
  if(t>=540&&t<=4030)assert.equal(amount,0)
  if(t<=360||t>=4790)assert.equal(amount,1)
 }
}
const rows=[]
async function check(o){
 const phone=createCanvas(o.W*2,o.H*2),g=phone.getContext('2d')
 g.scale(2,2)
 const bytes=()=>Buffer.from(phone.data())
 const row={win:o.id,loops:[],dispatch:[]}
 for(const [scene,peak] of [['home',1500],['play',3600]]){
  const page=await Station.open(data,o.id,scene,load)
  function shot(t,low,opts){page.draw(g,t,low,opts);return bytes()}
  const atRest=shot(0,false),on=shot(peak,false),off=shot(peak,false,{amount:0})
  assert(!on.equals(off))
  assert(atRest.equals(shot(10800,false)))
  assert(on.equals(shot(peak+10800,false)))
  assert(atRest.equals(shot(peak,true)))
  assert(off.equals(shot(peak,false,{alarm:true})))
  if(scene==='home'){
   for(const ms of [6040,6640,7300,7850,8180]){
    assert(shot(ms,false).equals(shot(ms,false,{amount:0})))
   }
  }
  row.loops.push(scene)
 }
 const clip=await Station.open(data,o.id,'dispatch',load)
 for(const t of [0,360,460,540,890,1200,1500,2180,3410,3710,4030,4800]){
  const normal=clip.draw(g,t,false),img=bytes()
  const calm=clip.draw(g,t,false,{amount:0}),base=bytes()
  assert.deepEqual(normal.stats,calm.stats)
  const start=o.hud.y*2*o.W*2*4
  assert(img.subarray(start).equals(base.subarray(start)))
  if(t===360)assert(!img.equals(base))
  if(t>=540&&t<=4030)assert(img.equals(base))
  const low=clip.draw(g,t,true)
  assert.equal(low.stats.particles,0);assert.equal(low.air.amount,0)
  assert.equal(normal.stats.points,low.stats.points)
  assert.deepEqual(normal.stats.counts,low.stats.counts)
  row.dispatch.push({t,points:normal.stats.points,stamps:normal.stats.stamps,amount:+normal.air.amount.toFixed(3)})
 }
 rows.push(row)
}
async function main(){
 timings()
 for(const o of layouts)await check(o)
 fs.writeFileSync(local('checks.json'),JSON.stringify({period:Station.period,drop:Station.drop,restore:Station.restore,
  alarm:'isolated suppression input only',rows},null,2)+'\n')
 console.log('Gate, interruption, loops, static mode, isolated alarm flag, handoff and HUD passed:',rows.length,'windows')
}
main().catch(e=>{console.error(e);process.exitCode=1})
