'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const {local,save}=require('./render.cjs')
const report={groups:[],sceneLoads:0,seeks:0,errors:[]}
async function group(browser,i,low){
 const win=OpeningData.windows[i],[width,height]=win.split('x').map(Number)
 const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:low?'reduce':'no-preference'})
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('requestfailed',r=>report.errors.push(r.url().slice(-70)))
 await p.goto(pathToFileURL(local('index.html')).href)
 const q=p.locator('#phone')
 const state=()=>q.evaluate(n=>({...n.dataset}))
 const wait=id=>p.waitForFunction(k=>document.querySelector('#phone').dataset.ready===k,id+'_'+i)
 const select=async id=>{
  await p.tap('[data-id="'+id+'"]')
  await wait(id)
  const b=await q.boundingBox()
  assert.equal(b.width,width);assert.equal(b.height,height);assert.equal(b.y,0)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  report.sceneLoads++
 }
 await wait(56)
 assert.equal((await state()).receipt,'8160')
 assert.equal(await p.getAttribute('#low','aria-pressed'),String(low))
 for(const s of SortMotion.scenes){
  await select(s.id)
  const times=await p.evaluate(()=>{
   const a=[]
   for(const b of document.querySelectorAll('#marks button')){b.click();a.push(+document.querySelector('#phone').dataset.at)}
   return a
  })
  assert.deepEqual(times,s.marks);report.seeks+=times.length
 }
 await select(2);await p.tap('#reset')
 const v=SortMotion.prepare(2,i),b=SortMotion.frame(v,0,low).boxes[0],start=[b.pos.x,b.pos.y]
 const [left,right]=v.o.layout.cells.map(a=>SortMotion.mid(a[1]))
 const mouse=p.mouse
 const down=async a=>{await mouse.move(...a);await mouse.down()}
 const drop=async a=>{await mouse.move(...a,{steps:3});await mouse.up()}
 await down(start);await drop(right)
 assert((await state()).outcome.includes('放错'))
 await p.waitForFunction(()=>!document.querySelector('#phone').dataset.returning)
 await down(start);await drop(left)
 assert((await state()).outcome.includes('落位'))
 assert.equal((await state()).score,'0')
 // Stop browser time only for this pin-point re-grab. The real touch route
 // is exercised separately below, including pointer cancellation.
 await p.clock.install()
 await p.clock.pauseAt(new Date(Date.now()+1000))
 await p.tap('#reset')
 await down(start);await drop(right)
 await p.clock.runFor(60)
 const ret=await state();assert.equal(ret.returning,'0')
 await down([+ret.returnX,+ret.returnY])
 const caught=await state();assert.equal(caught.held,'0');assert.equal(caught.outcome,'')
 await drop(left);assert((await state()).outcome.includes('落位'))
 await p.clock.resume()
 for(const name of ['blur','resize','low']){
  await p.tap('#reset');await down(start);await mouse.move(...right)
  await p.evaluate(a=>a==='low'?document.querySelector('#low').click():dispatchEvent(new Event(a)),name)
  await mouse.up();assert.equal((await state()).held,'');assert(!(await state()).outcome.includes('落位'))
 }
 await p.tap('#low')
 await select(51);await p.tap('#reset')
 const d=SortMotion.prepare(51,i),m=SortMotion.frame(d,0,low).boxes[0]
 const session=await p.context().newCDPSession(p)
 const touch=async(type,x,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]})
 await touch('touchStart',m.pos.x,m.pos.y);await touch('touchMove',...SortMotion.mid(d.o.layout.cells[0][0]))
 assert.equal((await state()).zone,'0')
 await touch('touchCancel')
 assert((await state()).outcome.includes('取消'))
 await p.touchscreen.tap(30,d.o.inset+18)
 assert((await q.boundingBox()).width<width)
 await p.locator('#phone').evaluate(n=>n.scrollIntoView({block:'start'}))
 const r=await q.boundingBox();await p.touchscreen.tap(r.x+30*r.width/width,(d.o.inset+18)*r.height/height)
 assert.equal((await q.boundingBox()).width,width)
 for(const fps of [20,30,60]){
  await p.selectOption('#fps',String(fps));await p.tap('#reset');await p.tap('#play')
  await p.waitForFunction(()=>+document.querySelector('#phone').dataset.at>85)
  await p.touchscreen.tap(width-29,d.o.hud.y+26)
  assert.equal(await p.textContent('#play'),'继续')
 }
 if(!i&&!low){
  await select(56)
  await p.setViewportSize({width:1180,height:880})
  await p.evaluate(()=>scrollTo(0,0))
  await p.screenshot({path:local('viewer.png')})
 }
 report.groups.push({win,low,interruptions:4,regrabMs:60,fps:[20,30,60]})
 await p.close();console.log(win,low)
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{for(const i of OpeningData.windows.keys())for(const low of [false,true])await group(b,i,low)}
 finally{await b.close()}
 assert.deepEqual(report.errors,[])
 save('browser.json',JSON.stringify(report,null,2)+'\n')
 console.log(report.sceneLoads,report.seeks)
})().catch(e=>{console.error(e,report.errors);process.exitCode=1})
