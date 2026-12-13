'use strict'
// Reuse all of B04's original pixel assertions. Intercept its report in memory.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {createHash}=require('node:crypto')
const {script,original}=require('./bundle.cjs')
const {old,fx,sample,assets}=require('./proof.cjs')
const digest=buf=>createHash('sha256').update(buf).digest('hex')
async function baseline(){
 const source=fs.readFileSync(path.join(original,'check.cjs'),'utf8')
 const origin=require(path.join(original,'proof.cjs'))
 let report
 const write=(name,bytes)=>{assert.equal(name,'checks.json');report=JSON.parse(bytes)}
 function read(name){
  if(name==='./pack.js')return fx
  if(name==='./proof.cjs')return {...origin,write}
  assert(['node:path','node:fs','node:assert/strict','@napi-rs/canvas'].includes(name))
  return require(name)
 }
 assert(source.includes('main().catch('))
 await vm.runInNewContext(source.slice(0,source.lastIndexOf('main().catch('))+'main()',{
  __dirname:original,require:read,console:{log(){}}
 })
 assert.equal(report.contactTests,12);assert.equal(report.samples,1212)
 return report
}
function inspect(api,s,t,options={}){
 const {x,y,w,h}=s.crop
 const zoom=2
 const canvas=createCanvas(Math.ceil(w*zoom),Math.ceil(h*zoom)),g=canvas.getContext('2d')
 g.scale(zoom,zoom);g.translate(-x,-y)
 const calls=[],draw=g.drawImage.bind(g)
 g.drawImage=(pic,...args)=>{
  const key=Object.keys(assets).find(k=>assets[k]===pic)
  const {a,b,c,d,e,f}=g.getTransform()
  calls.push({key,args:[a,b,c,d,e,f,...args]})
  draw(pic,...args)
 }
 const count=api.draw(g,assets,{...s.opt,...options,ms:t})
 const hash=digest(canvas.data())
 const n=id=>calls.filter(c=>c.key==='seal_'+id).length
 assert(n('ink')<=1&&n('handle')<=1)
 assert.equal(n('handle'),n('block'))
 return {count,hash,ink:n('ink'),handle:n('handle')}
}
async function main(){
 const base=await baseline()
 const timeline=[]
 for(const low of [false,true])for(const lead of [true,false]){
  const ms=low?32:300
  assert.equal(fx.pose(ms-1,low,lead).strike,false)
  assert.equal(fx.pose(ms,low,lead).strike,true)
  for(let t=0;t<=620;t++){
   const q=fx.pose(t,low,lead)
   for(const value of Object.values(q))if(typeof value==='number')assert(Number.isFinite(value))
   assert(q.height>=.9&&q.height<=1.04)
   if(low||!lead)assert(!q.stamp)
   if(!low&&t>=300&&t<=340)assert.equal(q.lift,0)
  }
  timeline.push({low,lead,impact:ms,handle:!low&&lead})
 }
 const layouts=[]
 for(let i=0;i<4;i++)for(const level of [1,2,56]){
  const s=sample(i,level,0,level===1?1:0)
  const times=[218,250,274,292,300,357,409]
  const matches=times.map(t=>inspect(fx,s,t,{chain:3}))
  for(let j=times.length-1;j>=0;j--){
   const t=times[j],v=matches[j]
   assert.deepEqual(inspect(fx,s,t,{chain:3}),v)
   assert.notEqual(inspect(old,s,t,{chain:3}).hash,v.hash)
  }
  const particleTest=[[{},8],[{chain:2},8],[{chain:4},14],[{strong:true,budget:6},6],[{budget:0},0],[{lead:false},0],[{reduced:true},0]]
  for(const [opts,budget] of particleTest){
   const r=inspect(fx,s,opts.reduced?32:300,opts)
   assert.equal(r.count,budget);assert.equal(r.ink,1)
   assert.equal(r.handle,Number(!opts.reduced&&opts.lead!==false))
  }
  layouts.push({window:s.cfg.id,level,distinctFromB04:times.length,repeatable:times.length,particleTests:particleTest.length})
 }
 const report={version:'v0.0.1',sha256:digest(script),baseline:base,events:fx.events,timeline,layouts}
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log({baseline:base.samples,contactTests:base.contactTests,layouts:layouts.length,repeatableFrames:layouts.length*7,particleTests:layouts.length*7})
}
main().catch(e=>{console.error(e);process.exitCode=1})
