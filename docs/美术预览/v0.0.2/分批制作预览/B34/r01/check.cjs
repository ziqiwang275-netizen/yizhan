'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
require('./data.js');require('./motion.js')
const {state,cues}=Seal
const results={scope:'B34 R01 离线回放',cases:{},hz:[],sizes:[],sound:[],errors:[]}
for(const key in B34.cases){
 const a=B34.cases[key],report=results.cases[key]={peakParticles:0,peakScores:0,cues:cues(key).map(e=>e.t),peakParticleAt:0,peakScoreAt:0}
 for(let t=0;t<=a.duration;t++){
  const s=state(key,t),low=state(key,t,true),tutorial=state(key,t,false,true)
  assert.equal(s.score,low.score);assert.equal(low.particles.length,0)
  assert.deepEqual(s.counts,low.counts);assert.deepEqual(s.tickets,low.tickets)
  for(const b of [s,tutorial]){
   assert(b.particles.length<=36&&b.tickets.length<=2)
   const used=new Set([b.aim,b.lesson?4:-1])
   for(const p of [...b.boxes,...b.particles])assert(!used.has(p.zone))
   for(const ticket of b.tickets)for(let z=ticket.z;z<ticket.z+ticket.span;z++){
    assert(!used.has(z));used.add(z)
   }
  }
  if(s.particles.length>report.peakParticles){report.peakParticles=s.particles.length;report.peakParticleAt=t}
  if(s.tickets.length>report.peakScores){report.peakScores=s.tickets.length;report.peakScoreAt=t}
 }
 const end=state(key,a.duration)
 assert(!end.boxes.length&&!end.tickets.length&&!end.particles.length)
 report.score=end.score;report.packs=end.packs
}
assert.deepEqual([399,400,500,600].map(t=>state('rush',t).score),[48630,51110,53550,56790])
const rush=state('rush',600)
assert.equal(rush.groups.length,1)
assert(rush.tickets[0].points===8160&&rush.tickets[0].vip&&rush.tickets[0].all&&rush.tickets[0].chain===3)
assert.equal(state('rush',740).tickets[0].z,1)
assert.equal(state('rush',1180).tickets.length,0)
assert.equal(state('pair',600).score,526)
assert.equal(state('pair',600).groups[0].events[1].pack.multipliers.chain,1.5)
assert.equal(state('edge',650).groups.length,1)
assert.equal(state('edge',651).groups.length,2)
assert.equal(state('edge',851).tickets.length,2)
assert(!state('edge',650).tickets[0].all&&state('edge',650).tickets[0].vip)
assert.deepEqual(state('peak',1900).counts,[1,1,0,0,0,0])
assert.equal(state('peak',1900).packs,4)
assert.equal(state('peak',1900).boxes.length,0)
assert.equal(state('peak',3360).boxes[0].pose.seal,1)
assert.equal(state('peak',3640).boxes.length,0)
for(const hz of [20,30,60]){
 for(const key of ['plain','vip','alert','rush']){
  const before=state(key,599,false,false,hz),hit=state(key,600+Math.floor(999/hz),false,false,hz)
  assert(!before.boxes[0].pose.marked&&!before.tickets.length)
  assert(hit.boxes[0].pose.marked&&hit.boxes[0].pose.seal===1&&hit.tickets.length===1)
 }
 results.hz.push(hz)
}
async function check(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:1120,height:930}})
  p.on('pageerror',e=>results.errors.push(String(e)))
  await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
  await p.waitForFunction(()=>!document.querySelector('#play').disabled,null,{timeout:8000})
  for(const id of Object.keys(B34.geometry)){
   await p.selectOption('#size',id)
   for(const key of Object.keys(B34.cases)){
    await p.selectOption('#sample',key)
    assert.equal(await p.locator('canvas').getAttribute('width'),String(B34.geometry[id].w*2))
   }
   results.sizes.push(id)
  }
  await p.selectOption('#size','360x640');await p.selectOption('#sample','rush')
  await p.check('#lesson');await p.getByText('再抓',{exact:true}).click()
  assert((await p.innerText('#result')).includes('56790'))
  await p.locator('canvas').screenshot({path:'/private/tmp/b34-review.png'})
  await p.check('#low');assert((await p.innerText('#count')).includes('粒子 0'))
  await p.uncheck('#low');await p.selectOption('#hz','20')
  await p.click('#play');await p.waitForFunction(()=>ms>620)
  assert.equal(await p.evaluate(()=>voices.length),1)
  await p.waitForFunction(()=>!playing)
  await p.uncheck('#sound');await p.selectOption('#speed','.25');await p.click('#play')
  await p.waitForFunction(()=>playing&&ms>60)
  assert.equal(await p.evaluate(()=>voices.length),0)
  await p.click('#reset')
  for(const width of [360,390,430,1024]){
   await p.setViewportSize({width,height:800})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  const file=fs.readFileSync(path.join(__dirname,'play.mp4')).toString('base64')
  const meta=await p.evaluate(async data=>{
   const v=document.createElement('video')
   const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))
   v.src=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
   await new Promise((ok,fail)=>{v.onloadedmetadata=ok;v.onerror=fail})
   const sound=await new OfflineAudioContext(1,48000,48000).decodeAudioData(bytes.buffer)
   let last=-999999,peaks=[]
   sound.getChannelData(0).forEach((x,i)=>{if(Math.abs(x)>.20){if(i-last>7200)peaks.push(Math.round(i/48));last=i}})
   return {video:[v.videoWidth,v.videoHeight,v.duration],peaks}
  },file)
  results.sound=meta
  assert.deepEqual(meta.video,[780,1690,11])
  assert.equal(meta.peaks.length,7)
  const expected=[600,2200,3800,5400,7200,8400,9960]
  assert(meta.peaks.every((t,i)=>Math.abs(t-expected[i])<=17),JSON.stringify(meta))
  assert.deepEqual(results.errors,[])
  fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(results,null,2)+'\n')
  console.log(results.sound,results.sizes)
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e,results.errors,results.sound);process.exitCode=1})
