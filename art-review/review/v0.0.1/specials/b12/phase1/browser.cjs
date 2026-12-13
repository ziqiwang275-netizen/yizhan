'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {local,data,layouts,code}=require('./build.cjs')
const url=pathToFileURL(local('index.html')).href,errors=[],rows=[]
function observe(p){
 p.setDefaultTimeout(4800)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('external request')})
}
async function check(browser,o,reduced){
 const {W:width,H:height,id:win}=o
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true,
  offline:true,reducedMotion:reduced?'reduce':'no-preference'})
 const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);observe(p)
 const stage=p.locator('#stage'),state=()=>stage.evaluate(s=>({...s.dataset}))
 const wait=values=>p.waitForFunction(v=>Object.entries(v).every(([k,n])=>document.getElementById('stage').dataset[k]===String(n)),values)
 const ready=scene=>wait({ready:1,win,scene,low:+reduced,running:0})
 const scroll=()=>p.evaluate(()=>new Promise(ok=>{scrollTo(0,0);requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true)))}))
 const tap=async selector=>{await p.locator(selector).tap();await scroll()}
 const snap=async ms=>{await tap('#steps button[value="'+ms+'"]');await wait({time:ms,running:0})}
 const point=(x,y,id=1)=>({x,y,id}),center=([x,y,w,h])=>point(x+w/2,y+h/2)
 const belt=i=>point(o.W*(1010-940*[.84,.445,.05][i])/1080,o.lanes[0].cy)
 const event=(name,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+name,touchPoints})
 const key=id=>center(data.home.windows[win].targets.find(t=>t.id===id).rect)
 const native=async()=>{
  const r=await stage.boundingBox()
  assert.deepEqual([r.x,r.y,r.width,r.height],[0,0,width,height])
  assert(await p.evaluate(()=>innerWidth===document.documentElement.scrollWidth))
 }
 // Compare the phone itself, never the changing playback labels or loupe.
 // file: textures make readback unavailable. Compare exact visible PNGs at 1×.
 const pixels=async()=>require('node:crypto').createHash('sha256')
  .update(await p.locator('#screen').screenshot()).digest('hex')
 try{
  await p.goto(url+'#home');await ready('home')
  await native()
  await tap('#scale')
  assert((await stage.boundingBox()).height<height*.55)
  await tap('#scale');await native()
  assert.equal((await state()).wind,reduced?'0.000':'1.000')
  const first=await pixels()
  await snap(1500)
  const on=await pixels()
  if(reduced){
   assert.equal(on,first)
   for(const id of ['air','toggle'])assert(await p.locator('#'+id).isDisabled())
  }else{
   assert.notEqual(on,first)
   await tap('#air');assert.notEqual(on,await pixels())
   await tap('#air');assert.equal(on,await pixels())
  }
  await event('Start',key('daily'));await wait({held:'daily',wind:'0.000'})
  await event('Move',key('relax'));await wait({held:''});await event('Move',key('daily'));await event('End')
  await wait({mode:'challenge',confirmed:0})
  assert.match(await p.locator('#note').textContent(),/本次未确认/)
  await event('Start',key('daily'));await event('End');await wait({mode:'daily',confirmed:1})
  assert.match(await p.locator('#note').textContent(),/每日无尽 · 打开今日榜/)
  if(!reduced)await wait({wind:'1.000'})
  await event('Start',key('start'));await wait({held:'start'});await event('Cancel')
  await wait({held:'',confirmed:1})
  assert.match(await p.locator('#note').textContent(),/本次未确认/)
  for(const [mode,dest]of [['daily','打开今日榜'],['relax','直接进入解压'],['challenge','进入选关']]){
   if(mode!=='daily'){await event('Start',key(mode));await event('End');await wait({mode})}
   await event('Start',key('start'));await event('End')
   const note=await p.locator('#note').textContent()
   assert(note.includes('开始分拣 · '+dest)&&!note.includes('undefined'),note)
  }
  await wait({held:'',confirmed:6})
  const homeConfirmations=Number((await state()).confirmed)
  await tap('nav [value=play]');await ready('play');await native()
  const idle=await pixels()
  await snap(3600)
  const leaf=await pixels()
  if(reduced)assert.equal(leaf,idle)
  else{
   assert.notEqual(leaf,idle)
   await tap('#air');assert.equal(await pixels(),idle)
   await tap('#air');assert.equal(await pixels(),leaf)
   await event('Start',center(o.pause));await event('End');await wait({running:1})
   await p.waitForFunction(()=>+document.querySelector('#stage').dataset.time>3650)
   await event('Start',center(o.pause));await event('End');await wait({running:0})
   await snap(3600)
  }
  const bb=await p.locator('#pause').boundingBox()
  assert(Math.abs(bb.width-48)<.03&&Math.abs(bb.height-48)<.03)
  await wait({depths:0})
  const baseline=await pixels(),masks=[baseline]
  assert.equal(baseline,leaf)
  for(const host of ['wx','dy']){
   await p.selectOption('#host',host);await scroll()
   masks.push(await pixels())
  }
  assert.equal(new Set(masks).size,3)
  await tap('#hits');assert.notEqual(await pixels(),masks[2])
  await tap('#hits');await p.selectOption('#host','');await scroll()
  assert.equal(await pixels(),baseline)
  await event('Start',belt(1));await wait({drag:1})
  await event('Cancel');await wait({drag:'',score:1560})
  await event('Start',belt(2));await wait({drag:2,wind:'0.000'})
  await event('Move',center(o.layout.cells[0][1]));await wait({target:0})
  await event('End');await wait({drag:'',score:1729,wind:'0.000'})
  if(!reduced)await wait({wind:'1.000'})
  await event('Start',belt(0));await wait({drag:0})
  await p.emulateMedia({reducedMotion:reduced?'no-preference':'reduce'})
  await wait({drag:'',score:1729,low:+!reduced})
  await event('End')
  await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});await wait({low:+reduced})
  await tap('nav [value=dispatch]');await ready('dispatch');await native()
  await snap(1500);await wait({wind:'0.000',stamps:+!reduced,score:1729})
  await snap(3710);await wait({wind:'0.000',score:2069})
  await tap('#loop');await tap('#toggle')
  await wait({time:4800,running:0,score:2069})
  rows.push({win,reduced,homeConfirmations,cancelled:['leave','pointercancel','drag','motionChange'],
   native:true,masks:['wx','dy'],sameFrameComparison:true,manualScore:1729,replayScore:2069,ended:4800})
  console.log(win,reduced?'low':'normal','ok')
 }catch(e){console.error(await state(),errors.slice(0,2));throw e}
 finally{await ctx.close()}
}
async function main(){
 const html=fs.readFileSync(local('index.html'),'utf8')
 assert(html.includes(code)&&html.includes(fs.readFileSync(local('viewer.js'),'utf8').replaceAll('\r','')))
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const o of layouts)for(const low of [false,true])await check(b,o,low)
  const p=await b.newPage({viewport:{width:1140,height:880},offline:true})
  observe(p);await p.goto(url)
  await p.waitForSelector('#stage[data-ready="1"]')
  await p.click('#steps button[value="1500"]')
  await p.screenshot({path:local('preview.png')})
  await p.click('nav [value=play]')
  await p.waitForSelector('#stage[data-scene=play][data-ready="1"]')
  await p.click('#steps button[value="3600"]')
  await p.selectOption('#host','dy')
  await p.screenshot({path:local('desk.png')})
  await p.selectOption('#size','430x932')
  await p.waitForSelector('#stage[data-win="430x932"][data-ready="1"]')
  await p.click('#toggle')
  await p.waitForSelector('#stage[data-running="1"]')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#stage[data-running="0"]')
  assert.deepEqual(errors,[])
  fs.writeFileSync(local('browser.json'),JSON.stringify({offline:true,groups:rows.length,errors,rows},null,2)+'\n')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
