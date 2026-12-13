'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {root,save,windows}=require('./bake.cjs'),path=require('node:path'),assert=require('node:assert/strict')
const fs=require('node:fs'),sharp=require('sharp')
const screens=require('./windows.json'),fx=require('./motion.js')
// The first three logical rows under the middle wallet must read as clear sky.
// Compare decoded WebP against the clean B02 scene, allowing compression noise.
async function checkSky(){
 const page=fs.readFileSync(path.join(root,'index.html'),'utf8')
 const art=JSON.parse(page.match(/id="art" type="application\/json">([\s\S]+?)<\/script>/)[1])
 const errors={}
 for(const {W,top,id,images} of art){
  const scene=windows.find(w=>w.id===id).layers.back.src
  const back=await sharp(path.join(root,'../../../B02/v0.0.1',scene))
   .extract({left:0,top:top*3,width:W*3,height:135}).resize({width:W*2}).removeAlpha().raw().toBuffer()
  const shop=await sharp(Buffer.from(images.shop.split(',')[1],'base64'))
   .extract({left:0,top:0,width:W*2,height:6}).removeAlpha().raw().toBuffer()
  let sum=0,count=0
  for(let y=0;y<6;y++)for(let x=Math.round(W*.9);x<Math.round(W*1.2);x++)for(let c=0;c<3;c++){
   const i=(y*W*2+x)*3+c
   sum+=(back[i]-shop[i])**2;count++
  }
  const rmse=Math.sqrt(sum/count)
  assert(rmse<3,id+' wallet shadow in button crop: '+rmse)
  errors[id]=+rmse.toFixed(3)
 }
 assert.deepEqual(Object.keys(errors),screens.map(s=>s.id))
 return errors
}
async function test(){
 const down=fx.retarget({from:0,to:0,t:0},true,0),up=fx.retarget(down,false,70)
 assert(fx.value(down,16)>0&&fx.value(down,69)<1)
 assert.equal(fx.value(down,70),1)
 assert(fx.value(up,179)>0)
 assert.equal(fx.value(up,180),0)
 const interrupted=fx.retarget(up,true,91)
 assert.equal(fx.value(interrupted,91),fx.value(up,91))
 for(const age of [0,1,6,16,42,69,70,90]){
  const confirmed=fx.retarget(down,false,age,true),cancelled=fx.retarget(down,false,age)
  assert.equal(fx.value(confirmed,age),fx.value(down,age))
  assert.equal(fx.value(confirmed,Math.max(70,age)),1)
  assert.equal(fx.value(confirmed,Math.max(70,age)+110),0)
  assert.equal(fx.value(cancelled,age+110),0)
  assert(fx.value(cancelled,age+12)<=fx.value(down,age))
  const repeat=fx.retarget(confirmed,true,age+6)
  assert.equal(fx.value(repeat,age+6),fx.value(confirmed,age+6))
 }
 const result={timings:fx.timings,skyRGBError:await checkSky(),errors:[],screens:[]}
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const {W,H0,id,items} of screens){
   const p=await browser.newPage({viewport:{width:W,height:H0},hasTouch:true,offline:true,reducedMotion:'no-preference'})
   p.setDefaultTimeout(3500)
   p.on('pageerror',e=>result.errors.push(e.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))result.errors.push('Unexpected network')})
   await p.goto(pathToFileURL(path.join(root,'index.html')).href)
   const read=()=>p.evaluate(()=>({...document.querySelector('#screen').dataset}))
   await p.waitForSelector('#screen[data-ready=true][data-size="'+id+'"]')
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   const session=await p.context().newCDPSession(p)
   const touch=(type,pt)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{id:1,...pt}]:[]})
   const b=i=>p.locator('#hit-'+items[i].id),box=i=>b(i).boundingBox()
   const bounds=await Promise.all(items.map((_,i)=>box(i)))
   const pt=({x,y,width,height})=>({x:x+width/2,y:y+height/2})
   const click=sel=>p.tap(sel)
   for(const [i,r] of bounds.entries()){
    assert(r.width>=48&&r.height>=48&&r.x>=0&&r.x+r.width<=W&&r.y>=0&&r.y+r.height<=H0)
    assert(Math.abs(r.width-items[i].w)<.05&&Math.abs(r.height-items[i].h)<.05)
    for(const q of bounds.slice(0,i))assert(Math.max(q.x-r.x-r.width,r.x-q.x-q.width,r.y-q.y-q.height,q.y-r.y-r.height)>=7.98)
    await touch('touchStart',pt(r));await p.waitForFunction(()=>document.querySelector('#screen').dataset.press==='1')
    assert.deepEqual(await box(i),r)
    await touch('touchEnd')
    if(i<3)assert.equal((await read()).chosen,String(i))
   }
   assert.equal((await read()).state,'pending')
   await b(3).tap({force:true})
   assert.equal((await read()).count,'4')
   await p.waitForSelector('#screen[data-state=ready]')
   const start=pt(bounds[3])
   for(const action of ['outside','cancel','esc']){
    await touch('touchStart',start)
    if(action==='outside'){
     await touch('touchMove',{x:3,y:start.y})
     await touch('touchMove',start)
     await touch('touchEnd')
    }else if(action==='cancel')await touch('touchCancel')
    else {await p.keyboard.press('Escape');await touch('touchEnd')}
    await p.waitForFunction(()=>document.querySelector('#screen').dataset.press==='0')
    assert.equal((await read()).count,'4',action)
    assert.equal((await read()).owner,'')
    assert.deepEqual(await box(3),bounds[3])
   }
   for(const key of ['disabled','pending']){
    await click('button[data-state="'+key+'"]')
    for(let i=0;i<4;i++)await b(i).tap({force:true})
    assert.equal((await read()).count,'4')
    assert.equal((await read()).state,key)
    assert.equal((await read()).chosen,'2')
   }
   await click('button[data-state=ready]')
   await click('#hits')
   await p.emulateMedia({reducedMotion:'reduce'})
   await p.waitForFunction(()=>document.querySelector('#low').checked)
   await touch('touchStart',pt(bounds[0]))
   assert.equal((await read()).press,'1')
   await touch('touchEnd')
   assert.equal((await read()).press,'0')
   await b(1).focus();await p.keyboard.press('Space')
   assert.equal((await read()).count,'6')
   assert.equal((await read()).chosen,'1')
   // Check sub-frame taps under a deterministic clock, using actual Chrome
   // pointer dispatch. No timing-dependent screenshots or arbitrary sleeps.
   await p.emulateMedia({reducedMotion:'no-preference'})
   await p.waitForFunction(()=>!document.querySelector('#low').checked)
   await click('#hits')
   await p.clock.install({time:new Date('2026-12-12T00:00:00.000Z')})
   await p.clock.pauseAt(new Date('2026-12-12T00:00:01.000Z'))
   const tick=ms=>p.clock.runFor(ms)
   const tap=async i=>{await touch('touchStart',pt(bounds[i]));await touch('touchEnd')}
   const pixels=i=>p.evaluate(index=>{
     const c=document.querySelector('canvas'),g=c.getContext('2d')
     const b=document.querySelectorAll('#screen button')[index].getBoundingClientRect(),r=c.getBoundingClientRect()
     const k=c.width/r.width
     const {data}=g.getImageData((b.x-r.x)*k,(b.y-r.y)*k,b.width*k,b.height*k)
     let sum=2166136261
     for(const byte of data)sum=Math.imul(sum^byte,16777619)
     return sum>>>0
   },i)
   // Warm the readback path before comparing hashes. Chrome can switch from
   // GPU to software interpolation after the first two getImageData calls.
   await pixels(1);await pixels(1)
   await p.evaluate(()=>{const h=document.querySelector('#hits');h.click();h.click()})
   const atRest=await pixels(1)
   await tap(1)
   assert.equal((await read()).count,'7','same-frame choice')
   await tick(65)
   const peak=Number((await read()).press)
   assert(peak>.95,'same-frame tap was not visible')
   assert.notEqual(await pixels(1),atRest)
   assert.deepEqual(await box(1),bounds[1])
   await tick(145)
   assert.equal((await read()).press,'0')
   assert.equal(await pixels(1),atRest)
   for(const i of [0,2,0]){
      await tap(i);assert.equal((await read()).chosen,String(i));await tick(21)
   }
   const overlapping=(await read()).depths.split(',').map(Number)
   assert(overlapping[0]>0&&overlapping[2]>0,'switch lost the previous key travel')
   await tick(215)
   assert.equal((await read()).press,'0')
   assert.equal((await read()).count,'10')
   await tap(3)
   assert.equal((await read()).count,'11')
   assert.equal((await read()).state,'pending')
   await tick(64)
   assert(Number((await read()).press)>.95)
   await tap(3);await tap(2)
   await tick(1015)
   assert.equal((await read()).state,'pending')
   assert.equal((await read()).count,'11')
   await tick(1)
   assert.equal((await read()).state,'ready')
   await touch('touchStart',start);await tick(18);await touch('touchCancel')
   const abortDepth=Number((await read()).press)
   await tick(42)
   assert(Number((await read()).press)<abortDepth)
   await tick(150)
   assert.equal((await read()).press,'0')
   await touch('touchStart',start)
   await p.evaluate(()=>document.querySelector('#low').click())
   await touch('touchEnd')
   assert.equal((await read()).count,'11')
   assert.equal((await read()).owner,'')
   const flat=await pixels(0)
   await tap(0)
   assert.equal((await read()).press,'0')
   assert.equal((await read()).rim,'0')
   const marked=await pixels(0)
   assert.notEqual(marked,flat)
   await tick(61)
   assert.equal(await pixels(0),marked)
   await tick(40)
   assert.equal(await pixels(0),flat)
   assert.equal((await read()).rim,'')
   await tap(3)
   assert.equal((await read()).state,'pending')
   const waiting=await pixels(3)
   await tick(500)
   assert.notEqual(await pixels(3),waiting)
   const still=await pixels(3)
   await tick(370)
   assert.equal(await pixels(3),still)
   assert.equal((await read()).count,'13')
   await p.clock.resume()
   await p.selectOption('#size',id==='360x640'?'390x845':'360x640')
   await p.waitForSelector('#screen[data-ready=true]')
   assert.notEqual((await read()).size,id)
   assert.equal((await read()).state,'ready')
   assert.equal((await read()).press,'0')
   result.screens.push({id,sameFramePeak:peak,fastSwitch:overlapping,minHeight:Math.min(...bounds.map(r=>r.height)),bounds,actions:13,rejected:16,checks:['touch','fixed bounds','repeat','drag-out and back','touchcancel','Escape','disabled','pending','reduced motion','Space','resize','same-frame pixels','rapid switch','pending 1079/1080','interrupted press','reduced motion toggle','stationary reduced outline']})
   console.log(id,'OK')
   await p.close()
  }
  assert.deepEqual(result.errors,[])
  save('checks.json',JSON.stringify(result,null,2)+'\n')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
