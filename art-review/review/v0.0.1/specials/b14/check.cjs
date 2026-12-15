'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),fs=require('node:fs')
const {data,assert,windows,file,view,createCanvas}=require('../opening/render.cjs')
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const report={layouts:0,propRuns:[],errors:[]}
const inside=(x,y,w,h)=>[x+w/2,y+h/2]
async function check(i,browser){
 const [width,height]=windows[i].split('x').map(Number)
 for(const r of Object.values(data.cases)){
  const e=data.frames[r.cards[i]]
  if(!e.dock.length)continue
  const [x,y,w,h]=PropArt.noticeRect({e,r})
  assert(x>=4&&x+w<=width-4&&y>e.o.sy&&y+h<e.o.shelfEnd&&w>=140,r.key)
  r.stock.forEach((a,j)=>{if(a.length){const [l,,b]=e.o.layout.cells[j][0];assert(x>=l+b||x+w<=l)}})
  for(const [, ,w,h]of e.dock.map(d=>d.rect))assert(w>=48&&h>=48)
  report.layouts++
 }
 const v=await view('L1',i),e=v.e,[A,B,C]=e.dock.map(d=>inside(...d.rect))
 const art=createCanvas(width*3+64,height+84),g=art.getContext('2d')
 g.fillStyle='#10352f';g.fillRect(0,0,art.width,art.height)
 label(g,'B14   /   首关试按     '+width+' × '+height,16,22,19,'heading','#ffda8b','left')
 for(const [n,title]of ['按住喘息','滑出再回 · 仍有 1 次','重新按下 · 库存转免费'].entries()){
  const a=PropArt.make(v),s=PropArt.gesture(v,a)
  s.begin(1,'breath',0,false)
  if(n)s.end(1,70,false,false)
  if(n===2){s.begin(2,'breath',250,false);s.end(2,330,false,true)}
  a.clock=[70,240,600][n];a.depths=s.frame(a.clock,false)
  assert.equal(a.stock,n===2?0:1)
  g.save();g.translate(16+n*(width+16),0)
  label(g,title,1,50,17,'heading','#f2fff8','left')
  g.translate(0,68);g.beginPath();g.rect(0,0,width,height);g.clip()
  Opening.render(g,v,0,{trial:a});g.restore()
 }
 fs.writeFileSync(__dirname+'/'+windows[i]+'.png',art.toBuffer('image/png'))
 for(const low of [false,true]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,offline:true,reducedMotion:low?'reduce':'no-preference'})
  p.on('pageerror',e=>report.errors.push(e.message))
  await p.goto(pathToFileURL(file('index.html')).href+'#L1')
  await p.waitForFunction(k=>document.querySelector('#phone').dataset.ready===k,'L1_'+i)
  await p.tap('#trial');await p.locator('#phone').evaluate(n=>n.scrollIntoView({block:'start'}))
  const state=async (word)=>assert((await p.textContent('#help')).includes(word),word)
  const down=async a=>{await p.mouse.move(...a);await p.mouse.down()}
  const out=async(a,b)=>{await down(a);await p.mouse.move(...b);await p.mouse.move(...a);await p.mouse.up()}
  const tap=a=>p.touchscreen.tap(...a)
  await out(A,B);await state('库存直放')
  for(const action of ['blur','resize','low','system']){
   await down(A)
   if(action==='system')await p.emulateMedia({reducedMotion:low?'no-preference':'reduce'})
   else await p.evaluate(t=>t==='low'?document.querySelector('#low').click():dispatchEvent(new Event(t)),action)
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   await p.mouse.up();await state('库存直放')
  }
  await p.emulateMedia({reducedMotion:low?'reduce':'no-preference'})
  await tap(A);await state('免费直放');await tap(A);await state('本局用完')
  await tap(B)
  const {ad,cancel}=Object.fromEntries(PropArt.controls(v,{modal:'clear'}).map(([id,r])=>[id,inside(...r)]))
  await out(ad,cancel);assert.equal(await p.textContent('#status'),'获取方式')
  await tap(ad)
  const [left,right]=e.o.layout.targets.map(r=>inside(...r))
  await out(left,right);await state('余额 2');assert.equal(await p.textContent('#status'),'选中货架')
  await tap(left);await state('余额 1')
  await tap(C);await tap(ad);await state('帮手 5 件')
  report.propRuns.push({window:windows[i],low,interruptions:4,exitReturn:3});await p.close()
 }
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{for(const i of windows.keys())await check(i,b)}finally{await b.close()}
 assert.deepEqual(report.errors,[]);assert.equal(report.propRuns.length,8)
 fs.writeFileSync(__dirname+'/checks.json',JSON.stringify(report,null,2)+'\n')
 console.log(report.layouts,report.propRuns.length)
})().catch(e=>{console.error(e);process.exitCode=1})
