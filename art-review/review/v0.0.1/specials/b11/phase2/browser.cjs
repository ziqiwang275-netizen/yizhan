'use strict'
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {local,data,layouts,code}=require('./build.cjs')
const url=pathToFileURL(local('index.html')).href,rows=[],errors=[]
function observe(p){
 p.setDefaultTimeout(4400)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('external request')})
}
async function test(browser,o,reduced){
 const {W:width,H:height,id:win}=o
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,offline:true,deviceScaleFactor:1,reducedMotion:reduced?'reduce':'no-preference'})
 const p=await ctx.newPage(),dev=await ctx.newCDPSession(p);observe(p)
 const stage=p.locator('#stage'),state=()=>stage.evaluate(el=>({...el.dataset}))
 const expect=d=>p.waitForFunction(d=>Object.entries(d).every(([k,v])=>document.getElementById('stage').dataset[k]===String(v)),d)
 const ready=name=>expect({ready:1,name,win})
 const change=async name=>{
  await p.evaluate(id=>location.hash=id,name);await ready(name)
 }
 const touch=(type,...touchPoints)=>dev.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 const pos=(x,y,id=1)=>({x,y,id})
 const center=([x,y,w,h])=>pos(x+w/2,y+h/2)
 const belt=i=>pos(o.W*(1010-940*[.84,.445,.05][i])/1080,o.lanes[0].cy)
 const cell=j=>center(o.layout.cells[j][1])
 const drag=async(i,j)=>{
  await touch('Start',belt(i));await expect({drag:i})
  await touch('Move',cell(j));await expect({target:j})
  await touch('End');await expect({drag:''})
 }
 const go=async ms=>{
  const b=p.locator('#steps button[value="'+ms+'"]')
  await b.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await b.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  assert(await b.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===el}),win+' '+ms+' obscured')
  if(ms===840){
   const startTime=(await state()).time,box=await b.boundingBox()
   const point=pos(box.x+box.width/2,box.y+box.height/2)
   await touch('Start',point);await touch('Move',pos(point.x+box.width,point.y))
   await touch('Move',point);await touch('End')
   assert.equal((await state()).time,startTime,'cancelled timeline seek')
  }
  await b.tap()
  await expect({time:ms,paused:1});await p.evaluate(()=>window.scrollTo(0,0))
 }
 try{
  await p.goto(url+'#same');await ready('same')
  assert.equal(await p.locator('#low').isChecked(),reduced)
  const r=await stage.boundingBox()
  assert.deepEqual([r.x,r.y,r.width,r.height],[0,0,width,height])
  assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  for(const [sel,w,h]of [['pause',48,48],['compact',64,44]]){
   const bb=await p.locator('#'+sel).boundingBox()
   assert(Math.abs(bb.width-w)<.025&&Math.abs(bb.height-h)<.025,sel)
   assert(bb.y+bb.height<=o.hud.y||sel==='pause')
  }
  await drag(2,0);await expect({phase:'pack',score:1729,counts:'0,1,2'})
  await drag(0,0);await expect({phase:'land',score:1749,counts:'1,1,2'})
  await drag(1,0);await expect({score:1769,counts:'2,1,2',gain:20})
  await p.locator('#pause').tap();await expect({paused:1})
  const paused=await state()
  await p.waitForTimeout(95);assert.equal((await state()).time,paused.time)
  await p.locator('#pause').tap();await expect({paused:0})
  await change('trial')
  await touch('Start',belt(2))
  await touch('Start',belt(2),{...center(o.pause),id:2});await expect({drag:2,paused:0})
  await touch('Cancel');await expect({drag:'',score:1560,combo:8,phase:'cancel'})
  await touch('Start',belt(0));await expect({drag:0});await touch('Move',cell(0));await expect({target:0})
  await p.emulateMedia({reducedMotion:reduced?'no-preference':'reduce'})
  await expect({drag:'',score:1560,combo:8})
  await touch('End')
  await p.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})
  await p.waitForFunction(low=>document.querySelector('#low').checked===low,reduced)
  await touch('Start',belt(1));await expect({drag:1})
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await touch('End');await expect({paused:1,drag:'',score:1560,combo:8})
  await p.locator('#pause').tap()
  await p.locator('#reset').tap();await ready('trial')
  await p.evaluate(()=>window.scrollTo(0,0))
  await drag(2,1);await expect({phase:'wrong',score:1560,combo:0})
  await p.waitForTimeout(200)
  await drag(2,0);await expect({phase:'pack',score:1673,combo:1})
  await p.locator('#compact').tap()
  assert((await stage.boundingBox()).height<=height*.56+.1)
  await p.locator('#scale').tap()
  assert.equal((await stage.boundingBox()).height,height)
  await change('many');await go(1140)
  await expect({score:2465,tickets:1,gain:905,particles:reduced?0:8})
  await go(840);await expect({score:1725});await go(1140);await expect({score:2465,gain:905})
  await change('rush');await go(1510);await expect({score:56790,tickets:1,gain:8160,particles:reduced?0:6})
  await go(1610)
  const u=data.pressure.layouts.find(r=>r.id===win)
  const [x,y,w,h]=u.layout.cells[0].at(-1),zones=u.layout.targets
  const gap=(zones[0][0]+zones[0][2]+zones[1][0])/2
  await touch('Start',pos(width*(1010-940*.51204)/1080,u.lanes[0].cy));await expect({drag:106})
  await touch('Move',pos(x+w/2,y+h+34));await expect({target:0,gain:8160})
  await touch('Move',pos(gap,y+h+34));await expect({target:-1,gain:0,score:56790})
  await touch('End');await expect({time:1610,score:56790,drag:'',gain:8160})
  await change('relay');await go(1230);await expect({score:1769,gain:20})
  await change('retry');await go(790);await expect({score:1560,combo:0})
  await change('cancel');await go(1420);await expect({score:1560,combo:8})
  await change('dispatch');await go(1500);await expect({score:1729,gain:169})
  await p.locator('#gray').check();await p.locator('#hits').check()
  assert.equal(await stage.locator('canvas').evaluate(el=>el.style.filter),'grayscale(1)')
  assert.deepEqual(errors,[])
  rows.push({win,reduced,drags:5,interruptions:3,pressureProbe:1,steps:10,buttons:2})
  console.log('OK',win,reduced)
 }catch(e){console.error(win,reduced,await state(),errors.slice(0,2));throw e}
 finally{await ctx.close()}
}
async function main(){
 const html=fs.readFileSync(local('index.html'),'utf8')
 assert(html.includes(code)&&html.includes(fs.readFileSync(local('viewer.js'),'utf8').replaceAll('\r','')))
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const o of layouts)for(const low of [false,true])await test(browser,o,low)
  const p=await browser.newPage({viewport:{width:1190,height:900},offline:true})
  observe(p);await p.goto(url+'#many')
  await p.locator('#steps [value="1140"]').click()
  await p.screenshot({path:local('preview.png')})
  await p.locator('#trial').click()
  await p.waitForSelector('#stage[data-name="trial"][data-ready="1"]')
  await p.selectOption('#size','430x932')
  await p.waitForSelector('#stage[data-win="430x932"][data-ready="1"]')
  await p.locator('#replay').click();await p.selectOption('#clip','rush')
  await p.waitForSelector('#stage[data-name="rush"][data-ready="1"]')
  assert.deepEqual(errors,[])
  fs.writeFileSync(local('browser.json'),JSON.stringify({offline:true,groups:rows.length,errors,rows},null,2)+'\n')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
