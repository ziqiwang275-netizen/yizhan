'use strict'
const {data,view,frame,windows,assert,file,save}=require('./render.cjs')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const report={intro:0,repeats:0,samples:0,profiles:0,touch:[],errors:[]}
async function inspect(i){
 const v=await view('L99',i)
 assert.deepEqual(v.r.stock.map(a=>a.length),[5,5,0,0,0,0])
 for(const r of Object.values(data.cases)){
  if(r.intro){
   const x=await view(r.key,i)
   assert(!r.tip)
   assert(!StageArt.banner(x,1550,{}))
   for(const mode of ['held','modal','alarm','hideTip'])assert(!StageArt.banner(x,520,{[mode]:true}))
   for(const ms of [10,230,580,1200])assert(StageArt.banner(x,ms,{}))
   const a=frame(x,780),b=frame(x,780,true)
   assert.deepEqual(a.state.boxes,b.state.boxes)
   assert.deepEqual(a.state.stock,b.state.stock)
   assert(a.state.banner&&b.state.banner&&!a.state.note)
   a.width=b.width=1
   report.intro++
  }
  for(const [n,c] of r.studies.entries()){
   const x=await view(r.key,i,(r.events?.length||0)+n)
   const a=frame(x,1980),b=frame(x,1980,true)
   assert.deepEqual(a.state.cue,b.state.cue)
   assert.equal(a.state.paused,false)
   if(c.kind==='repeat'){
    const replay=frame(x,4000)
    assert.equal(replay.state.t,4000);assert(!replay.state.paused)
    replay.width=1;report.repeats++
   }else if(c.kind==='vip'){
    assert.equal(StageArt.cue(x.r,599).combo,r.step-1)
    assert.equal(StageArt.cue(x.r,600).combo,r.step)
    assert.equal(StageArt.cue(x.r,c.when).arrival,0)
   }else{
    const pre=StageArt.cue(x.r,590),peak=StageArt.cue(x.r,600)
    const sec=c.sec,source=require('../../../../B04/v0.0.1/pressure/source/core.cjs').LEVELS[r.level-1]
    const stops=source.events.filter(e=>e.kind==='stall').map(e=>Math.round((e.at*source.duration-sec)*1000)+600)
    for(let t=0;t<4000;t+=10){
     const a=StageArt.cue(x.r,t),expected=stops.some(n=>n<=t&&n+3000>t)
     assert.equal(a.stopped,expected,r.key+' '+t)
     if(expected)assert(a.title.startsWith('停带'))
     if(t%100===0){
      const end=StageArt.cue(x.r,t+100)
      if(expected)assert.equal(a.p,end.p)
      else assert(end.p>a.p)
     }
    }
    if(r.level===99&&c.number===3)assert(pre.stopped&&!peak.stopped)
    if([80,90].includes(r.level)&&stops.some(n=>n<=600&&n+3000>600))assert(peak.stopped)
   }
   a.width=b.width=1;report.samples++
  }
 }
 const {activate,tick,make,info}=PropArt
 for(const preset of ['stock','many','free','ad','spent','empty']){
  const z=make(v,preset),use=k=>activate(v,z,k)
  if(preset==='stock'){
   use('breath');assert.equal(z.stock,0);assert.equal(z.ads,2);assert.equal(info(z,'breath').mode,'direct_free')
   tick(z,6100);assert.equal(z.flow,0);assert.equal(z.stall,3900);assert(!z.move)
   use('breath');assert(!z.free);assert.equal(z.stall,10000);assert.equal(z.flow,6000)
   tick(z,10100);assert.equal(z.move,100)
   use('breath');assert(!z.stall&&!z.modal)
  }
  if(preset==='many'){
   use('breath');use('breath');assert.equal(z.stock,123);assert.equal(info(z,'breath').mode,'empty')
  }
  if(preset==='free'){
   use('breath');assert(!z.modal&&!z.free);assert.equal(info(z,'breath').mode,'ad')
  }
  if(preset==='spent'){
   for(const d of v.e.dock){use(d.id);assert(!z.modal&&!z.stall&&!z.helper&&!z.score)}
  }
  if(preset==='empty'){use('clear');assert(!z.modal&&!z.pick)}
  if(preset==='ad'){
   use('clear');use('cancel');assert.equal(z.ads,2)
   use('clear');use('ad');use('zone3');assert.equal(z.left.clear,1);assert.equal(z.ads,2)
   use('clear');use('ad');use('zone1');assert.equal(z.left.clear,0);assert.equal(z.ads,1)
   assert.equal(z.score,v.r.gains[1]);assert.deepEqual(z.cleared,[1])
   use('helper');use('ad');assert.equal(z.helper,5)
   use('helper');use('ad');assert.equal(z.helper,5);assert.equal(z.ads,0)
   use('breath');use('praise');assert.equal(z.coins,0);assert.equal(z.stall,10000)
  }
  report.profiles++
 }
}
async function touch(browser,i){
 const [width,height]=windows[i].split('x').map(Number)
 const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:true,deviceScaleFactor:1})
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,140))})
 await p.goto(pathToFileURL(file('index.html')).href+'#L99')
 await p.waitForFunction(k=>document.getElementById('phone').dataset.ready===k,'L99_'+i)
 const v=await view('L99',i),o=v.e.o
 const center=([x,y,w,h])=>[Math.round(x+w/2),Math.round(y+h/2)]
 const [A,B,C]=v.e.dock.map(d=>center(d.rect))
 const tap=async (point)=>p.touchscreen.tap(...point)
 const screen=async()=>p.locator('#phone').evaluate(n=>n.scrollIntoView({block:'start'}))
 const expect=async (sel,word)=>{const text=await p.textContent(sel);assert(text.includes(word),sel+' '+text+' / '+word)}
 await p.tap('#trial');await screen()
 await p.mouse.move(...A);await p.mouse.down();await p.mouse.move(...B);await p.mouse.up()
 await expect('#help','库存直放')
 await tap(A);await expect('#help','免费直放')
 await tap(A);await expect('#help','本局用完')
 await tap(A);await expect('#status','试按中')
 await p.selectOption('#preset','ad');await screen()
 const box=Object.fromEntries(PropArt.controls(v,{modal:'clear'}).map(([k,r])=>[k,center(r)]))
 await tap(B);await expect('#status','获取方式');await tap(box.cancel);await expect('#help','余额 2')
 await tap(B);await tap(box.ad);await expect('#status','选中货架')
 await tap(center(o.layout.targets[4]));await expect('#help','余额 2')
 await tap(B);await tap(box.ad);await tap(center(o.layout.targets[1]));await expect('#help','余额 1')
 await tap(C);await tap(box.ad);await expect('#help','帮手 5 件')
 await p.tap('#trial');await p.selectOption('#cut','9');await p.waitForFunction(k=>document.getElementById('phone').dataset.ready===k,'L99_'+i+'_9')
 await expect('#status','爆单 3/3')
 await p.close()
 report.touch.push(windows[i])
}
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-accelerated-2d-canvas']})
 try{
  for(const i of windows.keys()){await touch(b,i);await inspect(i);console.log(windows[i])}
 }finally{await b.close()}
 assert.deepEqual(report.errors,[])
 assert.equal(report.intro,84);assert.equal(report.samples,328);assert.equal(report.repeats,36)
 save('stage-checks.json',JSON.stringify(report,null,2)+'\n');console.log(report)
}
main().catch(e=>{console.error(report.errors.slice(0,2),e.stack.slice(-700));process.exitCode=1})
