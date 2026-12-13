'use strict'
// Chrome, local file only. The outcome selector drives an offline simulation.
// No platform API, actual video, inventory or game save participates here.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href
const dims=require('../board/layouts.json').challenge
const scenes='challenge daily easy mild brisk stock free poor spent clear helper revive dailyRevive noRevive double doubleEmpty limit emptyShelf'.split(' ')
const outcomes=['done','cancelled','failed'],errors=[]
const counts=['layouts','touches','disabled','cancelledTouches','slides','multi','duplicates','interrupted','switches','videos','done','failed','cancelled','settles','reopened','blurCancelled']
async function device(browser,index){
 const desktop=index<0,low=index===1||index===3
 const {W,H}=desktop?{W:1280,H:960}:dims[index]
 const context=await browser.newContext({viewport:{width:W,height:H},offline:true,hasTouch:!desktop,reducedMotion:low?'reduce':'no-preference'})
 const p=await context.newPage()
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 p.setDefaultTimeout(8000)
 const report={W,H,low,desktop,open:[],records:[],minWidth:Infinity,minHeight:Infinity}
 counts.forEach(k=>report[k]=0)
 const stage=p.locator('#stage'),screen=p.locator('#screen')
 const key=a=>stage.locator('button[data-act="'+a+'"]:visible')
 const state=()=>stage.evaluate(el=>({...el.dataset,sceneId:document.getElementById('scene').value,idx:document.getElementById('size').value}))
 const check=async expected=>{
  const s=await state()
  for(const [k,v]of Object.entries(expected))assert.equal(s[k],String(v),k+' '+JSON.stringify(s))
  assert.equal(s.scene,s.sceneId)
  assert.equal(s.granted,s.phase==='done'?'1':'0',JSON.stringify(s))
  return s
 }
 const phase=async want=>{
  await p.waitForFunction(w=>{
   const d=document.getElementById('stage').dataset
   return d.phase===w&&d.ready==='1'&&d.scene===document.getElementById('scene').value
  },want)
  return check({phase:want})
 }
 const top=()=>p.evaluate(()=>window.scrollTo(0,0))
 const interactive=async scene=>{
  await p.waitForFunction(scene=>{
   const d=document.getElementById('stage').dataset
   return d.scene===scene&&d.phase==='open'&&d.ready==='1'
  },scene)
  if(!low)await p.waitForTimeout(['revive','dailyRevive'].includes(scene)?485:305)
  await check({scene,phase:'open'})
 }
 const load=async scene=>{
  if(p.url()!=='about:blank')await p.goto('about:blank')
  await p.goto(url+'#'+scene)
  await p.waitForSelector('#stage[data-ready="1"]')
  assert.equal(new URL(p.url()).hash,'#'+scene)
  assert.equal(await p.locator('#low').isChecked(),low)
  return check({phase:'open',scene})
 }
 const set=async(scene,outcome='done')=>{
  if(await p.locator('#outcome').inputValue()!==outcome)await p.selectOption('#outcome',outcome)
  await p.selectOption('#scene',scene);await top()
  await interactive(scene)
 }
 const replay=async scene=>{
  await p.locator('#replay').click()
  await top()
  await interactive(scene)
 }
 async function inspect(){
  const s=await check({}),o=dims[+s.idx]
  const info=await stage.evaluate(el=>{
   const rect=b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}
   const actions=[...el.querySelectorAll('button[data-act]')].filter(a=>a.getBoundingClientRect().width)
   return {box:rect(el),canvas:rect(document.getElementById('screen')),width:document.documentElement.scrollWidth,
    buttons:actions.map(b=>({act:b.dataset.act,disabled:b.disabled,box:rect(b)}))}
  })
  const [x,y,w,h]=info.box
  assert(x>=-.5&&x+w<=W+.5&&info.width<=W&&Math.abs(h-w*o.H/o.W)<1,JSON.stringify(info))
  for(let j=0;j<4;j++)assert(Math.abs(info.canvas[j]-info.box[j])<=.75)
  const map={}
  for(const [i,b]of info.buttons.entries()){
   const [a,d,bw,bh]=b.box
   assert(a>=x-.5&&d>=y-.5&&a+bw<=x+w+.5&&d+bh<=y+h+.5,JSON.stringify(b))
   const lw=bw*o.W/w,lh=bh*o.H/h
   assert(lw>=43.9&&lh>=43.9,JSON.stringify({scene:s.scene,phase:s.phase,b,lw,lh}))
   report.minHeight=Math.min(report.minHeight,lh);report.minWidth=Math.min(report.minWidth,lw)
   for(const prior of info.buttons.slice(0,i)){
    const [u,v,f,k]=prior.box
    assert(u+f<=a+.25||u>=a+bw-.25||v+k<=d+.25||v>=d+bh-.25,'overlapping '+prior.act+' '+b.act)
   }
   map[b.act]=!b.disabled
  }
  if(s.phase==='open'){
   if(!report.open.includes(s.scene))report.open.push(s.scene)
   if(['stock','free'].includes(s.scene)){
    assert(map[s.scene]&&map.buy&&map.video&&map.cancel,s.scene)
    assert(!Object.hasOwn(map,s.scene==='stock'?'free':'stock'))
   }
   if(s.scene==='poor')assert.equal(map.buy,false)
   if(['spent','doubleEmpty'].includes(s.scene))assert.equal(map.video,false)
   if(['noRevive','limit','emptyShelf'].includes(s.scene))assert(!Object.hasOwn(map,'video'))
  }
  report.layouts++
  return map
 }
 const client=await p.context().newCDPSession(p)
 const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
 const up=async cancel=>{await touch(cancel?'touchCancel':'touchEnd');report.touches++}
 const center=async(act,id=1)=>{
  const b=key(act)
  await b.scrollIntoViewIfNeeded()
  const r=await b.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
  assert(x>0&&x<W&&y>0&&y<H,JSON.stringify({act,r}))
  return {id,x,y}
 }
 async function tap(act,want,disabled=false){
  const b=key(act)
  assert.equal(await b.isDisabled(),disabled,act+' disabled')
  const pt=await center(act),prior=await state()
  await touch('touchStart',pt)
  if(!disabled)assert.equal(await b.getAttribute('data-down'),'1',act+' held')
  await check({phase:prior.phase,scene:prior.scene})
  const releasedAt=performance.now()
  await up()
  if(disabled)report.disabled++
  const s=await phase(want)
  if(act!=='switch')assert.equal(s.scene,prior.scene)
  return {s,pt,releasedAt}
 }
 async function interruptedGesture(kind){
  const a=await center('stock'),b=await center('buy',2)
  await touch('touchStart',a)
  assert.equal(await key('stock').getAttribute('data-down'),'1')
  if(kind==='cancel'){await up(true);report.cancelledTouches++}
  else{
   const outside={x:2,y:2,id:1}
   if(kind==='multi'){
    await touch('touchStart',a,b)
    await touch('touchMove',outside,b)
    report.multi++
   }else{
    await touch('touchMove',outside)
    await touch('touchMove',a)
    report.slides++
   }
   await up()
  }
  await p.waitForTimeout(100)
  await check({scene:'stock',phase:'open'})
  assert.notEqual(await key('stock').getAttribute('data-down'),'1')
 }
 async function video(scene,outcome,shelf=0){
  await set(scene,outcome)
  await inspect()
  let hit
  if(scene==='clear'){
   await tap('video','pick')
   if(!low)await p.waitForTimeout(300)
   await inspect()
   await tap('rack1','pick',await key('rack1').isDisabled())
   assert.notEqual((await state()).selected,'1')
   hit=await tap('rack'+shelf,'waiting')
   await check({selected:shelf})
  }else hit=await tap('video','waiting')
  await check({method:'video'})
  await touch('touchStart',hit.pt);await up()
  await check({phase:'waiting',scene})
  report.duplicates++
  await p.waitForTimeout(800)
  await check({phase:'waiting',scene})
  const final=await phase(outcome)
  const releaseToResultMs=Math.round(performance.now()-hit.releasedAt)
  assert(releaseToResultMs>=1200,'premature simulated result '+releaseToResultMs)
  assert.equal(final.method,'video')
  if(scene==='clear')assert.equal(final.selected,String(shelf))
  if(!low)await p.waitForTimeout(300)
  const buttons=await inspect()
  report.videos++;report[outcome]++
  report.records.push({scene,outcome,releaseToResultMs,granted:final.granted,method:final.method,selected:final.selected})
  if(['revive','dailyRevive'].includes(scene)&&outcome!=='done'){
   assert.deepEqual(Object.keys(buttons).filter(k=>buttons[k]),['settle'])
   await tap('settle','settled');report.settles++
  }
 }
 // A file:// image can make getImageData unavailable. Compare normal Chrome
 // screenshots in memory with the browser's origin policy left intact.
 const digest=async()=>createHash('sha256').update(await screen.screenshot()).digest('hex')
 async function options(){
  await set('challenge')
  const toggle=async(k,v)=>{
   const el=p.locator('#'+k)
   await el.setChecked(v)
   assert.equal(await el.isChecked(),v)
   await check({phase:'open',scene:'challenge'})
  }
  await toggle('low',true)
  const baseline=await digest()
  await p.waitForTimeout(160)
  assert.equal(await digest(),baseline)
  for(const k of ['wx','dy']){
   await toggle(k,true)
   assert.notEqual(await digest(),baseline,k+' overlay')
   await toggle(k,false)
   assert.equal(await digest(),baseline)
  }
  await toggle('mono',true)
  assert.equal(await screen.evaluate(c=>c.style.filter),'grayscale(1)')
  await toggle('mono',false)
  await toggle('hit',true)
  assert(await stage.evaluate(el=>[...el.querySelectorAll('[data-act]')].some(b=>getComputedStyle(b).outlineStyle!=='none')))
  await toggle('hit',false)
  await toggle('low',low)
  report.controls={low:true,mono:true,hit:true,wx:true,dy:true}
 }
 try{
  await load('challenge')
  assert.deepEqual((await p.locator('#scene option').evaluateAll(a=>a.map(o=>o.value))).sort(),[...scenes].sort())
  assert.deepEqual((await p.locator('#outcome option').evaluateAll(a=>a.map(o=>o.value))).sort(),[...outcomes].sort())
  if(desktop){
   report.hashes=[]
   for(const id of ['challenge','easy','stock','clear','revive','double']){
    await load(id)
    await interactive(id)
    await inspect()
    report.hashes.push(id)
   }
   for(const code of ['Space','Enter']){
    await set('challenge')
    const b=key('resume')
    await b.focus()
    await p.keyboard.down(code);await p.keyboard.down(code)
    await check({phase:'open'})
    await p.keyboard.up(code);await phase('closed')
   }
   report.keyboard=['Space','Enter']
   for(let n=0;n<4;n++){
    await p.selectOption('#size',String(n))
    await set('revive')
    await inspect()
   }
  }else{
   await p.selectOption('#size',String(index));await top()
   // Check the entrance gate before the first permitted action.
   for(const [id,act]of [['revive','video'],['challenge','resume']]){
    const disabled=await p.locator('#scene').evaluate(async(el,[scene,a])=>{
     el.value=scene;el.dispatchEvent(new Event('change',{bubbles:true}))
     const stage=document.getElementById('stage')
     for(let i=0;i<180;i++){
      const b=stage.querySelector('[data-act="'+a+'"]')
      if(b&&b.getBoundingClientRect().width>0&&stage.dataset.scene===scene&&stage.dataset.ready==='1')return b.disabled
      await new Promise(requestAnimationFrame)
     }
     throw Error('Missing entry action '+a)
    },[id,act])
    assert.equal(disabled,!low,id+' entrance gate')
    await interactive(id)
    assert(await key(act).isEnabled())
   }
   report.gate=true
   for(const [scene,act]of [['challenge','resume'],['daily','retry'],['challenge','back']]){
    await set(scene);await inspect();await tap(act,'closed')
    if(act==='resume'){
     if(!low)await p.waitForTimeout(275)
     await inspect()
     await tap('pause','open')
     await interactive(scene)
     await inspect()
     report.reopened++
    }
   }
   await set('easy')
   for(const next of ['mild','brisk','easy']){
    await inspect()
    await tap('switch','open')
    await interactive(next)
    report.switches++
   }
   await set('stock')
   for(const kind of ['cancel','slide','multi'])await interruptedGesture(kind)
   await tap('cancel','closed')
   for(const [scene,act]of [['stock','stock'],['free','free'],['stock','buy']]){
    await set(scene);await inspect()
    const {s}=await tap(act,'done')
    assert.equal(s.method,act)
   }
   for(const [id,act]of [['poor','buy'],['spent','video'],['doubleEmpty','video']]){
    await set(id);await inspect();await tap(act,'open',true)
   }
   for(const id of ['limit','emptyShelf','noRevive']){await set(id);await inspect()}
   await set('revive')
   await tap('giveup','settled');report.settles++
   for(const [j,id]of ['stock','clear','helper','revive','dailyRevive','double'].entries()){
    await video(id,outcomes[(index+j)%outcomes.length])
   }
   // Every successful prop backdrop must be reached at every display size.
   if(!report.records.some(r=>r.scene==='helper'&&r.outcome==='done'))await video('helper','done')
   for(const n of [0,2,3]){
    if(!report.records.some(r=>r.scene==='clear'&&+r.selected===n&&r.outcome==='done'))await video('clear','done',n)
   }
   // Replacing the example must invalidate pending asynchronous feedback.
   await set('double')
   await tap('video','waiting')
   if(index%2)await replay('double')
   else await set('challenge')
   await p.waitForTimeout(1300)
   await check({scene:index%2?'double':'challenge',phase:'open'})
   report.interrupted++
   // Playwright normally keeps background tabs logically focused. Temporarily
   // restore native focus, then activate a blank tab to get a trusted blur.
   await set('stock','done')
   await tap('video','waiting')
   await p.bringToFront()
   await p.evaluate(()=>window.addEventListener('blur',e=>{window.reviewBlur=e.isTrusted},{once:true}))
   await client.send('Emulation.setFocusEmulationEnabled',{enabled:false})
   const blank=await context.newPage()
   await blank.bringToFront()
   await p.waitForFunction(()=>window.reviewBlur===true)
   await p.bringToFront()
   await client.send('Emulation.setFocusEmulationEnabled',{enabled:true})
   await blank.close()
   await phase('cancelled')
   await p.waitForTimeout(1260)
   await check({scene:'stock',phase:'cancelled',granted:'0'})
   report.blurCancelled++
   assert.deepEqual([...report.open].sort(),[...scenes].sort())
  }
  await options()
  for(const k of ['minWidth','minHeight'])report[k]=+report[k].toFixed(3)
  return report
 }catch(e){
  console.error(W,H,await state().catch(()=>null))
  throw e
 }finally{await p.context().close()}
}
async function main(){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  const desktop=await device(b,-1),sizes=[]
  for(const i of [0,2])sizes.push(...await Promise.all([i,i+1].map(n=>device(b,n))))
  assert.deepEqual(errors,[])
  const totals={}
  for(const k of counts)totals[k]=sizes.reduce((n,s)=>n+s[k],0)
  assert.equal(totals.videos,38)
  const report={environment:'Chrome '+b.version()+', offline, software 2D Canvas, CDP touch and keyboard emulation',desktop,sizes,...totals,errors}
  fs.mkdirSync(path.join(root,'checks'),{recursive:true})
  fs.writeFileSync(path.join(root,'checks/viewer.json'),JSON.stringify(report,null,2)+'\n')
  console.log(totals,errors)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
