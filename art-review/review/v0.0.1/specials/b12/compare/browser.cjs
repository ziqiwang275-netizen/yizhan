'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),{pathToFileURL}=require('node:url')
const {windows,json,local,read,modes,link}=require('./source.cjs')
const url=pathToFileURL(local('index.html')).href
const summary={offline:true,devices:[],errors:[],interrupted:[]}
const all=x=>Array(5).fill(x).join(',')
function watch(p){
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>summary.errors.push(e.stack))
 p.on('console',m=>{if(m.type()==='error')summary.errors.push(m.text().slice(0,120))})
 p.on('request',r=>{if(!r.url().startsWith('file:'))summary.errors.push('nonlocal request')})
}
async function review(b,win){
 const [width,height]=win.split('x').map(Number)
 const mobile=width<900
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1,offline:true,isMobile:mobile,hasTouch:mobile})
 watch(p)
 const device=mobile?win:'360x640'
 const state=()=>p.locator('#strip').evaluate(e=>({...e.dataset}))
 const ready=mode=>p.waitForFunction(({mode,win})=>{
  const s=document.querySelector('#strip').dataset
  return s.ready==='1'&&s.mode===mode&&s.win===win
 },{mode,win:device})
 const click=sel=>mobile?p.locator(sel).tap():p.locator(sel).click()
 const jump=async ms=>{await click('#steps [value="'+ms+'"]');assert.equal(+(await state()).time,ms)}
 const hash=async()=>createHash('sha256').update(await p.locator('#strip').screenshot()).digest('hex')
 try{
  await p.goto(url);await ready('idle')
  assert.equal(await p.locator('canvas').count(),5)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  if(mobile){
   assert(await p.locator('#crop').getAttribute('aria-pressed')==='true')
   await click('#full')
   const widths=await p.locator('canvas').evaluateAll(nodes=>nodes.map(v=>v.getBoundingClientRect().width))
   assert(widths.every(w=>w===width))
   await click('#full')
  }
  await jump(2680)
  const ambient=await hash()
  if(win==='390x845')await p.screenshot({path:local('phone.png'),fullPage:true})
  await click('#still');assert.equal((await state()).levels,all('0.000'))
  assert.notEqual(await hash(),ambient)
  await click('#still');assert.equal(await hash(),ambient)
  await click('#play')
  await p.waitForFunction(()=>+document.querySelector('#strip').dataset.time>2730)
  await p.keyboard.press('Escape')
  assert.equal((await state()).playing,'0')
  for(const mode of ['lift','busy','alarm']){
   await click('nav [value='+mode+']');await ready(mode)
   assert.deepEqual(await p.locator('figure a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),Array.from(modes[mode].ids,link))
   if(mode==='lift'){
    for(const [t,n] of [[360,'1.000'],[450,'0.500'],[540,'0.000'],[1200,'0.000']]){
     await jump(t);assert.equal((await state()).levels,all(n))
    }
    if(!mobile)await p.screenshot({path:local('preview.png'),fullPage:true})
   }else if(mode==='busy'){
    await jump(320);assert.equal((await state()).levels,'1.000,0.450,1.000,1.000,0.450')
    await jump(920);assert.equal((await state()).levels.split(',')[3],'0.000')
    await jump(2550)
   }else{
    await jump(2060)
    const r=await state()
    assert.equal(r.levels,all('0.000'));assert.equal(r.danger,all(1))
    const img=await hash();await click('#still');assert.equal(await hash(),img);await click('#still')
   }
   const score=(await state()).points
   await click('#low')
   assert.equal((await state()).points,score);assert.equal((await state()).levels,all('0.000'))
   await click('#low')
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>document.querySelector('#low').checked)
  await click('nav [value=idle]');await ready('idle')
  assert(await p.locator('#play').isDisabled())
  if(!mobile){
   for(const size of windows){
    await p.selectOption('#size',size)
    await p.waitForFunction(w=>document.querySelector('#strip').dataset.win===w&&document.querySelector('#strip').dataset.ready==='1',size)
   }
  }
  summary.devices.push({win,modes:4,slots:20});console.log(win,'five-scene playback, still, pressure, low ok')
 }catch(e){console.error(await state(),summary.errors);throw e}
 finally{await p.close()}
}
async function interrupt(b,n){
 const p=await b.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,offline:true})
 watch(p)
 const id=n===1?'play':n===2?'five':'arrival'
 const cdp=await p.context().newCDPSession(p)
 const event=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 try{
  await p.goto(pathToFileURL(local('../phase'+n+'/index.html')).href+'#'+id)
  await p.waitForSelector('#stage[data-ready="1"]')
  const box=await p.locator(n===1?'#belt':'#parcel').boundingBox()
  let x=box.x+box.width/2,y=box.y+box.height/2
  if(n===1){
   const v=await require('./source.cjs').open('360x640','play')
   const a=v.api.SortFX.belt(v.trial,v.trial.boxes[1],0)
   x=a.x;y=a.y
  }
  const current=()=>p.locator('#stage').evaluate(e=>({...e.dataset}))
  const before=await current()
  await event('Start',{x,y,id:1})
  await p.waitForFunction(()=>{const s=document.querySelector('#stage').dataset;return !!s.drag||s.step==='drag'})
  await event('Move',{x:180,y:342,id:1})
  await p.setViewportSize({width:390,height:845})
  await p.waitForFunction(()=>{const s=document.querySelector('#stage').dataset;return s.drag===''||s.step==='ready'})
  await event('End')
  const after=await current()
  assert.equal(after.score,before.score)
  if(n!==1)assert.equal(after.graced,'1')
  summary.interrupted.push({id,score:after.score,resize:'cancel'})
 }finally{await p.close()}
}
;(async()=>{
 assert.equal(read('index.html').trimEnd(),require('./build.cjs').html().trimEnd())
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const win of ['1500x912',...windows])await review(browser,win)
  for(const n of [1,2,3])await interrupt(browser,n)
  assert.deepEqual(summary.errors,[])
  json('browser.json',summary)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
