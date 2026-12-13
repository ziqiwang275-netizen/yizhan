'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const fixtures=[['five',2,4],['twin',2,5],['open',3,2],['arrival',3,1]]
const {windows}=require('../b12/phase2/build.cjs')
const errors=[],rows=[]
async function test(browser,win,low){
 const [width,height]=win.split('x').map(Number)
 const p=await browser.newPage({offline:true,isMobile:true,hasTouch:true,viewport:{width,height},
   deviceScaleFactor:1,reducedMotion:low?'reduce':'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('external request')})
 const session=await p.context().newCDPSession(p)
 const clock=new Date('2026-12-13T04:00:00Z')
 await p.clock.install({time:clock})
 await p.clock.pauseAt(new Date(clock.getTime()+5000))
 const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 const state=()=>p.locator('#stage').evaluate(el=>({...el.dataset}))
 const center=async()=>{
  const r=await p.locator('#parcel').boundingBox()
  assert(r,'parcel target missing '+win)
  return {x:r.x+r.width/2,y:r.y+r.height/2,id:1}
 }
 try{
  for(const [id,n,target] of fixtures){
   const {layouts,local}=require('../b12/phase'+n+'/build.cjs')
   const layout=layouts[id].find(o=>o.id===win)
   const cell=i=>{
    const [x,y,w,h]=layout.layout.cells[i][1]
    return {x:x+w/2,y:y+h/2,id:1}
   }
   await p.goto(pathToFileURL(local('index.html')).href+'#'+id)
   await p.waitForSelector('#stage[data-id="'+id+'"][data-ready="1"]',{state:'attached',timeout:6000})
   await p.clock.runFor(32)
   const a=await state()
   assert.equal(a.low,String(+low))
   assert.equal(a.win,win)
   await send('Start',await center())
   await p.clock.runFor(200)
   await send('Move',cell(0));await send('End')
   await p.clock.runFor(64)
   const back=await state()
   assert.equal(back.step,'wrong',JSON.stringify(back))
   assert.equal(back.score,a.score)
   const catchAt=await center()
   await send('Start',catchAt)
   const held=await state()
   assert.equal(held.step,'drag',JSON.stringify(held))
   assert.equal(held.level,'0.000')
   await p.clock.runFor(112)
   await send('Move',cell(target));await send('End')
   await p.clock.runFor(120)
   const landed=await state()
   assert(['pack','land'].includes(landed.step),JSON.stringify(landed))
   const expected=require('./handoff.json').rows.find(r=>r.win===win&&r.low===low&&r.id===id&&r.wrong)
   assert.equal(+landed.score,expected.score)
   await p.clock.runFor(180)
   assert.equal((await state()).score,landed.score)
   rows.push({win,low,id,at:64,catchAt,score:+landed.score,step:landed.step})
  }
 }finally{await p.close()}
 console.log(win,low?'low':'normal',rows.length)
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const win of windows)for(const low of [false,true])await test(browser,win,low)
  assert.deepEqual(errors,[]);assert.equal(rows.length,32)
  fs.writeFileSync(path.join(__dirname,'browser.json'),JSON.stringify({offline:true,errors,rows},null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
