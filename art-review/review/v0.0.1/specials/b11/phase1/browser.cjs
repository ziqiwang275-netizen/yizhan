'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {windows,local,pages}=require('./build.cjs')
const url=pathToFileURL(local('index.html')).href
const errors=[],rows=[]
function observe(p){
 p.setDefaultTimeout(5200)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('Nonlocal request')})
}
async function mobile(browser,win,low){
 const [width,height]=win.split('x').map(Number)
 const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,offline:true,deviceScaleFactor:1,reducedMotion:low?'reduce':'no-preference'})
 const p=await ctx.newPage(),dev=await ctx.newCDPSession(p)
 observe(p)
 const stage=p.locator('#stage'),key=id=>p.locator('[data-id="'+id+'"]')
 const state=()=>stage.evaluate(s=>({...s.dataset}))
 const expect=async data=>p.waitForFunction(d=>Object.entries(d).every(([k,v])=>document.querySelector('#stage').dataset[k]===String(v)),data)
 const wait=phase=>expect({ready:1,phase,win})
 const top=()=>p.evaluate(()=>window.scrollTo(0,0))
 const tap=async id=>{
  const r=await key(id).boundingBox()
  assert(r&&r.y>=0&&r.y+r.height<=height+.01,id+' off screen')
  await p.touchscreen.tap(r.x+r.width*.5,r.y+r.height*.5)
 }
 const go=async (name,phase)=>{
  await p.locator('nav [data-page='+name+']').tap()
  await expect({page:name,ready:1,phase,win});await top()
 }
 const center=async (name,id=1)=>{
  const r=await key(name).boundingBox()
  return {x:r.x+r.width/2,y:r.y+r.height/2,id}
 }
 const touch=(type,...touchPoints)=>dev.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 const row={win,low,targets:0,contact:0,cancelled:0}
 async function geometry(){
  const r=await stage.boundingBox()
  assert.equal(r.width,width);assert.equal(r.height,height)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
  const buttons=await stage.locator('button').evaluateAll(bs=>bs.map(b=>[b.dataset.id,...['x','y','width','height'].map(k=>b.getBoundingClientRect()[k])]))
  for(const [id,x,y,w,h]of buttons){
   const min=id==='pause'?48:44
   assert(w>=min-.02&&h>=min-.02&&x>=0&&y>=0&&x+w<=width+.01&&y+h<=height+.01,JSON.stringify({id,x,y,w,h}))
   row.targets++
  }
 }
 async function slide(name){
  const q=await center(name),before=await state(),area=await key(name).boundingBox()
  await touch('Start',q);await expect({contact:name})
  await p.waitForTimeout(96)
  assert.equal(+(await state()).depth,1)
  assert.deepEqual(await key(name).boundingBox(),area);row.contact++
  await touch('Move',{...q,x:1,y:1});await expect({contact:'',cancelled:+before.cancelled+1})
  await touch('Move',q);await touch('End')
  await expect({confirmed:before.confirmed,phase:before.phase,depth:0})
  row.cancelled++
 }
 try{
  await p.goto(url);await wait('challenge')
  assert.equal(await p.locator('#low').isChecked(),low)
  await geometry()
  await tap('daily');await expect({phase:'daily',confirmed:1})
  await slide('relax')
  const first=await center('challenge'),second=await center('start',2)
  await touch('Start',first);await touch('Start',first,second);await expect({contact:'challenge'})
  await touch('Cancel');await expect({cancelled:2,confirmed:1,phase:'daily'})
  await touch('Start',second);await expect({contact:'start'})
  await p.emulateMedia({reducedMotion:low?'no-preference':'reduce'})
  await expect({contact:'',cancelled:3});await touch('End')
  await p.emulateMedia({reducedMotion:low?'reduce':'no-preference'})
  await expect({confirmed:1,phase:'daily'})
  await tap('relax');await tap('daily');await tap('start')
  await expect({phase:'daily',confirmed:4})
  assert.match(await p.locator('#note').innerText(),/今日榜/)
  await go('dialog','board');await geometry()
  await tap('pause');await wait('pause');await p.waitForTimeout(245);await geometry()
  await slide('resume');await tap('resume');await wait('board')
  await tap('breath');await wait('prop');await p.waitForTimeout(245);await geometry()
  await tap('buy');await expect({phase:'prop',confirmed:3})
  await tap('video');await wait('waiting');await geometry()
  await tap('cancel');await wait('cancelled');await geometry()
  await tap('again');await wait('prop');await p.waitForTimeout(245)
  await tap('video');await wait('waiting');await wait('done');await geometry()
  assert.match(await p.locator('#note').innerText(),/变为 1/)
  await go('reward','ready');await geometry()
  await slide('claim0')
  await tap('claim1');await tap('claim2');await expect({confirmed:0,cash:1800})
  await tap('claim0');await wait('pending')
  await tap('claim0');await tap('checkin');await expect({confirmed:1,cash:1800,phase:'pending'})
  await wait('claimed');await tap('claim0');await expect({cash:2000,confirmed:1})
  await tap('checkin');await wait('checkin');await geometry()
  await tap('sign');await tap('sign');await expect({cash:2000,confirmed:3,phase:'pending'})
  await wait('signed');await expect({cash:2200,confirmed:3})
  await tap('back');await wait('claimed');await expect({cash:2200,confirmed:4})
  await p.locator('#reset').tap();await wait('ready');await top()
  await tap('claim0');await wait('pending')
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await expect({phase:'ready',cash:1800})
  await p.waitForTimeout(1130);await expect({phase:'ready',cash:1800})
  await go('home','challenge')
  await key('start').focus();await p.keyboard.down('Space')
  await expect({contact:'start'})
  await p.keyboard.press('Escape');await p.keyboard.up('Space')
  await expect({cancelled:1,confirmed:0})
  await key('daily').press('Enter');await expect({confirmed:1,phase:'daily'})
  await p.locator('#hits').check();await p.locator('#mono').check()
  assert(await stage.evaluate(s=>s.classList.contains('hits')&&s.querySelector('canvas').style.filter==='grayscale(1)'))
  const alt=win==='430x932'?'360x640':'430x932'
  await p.selectOption('#size',alt);await expect({ready:1,win:alt,phase:'challenge',confirmed:0})
  assert.deepEqual(errors,[])
  rows.push(row);console.log('OK',win,low)
 }catch(e){
  console.error(win,low,await state(),errors.slice(0,2));throw e
 }finally{await ctx.close()}
}
async function desktop(browser){
 const p=await browser.newPage({viewport:{width:1180,height:910},offline:true})
 observe(p)
 await p.goto(url)
 await p.waitForSelector('#stage[data-ready="1"]')
 await p.screenshot({path:local('preview.png')})
 for(const name of pages){
  await p.locator('nav [data-page='+name+']').click()
  await p.waitForSelector('#stage[data-ready="1"][data-page='+name+']')
  await p.locator('#demo').click()
  await p.waitForSelector('#stage[data-demo="1"]')
  await p.waitForSelector('#stage[data-demo="0"]')
  const expected={home:['relax',5,1],dialog:['cancelled',5,0],reward:['claimed',1,1]}
  assert.deepEqual(await p.locator('#stage').evaluate(({dataset:d})=>[d.phase,+d.confirmed,+d.cancelled]),expected[name])
 }
 await p.close()
}
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  for(const win of windows)for(const low of [false,true])await mobile(b,win,low)
  await desktop(b);assert.deepEqual(errors,[])
  const sum=k=>rows.reduce((n,r)=>n+r[k],0)
  const result={groups:rows.length,offline:true,errors,targets:sum('targets'),holds:sum('contact'),slideOutAndBack:sum('cancelled'),demonstrations:pages,rows}
  fs.writeFileSync(local('browser.json'),JSON.stringify(result,null,2)+'\n')
  console.log({...result,rows:undefined})
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
