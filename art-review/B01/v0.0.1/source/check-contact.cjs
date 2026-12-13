'use strict'
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const wins=require('../foundation/source/windows.json')
const core=require('../mobile/source/measurements.json').windows
const root=path.resolve(__dirname,'..')
const errors=[],report=[],samples=[]
const near=(a,b,info)=>assert(Math.abs(a-b)<.08,info+' '+a+' / '+b)
async function pageFor(browser,section,viewport) {
 const page=await browser.newPage({viewport,hasTouch:true,offline:true,reducedMotion:'no-preference'})
 page.setDefaultTimeout(4000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')})
 const session=await page.context().newCDPSession(page)
 page.touch=(type,...points)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points})
 page.ready=()=>page.waitForSelector('#screen[data-ready=true]')
 page.actions=async()=>Number(await page.getAttribute('#screen','data-actions'))
 await page.goto(pathToFileURL(path.join(root,section,'index.html')).href)
 await page.ready()
 return page
}
const middle=(r,id=2)=>({id,x:r.x+r.width*.5,y:r.y+r.height*.5})
const pose=(p,i,n)=>p.waitForFunction(([i,n])=>Number(document.querySelectorAll('#contact button')[i].dataset.depth)===n,[i,n])
const find=(p,i)=>p.locator('#contact button').nth(i)
async function trials(p,w,targets,group){
 await p.ready()
 await p.evaluate(()=>window.scrollTo(0,0))
 const rect=await p.locator('#screen').boundingBox()
 assert.deepEqual(rect,{x:0,y:0,width:w.width,height:w.height})
 assert(await p.isChecked('#actual'))
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 const controls=targets.filter(t=>!t.column)
 assert.equal(await p.locator('#contact button').count(),controls.length)
 for(const [i,{rect:[x,y,width,height],name}]of controls.entries()){
   const b=find(p,i),bounds=await b.boundingBox()
   assert.equal(await b.getAttribute('aria-label'),name)
   for(const [k,v]of Object.entries({x,y,width,height}))near(bounds[k],v,name+' '+k)
   assert(bounds.height>=47.98&&bounds.width>=47.98)
   assert(await b.evaluate(el=>{
     const r=el.getBoundingClientRect()
     return document.elementFromPoint(r.left+1,r.top+1)===el
   }),name+' square corner')
   const center=middle(bounds),before=await p.actions()
   const image=await p.screenshot()
   await p.touch('Start',center)
   await pose(p,i,1)
   assert.equal(await p.actions(),before)
   assert.deepEqual(await b.boundingBox(),bounds)
   const held=await p.screenshot()
   assert(!held.equals(image))
   if(group!=='dense')samples.push({id:w.id,group,name,rect:bounds,image:held})
   await p.touch('Move',{...center,x:Math.max(1,bounds.x-7)})
   await p.touch('Move',center)
   await p.touch('End')
   assert.equal(await p.actions(),before,name+' release after exit')
   await pose(p,i,0)
   await p.touch('Start',center)
   await p.touch('Cancel')
   assert.equal(await p.actions(),before,name+' cancelled')
   await p.touch('Start',center)
   await p.touch('End')
   assert.equal(await p.actions(),before+1,name+' confirm')
   if(name==='暂停'||name==='继续分拣'){
     await p.ready()
     assert.equal(await find(p,0).getAttribute('aria-label'),name==='暂停'?'继续分拣':'暂停')
     if(name==='继续分拣'){await p.tap('#view-pause');await p.ready()}
   }else{
     await pose(p,i,0)
     assert((await p.textContent('#notice')).includes(name))
   }
 }
 report.push({id:w.id,group,confirmed:controls.length,cancelled:controls.length*2,minHeight:Math.min(...controls.map(t=>t.rect[3]))})
}
async function interruptions(p,w,group){
 const n=await p.actions(),b=find(p,0)
 const point=middle(await b.boundingBox())
 for(const why of ['Escape','blur','motion']){
   await p.touch('Start',point)
   if(why==='Escape')await p.keyboard.press('Escape')
   else if(why==='blur')await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
   else {await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>document.getElementById('low').checked)}
   await p.touch('End')
   assert.equal(await p.actions(),n,why)
 }
 await p.touch('Start',point)
 await pose(p,0,1)
 assert.equal(await b.evaluate(button=>button.previousSibling.style.transform),'')
 assert.equal(await b.locator('i').evaluate(r=>r.style.opacity),'1')
 samples.push({id:w.id,group:'low-'+group,name:await b.getAttribute('aria-label'),rect:await b.boundingBox(),image:await p.screenshot()})
 await p.touch('Cancel')
 assert.equal(await b.locator('i').evaluate(r=>r.style.opacity),'0')
 assert.equal(await p.actions(),n)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForFunction(()=>!document.getElementById('low').checked)
}
async function proof(){
 const c=createCanvas(1500,660),g=c.getContext('2d')
 g.fillStyle='#143f39';g.fillRect(0,0,c.width,c.height)
 g.fillStyle='#f4ffff';g.font='bold 21px "Microsoft YaHei"';g.fillText('B01    /    手机原大试按',24,37)
 g.fillStyle='#a0e6cc';g.font='bold 15px "Microsoft YaHei"';g.fillText('按住时截取局部    ·    低动效仅描边',1140,36)
 for(const [i,w] of wins.entries()){
   const x=24+i*366
   g.fillStyle='#ffdb86';g.font='bold 18px "Microsoft YaHei"';g.fillText(w.id.replace('x',' × '),x,81)
   for(const [group,name,top]of [['core','开始分拣',115],['task','领取',250],['pause','重开本关',352],['low-pause','继续分拣',466],['play','暂停',576]]){
     const a=samples.find(r=>r.id===w.id&&r.group===group&&r.name===name)
     const img=await loadImage(a.image)
     const r=a.rect,y=Math.floor(r.y)-7,h=Math.ceil(r.height+14)
     const left=Math.floor(r.x)-8,width=Math.ceil(r.width)+16
     g.fillStyle='#d7fff1';g.font='bold 14px "Microsoft YaHei"';g.fillText((group.includes('low')?'低动效 · ':'')+name+'   '+Math.round(r.width)+' × '+Math.round(r.height),x,top)
     g.drawImage(img,left,y,width,h,x,top+7,width,h)
   }
 }
 fs.writeFileSync(path.join(root,'feedback.png'),c.toBuffer('image/png'))
}
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
   for(const [i,w] of wins.entries()){
     const viewport={width:w.width,height:w.height}
     let p=await pageFor(browser,'mobile',viewport)
     const main=[{rect:core[i].btn,name:'开始分拣'}]
     await trials(p,w,main,'core')
     await interruptions(p,w,'core')
     await p.locator('#modes button').nth(1).tap()
     await trials(p,w,main,'dense')
     await p.tap('#actual')
     assert((await p.locator('#screen').boundingBox()).height<w.height)
     await p.close()
     p=await pageFor(browser,'foundation',viewport)
     await trials(p,w,w.views.task,'task')
     await p.tap('#view-play')
     await trials(p,w,w.views.play,'play')
     await trials(p,w,w.views.pause,'pause')
     await interruptions(p,w,'pause')
     await p.tap('#actual')
     assert((await p.locator('#screen').boundingBox()).height<w.height)
     await p.tap('#reset')
     assert(await p.isChecked('#actual'))
     await p.close()
     console.log(w.id,'9 native targets, cancellation, pause/resume and static contact')
   }
   for(const section of ['mobile','foundation']){
     const p=await pageFor(browser,section,{width:1100,height:976})
     await p.tap('#actual')
     assert.equal((await p.locator('#screen').boundingBox()).width,390)
     const b=find(p,0),n=await p.actions()
     await b.focus()
     await p.keyboard.press('Enter')
     assert.equal(await p.actions(),n+1)
     for(const platform of ['wx','dy'])await p.selectOption('#platform',platform)
     await p.tap('#gray');await p.tap('#targets')
     if(section==='foundation'){
       const a=middle(await b.boundingBox(),2),c=middle(await find(p,1).boundingBox(),3)
       await p.touch('Start',a);await p.touch('Start',a,c)
       assert.equal(await p.getAttribute('#screen','data-owner'),'返回')
       assert.equal(await p.actions(),n+1)
       await p.touch('End')
       assert.equal(await p.actions(),n+2)
     }
     await p.close()
   }
   assert.deepEqual(errors,[])
   await proof()
   fs.writeFileSync(path.join(__dirname,'contact-checks.json'),JSON.stringify({report,desktop:'native, Enter, platforms, gray, targets, second-touch rejection',errors},null,2)+'\n')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
