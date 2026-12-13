'use strict'
// Offline artwork review: viewport-scale CDP gestures on the real canvas, DOM
// controls for the scene picker and time ruler that live below the full view.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {items,src,json}=require('./base.cjs')
const {layouts,fx}=require('./render.cjs')
const specs={
 open:{level:61,first:10,lane:1},
 scan:{level:70,first:10,lane:0},
 rush:{level:80,first:23,lane:1}
}
const center=([x,y,w,h])=>[x+w/2,y+h/2]
const errors=[]
const counters=['gestures','cancels','wrong','success','picks','jumps','boundaries','otherBelt','scans','masked','escape','mediaCancels','wrongOnly']
async function device(browser,{W,H},index){
 const low=!!(index%2)
 const p=await browser.newPage({viewport:{width:W,height:H},offline:true,hasTouch:true,reducedMotion:low?'reduce':'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 p.setDefaultTimeout(8000)
 const result={W,H,low,details:{}}
 for(const k of counters)result[k]=0
 const stage=p.locator('#stage')
 const click=s=>p.locator(s).evaluate(el=>el.click())
 const state=()=>stage.evaluate(c=>({...c.dataset,at:document.getElementById('seek').value,selected:document.getElementById('goods').value}))
 const until=step=>p.waitForFunction(step=>document.getElementById('stage').dataset.step===step,step)
 const seek=ms=>p.locator('#seek').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},ms)
 const choose=mode=>click('#modes [data-key="'+mode+'"]')
 let id
 const check=async expected=>{
  const s=await state()
  for(const [k,v]of Object.entries(expected))assert.equal(s[k],String(v),id+' '+k+' '+JSON.stringify(s))
  return s
 }
 try{
  await p.goto(pathToFileURL(src('index.html')).href)
  await p.waitForSelector('[data-ready="1"]')
  // Sample final DOM state for every draw, including intermediate frames of
  // the scan. Other modes legitimately mention this item in their controls.
  await stage.evaluate((el,name)=>{
   const $=id=>document.getElementById(id)
   window.scanReview={leaks:[],hidden:0,scan:0}
   const observer=new MutationObserver(()=>{
    const d=el.dataset,s=window.scanReview
    if(d.mode!=='scan'||!['hidden','scan'].includes(d.step))return
    const goods=$('goods'),shown=[goods.selectedOptions[0]?.textContent,el.getAttribute('aria-label'),
     ...['title','hint','facts','status'].map(k=>$(k).textContent)].join(' ')
    s[d.step]++
    if(d.item||d.zone||goods.value||!goods.disabled||shown.includes(name))s.leaks.push([d.step,$('seek').value,shown])
   })
   observer.observe(el,{attributes:true,attributeFilter:['data-step','data-item','data-zone','data-x']})
  },items[10].name)
  const fullBox={x:0,y:0,width:W,height:H}
  assert.deepEqual(await stage.boundingBox(),fullBox)
  assert.equal(await p.locator('#low').getAttribute('aria-pressed'),String(low))
  const pause=await p.locator('#pause').boundingBox(),compact=await p.locator('#compact').boundingBox()
  assert.deepEqual([pause.width,pause.height],[48,48])
  assert(compact.width>=64&&compact.height>=44&&compact.x+compact.width<pause.x)
  const client=await p.context().newCDPSession(p)
  const touch=(type,pt)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{id:1,x:pt[0],y:pt[1]}]:[]})
  const down=pt=>touch('touchStart',pt),move=pt=>touch('touchMove',pt)
  const up=async cancel=>{await touch(cancel?'touchCancel':'touchEnd');result.gestures++}
  for(id of Object.keys(specs)){
   const {level,first,lane}=specs[id],o=layouts[id][index],q=fx.timing(id),scan=id==='scan'
   const cols=6
   assert.deepEqual([o.level,o.rack.cols,o.rack.rows,o.lanes.length,q.scan,q.reveal,q.start,q.land],[level,6,6,2,320,920,1260,2160])
   assert.equal(o.hero.y,o.lanes[lane].cy)
   const hit=[o.hero.x,o.hero.y],grace=[hit[0]+W*940/1080*.20,hit[1]]
   const col=(z,top)=>center(o.layout.cells[z].at(top?-1:0))
   const z=items[first].zone,bad=col(z===0?cols-1:0),bottom=col(z),top=col(z,true)
   const ready=async item=>{
    const s=await check({mode:id,trial:true,paused:false,item,selected:item,step:'ready',at:q.start,
     graced:false,zone:items[item].zone,score:o.hud.score,combo:o.hud.combo})
    assert(Math.abs(+s.x-hit[0])<.01)
    return s
   }
   const hidden={item:'',zone:'',selected:''},visible={item:first,zone:z,selected:first}
   const mask=async(step,extra={})=>{
    await check({...hidden,step,...extra})
    assert(await p.locator('#goods').isDisabled())
    result.masked++
   }
   const scanHit=[o.hero.x+(q.start-q.scan)/1000*W*940/1080/o.lanes[0].seconds,o.hero.y]
   const begin=async(early=false)=>{
    await choose(id)
    if(scan){
     await mask('hidden',{at:q.scan,trial:true,paused:false})
     if(!result.scans){
      // Leaving the question mark or cancelling a press should reveal nothing.
      await down(scanHit);await move(bottom);await up()
      await mask('hidden',{at:q.scan})
      await down(scanHit);await up(true)
      await mask('hidden',{at:q.scan})
     }
     await down(scanHit);await up()
     await until('scan')
     await mask('scan',{trial:true,paused:false})
     await until('ready')
     const shown=await check({...visible,step:'ready',trial:true,paused:false})
     assert(+shown.at>=q.reveal)
     result.scans++
     if(early){
      assert(+shown.at<q.start)
      return shown
     }
     await p.waitForFunction(x=>Math.abs(+document.getElementById('stage').dataset.x-x)<.001,hit[0])
    }
    return ready(first)
   }
   const drag=async(from,to,prior,cancel=false)=>{
    await down(from);await move(to)
    await check({step:'drag',item:prior.item,zone:prior.zone,score:prior.score,combo:prior.combo})
    await up(cancel)
   }
   const back=async(prior,cancel)=>{
    await until(cancel?'back':'wrong')
    await until('ready')
    const graced=cancel||prior.graced==='true'
    const st=await check({step:'ready',item:prior.item,zone:prior.zone,score:prior.score,combo:cancel?prior.combo:0,graced})
    if(cancel)result.cancels++;else result.wrong++
    assert(Math.abs(+st.x-(graced?grace:hit)[0])<.01,id+' only cancellation changes belt position')
    return st
   }
   const delivered=async(prior)=>{
    const rewards=o.rewards[prior.zone]
    const reward=prior.graced==='true'?(+prior.combo===0?rewards.retry:rewards.back)
      :(+prior.combo===0?rewards.wrongOnly:rewards.direct)
    const end=reward.packed?'pack':'land'
    await until(end)
    const s=await check({item:prior.item,zone:prior.zone,combo:reward.combo,score:+prior.score+reward.score,step:end})
    assert(+s.score>+prior.score)
    result.success++
    return {gain:+s.score-prior.score,combo:+s.combo,step:s.step}
   }
   const start=await begin()
   assert.equal(+(await p.locator('#level').innerText()).replace(/\D/g,''),level)
   assert.equal(await p.locator('#goods').isDisabled(),scan)
   const options=scan?[]:await p.locator('#goods option').evaluateAll(a=>a.map(el=>({value:el.value,label:el.textContent})))
   if(!scan){
    assert.deepEqual(options.map(x=>+x.value),Array.from({length:cols*4},(_,i)=>i))
    for(const [i,opt]of options.entries())assert(opt.label.includes(items[i].name),opt.label)
   }
   if(id==='open'){
    await p.tap('#pause');await check({paused:true})
    await down(hit);await move(bottom);await up()
    await check({paused:true,step:'ready',score:start.score,graced:false})
    await p.tap('#pause');await check({paused:false})
   }
   // The adjacent slot and the same position on the other belt must not select the hero.
   const ignored=async pt=>{
    await down(pt);await move(bottom);await up()
    await check({step:'ready',score:start.score,graced:false,item:first})
   }
   await ignored([hit[0]-W*940/1080/7,hit[1]])
   {
    const other=o.lanes.find(l=>Math.abs(l.cy-hit[1])>W*94/1080)
    assert(other)
    await ignored([hit[0],other.cy])
    result.otherBelt++
   }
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
   assert.deepEqual(await delivered(returned),retry)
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
   const third=await begin()
   await drag(hit,top,third,true)
   const restored=await back(third,true)
   await drag(grace,bottom,restored)
   const recovered=await delivered(restored)
   assert.deepEqual(afterInterrupt,recovered)
   // Exercise every available product in each mode and compare its actual drawn
   // crop with all others, so changing only the text cannot pass this check.
   const crops=new Set(),byZone=Array(cols).fill(0)
   let ordinary
   for(const [i,opt] of options.entries()){
    await p.locator('#goods').selectOption(opt.value)
    await p.evaluate(()=>scrollTo(0,0))
    assert.deepEqual(await stage.boundingBox(),fullBox)
    const fresh=await ready(i)
    const crop=await stage.evaluate((el,[x,y,w])=>{
     const scale=el.width/el.clientWidth,d=Math.round(w*.52*scale)
     const pixels=el.getContext('2d').getImageData(Math.round(x*scale-d/2),Math.round(y*scale-d/2),d,d).data
     let hash=2166136261
     for(const v of pixels)hash=Math.imul(hash^v,16777619)
     return hash>>>0
    },[...hit,o.hero.w])
    assert(!crops.has(crop),id+' duplicate product crop '+opt.label)
    crops.add(crop)
    const zone=items[i].zone
    await drag(hit,col(zone,(i+index)%2),fresh)
    const reward=await delivered(fresh)
    if(i===first)ordinary=reward
    byZone[zone]++
    result.picks++
   }
   if(scan){
    // At reveal the box is still moving. Pick it up before it settles.
    const shown=await begin(true)
    await drag([+shown.x,hit[1]],bottom,shown)
    ordinary=await delivered(shown)
    assert.equal(ordinary.step,'pack')
    byZone[z]++
   }else assert.deepEqual(byZone,Array(cols).fill(4))
   const fresh=await begin()
   const marks=fx.marks(id)
   assert.equal(await p.locator('#marks button').count(),marks.length)
   for(const [j,[at]]of marks.entries()){
    await click('#marks button:nth-child('+(j+1)+')')
    await check({at,paused:true,trial:false,mode:id,...(scan&&at<q.reveal?hidden:visible)})
    result.jumps++
   }
   const edges=[[1259,'ready'],[1260,'drag'],[2159,'drag'],[2160,ordinary.step]]
   if(scan)edges.unshift([319,'hidden'],[320,'scan'],[919,'scan'],[920,'ready'])
   for(const [at,step]of edges){
    await seek(at)
    const snap=await check({at,paused:true,trial:false,step,...(scan&&at<q.reveal?hidden:visible)})
    assert.equal(+snap.score,+fresh.score+(at===q.land?ordinary.gain:0))
    result.boundaries++
   }
   if(scan){
    await seek(919)
    await stage.focus()
    await p.keyboard.press('Shift+ArrowRight')
    await check({...visible,at:920,step:'ready'})
    await p.keyboard.press('Shift+ArrowLeft')
    await mask('scan',{at:919,paused:true})
    await p.keyboard.press('ArrowLeft')
    await mask('scan',{at:903})
    await p.keyboard.press('ArrowRight')
    await mask('scan',{at:919})
   }
   if(id==='rush'){
    const prior=await begin()
    await stage.focus()
    await p.keyboard.press('Space');await check({paused:true})
    await p.keyboard.press('Space');await check({paused:false})
    await down(hit);await move(bottom)
    await check({step:'drag'})
    await p.keyboard.press('Escape')
    await up()
    await back(prior,true)
    result.escape++
   }
   result.details[id]={level,first,zone:z,firstX:hit[0],returnX:grace[0],retry,recovered,ordinary,byZone,distinctCrops:crops.size,wrongOnly,wrongX:+wrongAgain.x,afterInterrupt}
  }
  await p.tap('#compact')
  assert((await stage.boundingBox()).width<W)
  await p.tap('#modes [data-key="open"]')
  await check({mode:'open',item:10})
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
  assert.equal(await p.locator('#hits').getAttribute('aria-pressed'),'true')
  await click('#full')
  assert.deepEqual(await stage.boundingBox(),fullBox)
  await choose('rush')
  await click('#play');await until('drag');await click('#play')
  const paused=await check({trial:false,paused:true})
  await p.waitForTimeout(120)
  await check({at:paused.at,paused:true})
  const review=await p.evaluate(()=>window.scanReview)
  assert.deepEqual(review.leaks,[])
  assert(review.hidden>0&&review.scan>0)
  result.reveal={maskedUntil:919,shownAt:920,movingPickup:true,noEarlyLabels:true}
  result.controls={keys:true,pause:true,compact:true,playback:true,lowMotion:true,grayscale:true,capsules:true,hits:true}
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
   const pair=await Promise.all([i,i+1].map(q=>device(b,layouts.open[q],q)))
   sizes.push(...pair)
  }
  assert.deepEqual(errors,[])
  const summary={}
  for(const k of counters)summary[k]=sizes.reduce((a,v)=>a+v[k],0)
  assert.equal(summary.picks,192)
  json('checks/viewer.json',{environment:'Chrome '+b.version()+', offline, CDP touch emulation',sizes,...summary,errors})
  console.log(summary,errors)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
