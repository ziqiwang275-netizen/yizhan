'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {load,frame}=require('./boards.cjs'),charset=require('../../B27/r01/typeface.json').chars
const report={scope:'B37 离线校样',pages:0,rectangles:0,minSide:999,minGap:999,minFont:999,samples:[],tests:{},browser:[],errors:[]}
const chars=new Set,over=new Set
const {create,act,finish}=Flow37
const between=(a,b)=>Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)
function audit({t,width,limit,size}){
 for(const ch of t)if(!charset.includes(ch))chars.add(ch)
 if(width>limit+.16)over.add(t+' '+width.toFixed(1)+' / '+limit)
 report.minFont=Math.min(report.minFont,size)
}
function measure(s,id,press){
 const {W,H,wx,dy,inset,bottom}=B37.windows[id],{hits}=frame(s,id,audit,press)
 report.pages++
 for(const [i,r] of hits.entries()){
  report.rectangles++
  const k=id+' '+s.view+' '+r.key
  report.minSide=Math.min(report.minSide,r.w,r.h)
  assert(Math.min(r.w,r.h)>=44,k)
  assert(r.x>=0&&r.x+r.w<=W+.01&&r.y>=inset&&r.y+r.h<=H-bottom+.01,k)
  for(const [x,y,w,h] of [wx,dy])assert(between(r,{x,y,w,h})>=0,k+' menu')
  for(const b of hits.slice(0,i)){
   const gap=between(r,b)
   report.minGap=Math.min(report.minGap,gap)
   assert(gap>7.99,k+' / '+b.key+' '+gap)
  }
 }
 return hits
}
function contrast(){
 const lum=(r,g,b)=>[r,g,b].reduce((sum,c,i)=>{
  const k=c/255
  return sum+[.2126,.7152,.0722][i]*(k<=.04045?k/12.92:((k+.055)/1.055)**2.4)
 },0)
 let worst=21,where='',tested=0
 const issues=new Set()
 for(const id of Object.keys(B37.windows)){
  for(const [v,keys] of Object.entries({win:['','video','next','again'],gate:['','up','video'],daily:['','again'],end:['','board'],finish:['','home'],buy:['','video','buy'],none:[''],rescue:['','quit'],helper:['','video'],pause:['','resume'],time:['']})){
   for(const key of keys){
    frame(create(v),id,({t,g,x,y,size,width,align,col})=>{
     const fg=lum(...col.slice(1).match(/../g).map(v=>parseInt(v,16)))
     const left=x-(align==='center'?width/2:align==='right'?width:0)
     const pix=g.getImageData(Math.round(2*left)+1,Math.round(2*y-size*.75),Math.max(1,Math.floor(2*width)-2),Math.floor(size*1.5)).data
     let ratio=21
     for(let j=0;j<pix.length;j+=4){
      const bg=lum(pix[j],pix[j+1],pix[j+2])
      ratio=Math.min(ratio,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05))
     }
     tested++
     if(ratio<worst){worst=ratio;where=[id,v,key,t]}
     if(ratio<4.5)issues.add(t+' '+ratio.toFixed(2))
    },key)
   }
  }
 }
 console.log('background samples',worst,where,[...issues].slice(0,25))
 assert(worst>=4.5);report.contrast={tested,min:+worst.toFixed(2),where,under:[...issues]}
}
async function checkBrowser(){
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await b.newPage({viewport:{width:1100,height:960},hasTouch:true})
  p.on('pageerror',e=>report.errors.push(String(e)))
  await p.goto(pathToFileURL(path.join(__dirname,'index.html')).href)
  await p.waitForFunction(()=>!!im,null,{timeout:12000})
  const read=()=>p.evaluate(()=>structuredClone(state))
  async function tap(key){
   const xy=await p.evaluate(key=>{
    const target=hits.find(h=>h.key===key)
    if(!target)throw Error(key+' missing in '+state.view)
    const r=cv.getBoundingClientRect()
    return [r.x+(target.x+target.w/2)*2*r.width/cv.width,r.y+(target.y+target.h/2)*2*r.height/cv.height]
   },key)
   await p.touchscreen.tap(...xy)
  }
  const choose=k=>p.selectOption('#sample',k)
  for(const id of Object.keys(B37.windows)){
   await p.selectOption('#size',id);await choose('pause')
   const bounds=await p.locator('canvas').boundingBox()
   await p.touchscreen.tap(bounds.x+5,bounds.y+bounds.height*.6)
   assert.equal((await read()).view,'pause')
   await tap('resume');assert.equal((await read()).exit,'继续分拣')
   await choose('none');await tap('buy');await tap('video');assert(!(await read()).busy)
   await tap('cancel');assert((await read()).exit)
   await choose('clear');await tap('video');assert.equal((await read()).view,'pick')
   await tap('first');assert((await read()).busy)
   await choose('relax');await tap('end');assert.equal((await read()).r.id,'relax')
   await tap('again');assert((await read()).exit.includes('悠闲'))
   await choose('dailyPause');await tap('again');assert((await read()).exit.includes(B37.tag))
   await choose('gate')
   assert(!(await p.evaluate(()=>hits.some(h=>h.key==='next'))))
   await choose('end');await tap('board');assert.equal((await read()).exit,'今日爆单榜')
   report.browser.push(id)
  }
  await choose('win')
  await p.selectOption('#outcome','fail')
  await tap('video');assert((await read()).busy)
  assert.equal(await p.evaluate(()=>hits.length),0)
  await p.waitForFunction(()=>!state.busy);assert.equal((await read()).bonus,0)
  await p.selectOption('#outcome','ok');await tap('video')
  await p.waitForFunction(()=>!state.busy)
  assert.equal((await read()).bonus,300);assert.equal((await read()).used,1)
  assert(await p.evaluate(()=>!hits.some(h=>h.key==='video')))
  await choose('rescue');await p.selectOption('#outcome','cancel');await tap('video')
  await p.waitForFunction(()=>state.view==='result')
  assert.equal((await read()).used,0);assert((await read()).r.failed)
  await choose('helper');await tap('video');await choose('stock');await tap('use')
  await p.waitForTimeout(1300);assert.equal((await read()).stock,2);assert.equal((await read()).used,0)
  await choose('buy')
  await p.evaluate(()=>{
   const r=cv.getBoundingClientRect()
   const fire=(kind,key,id=1)=>{
    const a=hits.find(z=>z.key===key)
    cv.dispatchEvent(new PointerEvent(kind,{pointerId:id,isPrimary:true,clientX:r.left+(a.x+a.w/2)*r.width*2/cv.width,clientY:r.top+(a.y+a.h/2)*r.height*2/cv.height}))
   }
   // 覆盖跨键、取消和失焦。实际触控由上面的 touchscreen.tap 覆盖。
   const native=cv.setPointerCapture;cv.setPointerCapture=()=>{}
   try{
    fire('pointerdown','buy');fire('pointerup','cancel')
    fire('pointerdown','buy');fire('pointercancel','buy');fire('pointerup','buy')
    fire('pointerdown','buy');window.dispatchEvent(new Event('blur'));fire('pointerup','buy')
   }finally{cv.setPointerCapture=native}
  })
  assert.equal((await read()).praise,50);await tap('buy');assert.equal((await read()).praise,0)
  assert.deepEqual(report.errors,[])
  report.browserVersion=b.version()
 }finally{await b.close()}
}
function transitions(){
 for(const key of ['helper','buy','clear','rescue','dailyFail','win','daily','end']){
  for(const outcome of ['ok','fail','cancel']){
   const s=create(key)
   if(key==='clear')act(s,'video')
   const token=act(s,key==='clear'?'first':'video')
   assert(token);assert(!act(s,'video'));assert(!act(s,'quit'));assert.equal(s.used,0)
   assert(finish(s,token,outcome));assert(!finish(s,token,'ok'));assert.equal(s.used,Number(outcome==='ok'))
   if(token.place==='revive')assert.equal(s.view,outcome==='ok'?'out':'result')
   if(token.place==='prop')assert.equal(s.props,s.used)
   if(token.place==='result'){
    if(outcome!=='ok'){
     assert(!s.bonus)
     const t=act(s,'video')
     assert(!finish(s,token,'ok'));assert(finish(s,t,'ok'))
    }
    assert.equal(s.bonus,s.r.cash);assert.equal(s.used,1);assert(!act(s,'video'))
   }
   measure(s,'360x640')
  }
 }
 const s=create('clear');act(s,'video');act(s,'cancel');assert(s.exit&&!s.used)
 const q=create('buy');act(q,'buy');act(q,'buy');assert.equal(q.praise,0)
 for(const k of ['empty','free','stock']){
  const a=create(k);act(a,'use');act(a,'use')
  assert.equal(a.stock,k==='stock'?2:0);assert(!a.free&&!a.used)
  measure(a,'360x640')
 }
 const a=create('spent');assert(!act(a,'video'));assert.equal(a.bonus,0)
 for(const k of ['short','none']){const s=create(k);act(s,'buy');assert.equal(s.praise,49);assert.equal(s.view,'prop')}
 const r=B37.results
 assert(r.time.shortfall===1060&&!r.time.failed&&r.overflow.failed&&!r.overflow.shortfall)
 assert(r.win.stars===3&&r.repeat.cash===r.win.cash/2&&r.gate.gap===1&&r.limit.grade==='A')
 assert(r.behind.history===110320&&r.behind.today===84000&&r.top.rank===1)
 report.tests={video:'8 samples × 3 outcomes, duplicate and stale callbacks',inputs:'disabled, cancel, blur, cross-button, stock, free, quota',states:'gate, final, overflow, timeout, S line, records and replay'}
}
async function run(){
 await load()
 report.samples=Object.keys(Object.assign({},...Object.values(Flow37.cases)))
 for(const id of Object.keys(B37.windows)){
  for(const k of report.samples){
   const s=create(k),hits=measure(s,id)
   if(k==='clear'){act(s,'video');measure(s,id)}
   if(k==='none')assert.equal(hits.filter(h=>h.off).length,2)
   if(k==='spent')assert(!hits.some(h=>h.key==='video'))
  }
  for(const k of ['win','overflow','finish','rescue']){
   const s=create(k),target=frame(s,id).hits
   for(const t of [0,90,170,195,280,555,970,1800]){
    assert.deepEqual(frame(s,id,audit,'',t).hits,target)
    assert.deepEqual(frame(s,id,audit,'',t,true).hits,target)
   }
  }
 }
 transitions()
 console.log('missing',chars,'over',over)
 contrast()
 assert.equal(chars.size+over.size,0)
 if(process.argv.includes('--layout'))return
 await checkBrowser()
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report.pages,report.rectangles,report.minFont,report.browser)
}
run().catch(e=>{console.error(e);process.exitCode=1})
