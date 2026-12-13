'use strict'
// Offline inspection of the review board using only its rendered controls.
// Using CDP touch points also exercises disabled and cancelled presses, which
// Playwright correctly refuses to click through the regular locator API.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {profiles,chapters}=require('./data.json'),layouts=require('./layouts.json')
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href
const errors=[]
async function device(browser,index){
 const desktop=index<0,low=[1,3].includes(index)
 const {W,H}=desktop?{W:1280,H:940}:layouts[index]
 const p=await browser.newPage({viewport:{width:W,height:H},hasTouch:!desktop,offline:true,reducedMotion:low?'reduce':'no-preference'})
 p.setDefaultTimeout(8000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
 const stage=p.locator('#stage'),button=act=>stage.locator('[data-act="'+act+'"]')
 const result={W,H,desktop,low,layouts:0,disabledChecks:0,touches:0,cancels:0,slides:0,rapid:0,lockedTouches:0,
  cardChecks:0,success:0,perfect:[],minWidth:Infinity,minHeight:Infinity}
 const state=()=>stage.evaluate(el=>({...el.dataset,selected:document.getElementById('profile').value,
  page:document.getElementById('chapter').value,size:document.getElementById('size').value}))
 const verify=async info=>{
  const s=await state()
  for(const [k,v]of Object.entries(info))assert.equal(s[k],String(v),k+' '+JSON.stringify(s))
  assert.equal(s.profile,s.selected);assert.equal(s.chapter,s.page)
  assert(Number.isInteger(+s.serial)&&+s.serial>=0)
  return s
 }
 const load=async key=>{
  if(p.url()!=='about:blank')await p.goto('about:blank')
  await p.goto(url+(key?'#'+key:''))
  await p.waitForSelector('body[data-ready="1"]')
  const profile=key||'route'
  const data=await verify({profile,chapter:profiles[profile].start,notice:'',serial:0})
  if(key)assert.equal(new URL(p.url()).hash,'#'+key)
  assert.equal(await p.locator('#low').isChecked(),low)
  return data
 }
 const change=async(selector,value,checks)=>{
  const {serial}=await state()
  await p.selectOption(selector,String(value))
  await p.evaluate(()=>scrollTo(0,0))
  return verify({...checks,serial})
 }
 const profile=id=>change('#profile',id,{profile:id,chapter:profiles[id].start})
 const chapter=n=>change('#chapter',n,{chapter:n})
 const chooseSize=n=>change('#size',n,{size:n})
 async function inspect(){
  const v=await verify({}),o=layouts[+v.size],page=profiles[v.profile].pages[+v.chapter-1]
  const info=await stage.evaluate(el=>{
   const rect=b=>{const r=b.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}
   const actions=[...el.querySelectorAll('[data-act]')].filter(b=>b.getBoundingClientRect().width>0)
   return {a:rect(el),canvas:rect(el.querySelector('canvas')),scroll:document.documentElement.scrollWidth,
    buttons:actions.map(b=>({key:b.dataset.act,disabled:b.disabled,label:b.getAttribute('aria-label'),box:rect(b)}))}
  })
  const [x,y,w,h]=info.a
  assert(x>=-.5&&x+w<=W+.5&&info.scroll<=W)
  for(let k=0;k<4;k++)assert(Math.abs(info.canvas[k]-info.a[k])<=.5)
  assert(Math.abs(h-w*o.H/o.W)<1)
  if(!desktop)assert(Math.abs(w-W)<.5&&Math.abs(h-H)<.5,'phone must show 1:1')
  const targets={prev:[o.prev,page.n===1],next:[o.next,page.n===10],back:[o.back,false]}
  page.cards.forEach((c,i)=>targets['lv'+c.id]=[c.id===99?o.wide:o.positions[i],!c.enabled])
  assert.deepEqual(info.buttons.map(b=>b.key).sort(),Object.keys(targets).sort())
  for(const [j,b]of info.buttons.entries()){
   const [coords,disabled]=targets[b.key]
   assert.equal(b.disabled,disabled,b.key+' in '+v.profile)
   if(b.disabled)result.disabledChecks++
   if(b.key.startsWith('lv')){
    const id=+b.key.slice(2)
    const card=page.cards.find(c=>c.id===id),lv=chapters[page.n-1].levels.find(c=>c.id===id)
    for(const str of ['第 '+id+' 关',lv.duration+' 秒','目标 '+lv.targetScore])assert(b.label.includes(str),b.label)
    const expected={chapter:'还差 '+page.gap+' 星章',level:'先通过第 '+(id-1)+' 关',current:'当前关',passed:card.grade+' 级，'+card.stars+' 星'}
    assert(b.label.includes(expected[card.state]),b.label)
    result.cardChecks++
   }
   const [left,top,bw,bh]=b.box
   assert(left>=x-.5&&top>=y-.5&&left+bw<=x+w+.5&&top+bh<=y+h+.5)
   const logical=[(left-x)*o.W/w,(top-y)*o.H/h,bw*o.W/w,bh*o.H/h]
   for(let i=0;i<4;i++)assert(Math.abs(logical[i]-coords[i])<=.75,JSON.stringify({b,coords,logical}))
   assert(logical[2]>=47.9&&logical[3]>=47.9)
   result.minWidth=Math.min(result.minWidth,logical[2]);result.minHeight=Math.min(result.minHeight,logical[3])
   for(const t of info.buttons.slice(0,j)){
    const [a,b,c,d]=t.box
    assert(a+c<=left+.1||a>=left+bw-.1||b+d<=top+.1||b>=top+bh-.1,'overlapping targets')
   }
  }
  result.layouts++
 }
 const center=async act=>{
  const b=await button(act).boundingBox()
  assert(b,act)
  const x=b.x+b.width/2,y=b.y+b.height/2
  assert(x>0&&x<W&&y>0&&y<H,JSON.stringify({act,b}))
  return {id:1,x,y}
 }
 const client=await p.context().newCDPSession(p)
 const touch=(type,point)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
 const up=async cancel=>{await touch(cancel?'touchCancel':'touchEnd');result.touches++}
 async function held(act,value){
  assert.equal((await button(act).getAttribute('data-down'))==='1',value,act+' held')
 }
 async function tap(act,should='submit'){
  const pt=await center(act),before=await state()
  await touch('touchStart',pt)
  await held(act,should!=='disabled')
  await verify({profile:before.profile,chapter:before.chapter,serial:before.serial})
  if(should==='slide'){
   await touch('touchMove',{x:2,y:2,id:1})
   await held(act,false)
   await touch('touchMove',pt)
   await held(act,false)
   result.slides++
  }
  await up(should==='cancel')
  if(should!=='submit'){
   if(should==='cancel')result.cancels++
   if(should==='disabled')result.lockedTouches++
   await held(act,false)
   await verify({profile:before.profile,chapter:before.chapter,serial:before.serial,notice:before.notice})
   return
  }
  const step=act==='next'?1:act==='prev'?-1:0
  await verify({profile:before.profile,chapter:+before.chapter+step,serial:+before.serial+1,...(step?{}:{notice:act})})
  if(!step)await held(act,false)
  result.success++
 }
 async function rapid(act){
  const before=await state(),pt=await center(act),direction=act==='next'?1:-1
  // Hold the same physical coordinate through nine page replacements.
  for(let i=1;i<=9;i++){
   await touch('touchStart',pt);await up()
   await verify({chapter:+before.chapter+i*direction,serial:+before.serial+i})
   result.rapid++;result.success++
  }
 }
 const digest=(canvas=stage.locator('canvas'))=>canvas.evaluate(c=>{
  const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data
  let hash=2166136261
  for(let i=0;i<a.length;i+=16)hash=Math.imul(hash^a[i]^a[i+1]<<8^a[i+2]<<16,16777619)
  return hash>>>0
 })
 async function controls(){
  await profile('route')
  const s=await state()
  const flip=async(name,v)=>{
   const opt=p.locator('#'+name)
   await opt.setChecked(v)
   assert.equal(await opt.isChecked(),v)
   await verify({serial:s.serial,profile:s.profile,chapter:s.chapter})
  }
  await flip('low',true)
  await p.waitForTimeout(300)
  const baseline=await digest()
  await p.waitForTimeout(100)
  assert.equal(await digest(),baseline,'low motion idle frame')
  for(const k of ['wx','dy']){
   await flip(k,true)
   assert.notEqual(await digest(),baseline,k+' overlay must draw')
   await flip(k,false)
   assert.equal(await digest(),baseline)
  }
  await flip('mono',true)
  assert.equal(await stage.locator('canvas').evaluate(c=>c.style.filter),'grayscale(1)')
  await flip('mono',false)
  await flip('hit',true)
  assert(await stage.evaluate(el=>[...el.querySelectorAll('[data-act]')].some(b=>getComputedStyle(b).outlineStyle!=='none')))
  await flip('hit',false)
  // Grade and stars are independent. Neither may mutate the selected profile,
  // chapter, current artwork or the successful-action counter.
  const sample=p.locator('#sample')
  const compare=await digest(sample)
  await p.locator('#grade button[value="C"]').click()
  const changed=await digest(sample)
  assert.notEqual(changed,compare)
  await p.locator('#count button[value="0"]').click()
  assert.notEqual(await digest(sample),changed)
  assert.equal(await sample.getAttribute('aria-label'),'C 级，0 星')
  assert.equal(await digest(),baseline)
  await verify({profile:s.profile,chapter:s.chapter,serial:s.serial,notice:''})
  await flip('low',low)
  result.controls={staticLow:true,mono:true,hit:true,wx:true,dy:true,standaloneGrade:true}
 }
 try{
  await load()
  assert.deepEqual((await p.locator('#profile option').evaluateAll(opt=>opt.map(v=>v.value))).sort(),Object.keys(profiles).sort())
  assert.equal(await p.locator('#chapter option').count(),10)
  assert.equal(await p.locator('#size option').count(),4)
  if(desktop){
   result.direct=[]
   for(const id of Object.keys(profiles)){
    await load(id)
    await inspect()
    result.direct.push(id)
   }
   await profile('route')
   for(let n=0;n<4;n++){
    await chooseSize(n)
    await inspect()
   }
   for(const key of ['Enter','Space']){
    const prior=await state(),b=button('lv7')
    await b.focus()
    await p.keyboard.down(key);await p.keyboard.down(key)
    await held('lv7',true);await verify({serial:prior.serial})
    await p.keyboard.up(key)
    await verify({notice:'lv7',serial:+prior.serial+1})
    await held('lv7',false)
   }
   result.keys=['Space','Enter']
   const serial=+(await state()).serial
   await button('next').click()
   await verify({chapter:2,serial:serial+1})
   await button('prev').click()
   await verify({chapter:1,serial:serial+2})
   await button('back').click()
   await verify({notice:'back',serial:serial+3})
   await p.waitForFunction(()=>!document.getElementById('stage').dataset.notice)
   await verify({notice:'',serial:serial+3})
   result.expire=true
  }else{
   await chooseSize(index)
   for(const id of Object.keys(profiles)){
    await profile(id)
    await inspect()
   }
   await profile('new')
   await tap('prev','disabled')
   await tap('lv2','disabled')
   await tap('lv1','cancel')
   await tap('lv1','slide')
   await tap('lv1')
   await profile('gate')
   await tap('lv11','disabled')
   await profile('exact')
   await tap('lv12','disabled')
   await tap('lv11')
   await profile('route')
   await tap('lv8','disabled')
   await tap('lv7')
   await profile('final')
   await tap('next','disabled')
   await tap('lv99')
   await profile('perfect')
   await chapter(1)
   await rapid('next')
   await rapid('prev')
   for(let n=1;n<=10;n++){
    await inspect()
    for(const c of profiles.perfect.pages[n-1].cards){
     await tap('lv'+c.id)
     result.perfect.push(c.id)
    }
    if(n<10)await tap('next')
   }
   assert.deepEqual(result.perfect,Array.from({length:99},(_,i)=>i+1))
   await tap('back')
   await verify({serial:result.success})
  }
  await controls()
  for(const k of ['minWidth','minHeight'])result[k]=+result[k].toFixed(3)
  return result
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
  const totals={perfect:0}
  for(const k of ['touches','cancels','slides','rapid','lockedTouches','layouts','cardChecks','disabledChecks','success'])
   totals[k]=sizes.reduce((sum,s)=>sum+s[k],0)
  totals.perfect=sizes.reduce((n,s)=>n+s.perfect.length,0)
  assert.equal(totals.perfect,396)
  const report={environment:'Chrome '+b.version()+', offline, software 2D Canvas, CDP touch and keyboard emulation',desktop,sizes,...totals,errors}
  fs.mkdirSync(path.join(root,'checks'),{recursive:true})
  fs.writeFileSync(path.join(root,'checks/viewer.json'),JSON.stringify(report,null,2)+'\n')
  console.log(totals,errors)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
