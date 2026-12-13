'use strict'
// B06e offline art board. Test its public controls, including real CDP touch
// input. This does not enter the game or use the in-game pause flow.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const pageURL=pathToFileURL(path.join(root,'index.html')).href
const layouts=require('./layouts.json')
const daily=['night_rush','scan_mystery','heavy_express','return_storm','dual_turbo']
const relax=['easy','mild','brisk'],scenes=[...daily,...relax]
const dimensions=[[360,640],[390,845],[430,932],[360,840]]
const expected={entry:['start'],play:['pause'],pause:['leave','restart','resume'],end:['start']}
const errors=[]
async function run(browser,index){
 const desktop=index===-1
 const [width,height]=desktop?[1280,900]:dimensions[index]
 const low=index===1||index===3
 const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:!desktop,reducedMotion:low?'reduce':'no-preference'})
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 const stage=p.locator('#stage'),button=act=>stage.locator('[data-act="'+act+'"]:visible')
 const report={width,height,desktop,low,touches:0,clicks:0,cancels:0,slides:0,layouts:0,entries:0,
  restarts:0,sameFrames:0,tierSwitches:0,resumes:0,leaves:0,ended:0,bounds:[],minWidth:Infinity,minHeight:Infinity}
 const state=()=>stage.evaluate(el=>({...el.dataset,scene:document.getElementById('scene').value,size:document.getElementById('size').value}))
 const check=async(id,want)=>{
  const v=await state()
  assert.deepEqual([v.id,v.scene,v.stage],[id,id,want],JSON.stringify(v))
  const d=layouts[id][+v.size].sample
  assert.deepEqual([v.theme,v.seed],[d.theme,d.seedTag||''])
  assert(Number.isFinite(+v.time)&&+v.time>=0&&+v.time<=3400)
  return v
 }
 const landed=async(id,want)=>{
  await p.waitForFunction(([id,s])=>{
   const d=document.getElementById('stage').dataset
   return d.stage===s&&d.id===id
  },[id,want])
  return check(id,want)
 }
 const select=async(id)=>{
  await p.selectOption('#scene',id)
  return landed(id,'entry')
 }
 const size=async n=>{
  await p.selectOption('#size',String(n))
  assert.equal((await state()).size,String(n))
 }
 const seek=async n=>{
  await p.locator('#seek').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))},n)
  assert.equal(+(await state()).time,n)
 }
 // The same daily sample should show identical parcels, belt and shelf at the
 // same timeline offset. Exclude the HUD where pause-button feedback can vary.
 const sample=async()=>{
  await seek(1400)
  return stage.locator('canvas').evaluate(canvas=>{
   const w=canvas.width,h=canvas.height
   const data=canvas.getContext('2d').getImageData(0,Math.floor(h*.27),w,Math.floor(h*.55)).data
   let hash=2166136261
   for(let i=0;i<data.length;i+=16)hash=Math.imul(hash^data[i]^data[i+1]<<8^data[i+2]<<16,16777619)
   return hash>>>0
  })
 }
 const fit=async(id,want,n)=>{
  const v=await check(id,want)
  assert.equal(+v.size,n)
  const [W,H]=dimensions[n]
  const info=await stage.evaluate(el=>{
   const bounds=el=>{const r=el.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}}
   const a=bounds(el),canvas=el.querySelector('canvas')
   const buttons=[...el.querySelectorAll('[data-act]')].filter(b=>b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0)
   return {a,canvas:bounds(canvas),buttons:buttons.map(b=>({key:b.dataset.act,...bounds(b)})),
    width:document.documentElement.scrollWidth}
  })
  const {a,canvas,buttons}=info
  assert(a.w>0&&a.h>0&&a.x>=-.5&&a.x+a.w<=width+.5)
  assert(info.width<=width&&Math.abs(a.w*H/W-a.h)<1.2,JSON.stringify(info))
  for(const k of ['x','y','w','h'])assert(Math.abs(canvas[k]-a[k])<=.75,JSON.stringify(info))
  assert.deepEqual(buttons.map(b=>b.key).sort(),expected[want])
  for(const [i,b]of buttons.entries()){
   assert(b.x>=a.x-.5&&b.y>=a.y-.5&&b.x+b.w<=a.x+a.w+.5&&b.y+b.h<=a.y+a.h+.5,JSON.stringify(info))
   const bw=b.w*W/a.w,bh=b.h*H/a.h
   assert(bw>=47.9&&bh>=47.9,JSON.stringify({b,bw,bh}))
   report.minWidth=Math.min(report.minWidth,bw);report.minHeight=Math.min(report.minHeight,bh)
   for(const t of buttons.slice(0,i))
    assert(t.x+t.w<=b.x+.25||b.x+b.w<=t.x+.25||t.y+t.h<=b.y+.25||b.y+b.h<=t.y+.25,'overlapping hits')
  }
  report.layouts++
  if(want==='entry'){
   report.entries++
   report.bounds.push({id,size:n,scale:+(a.w/W).toFixed(4),actions:buttons.map(b=>b.key)})
  }
 }
 const client=await p.context().newCDPSession(p)
 const touch=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{id:1,x:point.x,y:point.y}]:[]})
 const center=async act=>{
  const b=button(act)
  await b.scrollIntoViewIfNeeded()
  const box=await b.boundingBox()
  return {x:box.x+box.width/2,y:box.y+box.height/2}
 }
 async function press(act,id,want){
  if(desktop){await button(act).click();report.clicks++}
  else{
   const pt=await center(act)
   await touch('touchStart',pt)
   await touch('touchEnd')
   report.touches++
  }
  return landed(id,want)
 }
 async function cancel(act,slide){
  const point=await center(act),before=await state()
  await touch('touchStart',point)
  if(slide){
   const y=point.y>height/2?10:height-10
   await touch('touchMove',{x:2,y})
   await touch('touchEnd');report.slides++
  }else{await touch('touchCancel');report.cancels++}
  report.touches++
  await p.waitForTimeout(110)
  await check(before.id,before.stage)
 }
 const frozen=async ms=>{
  const prior=await state()
  await p.waitForTimeout(ms)
  const after=await check(prior.id,prior.stage)
  assert.equal(after.time,prior.time)
 }
 const hash=async id=>{
  // Force an initial document load instead of exercising just hashchange.
  if(p.url()!=='about:blank')await p.goto('about:blank')
  await p.goto(pageURL+'#'+id)
  await p.waitForSelector('body[data-ready="1"]')
  assert.match(await p.title(),/每日与解压.*B06e/)
  const v=await check(id,'entry'),d=layouts[id][+v.size].sample
  assert.equal(new URL(p.url()).hash,'#'+id)
  assert.equal(+v.time,0)
  assert((await p.locator('#title').innerText()).includes(d.title))
  assert.equal(await button('start').count(),1)
  ;(report.deepLinks??=[]).push({id,theme:v.theme,stage:v.stage,seedMatches:v.seed===(d.seedTag||'')})
 }
 try{
  await hash('easy')
  assert.deepEqual((await p.locator('#scene option').evaluateAll(nodes=>nodes.map(o=>o.value))).sort(),[...scenes].sort())
  assert.equal(await p.locator('#size option').count(),4)
  assert.equal(await p.locator('#low').isChecked(),low)
  if(desktop){
   assert.equal(+(await state()).size,1)
   // Verify both physical keys. Auto-repeating keydown must not enter the next panel.
   for(const key of ['Space','Enter']){
    await button('start').focus()
    await p.keyboard.down(key);await p.keyboard.down(key)
    await check('easy','entry')
    await p.keyboard.up(key);await landed('easy','play')
    await p.keyboard.press('Escape');await landed('easy','pause')
    await frozen(80)
    await p.keyboard.press('Escape');await landed('easy','play')
    await select('night_rush');await select('easy')
   }
   report.keys=['Space','Enter','Escape']
   for(let n=0;n<4;n++){
    await size(n)
    await fit('easy','entry',n)
    await press('start','easy','play')
    await seek(1700);await frozen(90)
    await press('pause','easy','pause')
    await fit('easy','pause',n)
    await press('leave','easy','end')
    await fit('easy','end',n)
    await select('night_rush');await select('easy')
   }
  }else{
   await size(index)
   for(const id of scenes){
    if((await state()).id!==id)await select(id)
    await fit(id,'entry',index)
    if(id==='night_rush'||id==='easy'){
     await cancel('start',false)
     await cancel('start',true)
    }
    await press('start',id,'play')
    await fit(id,'play',index)
    if(id==='night_rush'){
     await p.waitForFunction(()=>+document.getElementById('stage').dataset.time>0)
     await cancel('pause',false)
    }
    await press('pause',id,'pause')
    await fit(id,'pause',index)
    await frozen(70)
    if(id==='easy')await cancel('restart',true)
    await press('resume',id,'play')
    report.resumes++
    const before=daily.includes(id)?await sample():null
    await seek(3400);await frozen(70)
    const endframe=await press('pause',id,'pause')
    assert.equal(+endframe.time,3400)
    if(daily.includes(id)){
     const restart=await press('restart',id,'play')
     assert(+restart.time<1500)
     report.restarts++
     assert.equal(await sample(),before,id+' repeat daily at 1400 ms')
     report.sameFrames++
     await press('pause',id,'pause')
     await press('leave',id,'entry')
    }else{
     await press('leave',id,'end')
     await fit(id,'end',index)
     report.ended++
     await press('start',id,'play')
    }
    report.leaves++
   }
   await select('easy')
   await press('start','easy','play')
   let current='easy'
   for(const next of ['mild','brisk','easy']){
    await press('pause',current,'pause')
    const changed=await press('restart',next,'play')
    assert(+changed.time<1500)
    report.tierSwitches++
    current=next
   }
   await press('pause','easy','pause')
   await select('scan_mystery')
   await press('start','scan_mystery','play')
   await seek(1400);await frozen(110)
   await check('scan_mystery','play')
   report.seek=true
  }
  for(const key of ['low','mono','safe','hit']){
   const opt=p.locator('#'+key),before=await opt.isChecked()
   const prior=await state()
   await opt.setChecked(!before)
   assert.equal(await opt.isChecked(),!before)
   if(key==='mono')assert.equal(await stage.locator('canvas').evaluate(el=>el.style.filter),before?'':'grayscale(1)')
   if(key==='hit')assert.equal(await stage.evaluate(el=>el.classList.contains('show')),!before)
   await check(prior.id,prior.stage)
   await opt.setChecked(before)
   await check(prior.id,prior.stage)
  }
  report.controls=['low','mono','safe','hit']
  if(desktop){
   for(const id of [...daily,'mild','brisk'])await hash(id)
   assert.deepEqual(report.deepLinks.map(r=>r.id).sort(),[...scenes].sort())
  }
  for(const k of ['minWidth','minHeight'])report[k]=+report[k].toFixed(3)
  return report
 }catch(e){
  console.error(width,height,await state().catch(()=>null))
  throw e
 }finally{await p.context().close()}
}
async function main(){
 // Repeated getImageData calls can migrate Chrome from the GPU to CPU Canvas
 // mid-test. Keep the same rasterizer on both sides of each restart.
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
 try{
  const desktop=await run(b,-1),sizes=[]
  for(const i of [0,2])sizes.push(...await Promise.all([i,i+1].map(n=>run(b,n))))
  assert.deepEqual(errors,[])
  const summary={}
  for(const k of ['touches','cancels','slides','layouts','entries','restarts','sameFrames','tierSwitches','resumes','leaves','ended'])
   summary[k]=sizes.reduce((n,s)=>n+s[k],0)
  assert.equal(summary.entries,32)
  const report={environment:'Chrome '+b.version()+', offline, software 2D Canvas, CDP touch and keyboard emulation',desktop,sizes,...summary,errors}
  fs.mkdirSync(path.join(root,'checks'),{recursive:true})
  fs.writeFileSync(path.join(root,'checks/viewer.json'),JSON.stringify(report,null,2)+'\n')
  console.log(summary,errors)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
