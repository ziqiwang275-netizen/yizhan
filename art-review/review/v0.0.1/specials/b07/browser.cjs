'use strict'
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {assert,file,windows,read,json}=require('./common.cjs')
const errors=[],out=[],delivery=read('delivery')
require('./gallery.js')
const {gallery}=B07Gallery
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
  await wait(p,'0_'+i+'_full')
  assert.equal(await p.locator('#device').inputValue(),String(i))
  const row={window:id,presets:0,groups:0,checks:0,targets:0}
  let current='levels'
  for(const [n,a] of gallery.entries()){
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
   row.presets++;row.targets+=delivery.demand[label].targets.length
   if(![0,13,45].includes(n))continue
   const toggle=async key=>p.locator('input[value="'+key+'"]').tap()
   const original=await digest(p)
   for(const key of ({0:['window','helper','cards','controls'],13:['paper','scrim','parcels','meter'],45:['actor','stats','reward','controls']})[n]){
    // A pause dialog can cover every parcel. Inspect underlying layers with the slip lifted.
    const behind=['parcels','meter'].includes(key)
    if(behind){await p.locator('[data-k="base"]').tap();await wait(p,label+'_base')}
    const visible=behind?await digest(p):original
    await toggle(key);assert.notEqual(await digest(p),visible,label+'/'+key)
    await toggle(key);assert.equal(await digest(p),visible,key);row.checks++
    if(behind){await p.locator('[data-k="full"]').tap();await wait(p,label+'_full')}
   }
   await p.locator('#hit').tap()
   assert.notEqual(await digest(p),original)
   await p.locator('#hit').tap()
   for(const mode of ['base','original','full']){
    await p.locator('[data-k="'+mode+'"]').tap();await wait(p,label+'_'+mode)
    if(mode==='full')assert.equal(await digest(p),original)
    else assert.notEqual(await digest(p),original)
   }
   await toggle('controls')
   await p.locator('#reset').tap();assert.equal(await digest(p),original)
   row.groups++
  }
  // Resize selection, then immediately switch groups. A late decode must not replace the new view.
  const next=(i+1)%4
  await p.selectOption('#device',String(next));await p.locator('[data-k="levels"]').tap()
  await wait(p,'0_'+next+'_full')
  assert.equal(await p.locator('#phone').getAttribute('aria-label'),gallery[0].name)
  out.push(row);console.log(row)
 }finally{await p.close()}
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const i of windows.keys())await test(browser,i)
  const p=await page(browser,1070,820,false)
  await wait(p,'0_0_full')
  await p.locator('[data-k="dialogs"]').click()
  await p.selectOption('#sample','31')
  await wait(p,'31_0_full')
  await p.screenshot({path:file('proof/viewer.png'),fullPage:true})
  await p.close()
  assert.deepEqual(errors,[])
  json('browser',{browser:browser.version(),mode:'offline mobile emulation',windows:out,errors})
 }finally{await browser.close()}
}
main().catch(e=>{console.error(errors,e);process.exitCode=1})
