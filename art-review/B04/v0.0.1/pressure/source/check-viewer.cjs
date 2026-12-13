'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright')
const path=require('node:path'),{pathToFileURL}=require('node:url')
const {layouts,tracks,out,fx}=require('./render.cjs')
const results={browser:'Chrome offline, touch emulation',clips:0,framePairs:0,touchEnds:0,touchCancels:0,pauseConfirm:0,pauseCancel:0,windows:[],links:0,errors:[]}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try {
  const p=await browser.newPage({viewport:{width:1160,height:984},offline:true,hasTouch:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(4800)
  const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href
  p.on('pageerror',e=>results.errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))results.errors.push(r.url().split('?')[0])})
  p.on('console',e=>{if(e.type()==='error')results.errors.push(e.text())})
  const session=await p.context().newCDPSession(p)
  const touch=(type,xy)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[{id:1,x:xy[0],y:xy[1]}]:[]})
  const stage=p.locator('#stage'),state=()=>stage.evaluate(c=>({...c.dataset}))
  const shot=()=>stage.evaluate(c=>{
   const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   let n=1
   for(let k=0;k<data.length;k+=124)n=Math.imul(n^data[k],16777619)
   return n
  })
  const go=t=>p.locator('#seek').evaluate((a,v)=>{a.value=v;a.dispatchEvent(new Event('input'))},t)
  const open=async()=>{await p.goto(url);await p.waitForSelector('#stage[data-ready="1"]')}
  await open()
  assert(await p.isChecked('#low'));assert.equal((await state()).at,'1560');assert.equal(await p.textContent('#play'),'播放')
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.selectOption('#speed','.5');await p.click('#back')
  await p.waitForFunction(()=>+document.querySelector('#stage').dataset.at>20)
  await p.click('#play')
  await p.locator('#beats button').nth(4).click()
  assert.equal((await state()).at,'1510')
  for(const [i,o] of layouts.six.entries()){
   await p.locator('#sizes button').nth(i).click()
   for(const low of [false,true]){
    await p.setChecked('#low',low)
    for(const [id,q]of Object.entries(tracks)){
     await p.click('[data-id="'+id+'"]')
     await go(q.duration)
     const s=await state(),end=q.frames.at(-1)
     assert.deepEqual([s.clip,+s.at,+s.score,+s.combo],[id,q.duration,end.score,end.combo])
     assert.equal(await stage.evaluate(c=>c.width),2*o.W)
     results.clips++
    }
    await p.click('[data-id="rush"]')
    await go(1560)
    const a=await state(),before=await shot()
    assert.deepEqual([+a.score,+a.parts,+a.sum],[56790,low?0:6,8160])
    await go(700);assert.notEqual(await shot(),before)
    await go(1560);assert.equal(await shot(),before);results.framePairs++
    await p.click('#probe')
    const r=await stage.boundingBox(),point=(x,y)=>[r.x+x*r.width/o.W,r.y+y*r.height/o.H]
    const boxes=tracks.rush.frames[0].boxes
    for(const [lane,end]of [[0,'touchEnd'],[1,'touchCancel']]){
     const b=boxes.find(b=>b.l===lane),dest=lane?5:0
     const [x,y,w,h]=o.layout.targets[dest]
     await touch('touchStart',point(fx.px(o,b.p),o.lanes[lane].cy))
     assert.equal((await state()).drag,String(b.id))
     await touch('touchMove',point(x+w/2,y+h*.68))
     await p.waitForFunction(z=>+document.querySelector('#stage').dataset.over===z,dest)
     await touch(end)
     const a=await state()
     assert.deepEqual([a.drag,+a.over,+a.score,+a.at],['',-1,48630,0])
     if(lane)results.touchCancels++
     else results.touchEnds++
    }
    await p.click('#probe')
   }
   await go(1560)
   for(const low of [true,false]){
    await p.setChecked('#low',low)
    const hud=p.locator('#hudPlay'),c=await hud.boundingBox()
    assert(Math.abs(c.width-48)<.1&&Math.abs(c.height-48)<.1)
    const center=[c.x+24,c.y+24]
    const idle=await shot()
    for(const leave of ['touchCancel','out']){
     await touch('touchStart',center)
     await p.waitForFunction(()=>+document.querySelector('#hudPlay').dataset.depth>.93)
     assert.equal(await p.textContent('#play'),'播放')
     assert.notEqual(await shot(),idle)
     assert.deepEqual(await hud.boundingBox(),c)
     if(leave==='out'){
      await touch('touchMove',[c.x-18,c.y+24]);await touch('touchMove',center)
      await touch('touchEnd')
     }else await touch('touchCancel')
     await p.waitForFunction(()=>+document.querySelector('#hudPlay').dataset.depth===0)
     assert.equal(await p.textContent('#play'),'播放')
     assert.equal(await shot(),idle)
     assert.equal((await state()).at,'1560')
     results.pauseCancel++
    }
    await touch('touchStart',center);await touch('touchEnd')
    await p.waitForFunction(()=>+document.querySelector('#stage').dataset.at>1575)
    assert.equal(await p.textContent('#play'),'暂停')
    await touch('touchStart',center);await touch('touchEnd')
    assert.equal(await p.textContent('#play'),'播放')
    await p.waitForFunction(()=>+document.querySelector('#hudPlay').dataset.depth===0)
    await go(1560)
    assert.equal(await shot(),idle)
    results.pauseConfirm+=2
   }
   const clean=await shot()
   for(const host of ['wx','dy']){
    assert(o[host][1]+o[host][3]<=o.hud.y)
    await p.selectOption('#host',host);assert.notEqual(await shot(),clean)
   }
   await p.selectOption('#host','none')
   for(const item of ['safe','hits']){
    await p.check('#'+item);assert.notEqual(await shot(),clean)
    await p.uncheck('#'+item);assert.equal(await shot(),clean)
   }
   await p.check('#gray');assert.equal(await stage.evaluate(c=>c.style.filter),'grayscale(1)');await p.uncheck('#gray')
   await p.setViewportSize({width:o.W,height:o.H})
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await p.locator('#one').evaluate(b=>b.click())
   assert.equal((await stage.boundingBox()).height,o.H)
   await p.locator('#one').evaluate(b=>b.click())
   assert((await stage.boundingBox()).height<=o.H*.67+1)
   await p.setViewportSize({width:1160,height:984})
   results.windows.push(o.id)
  }
  for(const href of ['../index.html','../buttons/index.html']){
   await p.locator('nav a[href="'+href+'"]').click()
   await p.locator('a[href$="pressure/index.html"]').click()
   await p.waitForSelector('[data-ready="1"]')
   assert.equal(p.url(),url);results.links++
  }
  assert.deepEqual(results.errors,[])
  out('source/browser-checks.json',JSON.stringify(results,null,2)+'\n');console.log(results)
 } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

