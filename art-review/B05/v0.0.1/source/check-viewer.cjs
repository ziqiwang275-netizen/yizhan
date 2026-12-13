'use strict'
const assert=require('node:assert/strict'),{chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {layouts,tracks,fx,out,root}=require('./render.cjs')
const report={environment:'Chrome offline · CDP touch',scenarios:[],native:[],jumps:0,errors:[]}
async function main(){
 // Keep a single raster backend across getImageData calls. A GPU-to-CPU
 // migration otherwise changes even the untouched wood grain by one level.
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  const p=await browser.newPage({viewport:{width:1152,height:988},hasTouch:true,offline:true})
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url().split('?')[0])})
  const client=await p.context().newCDPSession(p),stage=p.locator('#stage')
  const touch=(type,pt)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{id:1,x:pt[0],y:pt[1]}]:[]})
  const press=pt=>touch('touchStart',pt),move=pt=>touch('touchMove',pt),up=()=>touch('touchEnd')
  const tap=async pt=>{await press(pt);await up()}
  const state=()=>stage.evaluate(c=>({...c.dataset}))
  const until=(key,value)=>p.waitForFunction(([k,v])=>document.querySelector('#stage').dataset[k]===String(v),[key,value])
  const path=pathToFileURL(root+'/index.html').href
  await p.goto(path);await p.waitForSelector('[data-ready="1"]')
  const mode=id=>p.click('#modes [data-key="'+id+'"]')
  for(const [index,o]of layouts.entries()){
   await p.click('#sizes [data-key="'+o.id+'"]')
   await mode('try')
   const reduced=index%2===1
   if(reduced!==await p.locator('#low').evaluate(b=>b.getAttribute('aria-pressed')==='true'))await p.click('#low')
   const b=await stage.boundingBox(),at=(x,y)=>[b.x+x*b.width/o.W,b.y+y*b.height/o.H]
   const belt=p=>at(fx.px(o,p),o.lanes[0].cy)
   const column=(z,row=3)=>{const [x,y,w,h]=o.layout.cells[z][row];return at(x+w/2,y+h/2)}
   const q=tracks.clips.teach,box=belt(q.frames[0].boxes.find(b=>b.id===5).p)
   const east=column(0),west=column(1),pause=at(o.W-29,o.hud.y+24)
   await tap(pause);await until('paused',1)
   await tap(box);assert.equal((await state()).held,'')
   await tap(pause);await until('paused',0)
   await press(box);await move(west);await up();await until('held','')
   assert.equal((await state()).score,'0')
   await press(box);await move(east);await touch('touchCancel');await until('held','')
   assert.equal((await state()).score,'0')
   await press(box);await move(east);assert.equal((await state()).held,'5')
   await up();await until('score',13)
   await tap(west);await press(east);await move(west);await move(east);await up()
   await press(east);await touch('touchCancel')
   assert.equal((await state()).phase,'教学时停')
   await until('time',2440);await p.waitForTimeout(85)
   assert.equal((await state()).time,'2440')
   await tap(column(0,1));await until('phase','缠绕中')
   await tap(east);await until('score',146)
   if(index>=2)await until('time',4150)
   const grab=Number((await state()).time)
   const next=fx.read(q,grab).boxes.find(b=>b.id===4)
   await press(belt(next.p))
   const start=await state();assert.equal(start.held,'4')
   if(index<2)assert.ok(+start.time<3430,'missed quick grab at '+start.time)
   await move(column(0,0));await p.waitForTimeout(230)
   assert.equal((await state()).stamp,'0')
   await up();const done=await state()
   assert.equal(done.phase,'续放成功')
   if(index>=2)assert.equal(done.score,'156')
   else assert.equal(done.score,'159')
   assert.match(await p.textContent('#facts'),/2 连击.*已打包 1.*1\/4/)
   report.scenarios.push({id:o.id,reduced,grab,score:+done.score,early:index<2})
   for(const [id,c]of Object.entries(tracks.clips)){
    await mode(id)
    for(const n of [1,3,4]){
     await p.click('#marks button:nth-child('+n+')')
     const snap=await state(),f=fx.read(c,+snap.time)
     assert.equal(+snap.score,f.score);assert.equal(+snap.paused,1)
     if(n===4)assert.equal(+snap.stamp,Number(!reduced&&f.packed>0))
     report.jumps++
    }
   }
   for(const k of ['wx','dy','gray','hits','dy','hits','gray'])await p.click('#'+k)
   assert.equal(await p.getAttribute('#wx','aria-pressed'),'false')
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  for(const o of layouts){
   await p.setViewportSize({width:o.W,height:o.H})
   await p.reload();await p.waitForSelector('[data-ready="1"]')
   assert.equal(await p.getAttribute('#low','aria-pressed'),'true')
   assert.equal(await p.getAttribute('#sizes [aria-pressed=true]','data-key'),o.id)
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   const native=async()=>{
    const b=await stage.boundingBox()
    assert.deepEqual([b.x,b.y,b.width,b.height],[0,0,o.W,o.H])
   }
   await native()
   const exit=await p.locator('#compact').boundingBox()
   const face=await p.locator('#compact span').boundingBox()
   assert.ok(exit.width>=44&&exit.height>=44&&exit.y>=o.inset)
   assert.ok(face.y+face.height<=o.hud.y&&exit.x+exit.width<=Math.min(o.wx[0],o.dy[0],o.W-53))
   const exitAt=[exit.x+28,exit.y+20]
   await press(exitAt);await move([120,exitAt[1]]);await move(exitAt);await up()
   await native()
   await tap(exitAt);assert.ok((await stage.boundingBox()).height<o.H)
   await p.click('#full');await native()
   const lane=o.lanes[0].cy,q=tracks.clips.teach
   const box=s=>[fx.px(o,s.boxes.find(b=>b.id===(s.packed?4:5)).p),lane]
   const first=box(q.frames[0]),last=box(q.frames.at(-1))
   const cell=z=>{const [x,y,w,h]=o.layout.cells[z][3];return [x+w*.5,y+h*.5]}
   const east=cell(0),west=cell(1)
   // A second thumb cannot take the package or confirm the primary gesture.
   await press(first)
   const contacts=[first,east].map(([x,y],i)=>({id:i+1,x,y}))
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:contacts})
   assert.equal((await state()).held,'5')
   await touch('touchCancel');await until('held','')
   assert.equal((await state()).score,'0')
   await press(first);await move(east)
   await p.evaluate(()=>window.dispatchEvent(new Event('resize')))
   await up();assert.equal((await state()).score,'0')
   await press(first);await move(east);await up()
   await until('time',2440)
   // A cancelled contact stays at the same lock-badge position in reduced motion.
   const lockPixels=()=>stage.evaluate((c,r)=>Array.from(c.getContext('2d').getImageData(
    Math.round(r[0]*2),Math.round(r[1]*2),Math.floor(r[2]*.52),Math.floor(r[3]*2)).data),o.layout.heads[0])
   const old=await lockPixels()
   const edge=()=>stage.evaluate((c,[x,y,w,h])=>Array.from(c.getContext('2d').getImageData(
     Math.round((x+w-4)*2),Math.round((y+h*.3)*2),6,14).data),o.layout.cells[0][0])
   const unpressed=await edge()
   await press(east);await p.waitForTimeout(145)
   assert.deepEqual(await lockPixels(),old)
   assert.notDeepEqual(await edge(),unpressed)
   await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
   await up();assert.equal((await state()).phase,'教学时停')
   await tap(east);await until('time',4150)
   await press(last);await move(west);await up();await until('phase','请放东区')
   assert.match(await p.textContent('#facts'),/146 分.*0 连击/)
   await until('held','');await press(last)
   assert.equal((await state()).held,'4');assert.equal((await state()).phase,'已发货')
   await touch('touchCancel');await until('held','')
   const returned=[last[0]+o.W*940*.2/1080,lane]
   await press(returned);assert.equal((await state()).held,'4')
   await touch('touchCancel');await until('held','')
   await press(returned);assert.equal((await state()).held,'4')
   await move(east);await up()
   assert.match(await p.textContent('#facts'),/159 分.*1 连击.*已打包 1/)
   report.native.push({id:o.id,exit:[exit.width,exit.height],wrongThenRetry:+(await state()).score})
  }
  assert.deepEqual(report.errors,[])
  console.log(report);out('viewer-checks.json',JSON.stringify(report,null,2)+'\n')
 }catch(e){console.error(report);throw e}finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
