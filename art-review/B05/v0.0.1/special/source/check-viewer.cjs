'use strict'
// Offline CDP touch input. Use the native logical viewport instead of scaling coordinates.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {layouts,fx,src,out}=require('./render.cjs')
const report={environment:'Chrome, offline, emulated CDP touch',sizes:[],gestures:0,jumps:0,errors:[]}
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const [i,{W,H}]of layouts.large.entries()){
   const p=await b.newPage({viewport:{width:W,height:H},hasTouch:true,offline:true,reducedMotion:i%2?'reduce':'no-preference'})
   p.on('pageerror',e=>report.errors.push(e.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push('network request')})
   p.setDefaultTimeout(5000)
   await p.goto(pathToFileURL(src('index.html')).href)
   await p.waitForSelector('[data-ready="1"]')
   const stage=p.locator('#stage'),state=()=>stage.evaluate(c=>({...c.dataset}))
   const until=(k,v)=>p.waitForFunction(([k,v])=>document.getElementById('stage').dataset[k]===v,[k,v])
   const click=s=>p.locator(s).evaluate(b=>b.click())
   const box=await stage.boundingBox()
   assert.deepEqual(box,{x:0,y:0,width:W,height:H})
   assert.equal(await p.locator('#low').getAttribute('aria-pressed'),String(!!(i%2)))
   const client=await p.context().newCDPSession(p)
   const touch=(type,pt)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{id:1,x:pt[0],y:pt[1]}]:[]})
   const down=pt=>touch('touchStart',pt),move=pt=>touch('touchMove',pt),up=()=>touch('touchEnd')
   const pause=async()=>{await p.tap('#pause')}
   for(const id of ['large','last','shrink','scan','auto']){
    await click('#modes [data-key="'+id+'"]')
    const o=layouts[fx.family(id)][i],l=o.lanes[0]
    const box=[l.positions[1]*W,l.cy]
    const col=(z,r=0)=>{const [x,y,w,h]=o.layout.cells[z][r];return [x+w/2,y+h/2]}
    const dst=col(id==='last'?0:1,id==='last'?3:0)
    if(id==='large'){
     const pb=await p.locator('#pause').boundingBox()
     assert.equal(pb.width,48);assert.equal(pb.height,48)
     await pause();await until('paused','true')
     await down(box);await move(dst);await up();assert.equal((await state()).step,'ready')
     await pause();await until('paused','false')
     await down(box);await move(dst);await touch('touchCancel');await until('step','ready')
     await down(box);await move(col(2));await up();await until('step','ready')
     assert.equal((await state()).retry,'true')
    }
    if(id==='scan'){
     assert.equal((await state()).zone,'')
     await down(box);await move(col(1));await move(box);await up()
     assert.equal((await state()).step,'tap')
     await down(box);await touch('touchCancel')
     assert.equal((await state()).step,'tap')
     await down(box);await up();await until('step','busy')
     assert.equal((await state()).zone,'')
     await until('step','ready')
     assert.equal((await state()).zone,'1')
     box[0]-=W*940/1080*.6/l.seconds
    }
    await down(box);await move(dst);assert.equal((await state()).step,'drag')
    await up();await until('step','done')
    report.gestures++
    const setTime=ms=>p.locator('#seek').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},ms)
    if(id==='scan'){
     await setTime(1399);assert.equal((await state()).zone,'')
     assert(!/西区/.test(await p.locator('section').innerText()))
     await setTime(1400);assert.equal((await state()).zone,'1')
    }
    for(let j=1;j<=4;j++){
     await click('#marks button:nth-child('+j+')')
     assert.equal((await state()).trial,'false');report.jumps++
    }
   }
   await p.tap('#compact')
   assert((await stage.boundingBox()).width<W)
   await click('#wx');await click('#dy')
   assert.equal(await p.locator('#wx').getAttribute('aria-pressed'),'false')
   await click('#gray');assert.equal(await stage.evaluate(c=>c.style.filter),'grayscale(1)')
   await click('#again');await click('#play')
   await until('step','drag')
   await click('#play');await until('paused','true')
   const time=await p.inputValue('#seek');await p.waitForTimeout(100);assert.equal(await p.inputValue('#seek'),time)
   report.sizes.push({W,H,reduced:!!(i%2),pause:true,cancel:true,retry:true,revealAt600:true})
   console.log(W,H,'ok');await p.context().close()
  }
  assert.deepEqual(report.errors,[])
  out('checks/viewer.json',JSON.stringify(report,null,2)+'\n')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
