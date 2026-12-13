'use strict'
const {chromium}=require('playwright')
const {windows,assert,fs,path}=require('../b13/phase3/source.cjs')
const {pathToFileURL,fileURLToPath}=require('node:url')
const routes=require('../b06/delivery.json').routes
const root=path.resolve(__dirname,'../../../../..')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 const errors=[],checks=[]
 try{
  for(const [i,win]of windows.entries())for(const batch of ['b04','b05','b06']){
   const [width,height]=win.split('x').map(Number),seen=new Set()
   const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'})
   p.setDefaultTimeout(6500)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('requestfailed',r=>errors.push(r.url()))
   p.on('request',r=>{
    if(!r.url().startsWith('file:'))errors.push(r.url())
    else if(r.resourceType()==='image')seen.add(path.relative(root,fileURLToPath(r.url())).replaceAll('\\','/'))
   })
   const url=pathToFileURL(path.resolve(__dirname,'../'+batch+'/index.html')).href
   const ready=(phase,id)=>p.waitForFunction(([phase,id])=>{
    const d=document.querySelector('#phone').dataset
    return d.ready&&(!id||d.ready===id)&&(!phase||d.profile===phase)
   },[phase,id])
   await p.goto(url);await ready()
   assert.equal(await p.inputValue('#win'),String(i))
   const c=p.locator('#phone'),rect=await c.boundingBox()
   assert.deepEqual([rect.width,rect.height],[width,height])
   assert.equal(await p.locator('#low').getAttribute('aria-pressed'),'true')
   const check={win,batch,width:rect.width,height:rect.height}
   if(batch==='b06'){
    const initial=routes['fresh-twin_'+i]
    assert.deepEqual([...seen].sort(),initial.core.slice().sort())
    seen.clear()
    const id='modes-dual_turbo_'+i,r=routes[id]
    await p.selectOption('#scene',r.id);await ready('reduced',id)
    assert(!r.wind.length)
    const forbidden=r.cards.pause.filter(f=>!r.core.includes(f))
    assert(forbidden.length&&!forbidden.some(f=>seen.has(f)))
    check.deferred=forbidden.length
    await p.locator('#low').tap();await ready('play',id)
    assert(![...seen].some(f=>f.includes('/under/')))
    await p.evaluate(()=>{
     const stage=document.querySelector('#stage')
     for(const s of ['entry','end','play','pause']){stage.value=s;stage.onchange()}
    })
    await ready('pause',id)
    await p.locator('#play').tap()
    await ready('play',id)
    await p.waitForFunction(()=>+document.getElementById('time').value>2100)
    await c.tap()
    assert.equal(await p.locator('#play').textContent(),'播放')
    check.retry='pause to play'
   }
   checks.push(check);await p.close()
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync(path.resolve(__dirname,'mobile.json'),JSON.stringify({browser:browser.version(),dpr:2,checks,errors},null,2)+'\n')
  console.log(checks.length,'mobile checks')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
