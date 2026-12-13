'use strict'
// Offline pages at native logical sizes. Chrome's media emulation triggers a real
// MediaQueryList change while the primary touch is still on a valid drop target.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {root,layouts,fx,tracks}=require('./render.cjs')
const cues=require('../dispatch/source/cues.json')
const center=([x,y,w,h])=>[x+w/2,y+h/2]
const pages=[
 {dir:'',sizes:layouts,result:{score:'13'}},
 {dir:'lessons',sizes:require('../lessons/source/layouts.json').first,result:{step:'placed',score:'13',combo:'1'}},
 {dir:'special',sizes:require('../special/source/layouts.json').large,result:{step:'done',zone:'1'}},
 {dir:'stations',sizes:require('../stations/source/layouts.json').weigh,result:{step:'placed',score:'10'}},
 {dir:'dispatch',sizes:require('../dispatch/source/layouts.json').base,result:{step:'land',score:String(1500+cues.vip[1].score),combo:'11'}}
]
function route(dir,o,before){
 const lane=o.lanes[0],q=tracks.clips.teach
 const box=!dir?[fx.px(o,q.frames[0].boxes.find(b=>b.id===q.pkg).p),lane.cy]:
  dir==='lessons'?[+before.x,+before.y]:
  dir==='dispatch'?[o.W*(.836-.65*940/1080/cues.levels[7].travel),lane.cy]:[o.W*lane.positions[1],lane.cy]
 const col=!dir?q.zone:dir==='lessons'?+before.zone:1
 return [box,center(dir==='stations'?o.scale:o.layout.targets[col])]
}
async function check(browser,{dir,sizes,result},i){
 const o=sizes[i],viewport={width:o.W,height:o.H},errors=[]
 const p=await browser.newPage({viewport,hasTouch:true,offline:true,reducedMotion:'no-preference'})
 const stage=p.locator('#stage'),state=()=>stage.evaluate(c=>({...c.dataset,at:document.getElementById('seek').value}))
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')})
 p.setDefaultTimeout(5000)
 try{
  const client=await p.context().newCDPSession(p)
  const touch=(type,pt)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{id:1,x:pt[0],y:pt[1]}]:[]})
  const release=()=>touch('touchEnd')
  await p.goto(pathToFileURL(root+'/'+(dir?dir+'/':'')+'index.html').href)
  await p.waitForSelector('[data-ready="1"]')
  assert.deepEqual(await stage.boundingBox(),{x:0,y:0,...viewport})
  const before=await state(),[box,dst]=route(dir,o,before)
  const drag=async()=>{
   await touch('touchStart',box);await touch('touchMove',dst)
   const d=await state()
   assert.equal(dir?d.step:d.held,dir?'drag':String(tracks.clips.teach.pkg))
  }
  const change=async reduce=>{
   await p.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'})
   await p.waitForFunction(v=>document.getElementById('low').getAttribute('aria-pressed')===String(v),reduce)
  }
  const unchanged=async()=>{
   const after=await state()
   for(const k of ['step','mode','held','at','trial','retry','score','combo','packed','paused','phase','zone','overflow']){
    assert.equal(after[k],before[k],k+' changed during cancellation')
   }
  }
  for(const reduce of [true,false]){
   await drag();await change(reduce)
   await unchanged();await release();await unchanged()
  }
  // Manual and OS settings can already agree by the time the event is delivered.
  // A blind toggle would re-enable motion and a no-op would leave the touch armed.
  await p.locator('#low').evaluate(el=>el.click())
  await drag();await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>matchMedia('(prefers-reduced-motion:reduce)').matches)
  await p.waitForFunction(()=>{const s=document.getElementById('stage').dataset;return s.step==='ready'||s.held===''})
  assert.equal(await p.locator('#low').getAttribute('aria-pressed'),'true')
  await release();await unchanged()
  // A new touch can still commit, and changing the preference cannot erase it.
  await drag();await release()
  await p.waitForFunction(expected=>Object.entries(expected).every(([k,v])=>document.getElementById('stage').dataset[k]===v),result)
  await change(false)
  const committed=await state()
  for(const [k,v] of Object.entries(result))assert.equal(committed[k],v,'lost result '+k)
  assert.deepEqual(errors,[])
 }catch(e){
  console.error(dir||'main',viewport,await state().catch(()=>null));throw e
 }finally{await p.context().close()}
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const page of pages){
   for(let i=0;i<page.sizes.length;i++)await check(browser,page,i)
   console.log(page.dir||'main',page.sizes.length,'sizes, both transitions, manual override and valid retry passed')
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
