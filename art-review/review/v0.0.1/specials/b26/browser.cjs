'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {file,save,assert}=require('./source.cjs')
const url=pathToFileURL(file('index.html')).href
async function exercise(browser,index){
 const [width,height]=OpeningData.windows[index].split('x').map(Number)
 const low=!!(index%2)
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:low?'reduce':'no-preference'})
 const errors=[]
 page.setDefaultTimeout(6200)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
 const cdp=await page.context().newCDPSession(page),screen=page.locator('#screen')
 const info=()=>page.locator('#stage').evaluate(s=>({...s.dataset}))
 const wait=(key,value)=>page.waitForFunction(([key,value])=>document.querySelector('#stage').dataset[key]===value,[key,String(value)])
 const pos=async rect=>{
  const [l,t,w,h]=rect.split(',').map(Number),r=await screen.boundingBox()
  return [r.x+(l+w/2)*r.width/width,r.y+(t+h/2)*r.height/height]
 }
 const tap=async key=>{
  const target=page.locator('[data-key="'+key+'"]')
  const rect=await target.getAttribute('data-rect')
  await page.touchscreen.tap(...await pos(rect))
 }
 const send=(type,p)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:p?[{x:p[0],y:p[1],id:1}]:[]})
 const drag=async (mode='drop')=>{
  const a=await info(),from=await pos(a.touch),to=await pos(a.goal)
  if(mode==='miss')to[0]=width*.12
  await send('Start',from)
  for(const q of [.2,.6,1])await send('Move',from.map((x,i)=>x+(to[i]-x)*q))
  await send(mode==='cancel'?'Cancel':'End')
 }
 try{
  await page.goto(url);await wait('page','home')
  assert.equal(await page.locator('#low').getAttribute('aria-pressed'),String(low))
  assert.deepEqual(await screen.evaluate(c=>[c.width,c.height,innerWidth,innerHeight]),[width*2,height*2,width,height])
  await tap('start');await wait('page','levels')
  await tap('lv1');await wait('page','L1')
  await drag('cancel');await wait('outcome','cancel');await wait('returning',false)
  await drag('miss');await wait('outcome','miss');await wait('returning',false)
  const scores=[]
  for(const [j,{id}]of Tour26.steps.entries()){
   await wait('page',id)
   if(id==='L4')await wait('phase','drag')
   if(id==='L14'){
    await tap('practiceAction');await wait('phase','scanning')
    await tap('pause');await wait('paused',true)
    const time=(await info()).now
    await page.waitForTimeout(680);assert.equal((await info()).now,time)
    await tap('resume');await wait('phase','drag')
   }
   if(id==='L24'){
    await tap('pause');await wait('paused',true)
    await tap('tryProps');await wait('page','props')
    await tap('returnDrill');await wait('page','L24')
   }
   await drag()
   if(id==='L2'){await wait('step',1);await drag()}
   if(id==='L4'){await wait('phase','wrap');await tap('practiceAction')}
   if(id==='L56'){
    await wait('ticket',8160);await wait('phase','drag')
    await wait('ticket','')
    await drag();await wait('step',2);await wait('phase','drag')
    assert.equal((await info()).ticket,'')
    await drag()
   }
   await wait('phase','done');await wait('visits',j+1)
   scores.push(Number((await info()).score))
   await tap('nextDrill')
  }
  await wait('page','slip')
  assert.equal(scores.at(-1),56890)
  await tap('home');await wait('page','home')
  await tap('daily');await tap('start');await wait('page','daily')
  await tap('challenge');await wait('page','tournament')
  await page.locator('#primary').tap();await wait('page','ranking')
  await tap('stats');await tap('closeStats');await tap('home');await wait('page','home')
  await tap('relax');await tap('start');await wait('page','relax')
  await tap('pause');await tap('back');await wait('page','done')
  await tap('home');await wait('page','home')
  await tap('task');await wait('page','tasks');await tap('back');await wait('page','home')
  assert.deepEqual(errors,[])
  return {width,height,low,scores,visits:+(await info()).visits,errors}
 }catch(e){
  console.error(index,await info(),errors);throw e
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const results=await Promise.all(OpeningData.windows.map((_,i)=>exercise(browser,i)))
  const page=await browser.newPage({viewport:{width:1080,height:880}})
  await page.goto(url+'#L56');await page.waitForSelector('[data-page="L56"]')
  await page.screenshot({path:file('viewer.png'),fullPage:true})
  const report={chrome:browser.version(),exercise:['home','levels','touchCancel','wrong','tenDrills','pauseScan','propsReturn','alertPack','slip','home','daily','ranking','details','relax','done','tasks'],results}
  console.log(report);save('browser.json',JSON.stringify(report,null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
