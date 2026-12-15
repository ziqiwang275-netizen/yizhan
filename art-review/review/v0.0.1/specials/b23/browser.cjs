'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {file,assert,save}=require('./source.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1240,height:930},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,145))}})
  page.setDefaultTimeout(8000)
  await page.goto(pathToFileURL(file('index.html')).href)
  const key=(group,k)=>page.locator('#'+group+' [data-key="'+k+'"]')
  const go=async(group,k)=>{
   const b=key(group,k)
   await b.click()
   await page.waitForFunction(()=>!/正在|失败/.test(document.querySelector('#status').textContent))
   assert.equal(await b.getAttribute('aria-pressed'),'true')
  }
  await page.waitForSelector('#scenes [aria-pressed=true]')
  await go('scenes',4)
  const scrub=ms=>page.locator('#seek').fill(String(ms))
  await scrub(855)
  await page.screenshot({path:file('viewer.png'),fullPage:true})
  let count=0
  for(const [i,win] of OpeningData.windows.entries()){
   const [width,height]=win.split('x').map(Number)
   await page.setViewportSize({width,height})
   await page.selectOption('#size',String(i))
   for(let j=0;j<9;j++){
    await go('scenes',j)
    if([1,2,5].includes(j)){
     await page.click('#sign')
     assert.equal(await page.textContent('#sign'),'查看挂牌')
     await page.click('#sign')
    }
    const dims=await page.evaluate(()=>{
     const c=document.getElementById('after')
     return [c.width,c.height,document.body.scrollWidth<=innerWidth]
    })
    assert.deepEqual(dims,[width*2,height*2,true])
    const stats=await require('sharp')(await page.locator('#after').screenshot()).stats()
    assert(stats.entropy>3)
    count++
   }
  }
  for(const name of Object.keys(Actor24.takes))await go('takes',name)
  await page.click('#compare');assert(await page.locator('#before').isVisible())
  await page.click('#compare');await page.click('#zoom')
  assert(await page.locator('#after').evaluate(c=>c.clientWidth===c.width))
  await page.click('#zoom')
  await go('takes','chain')
  await scrub(1680)
  await page.click('#play');await page.waitForTimeout(215)
  assert(Number(await page.inputValue('#seek'))<1680)
  await scrub(314)
  const ink=async()=>(await page.locator('#stage').screenshot()).toString('base64')
  const paused=await ink()
  await page.waitForTimeout(150);assert.equal((await ink())===paused,true)
  await page.click('#restart');await page.waitForTimeout(175);assert.notEqual(await page.inputValue('#seek'),'314')
  await page.click('#low');await scrub(500)
  const still=await ink();await scrub(1020);assert.equal((await ink())===still,true)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await page.waitForSelector('#scenes [aria-pressed=true]')
  assert(await page.isChecked('#low'))
  await page.evaluate(()=>{for(const i of [1,5,7,2,0])document.querySelectorAll('#scenes button')[i].click()})
  await page.waitForFunction(()=>document.querySelector('#title').textContent==='首页'&&!document.querySelector('#status').textContent.includes('正在'))
  assert.deepEqual(errors,[])
  const report={browser:browser.version(),phoneLayouts:count,actions:Object.keys(Actor24.takes).length,checks:['scrub','pause','restart','playAfterEnd','reduced','systemReduced','rapidSelection','compare','2x','toggleSign'],errors}
  console.log(report);save('browser.json',JSON.stringify(report,null,2)+'\n')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
