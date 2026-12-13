'use strict'
const assert=require('node:assert/strict'),crypto=require('node:crypto')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {local,code,layouts,windows}=require('./build.cjs')
const {json,read}=require('./source.cjs')
const url=pathToFileURL(local('index.html')).href
const errors=[],rows=[]
function watch(p){
 p.setDefaultTimeout(5500)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('Not a local resource')})
}
async function test(browser,win,reduced){
 const [width,height]=win.split('x').map(Number)
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true,
  offline:true,reducedMotion:reduced?'reduce':'no-preference'})
 const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);watch(p)
 const stage=p.locator('#stage'),state=()=>stage.evaluate(s=>({...s.dataset}))
 const expect=values=>p.waitForFunction(v=>Object.entries(v).every(([k,n])=>document.getElementById('stage').dataset[k]===String(n)),values)
 const scroll=()=>p.evaluate(()=>new Promise(ok=>{scrollTo(0,0);requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))}))
 const tap=async selector=>{await p.locator(selector).tap();await scroll()}
 const step=async ms=>{await tap('#steps [value="'+ms+'"]');await expect({time:ms,running:0})}
 const touch=(name,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+name,touchPoints})
 const center=([x,y,w,h])=>({x:x+w/2,y:y+h/2,id:1})
 const element=async id=>{
  const b=await p.locator(id).boundingBox()
  return center([b.x,b.y,b.width,b.height])
 }
 const pixels=async()=>crypto.createHash('sha256').update(await p.locator('#screen').screenshot()).digest('hex')
 async function ready(id){
  await expect({id,win,ready:1,running:0,low:+reduced,pass:0,risk:+(['rush','finale'].includes(id))})
  await scroll()
  const r=await stage.boundingBox()
  assert.deepEqual([r.x,r.y,r.width,r.height],[0,0,width,height])
  assert(await p.evaluate(()=>innerWidth===document.documentElement.scrollWidth))
  const b=await p.locator('#pause').boundingBox()
  assert(Math.abs(b.width-48)<.03&&Math.abs(b.height-48)<.03)
 }
 const jump=async id=>{await p.evaluate(id=>{location.hash=id},id);await ready(id)}
 const zone=(id,n)=>center(layouts[id].find(o=>o.id===win).layout.targets[n])
 const down=async()=>{
  await touch('Start',await element('#parcel'))
  await expect({step:'drag',wind:0,level:'0.000'})
 }
 const land=async(id,n,step,score)=>{
  await down()
  await touch('Move',zone(id,n));await expect({target:n})
  await touch('End');await expect({step,score,wind:0})
 }
 const summary={win,reduced,scenes:[],drags:[]}
 try{
  await p.goto(url+'#open');await ready('open')
  await tap('#scale');assert((await stage.boundingBox()).height<height*.55)
  await tap('#scale');await ready('open')
  for(const id of ['open','scan','rush','scan_mystery','arrival','finale','brisk','heavy_express']){
   if(id!=='open')await jump(id)
   const mega=['arrival','brisk','finale','heavy_express'].includes(id)
   const peak=mega?2680:1520,alarm=['rush','finale'].includes(id)
   const idle=await pixels()
   await step(peak)
   const active=await pixels()
   assert.equal(active===idle,reduced||alarm)
   if(reduced)assert(await p.locator('#air').isDisabled())
   else{
    await tap('#air');assert.equal(await pixels(),idle)
    await tap('#air');assert.equal(await pixels(),active)
   }
   if(id==='arrival'||id==='open'){
    const hashes=[active]
    for(const host of ['wx','dy']){
     await p.selectOption('#host',host);await scroll()
     hashes.push(await pixels())
    }
    assert.equal(new Set(hashes).size,3)
    await tap('#hits');assert.notEqual(await pixels(),hashes[2])
    await tap('#hits');await p.selectOption('#host','');await scroll()
    assert.equal(await pixels(),active)
    if(!reduced){
     const btn=await element('#pause')
     await touch('Start',btn);await touch('Move',{...btn,x:width*.45})
     await touch('End');await expect({running:0,depth:0})
     await touch('Start',btn);await touch('End');await expect({running:1})
     await p.waitForFunction(t=>+document.querySelector('#stage').dataset.time>t+40,peak)
     await touch('Start',btn);await touch('End');await expect({running:0,depth:0})
     await step(peak)
    }
   }
   if(alarm||id==='brisk'){
    assert(await p.locator('#risk').isDisabled())
    if(alarm)await expect({wind:0,alarm:1})
   }else{
    await tap('#risk');await expect({risk:1,wind:0,alarm:1})
    await tap('#risk');assert.equal(await pixels(),active)
   }
   if(id==='open'){
    await down();await touch('Move',zone(id,0));await touch('End')
    await expect({step:'ready',graced:0,score:1260})
    await land(id,2,'land',1273);summary.drags.push('盲盒错列重试')
   }else if(id==='scan'){
    await expect({step:'hidden',visible:0})
    const pt=await element('#parcel')
    await touch('Start',pt);await touch('Move',{...pt,x:14});await touch('Move',pt);await touch('End')
    await expect({step:'hidden',visible:0})
    await touch('Start',pt);await touch('Cancel');await expect({step:'hidden',visible:0})
    await touch('Start',pt);await touch('End')
    await expect({step:'scan',wind:0,level:'0.000',visible:0})
    await expect({step:'ready',visible:1})
    await land(id,2,'pack',1473)
    await expect({wind:+!reduced})
    summary.drags.push('问号移出取消、触摸中断、扫码揭面、潮玩满列')
   }else if(id==='arrival'){
    await down()
    await p.emulateMedia({reducedMotion:reduced?'no-preference':'reduce'})
    await expect({step:'ready',graced:1,low:+!reduced,score:1260})
    await touch('End')
    await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    await expect({low:+reduced})
    await tap('#reset')
    await step(peak);await land(id,1,'land',1273)
    await expect({wind:+!reduced})
    summary.drags.push('奶茶偏好中断与投放')
   }else if(id==='rush'||id==='finale'){
    await down();await touch('Cancel');await expect({step:'ready',graced:1,alarm:1,wind:0})
    await land(id,id==='rush'?5:2,id==='rush'?'land':'pack',id==='rush'?1273:1473)
    summary.drags.push(id==='rush'?'警报下影碟重抓':'临界手柄满列')
   }else if(id==='brisk'){
    await land(id,1,'land',1273);summary.drags.push('轻快汉堡')
   }else{
    assert(await p.locator('#parcel').isHidden())
    if(id==='heavy_express')await expect({level:reduced?'0.000':'0.450'})
   }
   await tap('#flow [value=pass]');await expect({pass:1,score:1260})
   const daily=!!layouts[id][0].sample,isScan=id==='scan'||id==='scan_mystery'
   const first=isScan?daily?300:320:daily?1000:mega?860:1260
   await step(first);await expect({wind:+(!reduced&&!alarm)})
   if(isScan){await expect({visible:0});await step(first+600);await expect({visible:1,wind:0})}
   if(id==='heavy_express'){await step(1750);await expect({wind:0,score:1260,visible:0})}
   await step(daily?id==='heavy_express'?2550:2050:mega?2060:2460)
   await expect({wind:0,score:daily?1270:['scan','finale'].includes(id)?1473:1273})
   summary.scenes.push({id,score:+(await state()).score})
  }
  await tap('#loop');await tap('#toggle')
  await expect({time:3400,running:0,score:1270,risk:0})
  rows.push(summary);console.log(win,reduced?'low':'normal','ok')
 }catch(e){console.error(await state(),errors.slice(0,2));throw e}
 finally{await ctx.close()}
}
async function main(){
 const html=read(local('index.html'))
 assert(html.includes(code)&&html.includes(read(local('viewer.js'))))
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const win of windows)for(const low of [false,true])await test(b,win,low)
  const p=await b.newPage({viewport:{width:1140,height:908},offline:true})
  watch(p);await p.goto(url)
  await p.waitForSelector('#stage[data-ready="1"]')
  await p.click('#steps [value="1520"]');await p.screenshot({path:local('preview.png')})
  await p.click('nav [value=mega]');await p.waitForSelector('#stage[data-id=arrival][data-ready="1"]')
  await p.click('#steps [value="2680"]');await p.screenshot({path:local('depot.png')})
  await p.selectOption('#sample','brisk');await p.waitForSelector('#stage[data-id=brisk][data-ready="1"]')
  await p.selectOption('#size','430x932');await p.waitForSelector('#stage[data-win="430x932"][data-ready="1"]')
  await p.click('#toggle');await p.waitForSelector('#stage[data-running="1"]')
  await p.keyboard.press('Escape');await p.waitForSelector('#stage[data-running="0"]')
  assert.deepEqual(errors,[])
  json('browser.json',{offline:true,groups:rows.length,scenes:rows.reduce((n,r)=>n+r.scenes.length,0),errors,rows})
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
