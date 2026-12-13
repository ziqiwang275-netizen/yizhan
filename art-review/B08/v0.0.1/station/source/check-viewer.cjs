'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {src,out}=require('./build.cjs'),layouts=require('./layouts.json'),A=require('./desk.js'),D=require('./data.json')
const url=pathToFileURL(src('index.html')).href,errors=[]
async function check(browser,i){
 const phone=i>=0,{W,H}=phone?layouts[i]:{W:1280,H:940},low=i===1||i===3
 const page=await browser.newPage({viewport:{width:W,height:H},hasTouch:phone,offline:true,reducedMotion:low?'reduce':'no-preference'})
 page.setDefaultTimeout(8000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 const report={W,H,low,scenes:0,controls:0,minWidth:1000,minHeight:1000,actions:0}
 const stage=page.locator('#stage'),button=act=>page.locator('[data-act="'+act+'"]'),value=()=>stage.evaluate(s=>({...s.dataset}))
 const verify=async x=>{
  const r=await value()
  for(const k of Object.keys(x))assert.equal(r[k],String(x[k]),W+'x'+H+' '+k+' '+JSON.stringify(r))
 }
 const ready=async()=>page.waitForSelector('#stage[data-ready="1"]')
 const free=async()=>page.waitForSelector('#stage[data-locked="0"]')
 const load=async id=>{
  await page.selectOption('#scene',id);await stage.scrollIntoViewIfNeeded()
  await verify({scene:id,serial:0})
 }
 const act=async k=>{
  await free()
  const b=button(k)
  if(phone)await b.tap()
  else await b.click()
  report.actions++
 }
 await page.goto(url+'#seventh')
 await ready();await verify({day:7,page:'checkin'})
 assert.equal(await page.isChecked('#low'),low)
 if(phone){
  const first=await stage.boundingBox()
  assert.equal(await page.inputValue('#size'),String(i))
  assert.deepEqual([first.x,first.y,first.width,first.height],[0,0,W,H])
  report.firstOpen=first
  await page.selectOption('#size',String((i+1)%4))
  await page.selectOption('#size',String(i))
 }
 for(const id of Object.keys(A.scenes)){
  await load(id)
  const geo=await stage.evaluate(el=>{
   const a=el.getBoundingClientRect()
   const buttons=[...el.querySelectorAll('button')].map(b=>{
    const r=b.getBoundingClientRect()
    return {id:b.dataset.act,x:r.x-a.x,y:r.y-a.y,w:r.width,h:r.height,disabled:b.disabled,label:b.getAttribute('aria-label')}
   })
   return {w:a.width,h:a.height,buttons,overflow:document.documentElement.scrollWidth>innerWidth}
  })
  assert(!geo.overflow)
  if(phone){assert(Math.abs(geo.w-W)<.05);assert(Math.abs(geo.h-H)<.05)}
  for(const [j,b]of geo.buttons.entries()){
   assert(b.label)
   if(phone){
    assert(b.w>=47.96&&b.h>=47.96,JSON.stringify(b))
    report.minWidth=Math.min(report.minWidth,b.w);report.minHeight=Math.min(report.minHeight,b.h)
   }
   assert(b.x>=0&&b.y>=0&&b.x+b.w<=geo.w&&b.y+b.h<=geo.h)
   for(const c of geo.buttons.slice(j+1)){
    assert(b.x+b.w<=c.x||c.x+c.w<=b.x||b.y+b.h<=c.y||c.y+c.h<=b.y)
   }
   report.controls++
  }
  if(id==='poor'||id==='full')assert(geo.buttons.slice(0,6).every(b=>b.disabled))
  if(id==='start')assert(geo.buttons.slice(0,6).every(b=>!b.disabled))
  if(id==='outside'||id==='first')assert.match(geo.buttons[0].label,/再战/)
  if(id==='unplayed')assert.match(geo.buttons[0].label,/冲榜/)
  report.scenes++
 }
 if(!phone){
  await load('upgrades')
  const key=button('shelf')
  await key.focus()
  await page.keyboard.down('Enter');await page.keyboard.down('Enter')
  await verify({cash:1800,serial:0})
  await page.keyboard.up('Enter')
  await verify({cash:1000,serial:1})
  await free()
  await button('scanner').press('Space')
  await verify({cash:400,serial:2})
  await load('claim')
  await page.check('#low')
  for(const k of [0,1,2])await act('claim'+k)
  await verify({cash:2400,serial:3,claims:'1,1,1'})
  await load('start')
  for(const f of D.facilities)for(let j=0;j<f.maxLevel;j++)await act(f.id)
  await verify({cash:0,serial:21,levels:'3,5,5,3,3,2'})
  await page.click('#replay');await verify({serial:0,cash:D.total})
  report.keyboard=['Space','Enter','repeat'];report.fullUpgradeCost=D.total
  delete report.minHeight;delete report.minWidth
 }else{
  const cdp=await page.context().newCDPSession(page),touch=(type,pts=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts})
  const center=async(k,id=1)=>{
   const {x,y,width,height}=await button(k).boundingBox()
   return {x:x+width/2,y:y+height/2,id}
  }
  await load('upgrades')
  const a=await center('shelf'),b=await center('scanner',2)
  await touch('touchStart',[a]);await touch('touchCancel');await verify({serial:0})
  await touch('touchStart',[a]);await touch('touchMove',[{...a,x:40}]);await touch('touchMove',[a]);await touch('touchEnd')
  await verify({cash:1800,serial:0})
  await touch('touchStart',[a]);await touch('touchStart',[a,b]);await touch('touchEnd')
  await verify({cash:1000,serial:1})
  await free();assert(await button('shelf').isDisabled());assert(await button('conveyor').isDisabled())
  await load('start')
  if(low)await page.uncheck('#low')
  await stage.scrollIntoViewIfNeeded()
  const c=await center('shelf')
  await touch('touchStart',[c]);await touch('touchEnd');await touch('touchStart',[c]);await touch('touchEnd')
  await verify({serial:1,cash:D.total-500})
  if(low)await page.check('#low')
  await load('tasks');await act('claim0');await verify({serial:1,cash:2000,claims:'1,0,1'})
  for(const k of [0,1,2])assert(await button('claim'+k).isDisabled())
  await act('checkin');await verify({serial:2,page:'checkin',signed:0})
  await act('sign');await verify({cash:2200,praise:260,serial:3,signed:1})
  assert(await button('sign').isDisabled())
  await load('seventh');await act('sign')
  await verify({praise:310,cash:1800,day:7,signed:1,serial:1})
  assert.match(await button('sign').getAttribute('aria-label'),/新一轮/)
  await load('claimed');await act('checkin');assert(await button('sign').isDisabled())
  await load('dailyBoard');await act('challenge');await verify({notice:'进入今日挑战',serial:1})
  await act('back');await verify({notice:'返回首页',serial:2})
  await load('tasks')
  const sample=()=>page.locator('#screen').evaluate(c=>{
   const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   let sum=0;for(let i=0;i<d.length;i+=92)sum+=d[i]
   return sum
  })
  const x=await sample()
  await page.check('#wx');assert.notEqual(await sample(),x)
  await page.check('#dy');assert.notEqual(await sample(),x);assert(!await page.isChecked('#wx'))
  await page.uncheck('#dy');await page.check('#hit');assert.notEqual(await sample(),x)
  await page.check('#mono');assert.equal(await page.locator('#screen').evaluate(c=>getComputedStyle(c).filter),'grayscale(1)')
  await verify({cash:1800,serial:0})
  report.cases=['touchCancel','moveOutReturn','multiTouch','doubleTap','singleCash','singlePraise','claimed','back','challenge','wx','dy','hit','mono']
 }
 await page.close()
 return report
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  const sizes=[]
  for(const i of [0,2])sizes.push(...await Promise.all([i,i+1].map(j=>check(browser,j))))
  const desktop=await check(browser,-1)
  assert.deepEqual(errors,[])
  const report={environment:'Chrome '+browser.version()+' · offline file · Playwright/CDP simulated screens · software 2D',desktop,sizes,errors}
  out('checks/viewer.json',JSON.stringify(report,null,2)+'\n')
  console.log('Chrome',browser.version(),'sizes',sizes.length,'errors',errors)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

