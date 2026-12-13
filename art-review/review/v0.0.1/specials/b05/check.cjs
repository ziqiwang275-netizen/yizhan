'use strict'
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {assert,windows,get,file,hash,json}=require('./common.cjs')
async function check(zip){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 const served=new Set(),errors=[],scenes=get('scenes'),d=get('delivery')
 const report={windows,tracks:Object.keys(scenes).length,views:0,toggles:0,steps:0,errors}
 try{
  const p=await browser.newPage({viewport:{width:390,height:845},isMobile:true,hasTouch:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  p.on('requestfailed',req=>errors.push(req.url()))
  if(zip)await p.route('**/*',async route=>{
   const u=new URL(route.request().url()),key=decodeURIComponent(u.pathname.slice(1)),item=zip.file(key)
   if(!item||u.hostname!=='b05.invalid'){errors.push(key);return route.abort()}
   served.add(key)
   const type={html:'text/html',js:'text/javascript',png:'image/png',webp:'image/webp'}[key.split('.').pop()]
   return route.fulfill({contentType:type+(type.startsWith('text/')?'; charset=utf-8':''),body:await item.async('nodebuffer')})
  })
  await p.goto(zip?'https://b05.invalid/index.html':pathToFileURL(file('index.html')).href)
  const ready=name=>p.waitForFunction(k=>document.querySelector('#phone').dataset.ready===k,name,{timeout:5000})
  await ready('stations-weigh_1')
  const shot=async()=>hash(await p.locator('#phone').screenshot())
  for(const [i,win]of windows.entries()){
   const [width,height]=win.split('x').map(Number)
   await p.setViewportSize({width,height});await p.selectOption('#win',String(i))
   await ready((await p.inputValue('#scene'))+'_'+i)
   await p.locator('#fit').tap()
   const small=await p.locator('#phone').boundingBox()
   assert(small.width<width&&small.height<height&&Math.abs(small.width/small.height-width/height)<.003)
   await p.locator('#fit').tap()
   report.fitChecks=(report.fitChecks||0)+1
   for(const [id,s]of Object.entries(scenes)){
    if(await p.inputValue('#scene')!==id)await p.selectOption('#scene',id)
    await ready(id+'_'+i)
    const ok=await p.evaluate(([w,h])=>{
     const c=document.querySelector('#phone'),r=c.getBoundingClientRect()
     return c.width===2*w&&c.height===2*h&&r.width===w&&r.height===h&&Math.abs(r.width/r.height-w/h)<.003&&document.documentElement.scrollWidth<=w
    },[width,height])
    assert(ok,id+' layout '+win)
    report.views++
    if(zip)for(const f of d.routes[id+'_'+i].files)assert(served.has(f),f)
    if(!zip&&['wrap-manual','special-scan','stations-weigh','stations-returns','dispatch-helper','dispatch-daily','lessons-lower'].includes(id)){
     const a=await shot()
     await p.locator('#empty').tap();assert.notEqual(await shot(),a)
     await p.locator('#all').tap();assert.equal(await shot(),a)
     await p.locator('[data-key="signs"]').tap();assert.notEqual(await shot(),a)
     await p.locator('[data-key="signs"]').tap();assert.equal(await shot(),a)
     report.toggles+=2
    }
    if(!zip){
     for(const [j,[ms]]of s.steps.entries()){
      await p.evaluate(([j,ms])=>{document.querySelectorAll('#steps button')[j].click();if(+document.querySelector('#time').value!==ms)throw Error('seek')},[j,ms])
      report.steps++
     }
     await p.locator('#low').evaluate(b=>b.click())
     assert.equal(await p.locator('#low').getAttribute('aria-pressed'),'true')
     await p.locator('#low').evaluate(b=>b.click())
    }
    assert.deepEqual(errors,[])
   }
   await p.locator('#steps button').first().tap()
   await p.locator('#play').tap()
   await p.waitForFunction(()=>+document.querySelector('#time').value>=100,null,{timeout:2500})
   await p.locator('#play').tap()
   assert.equal(await p.locator('#play').textContent(),'播放')
  }
  if(!zip){
   await p.setViewportSize({width:1152,height:936});await p.selectOption('#win','1');await ready('lessons-upper_1')
   await p.selectOption('#scene','stations-weigh');await ready('stations-weigh_1')
   await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:file('proof/viewer.png')})
  }
  assert.deepEqual(errors,[])
 }catch(e){console.error(errors);throw e}finally{await browser.close()}
 return {...report,served:served.size}
}
module.exports=check
if(require.main===module)check().then(r=>{json('browser',r);console.log(r)}).catch(e=>{console.error(e);process.exitCode=1})
