'use strict'
// Offline CDP touch input. Use the native logical viewport instead of scaling coordinates.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {layouts,fx,src,out}=require('./render.cjs')
const report={environment:'Chrome, offline, emulated CDP touch',sizes:[],success:0,cancels:0,retries:0,jumps:0,upperGrace:0,upperBroken:0,errors:[]}
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const [i,{W,H}]of layouts.first.entries()){
   const p=await b.newPage({viewport:{width:W,height:H},hasTouch:true,offline:true,reducedMotion:i%2?'reduce':'no-preference'})
   p.on('pageerror',e=>report.errors.push(e.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push('network request')})
   p.setDefaultTimeout(5000)
   await p.goto(pathToFileURL(src('index.html')).href+'#lower')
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
   const start=id=>click('#modes [data-key="'+id+'"]')
   const center=([x,y,w,h])=>[x+w/2,y+h/2]
   const drag=async(a,b,cancel=false)=>{
    await down(a);await move(b);assert.equal((await state()).step,'drag')
    if(cancel)await touch('touchCancel');else await up()
   }
   const pt=({x,y})=>[+x,+y],cell=(o,col,row=0)=>center(o.layout.cells[col][row])
   assert.equal((await state()).mode,'lower')
   const pb=await p.locator('#pause').boundingBox(),cb=await p.locator('#compact').boundingBox()
   assert.deepEqual([pb.width,pb.height,cb.width,cb.height],[48,48,64,44])
   assert(cb.x+cb.width<pb.x&&cb.y>=layouts.first[i].inset)
   for(const id of ['first','full','pack','south','lower','upper']){
    await start(id)
    const o=layouts[fx.family(id)][i],initial=await state(),z=+initial.zone
    const box=pt(initial),dst=cell(o,z,id==='pack'?0:o.rack.rows-1),bad=cell(o,z===0?1:0)
    const upper=id==='upper',full=id==='full'||id==='pack'
    assert.equal(initial.guide,String(!upper))
    assert.equal(initial.lane,id==='lower'?'1':'0')
    if(id==='first'){
     await pause();await until('paused','true')
     await dragPaused()
     async function dragPaused(){
      await down(box);await move(dst);await up();assert.equal((await state()).step,'ready')
     }
     await pause();await until('paused','false')
     const extra={id:2,x:dst[0],y:dst[1]}
     await down(box)
     await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:box[0],y:box[1]},extra]})
     assert.equal((await state()).step,'drag')
     await touch('touchCancel');await until('step','ready')
     assert.equal((await state()).score,'0')
    }
    if(!upper){
     const neighbor=id==='lower'?[box[0]-W*940/1080/7,o.lanes[0].cy]:[box[0]+W*940/1080/7,o.lanes[0].cy]
     await down(neighbor);assert.equal((await state()).step,'ready');await up()
     assert.equal((await state()).retry,'true')
     await drag(box,dst,true);await until('step','ready')
     const cancel=await state()
     assert.deepEqual([cancel.x,cancel.score,cancel.retry,cancel.grace,cancel.guide],[initial.x,'0','false','false','true'])
     await drag(box,[15,o.sy-10]);await until('step','ready')
     assert.equal((await state()).retry,'false');report.cancels+=2
     await drag(box,bad);await until('step','ready')
     const wrong=await state()
     assert.deepEqual([wrong.x,wrong.retry,wrong.score,wrong.fault,wrong.combo,wrong.broken,wrong.seconds],
       [initial.x,'true','0','','0','false',initial.seconds]);report.retries++
    }else{
     assert.equal(initial.score,'13')
     await down(box);await move(bad)
     const hover=await state()
     assert.deepEqual([hover.fault,hover.hover,hover.combo],['','0','1'])
     await up()
     const miss=await state()
     assert.deepEqual([miss.combo,miss.broken,miss.fault,miss.score],['0','true','0','13'])
     await until('step','ready')
     await drag(box,dst);assert.equal((await state()).combo,'1');report.upperBroken++
     await start(id)
     await drag(box,[30,o.sy-18]);await until('step','ready')
     const grace=await state()
     assert(Math.abs(+grace.x-box[0]-W*.2*940/1080)<.01)
     await drag(pt(grace),[30,o.sy-18],true);await until('step','ready')
     assert.equal((await state()).x,grace.x)
     await drag(pt(grace),dst)
     const extra=await state()
     assert.deepEqual([extra.score,extra.combo,extra.broken],['26','2','false'])
     await start(id);report.upperGrace++
    }
    await down(box);await move(dst)
    let pre=await state()
    assert.equal(pre.step,'drag');assert.equal(pre.fault,'')
    assert(+pre.score===(upper?13:0));assert(Math.abs(+pre.angle)<=Math.PI/45)
    if(i%2)assert.equal(+pre.angle,0)
    await up()
    const scored=await state()
    assert.deepEqual([scored.packed,scored.combo,scored.guide,scored.score],[String(full),upper?'2':'1','false',upper?'23':full?'113':'13'])
    report.success++
    for(let j=1;j<=4;j++){
     await click('#marks button:nth-child('+j+')')
     const snap=await state();assert.equal(snap.trial,'false');assert.equal(snap.paused,'true')
     assert.equal(snap.step,['ready','drag',full?'packed':'placed',full?'packed':'placed'][j-1]);report.jumps++
    }
    if(id==='lower'){
     await click('#again')
     const next=await state()
     assert.deepEqual([next.mode,next.lane,next.score,next.guide],['upper','0','13','false'])
    }
   }
   await p.tap('#compact')
   assert((await stage.boundingBox()).width<W)
   await click('#wx');await click('#dy')
   assert.equal(await p.locator('#wx').getAttribute('aria-pressed'),'false')
   await click('#hits');await click('#gray');assert.equal(await stage.evaluate(c=>c.style.filter),'grayscale(1)')
   await click('#again');await click('#play')
   await until('step','drag')
   await click('#play');await until('paused','true')
   const time=await p.inputValue('#seek');await p.waitForTimeout(100);assert.equal(await p.inputValue('#seek'),time)
   report.sizes.push({W,H,reduced:!!(i%2),pause:true,inset:true,secondaryTouch:true,nearest:true,laneSwitch:true})
   console.log(W,H,'ok');await p.context().close()
  }
  assert.deepEqual(report.errors,[])
  out('checks/viewer.json',JSON.stringify(report,null,2)+'\n')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
