'use strict'
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {assert,file,windows,get,json}=require('./common.cjs')
const errors=[],out=[],delivery=get('delivery')
require('./gallery.js')
const {samples}=SortGallery
const groups={
 'L1-hero':['hand','path','note','parcels','actor','stamp'],
 'L2-hero':['meter','target','held','labels','signs','dock2'],
 'L56-hero':['upperRail','lowerRail','canopy','cooler','bin','scale','lower','parcels']
}
async function page(browser,width,height,mobile){
 const p=await browser.newPage({offline:true,viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('external request')})
 p.on('requestfailed',r=>errors.push(r.url().split('/').at(-1)))
 await p.goto(pathToFileURL(file('index.html')).href)
 p.setDefaultTimeout(4500)
 return p
}
async function wait(p,id){
 await p.waitForFunction(s=>document.getElementById('phone').dataset.ready===s||document.querySelector('[data-error]'),id)
 assert.deepEqual(errors,[],id+' '+JSON.stringify(errors))
}
// File URLs have separate origins in Chrome. Compare the visible canvas via screenshots.
const digest=async p=>require('./common.cjs').hash(await p.locator('#phone').screenshot({animations:'disabled'}))
async function test(browser,i){
 const id=windows[i],[w,h]=id.split('x').map(Number),p=await page(browser,w,h,true)
 try{
  await wait(p,'L1-hero_'+i+'_full')
  assert.equal(await p.locator('#device').inputValue(),String(i))
  const row={window:id,presets:0,groups:0,checks:0,targets:0}
  let current='L1'
  for(const a of samples){
   const n=a.id
   if(current!==a.group){
    current=a.group;await p.locator('[data-k="'+current+'"]').tap()
   }
   const label=n+'_'+i
   await p.selectOption('#sample',String(n))
   await wait(p,label+'_full')
   const stats=await p.evaluate(()=>{
    const c=document.querySelector('canvas')
    return [document.documentElement.scrollWidth,c.offsetWidth,c.offsetHeight,c.width,c.height,
     [...document.querySelectorAll('fieldset label')].some(t=>!t.textContent||t.scrollWidth>t.clientWidth+1)]
   })
   assert.deepEqual(stats,[w,w,h,w*2,h*2,false],label+' '+JSON.stringify(stats))
   row.presets++;row.targets+=SortGallery.entries[delivery.routes[label].entry].hits.length
   assert.equal(await p.locator('[data-k="original"]').isDisabled(),!a.hero)
   if(!groups[n])continue
   const toggle=async key=>p.locator('input[value="'+key+'"]').tap()
   const original=await digest(p)
   for(const key of groups[n]){
    await toggle(key);assert.notEqual(await digest(p),original,label+'/'+key)
    await toggle(key);assert.equal(await digest(p),original,key);row.checks++
   }
   await p.locator('#hit').tap()
   assert.notEqual(await digest(p),original)
   await p.locator('#hit').tap()
   for(const mode of ['base','original','full']){
    await p.locator('[data-k="'+mode+'"]').tap();await wait(p,label+'_'+mode)
    if(mode==='full')assert.equal(await digest(p),original)
    else assert.notEqual(await digest(p),original)
   }
   await toggle('upper')
   await p.locator('#reset').tap();assert.equal(await digest(p),original)
   row.groups++
  }
  // Resize selection, then immediately switch groups. A late decode must not replace the new view.
  const next=(i+1)%4
  await p.selectOption('#device',String(next));await p.locator('[data-k="L1"]').tap()
  await wait(p,'L1-hero_'+next+'_full')
  assert.equal(await p.locator('#phone').getAttribute('aria-label'),'第 1 关 · '+samples[0].title)
  out.push(row);console.log(row)
 }finally{await p.close()}
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const i of windows.keys())await test(browser,i)
  const p=await page(browser,1070,820,false)
  await wait(p,'L1-hero_0_full')
  await p.locator('[data-k="L56"]').click()
  await p.selectOption('#sample','L56-hover11')
  await wait(p,'L56-hover11_0_full')
  await p.screenshot({path:file('proof/viewer.png'),fullPage:true})
  await p.locator('.trial').click()
  await p.waitForSelector('#screen[data-ready=true]')
  await p.locator('#level-56').click()
  await p.waitForSelector('#screen[data-ready=true][data-level="56"]')
  await p.locator('#view-drag').click()
  await p.waitForSelector('#screen[data-view="drag"]')
  await p.close()
  assert.deepEqual(errors,[])
  json('browser',{browser:browser.version(),mode:'offline mobile emulation',windows:out,errors})
 }finally{await browser.close()}
}
main().catch(e=>{console.error(errors,e);process.exitCode=1})
