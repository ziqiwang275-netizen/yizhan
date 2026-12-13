'use strict'
// Real CDP touch on the unscaled file:// document. Section controls are invoked
// by DOM click when hidden below the fold so the canvas stays at its native origin.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {src,out}=require('./plates.cjs')
const layouts=require('./layouts.json'),story=require('./story.js'),cues=require('./cues.json')
const center=([x,y,w,h])=>[x+w*.5,y+h*.5]
const score=(base,record)=>({score:base+record.score,combo:record.combo})
const win=score(1500,cues.vip[1]),gold=score(1500,cues.vip[0])
const boundaries={
 vip:[[1619,{score:1500,combo:10}],[1620,{step:'land',...win}]],
 gold:[[1619,{score:1500,combo:10}],[1620,{step:'pack',...gold}],[1920,gold]],
 breath:[[799,{step:'ready'}],[800,{step:'stop',score:630}],[1599,{score:630}],[1600,score(630,cues.breath)],[6800,{step:'stop',flow:0,stopped:true}],[10800,{step:'resume'}]],
 clear:[[800,{step:'select',score:820}],[1619,{step:'select',score:820}],[1620,{step:'pack',...score(820,cues.clear[1])}]],
 helper:[[1149,{step:'fly',score:400,combo:0}],...[1150,1183,1216,2060,2960].map((t,j)=>[t,{hits:j+1,step:j===4?'leave':'fly',...score(400,cues.crew[j])}])],
 clerk:[[799,{score:820,combo:3}],[800,{step:'land',...score(820,cues.clerk)}]],
 urge:[[800,{step:'urge'}],[10799,{step:'urge'}],[10800,{step:'done'}]],
 stall:[[800,{step:'stop'}],[3799,{step:'stop'}],[3800,{step:'resume'}]],
 group:[[799,{score:820}],[800,{step:'pack',...score(820,cues.group[0])}]],
 skip:[[799,{score:820}],[800,{step:'skip',...score(820,cues.group[1])}]]
}
for(const id of ['rescue','daily'])boundaries[id]=[
  [799,{overflow:2}],[800,{overflow:3,step:'fail'}],[980,{step:'ask'}],[1800,{step:'wait'}],
  [2399,{overflow:3,step:'wait'}],[2400,{overflow:0,step:'revived'}],[8399,{step:'revived'}],[8400,{step:'resume'}]
]
const errors=[]
async function device(b,{W,H},i){
 const reduced=!!(i%2)
 const p=await b.newPage({viewport:{width:W,height:H},hasTouch:true,offline:true,reducedMotion:reduced?'reduce':'no-preference'})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 p.setDefaultTimeout(7000)
 const result={W,H,reduced,gestures:0,jumps:0,boundaries:0,steps:{}}
 let id
 const stage=p.locator('#stage')
 const state=()=>stage.evaluate(c=>({...c.dataset,at:document.getElementById('seek').value}))
 const click=s=>p.locator(s).evaluate(b=>b.click())
 const until=step=>p.waitForFunction(step=>document.getElementById('stage').dataset.step===step,step)
 const check=async expected=>{
   const d=await state()
   for(const [key,val]of Object.entries(expected))assert.equal(d[key],String(val),id+' '+d.at+' ms '+key+' '+JSON.stringify(d))
   return d
 }
 try{
   await p.goto(pathToFileURL(src('index.html')).href)
   await p.waitForSelector('[data-ready="1"]')
   assert.deepEqual(await stage.boundingBox(),{x:0,y:0,width:W,height:H})
   assert.equal(await p.locator('#low').getAttribute('aria-pressed'),String(reduced))
   const pause=await p.locator('#pause').boundingBox(),compact=await p.locator('#compact').boundingBox()
   assert.deepEqual([pause.width,pause.height],[48,48])
   assert(compact.width>=64&&compact.height>=44)
   const client=await p.context().newCDPSession(p)
   const touch=(type,pt)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{id:1,x:pt[0],y:pt[1]}]:[]})
   const down=pt=>touch('touchStart',pt),move=pt=>touch('touchMove',pt)
   const up=async cancel=>{await touch(cancel?'touchCancel':'touchEnd');result.gestures++}
   const tap=async pt=>{await down(pt);await up()}
   const choose=async mode=>{
     await click('#modes [data-key="'+mode+'"]')
     await check({mode})
   }
   const digest=rect=>stage.evaluate((canvas,rect)=>{
     const scale=canvas.width/canvas.clientWidth
     const bytes=canvas.getContext('2d').getImageData(...rect.map(n=>Math.round(n*scale))).data
     let hash=2166136261
     for(const b of bytes)hash=Math.imul(hash^b,16777619)
     return hash
   },rect)
   const seek=ms=>p.locator('#seek').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},ms)
   for(id of Object.keys(story.rows)){
     await choose(id)
     const o=layouts[story.family(id)][i],col=z=>center(o.layout.targets[z])
     const dock=key=>center(o.dock.find(d=>d.id===key).rect)
     for(const {rect} of o.dock){
       const [x,y,w,h]=rect
       assert(w>=44&&h>=44&&x>=0&&y>=0&&x+w<=W&&y+h<=H)
     }
     if(story.vip(id)){
       const box=[W*(.836-.65*940/1080/cues.levels[7].travel),o.lanes[0].cy]
       const drag=async(z,cancel=false)=>{
         await down(box);await move(col(z));await check({step:'drag',score:1500});await up(cancel)
       }
       await check({at:650,trial:true})
       if(id==='vip'){
         await p.tap('#pause');await check({paused:true})
         await down(box);await move(col(1));await up()
         await check({step:'ready',score:1500,paused:true})
         await p.tap('#pause');await check({paused:false})
         await drag(1,true)
         await until('ready');await check({score:1500,combo:10})
         await drag(2)
         await until('ready');await check({score:1500,combo:10})
         result.vipCancel=true
       }
       await drag(id==='vip'?1:0)
       await until(id==='vip'?'land':'pack')
       await check(id==='vip'?win:gold)
     }else if(id==='clear'){
       const button=dock(id)
       const select=async()=>{await tap(button);await until('select');await check({at:980,score:820})}
       await select()
       for(const cancelAt of [col(2),button]){
         await tap(cancelAt);await until('cancel')
         await check({score:820,combo:3})
         await click('#again');await select()
       }
       await tap(col(1));await until('pack')
       await check(score(820,cues.clear[1]))
       result.clear={emptyCancel:true,buttonCancel:true,lockedSend:true}
     }else if(id==='helper'||id==='breath'){
       const button=dock(id)
       await check({at:400,trial:true})
       const key=o.dock.find(d=>d.id===id).rect
       // Warm up Canvas readback. Chrome may switch from GPU to CPU after its
       // second read, changing the same WebP's channels by 1–2 levels.
       await digest(key);await digest(key);await choose(id)
       const resting=await digest(key)
       await down(button);await p.waitForTimeout(115)
       assert.notEqual(await digest(key),resting,'button contact must be visible')
       await check({at:400,step:'ready'})
       await move(col(1));await move(button);await up()
       await check({step:'ready',at:400})
       await down(button);await up(true);await check({step:'ready',at:400})
       await down(button);await click('#low');await up()
       await check({step:'ready',at:400})
       await click('#low');await p.waitForTimeout(165)
       assert.equal(await digest(key),resting,'button should return to its idle pose')
       await tap(button)
       if(id==='helper'){
         await until('fly');await until('leave')
         await check(score(400,cues.crew.at(-1)))
       }else{
         await until('stop');await check({stopped:true})
       }
       result[id]={visiblePress:true,dragOut:true,touchCancel:true,lowMotionInterrupt:true,restored:true,start:true}
     }else if(id==='urge'){
       await check({locked:'1,2'})
       await tap(col(1));await tap(col(2))
       await p.waitForFunction(()=>document.getElementById('stage').dataset.locked==='')
       const manual=await check({step:'urge',score:820,combo:3})
       assert(+manual.at<800+cues.levels[7].rescue*1000/2,'manual reinforcement should predate automatic release')
       result.manualReleaseAt=+manual.at
     }else if(story.rescue(id)){
       const yes=[W/2+50*o.s,H*.495+54*o.s],no=[W/2-89*o.s,H*.495+54*o.s]
       const points=id==='rescue'?820:2670
       await check({at:1300,step:'ask',overflow:3,score:points,trial:true})
       await down(yes);await move(no);await up()
       await check({at:1300,step:'ask',overflow:3})
       await tap(no);await until('cancel')
       await check({overflow:3,score:points})
       await click('#again')
       await check({at:1300,step:'ask'})
       await tap(yes);await until('wait')
       await check({overflow:3,score:points})
       await tap(yes);await until('revived')
       await check({overflow:0,score:points,stopped:true})
       result[id]={slip:true,abandon:true,wait:true,revive:true}
     }
     const marks=story.marks(id)
     assert.equal(await p.locator('#marks button').count(),marks.length)
     for(const [j,[at]]of marks.entries()){
       await click('#marks button:nth-child('+(j+1)+')')
       await check({at,paused:true,trial:false})
       result.jumps++
     }
     for(const [at,expected]of boundaries[id]){
       await seek(at)
       await check({at,paused:true,trial:false,...expected})
       result.boundaries++
     }
     result.steps[id]=(await state()).step
   }
   await p.tap('#compact')
   assert((await stage.boundingBox()).width<W)
   await p.tap('#modes [data-key="clear"]')
   await check({mode:'clear'})
   const fit=await p.evaluate(()=>{
     const sizes=[...document.querySelectorAll('section button,section select,section input')]
       .map(node=>node.getBoundingClientRect())
     return {
       width:document.documentElement.scrollWidth,
       minWidth:Math.min(...sizes.map(r=>r.width)),minHeight:Math.min(...sizes.map(r=>r.height))
     }
   })
   assert(fit.width<=W&&fit.minWidth>=44&&fit.minHeight>=44,JSON.stringify(fit))
   result.controlsSize=fit
   await click('#wx');await click('#dy')
   assert.equal(await p.locator('#wx').getAttribute('aria-pressed'),'false')
   await click('#gray');assert.equal(await stage.evaluate(c=>c.style.filter),'grayscale(1)')
   await click('#low')
   assert.equal(await p.locator('#low').getAttribute('aria-pressed'),String(!reduced))
   await click('#hits')
   await click('#full')
   assert.deepEqual(await stage.boundingBox(),{x:0,y:0,width:W,height:H})
   await choose('vip')
   await click('#play')
   await until('drag');await click('#play')
   const frozen=await check({paused:true,trial:false})
   await p.waitForTimeout(100)
   await check({at:frozen.at,paused:true})
   result.controls={pause:true,compact:true,playback:true,reduced:true,platform:true,grayscale:true}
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
     const pair=await Promise.all([i,i+1].map(q=>device(b,layouts.base[q],q)))
     sizes.push(...pair)
   }
   const sum=k=>sizes.reduce((a,v)=>a+v[k],0)
   assert.deepEqual(errors,[])
   const report={environment:'Chrome '+b.version()+', offline, CDP emulated touch',sizes,gestures:sum('gestures'),jumps:sum('jumps'),boundaries:sum('boundaries'),errors}
   out('checks/viewer.json',JSON.stringify(report,null,2)+'\n')
   console.log(report.gestures,'canvas gestures,',report.jumps,'marks,',report.boundaries,'time boundaries,',report.errors.length,'errors')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
