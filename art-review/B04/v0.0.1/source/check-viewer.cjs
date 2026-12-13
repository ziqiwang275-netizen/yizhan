'use strict'
const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const layouts=require('./windows.json')
const {scenes}=require('./scene.js')
const core=require('./core-checks.json').results
const report={browser:'Chrome, offline, emulated touch',clips:0,framePairs:0,drags:0,windows:[],errors:[]}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:1160,height:930},hasTouch:true,offline:true})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')report.errors.push(e.text())})
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url().split('?')[0])})
  p.setDefaultTimeout(4500)
  const url=pathToFileURL(path.resolve(__dirname,'../index.html')).href
  const session=await p.context().newCDPSession(p)
  const touch=(type,pt)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{x:pt[0],y:pt[1],id:3}]:[]})
  const state=()=>p.locator('#stage').evaluate(c=>({...c.dataset}))
  const stats=async(score,combo,counts)=>{
   const s=await state()
   assert.deepEqual([+s.score,+s.combo,s.counts,s.drag],[score,combo,counts.join(','),''])
  }
  const go=t=>p.locator('#timeline').evaluate((a,ms)=>{a.value=ms;a.dispatchEvent(new Event('input'))},t)
  const sample=()=>p.locator('#stage').evaluate(c=>{
   const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   let h=2147483647
   for(let i=0;i<pixels.length;i+=164)h=Math.imul(h^pixels[i],16777619)
   return h
  })
  await p.goto(url);await p.waitForSelector('[data-ready="1"]')
  await p.click('#play')
  for(const [index,o] of layouts.entries()){
   await p.locator('#sizes button').nth(index).click()
   for(const low of [false,true]){
    await p.setChecked('#low',low)
    for(const [id,clip] of Object.entries(scenes)){
     await p.selectOption('#clip',id)
     await go(clip.duration-1)
     const {score,combo,counts}=core[id].final
     await stats(score,combo,counts)
     await go(0);await stats(1560,8,id==='many'?[2,2,2]:[2,1,2])
     report.clips++
    }
    await p.selectOption('#clip','dispatch')
    await p.locator('#beats button').nth(6).click()
    const frozen=await sample()
    await p.waitForTimeout(65)
    assert.equal(await sample(),frozen)
    await go(3410);await go(1510);assert.equal(await sample(),frozen,'seek changed a frame')
    await p.click('#play')
    await p.waitForFunction(()=>Number(document.getElementById('timeline').value)>1540)
    await p.click('#play')
    assert.notEqual(await sample(),frozen)
    report.framePairs++
   }
   await p.uncheck('#low')
   await p.click('#trial')
   const {x,y,width,height}=await p.locator('#stage').boundingBox()
   const at=(u,v)=>[x+width*u/o.W,y+height*v/o.H]
   async function drag(i,col,how,low){
    const b=o.lanes[0],from=at(o.W*(1010-940*[.84,.445,.05][i])/1080,b.cy)
    const [l,a,w,h]=o.layout.targets[col],end=at(l+w*.5,a+h*.49)
    await touch('touchStart',from)
    assert.equal((await state()).drag,String(i),'miss '+o.id+' '+from)
    await touch('touchMove',end)
    if(how==='outside')await touch('touchMove',at(o.W*.5,o.tray))
    await touch(how==='interrupt'?'touchCancel':'touchEnd')
    report.drags++
    if(low)assert.equal((await state()).particles,'0')
   }
   for(const low of [false,true]){
    await p.setChecked('#low',low)
    await p.uncheck('#teach')
    await p.click('#reset')
    await drag(2,0,'ok',low);await stats(1729,9,[0,1,2])
    await p.waitForTimeout(82)
    await drag(2,0,'ok',low);await stats(1754,10,[1,1,2])
    await p.click('#reset')
    await drag(2,1,'wrong',low);await stats(1560,0,[2,1,2])
    await p.check('#lock')
    await drag(2,0,'lock',low);await stats(1560,8,[2,1,2])
    await p.uncheck('#lock')
    await drag(2,0,'interrupt',low);await stats(1560,8,[2,1,2])
    await p.click('#reset');await drag(0,1,'outside',low);await stats(1560,8,[2,1,2])
    await p.check('#teach')
    await drag(2,1,'teach',low);await stats(1560,8,[2,1,2])
   }
   await p.click('#demo');await p.click('#one')
   const box=await p.locator('#stage').boundingBox()
   assert.equal(box.width,o.W);assert.equal(box.height,o.H)
   await p.click('#one');await p.check('#gray');assert.equal(await p.locator('#stage').evaluate(c=>c.style.filter),'grayscale(1)')
   await p.uncheck('#gray')
   report.windows.push(o.id)
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.reload();await p.waitForSelector('[data-ready="1"]')
  assert(await p.isChecked('#low'));assert.equal(await p.textContent('#play'),'播放')
  for(const o of layouts){
   await p.setViewportSize({width:o.W,height:o.H})
   await p.waitForTimeout(40)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.getElementById('stage').getBoundingClientRect().right<=innerWidth+1))
  }
  assert.deepEqual(report.errors,[])
  console.log(report)
  require('node:fs').writeFileSync(path.join(__dirname,'browser-checks.json'),JSON.stringify(report,null,2)+'\n')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
