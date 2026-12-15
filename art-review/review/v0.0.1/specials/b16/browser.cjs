'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const {file,save}=require('./source.cjs')
const report={groups:[],sceneLoads:0,errors:[]}
const url=pathToFileURL(file('index.html')).href
async function group(b,i,low){
 const win=OpeningData.windows[i],[width,height]=win.split('x').map(Number)
 const p=await b.newPage({viewport:{width,height},offline:true,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:low?'reduce':'no-preference'})
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('requestfailed',r=>report.errors.push(r.url().slice(-70)))
 const bench=p.locator('#bench'),art=p.locator('#art')
 const state=()=>bench.evaluate(n=>({...n.dataset}))
 const ready=id=>p.waitForFunction(k=>document.querySelector('#bench').dataset.ready===k,id+'_'+i)
 const center=([x,y,w,h])=>[x+w/2,y+h/2]
 const tap=r=>p.touchscreen.tap(...center(r))
 const slip=async(a,d)=>{
  await p.mouse.move(...center(a));await p.mouse.down();await p.mouse.move(...center(d));await p.mouse.move(...center(a));await p.mouse.up()
  assert.equal((await state()).confirm,'0')
 }
 await p.goto(url);await ready('final')
 assert.equal(await p.getAttribute('#low','aria-pressed'),String(low))
 const e=OpeningData.frames[OpeningData.cases.L99.cards[i]]
 for(const s of B16.scenes){
  const id=s.id
  await p.tap('[data-id="'+id+'"]');await ready(id)
  const r=await art.boundingBox()
  assert.deepEqual(r,{x:0,y:0,width,height})
  assert.equal((await state()).scale,'100')
  assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  assert.equal(+(await state()).at,s.poster)
  report.sceneLoads++
  if(id==='home'){
   const a=B16HomeData.windows[win].targets
   await slip(a[3].rect,a[1].rect);await tap(a[3].rect)
   assert.equal((await state()).confirm,'1')
  }else if(id==='props'){
   const [a,d]=e.dock
   await slip(a.rect,d.rect);assert.equal((await state()).stock,'1')
   await tap(a.rect);assert.equal((await state()).stock,'0')
   await p.selectOption('#preset','many')
   await tap(a.rect);assert.equal((await state()).stock,'124')
   await p.selectOption('#preset','ad')
   await tap(a.rect);assert.equal((await state()).modal,'breath')
  }else if(s.trial){
   const a=[width/2+34,height/2+16,100,50],d=[width/2-134,height/2+16,73,50]
   await slip(a,d);assert.equal((await state()).modal,id)
   await tap(id==='breath'?d:a)
   assert.equal((await state()).modal,'')
   if(id==='clear'){
    assert.equal((await state()).pick,'true');assert.equal((await state()).ads,'2')
    await tap(e.o.layout.targets[1]);assert.equal((await state()).pick,'false')
   }
   assert.equal((await state()).ads,id==='breath'?'2':'1')
  }
  if(id==='final'){
   await p.tap('#pair');assert.equal((await state()).scale,'50')
   await p.tap('#gray');assert.equal(await bench.evaluate(n=>n.style.filter),'grayscale(1)')
   await p.tap('#gray');await p.tap('#single')
   await p.tap('#play');await p.waitForFunction(()=>+document.querySelector('#bench').dataset.at>95)
   await p.tap('#art')
   await p.locator('#time').evaluate(n=>{n.value=1600;n.dispatchEvent(new Event('input'))})
   assert.equal((await state()).at,'1600')
  }
 }
 report.groups.push({win,low,scenes:B16.scenes.map(s=>s.id)})
 await p.close();console.log(win,low)
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  report.chrome=b.version()
  const p=await b.newPage({viewport:{width:1280,height:920},offline:true})
  await p.goto(url);await p.waitForSelector('#bench[data-ready="final_1"]')
  await p.screenshot({path:file('viewer.png')});await p.close()
  for(const i of OpeningData.windows.keys())for(const low of [false,true])await group(b,i,low)
 }finally{await b.close()}
 assert.deepEqual(report.errors,[]);save('browser.json',JSON.stringify(report,null,2)+'\n')
 console.log(report.sceneLoads)
})().catch(e=>{console.error(e,report.errors);process.exitCode=1})
