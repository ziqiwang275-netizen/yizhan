'use strict'
// Offline CDP touch input. Use the native logical viewport instead of scaling coordinates.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {layouts,fx,src,out}=require('./render.cjs')
const report={environment:'Chrome, offline, emulated CDP touch',sizes:[],gestures:0,jumps:0,errors:[]}
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const [i,{W,H}]of layouts.weigh.entries()){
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
   const start=id=>click('#modes [data-key="'+id+'"]')
   const center=([x,y,w,h])=>[x+w/2,y+h/2]
   const setTime=ms=>p.locator('#seek').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},ms)
   const drag=async(a,b)=>{await down(a);await move(b);assert.equal((await state()).step,'drag');await up()}
   for(const id of ['weigh','lock','busy','need','rush','delay','returns','reject']){
    await start(id)
    const o=layouts[fx.family(id)][i],l=o.lanes[0]
    const box=[id==='delay'?W*(1010-940*2.552/l.seconds)/1080:l.positions[1]*W,l.cy]
    const col=z=>center(o.layout.cells[z][0]),scale=center(o.scale)
    const dst=o.bin?center(o.bin):id==='need'||id==='delay'||id==='rush'?col(1):scale
    if(id==='weigh'){
     const pb=await p.locator('#pause').boundingBox()
     assert.equal(pb.width,48);assert.equal(pb.height,48)
     await pause();await until('paused','true')
     await down(box);await move(dst);await up();assert.equal((await state()).step,'ready')
     await pause();await until('paused','false')
    }
    if(fx.tutorial(id)){
     await down(box);await move(dst);await touch('touchCancel');await until('step','ready')
     assert.equal((await state()).score,'0')
     await drag(box,col(2));await until('step','ready')
     assert.equal((await state()).retry,'true')
    }
    if(id==='delay'){
     await down(box);await move(col(1))
     await until('stopped','true');await until('stopped','false')
     await until('step','expired');await up()
     const fail=await state()
     assert.deepEqual([fail.combo,fail.score,fail.overflow],['0','80','1'])
     await start(id);report.gestures++
    }
    await drag(box,dst)
    if(id==='weigh'||id==='lock'){
     await until('step','weighing');assert.equal((await state()).score,'0')
     if(id==='lock'){await until('step','locked');assert.equal((await state()).score,'0')}
     await until('step','placed')
     assert.equal((await state()).score,'10')
     await setTime(2419);assert.equal((await state()).zone,'')
     await setTime(2420);assert.equal((await state()).zone,'1')
    }else if(fx.rejected(id)){
     await until('step','refused')
     const refused=await state()
     assert.equal(refused.score,'30');assert.equal(refused.combo,id==='reject'?'0':'3')
     if(id==='reject'){
      await start(id);await drag(box,scale);await until('step','refused')
      const wrong=await state();assert.equal(wrong.drop,'scale');assert.equal(wrong.combo,'3');report.gestures++
     }
    }else{
     const st=await state()
     assert.equal(st.step,id==='returns'?'received':'placed')
     assert.equal(st.score,id==='returns'?'10':id==='rush'?'19':'145')
    }
    report.gestures++
    for(let j=1;j<=4;j++){
     await click('#marks button:nth-child('+j+')')
     assert.equal((await state()).trial,'false')
     assert.equal((await state()).paused,'true');report.jumps++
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
   report.sizes.push({W,H,reduced:!!(i%2),pause:true,cancel:true,retry:true,weighAt800:true,expiry:true,stopAndResume:true})
   console.log(W,H,'ok');await p.context().close()
  }
  assert.deepEqual(report.errors,[])
  out('checks/viewer.json',JSON.stringify(report,null,2)+'\n')
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
