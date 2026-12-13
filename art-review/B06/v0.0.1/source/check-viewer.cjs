'use strict'
// Chrome file:// tests. CDP touch events use the actual canvas coordinates at 1:1.
// Control-panel switches below the full-bleed preview use ordinary DOM clicks.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {src,out,layouts,fx}=require('./render.cjs')
const ids=['four','dense','five','reveal','clothes']
const expected={four:0,dense:1,five:4,reveal:2,clothes:3}
const errors=[]
const center=([x,y,w,h])=>[x+w/2,y+h/2]
async function device(browser,{W,H},index){
 const low=!!(index%2)
 const p=await browser.newPage({viewport:{width:W,height:H},offline:true,hasTouch:true,reducedMotion:low?'reduce':'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 p.setDefaultTimeout(7000)
 const result={W,H,low,gestures:0,scans:0,cancels:0,wrong:0,success:0,jumps:0,boundaries:0,mediaCancels:0,wrongOnly:0,details:{}}
 const stage=p.locator('#stage')
 const click=s=>p.locator(s).evaluate(el=>el.click())
 const state=()=>stage.evaluate(c=>({...c.dataset,at:document.getElementById('seek').value}))
 const until=step=>p.waitForFunction(step=>document.getElementById('stage').dataset.step===step,step)
 const seek=ms=>p.locator('#seek').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},ms)
 let id
 const check=async expected=>{
  const s=await state()
  for(const [k,v]of Object.entries(expected))assert.equal(s[k],String(v),id+' '+k+' '+JSON.stringify(s))
  return s
 }
 try{
  await p.goto(pathToFileURL(src('index.html')).href)
  await p.waitForSelector('[data-ready="1"]')
  assert.deepEqual(await stage.boundingBox(),{x:0,y:0,width:W,height:H})
  assert.equal(await p.locator('#low').getAttribute('aria-pressed'),String(low))
  const pause=await p.locator('#pause').boundingBox(),compact=await p.locator('#compact').boundingBox()
  assert.deepEqual([pause.width,pause.height],[48,48])
  assert(compact.width>=64&&compact.height>=44&&compact.x+compact.width<pause.x)
  const client=await p.context().newCDPSession(p)
  const touch=(type,pt)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{id:1,x:pt[0],y:pt[1]}]:[]})
  const down=pt=>touch('touchStart',pt),move=pt=>touch('touchMove',pt)
  const up=async cancel=>{await touch(cancel?'touchCancel':'touchEnd');result.gestures++}
  const tap=async pt=>{await down(pt);await up()}
  const choose=mode=>click('#modes [data-key="'+mode+'"]')
  for(id of ids){
   const o=layouts[fx.family(id)][index],z=expected[id],q=fx.timing(id)
   const hit=[o.hero.x,o.hero.y],grace=[o.hero.x+W*940/1080*.20,o.hero.y]
   const col=(z,top)=>center(o.layout.cells[z].at(top?-1:0))
   const bad=col(z===0?o.layout.cells.length-1:0,false),bottom=col(z,false),top=col(z,true)
   const end=id==='four'?'pack':'land'
   const begin=async()=>{
    await choose(id)
    await check({mode:id,trial:true,paused:false})
    if(id==='reveal'){
     await check({step:'hidden',at:600,zone:''})
     await tap([o.hero.x+W*940/1080/o.lanes[0].seconds,o.hero.y])
     await until('scan');await check({step:'scan',zone:''})
     await until('ready')
     result.scans++
    }
    const ready=await check({step:'ready',at:q.start,graced:false,zone:z,score:o.hud.score,combo:o.hud.combo})
    assert(Math.abs(+ready.x-hit[0])<.01)
    return ready
   }
   const drag=async(from,to,prior,cancel=false)=>{
    await down(from);await move(to)
    await check({step:'drag',score:prior.score,combo:prior.combo})
    await up(cancel)
   }
   const back=async(prior,cancel)=>{
    await until(cancel?'back':'wrong')
    await until('ready')
    const graced=cancel||prior.graced==='true'
    const st=await check({step:'ready',score:prior.score,combo:cancel?prior.combo:0,graced})
    if(cancel)result.cancels++;else result.wrong++
    assert(Math.abs(+st.x-(graced?grace:hit)[0])<.01,id+' only cancellation changes belt position')
    return st
   }
   const delivered=async(prior)=>{
    await until(end)
    const rewards=o.rewards
    const reward=prior.graced==='true'?(+prior.combo===0?rewards.retry:rewards.back)
      :(+prior.combo===0?rewards.wrongOnly:rewards.direct)
    const s=await check({combo:reward.combo,score:+prior.score+reward.score})
    assert(+s.score>+prior.score)
    result.success++
    return {gain:+s.score-prior.score,combo:+s.combo,step:s.step}
   }
   const start=await begin()
   if(id==='four'){
    await p.tap('#pause');await check({paused:true})
    await down(hit);await move(bottom);await up()
    await check({paused:true,step:'ready',score:start.score,graced:false})
    await p.tap('#pause');await check({paused:false})
   }
   // A neighbouring belt item must not capture the selected parcel.
   await down([hit[0]-W*940/1080/7,hit[1]])
   await check({step:'ready',score:start.score,graced:false})
   await up()
   await drag(hit,bottom,start,true)
   const cancelled=await back(start,true)
   await drag(grace,bad,cancelled)
   const miss=await back(cancelled,false)
   await drag(grace,top,miss)
   const retry=await delivered(miss)
   // Two wrong drops stay at the original position and do not consume grace.
   const untouched=await begin()
   await drag(hit,bad,untouched)
   const firstWrong=await back(untouched,false)
   await drag(hit,bad,firstWrong)
   const wrongAgain=await back(firstWrong,false)
   await drag(hit,top,wrongAgain)
   const wrongOnly=await delivered(wrongAgain)
   assert.equal(wrongOnly.combo,1)
   result.wrongOnly++
   const second=await begin()
   await drag(hit,bad,second)
   const initialMiss=await back(second,false)
   await drag(hit,bottom,initialMiss,true)
   const returned=await back(initialMiss,true)
   await drag(grace,bottom,returned)
   const retryBottom=await delivered(returned)
   assert.deepEqual(retry,retryBottom)
   // Flip the actual system preference while dragging over a valid target.
   // Even after the old pointer is released it must not commit. A second
   // cancellation on the restored item cannot grant another 20% offset.
   const held=await begin()
   await down(hit);await move(top);await check({step:'drag'})
   const motion=async flag=>{
    await p.emulateMedia({reducedMotion:flag?'reduce':'no-preference'})
    await p.waitForSelector('#low[aria-pressed="'+flag+'"]',{state:'attached'})
   }
   await motion(!low);await up();await until('ready')
   const interrupted=await check({score:held.score,combo:held.combo,graced:true})
   assert(Math.abs(+interrupted.x-grace[0])<.01)
   result.mediaCancels++;result.cancels++
   await motion(low)
   await drag(grace,bottom,interrupted,true)
   const repeated=await back(interrupted,true)
   await drag(grace,top,repeated)
   const afterInterrupt=await delivered(repeated)
   const fresh=await begin()
   await drag(hit,index%2?top:bottom,fresh)
   const ordinary=await delivered(fresh)
   if(id==='clothes')assert.deepEqual([ordinary.gain,wrongOnly.gain,retry.gain,afterInterrupt.gain],[10,10,13,13])
   const marks=fx.marks(id)
   assert.equal(await p.locator('#marks button').count(),marks.length)
   for(const [j,[at]]of marks.entries()){
    await click('#marks button:nth-child('+(j+1)+')')
    await check({at,paused:true,trial:false,mode:id})
    result.jumps++
   }
   for(const [at,step]of [[q.start-1,'ready'],[q.start,'drag'],[q.land-1,'drag'],[q.land,end]]){
    await seek(at)
    const snap=await check({at,paused:true,trial:false,step})
    if(at===q.land)assert.equal(+snap.score,+fresh.score+ordinary.gain)
    else assert.equal(+snap.score,+fresh.score)
    result.boundaries++
   }
   result.details[id]={zone:z,firstX:hit[0],returnX:grace[0],retry,ordinary,wrongOnly,wrongX:+wrongAgain.x,afterInterrupt}
  }
  await p.tap('#compact')
  assert((await stage.boundingBox()).width<W)
  await p.tap('#modes [data-key="dense"]')
  await check({mode:'dense'})
  const fit=await p.evaluate(()=>{
   const r=[...document.querySelectorAll('section button,section select,section input')].map(el=>el.getBoundingClientRect())
   return {width:document.documentElement.scrollWidth,minWidth:Math.min(...r.map(a=>a.width)),minHeight:Math.min(...r.map(a=>a.height))}
  })
  assert(fit.width<=W&&fit.minWidth>=44&&fit.minHeight>=44,JSON.stringify(fit))
  result.controlSize=fit
  await click('#wx');await click('#dy')
  assert.equal(await p.locator('#wx').getAttribute('aria-pressed'),'false')
  assert.equal(await p.locator('#dy').getAttribute('aria-pressed'),'true')
  await click('#gray')
  assert.equal(await stage.evaluate(c=>c.style.filter),'grayscale(1)')
  await click('#low')
  assert.equal(await p.locator('#low').getAttribute('aria-pressed'),String(!low))
  await click('#hits')
  await click('#full')
  assert.deepEqual(await stage.boundingBox(),{x:0,y:0,width:W,height:H})
  await choose('five')
  await click('#play');await until('drag');await click('#play')
  const paused=await check({trial:false,paused:true})
  await p.waitForTimeout(120)
  await check({at:paused.at,paused:true})
  result.controls={pause:true,compact:true,playback:true,lowMotion:true,grayscale:true,capsules:true}
  return result
 }catch(e){
  console.error(W,H,id,await state().catch(()=>null))
  throw e
 }finally{await p.context().close()}
}
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const sizes=[]
  for(let i=0;i<4;i+=2){
   const pair=await Promise.all([i,i+1].map(q=>device(b,layouts.four[q],q)))
   sizes.push(...pair)
  }
  assert.deepEqual(errors,[])
  const summary={}
  for(const k of ['gestures','scans','cancels','wrong','success','jumps','boundaries','mediaCancels','wrongOnly'])summary[k]=sizes.reduce((a,v)=>a+v[k],0)
  const report={environment:'Chrome '+b.version()+', offline, CDP touch emulation',sizes,...summary,errors}
  out('checks/viewer.json',JSON.stringify(report,null,2)+'\n')
  console.log(summary,errors)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

