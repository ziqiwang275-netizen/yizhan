'use strict'
// Offline artwork review: viewport-scale CDP gestures on the real canvas, DOM
// controls for the scene picker and time ruler that live below the full view.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {items,src,json}=require('./base.cjs')
const {layouts,fx}=require('./render.cjs')
const specs={
 arrival:{level:81,first:7,cols:6,rows:6,lanes:2,lane:1},
 finale:{level:99,first:10,cols:6,rows:6,lanes:2,lane:0},
 brisk:{level:0,first:4,cols:3,rows:4,lanes:1,lane:0}
}
const center=([x,y,w,h])=>[x+w/2,y+h/2]
const errors=[]
const counters=['gestures','cancels','wrong','success','picks','jumps','boundaries','otherBelt','comparisons','mediaCancels','wrongOnly']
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
  const compare=async expanded=>{
   await click('#compare')
   assert.equal(await p.locator('#compare').getAttribute('aria-expanded'),String(expanded))
   const c=p.locator('#sources')
   assert.equal(await c.isVisible(),expanded)
   if(!expanded)return
   const region=await c.boundingBox(),button=await p.locator('#compare').boundingBox()
   assert(region.y>=button.y+button.height-.5&&region.x>=0&&region.x+region.width<=W+.5)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth)<=W)
   assert.equal(await c.evaluate(el=>el.style.filter),await stage.evaluate(el=>el.style.filter))
   const image=await c.evaluate(el=>{
    const g=el.getContext('2d'),sx=el.width/338,sy=el.height/328
    // Check both parcels and both rack headings on every comparison row.
    const rows=Array.from({length:6},(_,i)=>[[86,38],[128,60],[214,60],[286,38]].map(([x,w])=>{
     const raw=g.getImageData(x*sx,(44+i*49)*sy,w*sx,24*sy).data
     const colors=new Set()
     for(let i=0;i<raw.length;i+=4)if(raw[i+3]>=128)colors.add((raw[i]<<16)|(raw[i+1]<<8)|raw[i+2])
     return colors.size
    }))
    return {width:el.width,height:el.height,rows:rows.length,minColors:Math.min(...rows.flat())}
   })
   assert(image.minColors>128)
   result.comparisons++
   return image
  }
  for(id of Object.keys(specs)){
   const {level,first,cols,rows,lanes,lane}=specs[id],o=layouts[id][index],q=fx.timing(id)
   assert.deepEqual([o.level,o.rack.cols,o.rack.rows,o.lanes.length,q.start,q.land,q.duration],[level,cols,rows,lanes,860,1760,3200])
   assert.equal(o.hero.y,o.lanes[lane].cy)
   if(id==='brisk')assert.deepEqual([o.hud.mode,o.hud.tier,o.hud.level,o.hud.combo],['relax','轻快',0,3])
   const hit=[o.hero.x,o.hero.y],grace=[hit[0]+W*940/1080*.20,hit[1]]
   const col=(z,top)=>center(o.layout.cells[z].at(top?-1:0))
   const z=items[first].zone,bad=col(z===0?cols-1:0),bottom=col(z),top=col(z,true)
   const ready=async item=>{
    const s=await check({mode:id,trial:true,paused:false,item,selected:item,step:'ready',at:q.start,
     graced:false,zone:items[item].zone,score:o.hud.score,combo:o.hud.combo})
    assert(Math.abs(+s.x-hit[0])<.01)
    return s
   }
   const begin=async()=>{await choose(id);return ready(first)}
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
   const label=await p.locator('#level').innerText()
   if(level)assert.equal(+label.replace(/\D/g,''),level)
   else assert.match(label,/轻快/)
   const image=await compare(true)
   await check(start)
   await compare(false)
   await check(start)
   const options=await p.locator('#goods option').evaluateAll(a=>a.map(el=>({value:el.value,label:el.textContent})))
   assert.deepEqual(options.map(x=>+x.value),Array.from({length:cols*4},(_,i)=>i))
   for(const [i,opt]of options.entries())assert(opt.label.includes(items[i].name),opt.label)
   if(id==='arrival'){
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
   if(lanes===2){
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
   assert.deepEqual(byZone,Array(cols).fill(4))
   const fresh=await begin()
   const marks=fx.marks(id)
   assert.equal(await p.locator('#marks button').count(),marks.length)
   for(const [j,[at]]of marks.entries()){
    await click('#marks button:nth-child('+(j+1)+')')
    await check({at,paused:true,trial:false,mode:id,item:first})
    result.jumps++
   }
   for(const [at,step]of [[q.start-1,'ready'],[q.start,'drag'],[q.land-1,'drag'],[q.land,ordinary.step]]){
    await seek(at)
    const snap=await check({at,paused:true,trial:false,step,item:first})
    assert.equal(+snap.score,+fresh.score+(at===q.land?ordinary.gain:0))
    result.boundaries++
   }
   result.details[id]={image,level,first,zone:z,firstX:hit[0],returnX:grace[0],retry,recovered,ordinary,byZone,distinctCrops:crops.size,wrongOnly,wrongX:+wrongAgain.x,afterInterrupt}
  }
  await p.tap('#compact')
  assert((await stage.boundingBox()).width<W)
  await p.tap('#modes [data-key="finale"]')
  const initial=await check({mode:'finale',item:10})
  const normal=(await stage.boundingBox()).height
  await compare(true)
  const reduced=(await stage.boundingBox()).height
  const figure=await p.locator('figure').boundingBox(),panel=await p.locator('#sources').boundingBox()
  assert(reduced<=normal&&panel.y>=figure.y+figure.height&&panel.y+panel.height<=H+.5,JSON.stringify({normal,reduced,figure,panel}))
  await check(initial)
  await compare(false)
  assert.equal((await stage.boundingBox()).height,normal)
  await check(initial)
  result.compactComparison={normal,reduced,panelBottom:panel.y+panel.height}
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
  await choose('arrival')
  await click('#play');await until('drag');await click('#play')
  const paused=await check({trial:false,paused:true})
  await p.waitForTimeout(120)
  await check({at:paused.at,paused:true})
  await compare(true)
  await check(paused)
  await compare(false)
  await check(paused)
  await click('#play')
  await compare(true)
  const frame=await check({trial:false,paused:false,mode:'arrival',item:7})
  await p.waitForFunction(t=>+document.getElementById('seek').value>t,+frame.at)
  await compare(false)
  await check({trial:false,paused:false,mode:'arrival',item:7})
  result.controls={compareDuringReplay:true,pause:true,compact:true,playback:true,lowMotion:true,grayscale:true,capsules:true,hits:true}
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
   const pair=await Promise.all([i,i+1].map(q=>device(b,layouts.arrival[q],q)))
   sizes.push(...pair)
  }
  assert.deepEqual(errors,[])
  const summary={}
  for(const k of counters)summary[k]=sizes.reduce((a,v)=>a+v[k],0)
  assert.equal(summary.picks,240)
  json('checks/viewer.json',{environment:'Chrome '+b.version()+', offline, CDP touch emulation',sizes,...summary,errors})
  console.log(summary,errors)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
