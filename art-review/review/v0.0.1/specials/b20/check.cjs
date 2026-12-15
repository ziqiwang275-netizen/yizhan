'use strict'
const {load,render,assert,json}=require('./source.cjs')
const report={cases:[],frames:0,interruptions:0,receipt:0}
const keys=v=>v.targets.map(t=>[t.id,t.enabled,...t.rect])
const draw=v=>{
 const c=render(v,false,1)
 const data=Buffer.from(c.data());c.width=1
 report.frames++
 return data
}
async function test(id,i,action){
 const v=await load(id,i)
 const tag=[v.win,id,action].filter(Boolean).join('/')
 if(action){
  v.ui20.cancel();draw(v)
  assert(v.targets.some(t=>t.id===action&&t.enabled),tag)
  UI17.perform(v,action)
 }
 const fx=v.ui20
 assert(fx.active,tag)
 const first=draw(v),hit=keys(v),saved=JSON.stringify(v.u)
 for(const t of [16,64,120,160,205,220]){
  v.clock=t;draw(v)
  assert.deepEqual(keys(v),hit,tag+' unstable controls')
 }
 assert(!fx.active,tag)
 const end=draw(v)
 assert(!end.equals(first),tag+' no motion')
 assert.equal(JSON.stringify(v.u),saved,tag+' data')
 v.clock=20;v.low=true
 assert(!fx.active,tag+' reduced motion')
 const low=draw(v)
 assert.deepEqual(keys(v),hit,tag)
 // Some base scenes have their own reduced-motion pose, so compare with that pose.
 v.low=false;fx.cancel()
 assert(draw(v).equals(end),tag+' residual transform')
 v.low=true
 assert(draw(v).equals(low),tag+' low drift')
 report.cases.push({tag,track:fx.constructor.name,targets:hit.length})
 if(action==='pause'||action==='stats'||id==='breath'){
  v.low=false;fx.start('panel');draw(v)
  const key=id==='breath'?'cancel':action==='pause'?'resume':'closeStats'
  assert(v.targets.some(t=>t.id===key),tag)
  UI17.perform(v,key)
  assert.equal(fx.name,'return')
  draw(v)
  assert(!v.paused&&!v.expanded&&!v.trial?.modal,tag)
  assert(!v.targets.some(t=>t.id===key),tag)
  report.interruptions++
 }
}
;(async()=>{
 for(let i=0;i<4;i++){
  for(const id of ['home','levels','tasks','win','book','detail','revive','breath'])await test(id,i)
  for(const [id,key]of [['home','daily'],['win','stats'],['L1','pause']])await test(id,i,key)
  const v=await load('tasks',i);draw(v)
  const cash=v.u.cash
  UI17.perform(v,'claim0');draw(v)
  assert(v.targets.every(t=>!t.enabled))
  UI17.perform(v,'claim0');UI17.advance(v,320);draw(v)
  assert.equal(v.ui20.name,'notice')
  assert.equal(v.u.cash,cash+Routes17.M.D.tasks[0].rewardCash)
  assert(!v.targets.some(t=>t.id==='claim0'))
  report.receipt++
  global.gc?.()
 }
 json('check',report)
 console.log(report.cases.length,report.frames,report.interruptions,report.receipt)
})().catch(e=>{console.error(e);process.exitCode=1})
