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
  await expect({id,win,ready:1,running:0,low:+reduced,pass:0,risk:+(id==='dual_turbo')})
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
  await p.goto(url+'#five');await ready('five')
  await tap('#scale');assert((await stage.boundingBox()).height<height*.55)
  await tap('#scale');await ready('five')
  for(const id of ['five','twin','dense','lower','four','single','night_rush','dual_turbo']){
   if(id!=='five')await jump(id)
   const fresh=['twin','lower','single','dual_turbo'].includes(id)
   const peak=fresh?2430:1780,alarm=id==='dual_turbo'
   const idle=await pixels()
   await step(peak)
   const active=await pixels()
   assert.equal(active===idle,reduced||alarm)
   if(reduced)assert(await p.locator('#air').isDisabled())
   else{
    await tap('#air');assert.equal(await pixels(),idle)
    await tap('#air');assert.equal(await pixels(),active)
   }
   if(id==='twin'||id==='five'){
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
   if(alarm){
    assert(await p.locator('#risk').isDisabled())
    await expect({risk:1,wind:0})
    assert.equal(await pixels(),idle)
   }else{
    await tap('#risk');await expect({risk:1,wind:0})
    await tap('#risk');assert.equal(await pixels(),active)
   }
   if(id==='five'){
    await down();await touch('Move',zone(id,0));await touch('End')
    await expect({step:'ready',graced:0,score:1260})
    await land(id,4,'land',1270);summary.drags.push('礼盒错列重试')
   }else if(id==='twin'){
    await down();await touch('Cancel');await expect({step:'ready',graced:1,score:1260})
    await land(id,5,'land',1273);summary.drags.push('上带中断重抓')
   }else if(id==='lower'){
    await down()
    await p.emulateMedia({reducedMotion:reduced?'no-preference':'reduce'})
    await expect({step:'ready',graced:1,low:+!reduced,score:1260})
    await touch('End')
    await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
    await expect({low:+reduced})
    await tap('#reset')
    await step(peak);await land(id,1,'land',1273)
    await expect({wind:+!reduced})
    summary.drags.push('下带偏好中断与投放')
   }else if(id==='dense'){
    await expect({seconds:3,level:reduced?'0.000':'0.450'})
    await land(id,1,'land',1279);summary.drags.push('食品急件')
   }else if(id==='four'||id==='single'){
    await land(id,0,'pack',id==='four'?1406:1440)
    await expect({wind:+!reduced})
    summary.drags.push(id==='four'?'美妆满列':'生鲜满列')
   }
   await tap('#flow [value=pass]');await expect({pass:1,score:1260})
   const night=!!layouts[id][0].sample,grab=night?1000:fresh?860:850
   await step(grab);await expect({wind:+(!reduced&&!alarm)})
   await step(night?2050:grab+1200)
   await expect({wind:0})
   summary.scenes.push({id,score:+(await state()).score})
  }
  await tap('#loop');await tap('#toggle')
  await expect({time:3400,running:0,score:1437,risk:1,wind:0})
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
  await p.click('#steps [value="1780"]');await p.screenshot({path:local('preview.png')})
  await p.click('nav [value=fresh]');await p.waitForSelector('#stage[data-id=twin][data-ready="1"]')
  await p.click('#steps [value="2430"]');await p.screenshot({path:local('market.png')})
  await p.selectOption('#sample','lower');await p.waitForSelector('#stage[data-id=lower][data-ready="1"]')
  await p.selectOption('#size','430x932');await p.waitForSelector('#stage[data-win="430x932"][data-ready="1"]')
  await p.click('#toggle');await p.waitForSelector('#stage[data-running="1"]')
  await p.keyboard.press('Escape');await p.waitForSelector('#stage[data-running="0"]')
  assert.deepEqual(errors,[])
  json('browser.json',{offline:true,groups:rows.length,scenes:rows.reduce((n,r)=>n+r.scenes.length,0),errors,rows})
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
