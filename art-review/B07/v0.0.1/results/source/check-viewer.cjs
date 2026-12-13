'use strict'
// Browser verification of this self-contained local page. No game backend.
const {chromium}=require('playwright')
const {src,json,png,data,screens,assert,fs,out,fx}=require('./render.cjs')
const {pathToFileURL}=require('node:url')
const errors=[],url=pathToFileURL(src('index.html')).href
async function check(browser,i){
 const mobile=i>=0,o=screens[mobile?i:1],{W,H}=o,low=[1,3].includes(i)
 const p=await browser.newPage({offline:true,hasTouch:mobile,viewport:mobile?{width:W,height:H}:{width:1280,height:960},
  reducedMotion:low?'reduce':'no-preference',deviceScaleFactor:1})
 const stats={W,H,low,mobile,pages:0,inputs:0,cancels:0,aborts:0,skips:0,credits:0,interrupted:0,
  locks:0,minWidth:1000,minHeight:1000,minGap:1000,scenes:[]}
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 p.setDefaultTimeout(8800)
 const stage=p.locator('#stage')
 const state=()=>stage.evaluate(el=>({...el.dataset}))
 const verify=async expected=>{
  const s=await state()
  for(const [k,v]of Object.entries(expected))assert.equal(s[k],String(v),k+' '+JSON.stringify(s))
  return s
 }
 const choose=async id=>{
  await p.selectOption('#sample',id);await p.evaluate(()=>scrollTo(0,0))
  await verify({id,rows:data[id].mode==='daily'?8:11,destination:''})
 }
 const button=act=>stage.locator('[data-act="'+act+'"]')
 const coords=async act=>{const a=await button(act).boundingBox();return [a.x+a.width/2,a.y+a.height/2]}
 const touch=async(x,y)=>{stats.inputs++;if(mobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)}
 const tap=async act=>touch(...await coords(act))
 const getResults=async()=>{
  const elements=await stage.evaluate(el=>Array.from(el.querySelectorAll('button'),b=>{
   const {x,y,width:w,height:h}=b.getBoundingClientRect()
   return {act:b.dataset.act,x,y,w,h,disabled:b.disabled}
  }))
  for(const [n,a]of elements.entries()){
   assert(a.w>=44&&a.h>=44)
   stats.minWidth=Math.min(a.w,stats.minWidth);stats.minHeight=Math.min(a.h,stats.minHeight)
   for(const b of elements.slice(n+1)){
    const gap=Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)
    assert(gap>=7.96)
    stats.minGap=Math.min(stats.minGap,gap)
   }
  }
  return elements
 }
 try{
  await p.goto(url)
  await p.waitForSelector('body[data-ready="1"]')
  await verify({id:'win',claim:'ready',ticket:1,low})
  assert.equal(await p.locator('#size').inputValue(),String(mobile?i:1))
  const rect=await stage.boundingBox()
  if(mobile)assert.deepEqual(rect,{x:0,y:0,width:W,height:H})
  await touch(rect.x+W*.5,rect.y+H*.41)
  await verify({done:true,skip:true,stars:3});stats.skips++
  if(mobile)out('checks/browser/'+o.id+'.png',await stage.screenshot())
  if(!mobile){
   await button('next').focus()
   await p.keyboard.press('Enter')
   await verify({serial:1,destination:fx.buttons(data.win)[0][1]})
   await p.keyboard.press('Escape')
   await verify({serial:1,destination:'',skip:true})
   await p.check('#hits');await p.check('#mono');await p.check('#wx');await p.check('#dy')
   assert.equal(await stage.locator('canvas').evaluate(el=>el.style.filter),'grayscale(1)')
   assert(await stage.evaluate(el=>el.classList.contains('show')))
   for(let j=0;j<4;j++){
    await p.selectOption('#size',String(j));await verify({skip:true,stars:3,serial:1})
   }
   await getResults();return stats
  }
  const cdp=await p.context().newCDPSession(p)
  const emit=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id=1])=>({x,y,id}))})
  const pos=await coords('next')
  await emit('touchStart',pos);await verify({press:'next'})
  await emit('touchMove',[pos[0],pos[1]-92]);await emit('touchMove',pos);await emit('touchEnd')
  await verify({serial:0,destination:''});stats.cancels++
  await emit('touchStart',pos);await emit('touchCancel')
  await verify({serial:0,destination:''});stats.cancels++
  const extra=[...await coords('levels'),2]
  await emit('touchStart',pos);await emit('touchStart',pos,extra)
  await emit('touchEnd',extra);await verify({press:'next',serial:0});await emit('touchCancel')
  await verify({serial:0,destination:''});stats.cancels++
  await emit('touchStart',pos);await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await emit('touchEnd')
  await verify({serial:0,destination:''});stats.cancels++
  for(const outcome of ['cancelled','error','claimed']){
   await p.selectOption('#outcome',outcome);await p.evaluate(()=>scrollTo(0,0))
   const before=await state()
   await tap('double');await verify({claim:'pending',serial:+before.serial+1,credits:0})
   assert(await button('double').isDisabled())
   await tap('double');await tap('double')
   await verify({claim:'pending',serial:+before.serial+1})
   stats.locks++
   await p.waitForSelector('#stage[data-claim="'+outcome+'"]')
   const paid=Number(outcome==='claimed')
   await verify({claim:outcome,credits:paid,total:data.win.total+paid*data.win.cash,cash:data.win.cash*(1+paid)})
   stats.credits+=paid
  }
  await tap('double');await verify({claim:'claimed',credits:1,serial:3})
  await choose('daily')
  await touch(W*.49,H*.46)
  await tap('double');await verify({claim:'pending'})
  await choose('relax');await verify({claim:'ready',cash:0,credits:0,stars:0})
  await p.waitForTimeout(1130)
  await choose('daily');await verify({claim:'cancelled',credits:0,total:data.daily.total})
  stats.aborts++
  await tap('double')
  await p.waitForSelector('#stage[data-claim="claimed"]')
  await verify({claim:'claimed',credits:1,total:data.daily.total+data.daily.cash})
  stats.credits++
  await choose('win');await verify({skip:true,claim:'claimed',credits:1})
  await p.locator('#reset').click();await p.evaluate(()=>scrollTo(0,0))
  await verify({credits:0,claim:'ready'})
  await tap('next')
  await verify({destination:fx.buttons(data.win)[0][1],done:true})
  stats.interrupted++
  await touch(W*.5,H*.41)
  await verify({destination:'',skip:true})
  for(const [id,d]of Object.entries(data)){
   await choose(id)
   await touch(W*.5,H*.4)
   const expected=fx.buttons(d)
   const s=await verify({stars:d.s.stars||0,pose:d.pose,skip:true})
   stats.skips++
   const elements=await getResults()
   assert.equal(elements.length,expected.length+Number(!!d.offer))
   for(const [act,caption]of expected){
    const before=await state()
    await tap(act)
    await verify({serial:+before.serial+1,destination:caption})
    await touch(W*.5,H*.42)
    await verify({destination:'',skip:true,credits:s.credits,claim:s.claim,total:s.total})
   }
   stats.scenes.push({id,actions:elements.map(e=>e.act)})
   stats.pages++
  }
  await p.locator('#low').setChecked(!low);await verify({low:!low,skip:true})
  return stats
 }catch(e){
  console.error('Failed viewport',i,await state().catch(()=>null));throw e
 }finally{await p.context().close()}
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  const desktop=await check(browser,-1)
  const reports=await Promise.all(screens.map((o,i)=>check(browser,i)))
  assert.deepEqual(errors,[])
  const totals={}
  for(const key of ['inputs','pages','skips','cancels','credits','aborts','locks','interrupted'])
   totals[key]=reports.reduce((n,r)=>n+r[key],0)
  console.log(totals)
  json('checks/viewer.json',{chrome:browser.version(),offline:true,errors,totals,desktop,reports})
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
