'use strict'
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {assert,windows,get,file,hash,json}=require('./common.cjs')
async function check(zip){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas','--disable-gpu','--disable-partial-raster','--disable-smooth-scrolling']})
 const served=new Set(),errors=[],scenes=get('scenes'),d=get('delivery')
 const report={windows,tracks:Object.keys(scenes).length,views:0,toggles:0,steps:0,items:0,cards:0,profiles:0,errors}
 try{
  const p=await browser.newPage({viewport:{width:390,height:845},isMobile:true,hasTouch:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
  p.on('requestfailed',req=>errors.push(req.url()))
  if(zip)await p.route('**/*',async route=>{
   const u=new URL(route.request().url()),key=decodeURIComponent(u.pathname.slice(1)),item=zip.file(key)
   if(!item||u.hostname!=='b06.invalid'){errors.push(key);return route.abort()}
   served.add(key)
   const type={html:'text/html',js:'text/javascript',png:'image/png',webp:'image/webp'}[key.split('.').pop()]
   return route.fulfill({contentType:type+(type.startsWith('text/')?'; charset=utf-8':''),body:await item.async('nodebuffer')})
  })
  await p.goto(zip?'https://b06.invalid/index.html':pathToFileURL(file('index.html')).href)
  const ready=name=>p.waitForFunction(k=>document.querySelector('#phone').dataset.ready===k,name,{timeout:5000})
  await ready('fresh-twin_1')
  let firstImage
  const shot=async(init=false)=>{
   await p.evaluate(async()=>{scrollTo(0,0);await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))})
   const pic=await p.locator('#phone').screenshot()
   if(init)firstImage=pic
   return hash(pic)
  }
  async function compare(expected){
   const got=await shot()
   if(got!==expected){
    const sharp=require('sharp')
    const before=await sharp(firstImage).removeAlpha().raw().toBuffer()
    const {data,info}=await sharp(await p.locator('#phone').screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true})
    let top=9999,bot=0,left=999,right=0,changed=0,max=0
    for(let j=0;j<data.length;j++)if(data[j]!=before[j]){let x=Math.floor(j/3)%info.width,y=Math.floor(j/3/info.width);changed++;max=Math.max(max,Math.abs(data[j]-before[j]));top=Math.min(top,y);bot=Math.max(bot,y);left=Math.min(left,x);right=Math.max(right,x)}
    console.log(await p.locator('#status').textContent(),info,changed,max,[left,top,right,bot],await p.inputValue('#time'))
   }
   assert.equal(got,expected)
  }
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
    const profile=async k=>{
     await p.waitForFunction(key=>document.querySelector('#phone').dataset.profile===key&&document.querySelector('#phone').dataset.ready,k,{timeout:5000})
     report.profiles++
    }
    await profile('play')
    if(zip){
     const changes=await p.evaluate(()=>{
      const canvas=document.getElementById('phone'),ctx=canvas.getContext('2d')
      const pixels=()=>new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer)
      const start=pixels(),changed=()=>pixels().some((px,i)=>px!==start[i])
      const seq=[]
      for(const sel of ['#empty','#all','[data-key="signs"]','[data-key="signs"]']){
       document.querySelector(sel).click();seq.push(changed())
      }
      return seq
     })
     assert.deepEqual(changes,[true,false,true,false],id+' full-resolution restoration')
     report.toggles+=2
    }
    if(!zip&&['promo-five','fresh-twin','night-open','mega-arrival','modes-easy','modes-heavy_express','modes-dual_turbo'].includes(id)){
     console.log(i,id)
     const a=await shot(true)
     await p.locator('#empty').tap();assert.notEqual(await shot(),a)
     await p.locator('#all').tap();await compare(a)
     await p.locator('[data-key="signs"]').tap();assert.notEqual(await shot(),a)
     await p.locator('[data-key="signs"]').tap();await compare(a)
     report.toggles+=2
    }
    if(!zip){
     for(const [j,[ms]]of s.steps.entries()){
      await p.evaluate(([j,ms])=>{document.querySelectorAll('#steps button')[j].click();if(+document.querySelector('#time').value!==ms)throw Error('seek')},[j,ms])
      report.steps++
     }
     await p.locator('#low').evaluate(b=>b.click())
     await profile('reduced')
     assert.equal(await p.locator('#low').getAttribute('aria-pressed'),'true')
     await p.locator('#low').evaluate(b=>b.click())
     await profile('play')
    }
    if(s.items){
     assert.equal(await p.locator('#goods option').count(),s.items.length+1)
     if(!zip){
      await p.evaluate(()=>{const menu=document.getElementById('goods')
       for(const item of menu.options){menu.value=item.value;menu.onchange()}
      })
      report.items+=s.items.length
     }
    }
    if(s.group==='modes'){
     for(const k of ['entry','pause','end','play']){
      await p.selectOption('#stage',k)
      await profile(k)
      if(k!=='play')report.cards++
     }
    }
    if(zip)for(const f of d.routes[id+'_'+i].files)assert(served.has(f),f)
    assert.deepEqual(errors,[])
   }
   await p.locator('#steps button').first().tap()
   await p.locator('#play').tap()
   await p.waitForFunction(()=>+document.querySelector('#time').value>=100,null,{timeout:2500})
   await p.locator('#play').tap()
   assert.equal(await p.locator('#play').textContent(),'播放')
  }
  if(!zip){
   await p.setViewportSize({width:1152,height:936});await p.selectOption('#win','1');await ready('modes-brisk_1')
   await p.selectOption('#scene','fresh-twin');await ready('fresh-twin_1')
   await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:file('proof/viewer.png')})
  }
  assert.deepEqual(errors,[])
 }catch(e){console.error(errors);throw e}finally{await browser.close()}
 return {...report,served:served.size}
}
module.exports=check
if(require.main===module)check().then(r=>{json('browser',r);console.log(r)}).catch(e=>{console.error(e);process.exitCode=1})
