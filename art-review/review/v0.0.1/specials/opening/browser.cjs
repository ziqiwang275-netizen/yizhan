'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {windows,assert,file,save}=require('./render.cjs')
async function main(){
 const errors=[],pictures=new Set(),checks=[],url=pathToFileURL(file('index.html')).href
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas','--disable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:1260,height:900},deviceScaleFactor:1,hasTouch:true})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,120))})
  page.on('requestfailed',r=>errors.push(r.url().slice(-95)))
  page.on('request',r=>{
   if(!r.url().startsWith('file:'))errors.push('non-local path')
   if(r.resourceType()==='image')pictures.add(r.url())
  })
  await page.goto(url)
  const ready=key=>page.waitForFunction(k=>document.querySelector('#phone').dataset.ready===k,key,{timeout:8000})
  await ready('L99_1')
  await page.screenshot({path:file('proof/viewer.png')})
  for(const [i,win]of windows.entries()){
   const [width,height]=win.split('x').map(Number)
   await page.setViewportSize({width,height})
   await page.selectOption('#win',String(i))
   await ready((await page.inputValue('#stage'))+'_'+i)
   const result=await page.evaluate(async i=>{
    const el=id=>document.getElementById(id),p=el('phone'),g=el('group'),s=el('stage')
    let n=0,tips=0,paused=0,events=0,studies=0
    for(const a of g.options){
     g.value=a.value;g.onchange()
     for(const [j,opt]of [...s.options].entries()){
      if(j){s.value=opt.value;s.onchange()}
      const id=opt.value,expected=id+'_'+i
      for(let step=0;p.dataset.ready!==expected;step++){
       if(step>150||el('status').textContent==='载入失败')throw Error('loading '+expected)
       await new Promise(r=>setTimeout(r,8))
      }
      const box=p.getBoundingClientRect(),r=OpeningData.cases[id]
      if(document.documentElement.scrollWidth>innerWidth||box.width!==innerWidth||Math.abs(box.height-innerHeight)>1)throw Error('size '+expected)
      if(el('play').disabled||el('tip').disabled!==(!r.tip&&!r.lesson&&!r.intro))throw Error('controls '+expected)
      if(r.intro&&el("status").textContent!=="关卡开场")throw Error("intro "+id)
      if(r.lesson&&!r.intro){
       if(+p.dataset.at!==r.lesson.ms)throw Error('pause '+id)
       paused++
      }
      if(r.tip){
       if(el('status').textContent!=='归类提示')throw Error('tip '+id)
       tips++
      }
      n++
      const cue=el('cut')
      const all=[...(r.events||[]),...r.studies]
      if(cue.options.length!==1+all.length)throw Error('list '+id)
      for(const [j,item]of all.entries()){
       cue.value=String(j);cue.onchange()
       for(let step=0;p.dataset.ready!==expected+'_'+j;step++){
        if(step>150||el('status').textContent==='载入失败')throw Error('event '+expected+'/'+j)
        await new Promise(r=>setTimeout(r,6))
       }
       if(!item.stock){studies++;continue}
       if(el('cue').textContent!=='触发'||document.documentElement.scrollWidth>innerWidth||!el('detail').textContent.includes(item.sec+' 秒'))throw Error('cue '+id)
       events++
      }
     }
    }
    return {n,tips,paused,events,studies}
   },i)
   assert.deepEqual(result,{n:107,tips:66,paused:8,events:319,studies:82})
   await page.evaluate(()=>['L3','L61','L42'].forEach(id=>document.querySelector('[data-id="'+id+'"]').click()))
   await ready('L42_'+i)
   await page.tap('#cue');assert.equal(await page.inputValue('#time'),'2910')
   await page.tap('#tip');assert.equal(await page.getAttribute('#tip','aria-pressed'),'false')
   await page.tap('#tip');await page.tap('#low')
   await page.tap('#start')
   await page.tap('#play')
   await page.waitForFunction(()=>+document.querySelector('#phone').dataset.at>20)
   await page.touchscreen.tap(145,165)
   assert.equal(await page.textContent('#play'),'播放')
   await page.tap('#fit');assert((await page.locator('#phone').boundingBox()).height<height*.63)
   await page.tap('#fit')
   await page.tap('#next');await ready('L43_'+i)
   await page.tap('#prev');await ready('L42_'+i)
   checks.push({win,...result})
  }
  assert.equal(pictures.size,require('./summary.json').files)
  assert.deepEqual(errors,[])
  const report={engine:browser.version(),checks,textures:pictures.size,errors}
  console.log(report)
  save('browser.json',JSON.stringify(report,null,2)+'\n')
 }catch(e){console.error(errors.slice(0,5));throw e}
 finally{await browser.close()}
}
main().catch(e=>{console.error(String(e.stack).slice(-1300));process.exitCode=1})
