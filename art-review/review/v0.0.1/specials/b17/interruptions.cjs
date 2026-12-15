'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const b20=process.argv.includes('--b20')
const {file,json}=require(b20?'../b20/source.cjs':'./source.cjs'),url=pathToFileURL(file('index.html')).href
const result={errors:[],runs:[]}
async function run(browser,i,low){
 const win=OpeningData.windows[i],[width,height]=win.split('x').map(Number)
 const p=await browser.newPage({viewport:{width,height},isMobile:true,offline:true,hasTouch:true,reducedMotion:low?'reduce':'no-preference'})
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>result.errors.push(e.message))
 p.on('requestfailed',r=>result.errors.push(r.url().slice(-95)))
 const ready=(id,n=i)=>p.waitForFunction(k=>document.querySelector('#stage').dataset.ready===k,id+'_'+n)
 const state=()=>p.locator('#stage').evaluate(n=>({...n.dataset}))
 const btn=k=>p.locator('#'+k).evaluate(b=>b.click())
 const key=k=>p.locator('[data-key="'+k+'"]').evaluate(b=>b.click())
 const switchTo=async(id,n)=>{await p.selectOption('#win',String(n));await ready(id,n)}
 const goto=async id=>{await p.goto(url+'#'+id);await p.reload();await ready(id)}
 const at=async()=>Number((await state()).at)
 const center=async k=>{
  const [x,y,w,h]=(await p.getAttribute('[data-key="'+k+'"]','data-rect')).split(',').map(Number)
  return [x+w/2,y+h/2]
 }
 const n=(i+1)%4
 try{
  await p.addInitScript(()=>{
   window.entries=[]
   const animate=Element.prototype.animate
   Element.prototype.animate=function(frames,options){
    if(this.id==='screen')window.entries.push(options.duration)
    return animate.apply(this,arguments)
   }
  })
  await goto('rack')
  const poster=await at()
  await p.touchscreen.tap(width/2,height*.66);assert.equal(await at(),poster)
  await p.mouse.move(...await center('replay'));await p.mouse.down();await p.mouse.move(width/2,height*.66);await p.mouse.up()
  assert.equal(await at(),poster)
  await p.touchscreen.tap(...await center('replay'))
  await p.waitForFunction(()=>Number(document.querySelector('#stage').dataset.at)>100&&document.querySelector('#play').textContent==='停住')
  await btn('play');const stopped=await at()
  await p.waitForTimeout(120);assert.equal(await at(),stopped)
  await p.locator('#time').evaluate(t=>{t.value='1300';t.dispatchEvent(new Event('input'))})
  assert.equal(await at(),1300);await btn('play')
  await p.waitForFunction(()=>Number(document.querySelector('#stage').dataset.at)>1350)
  await btn('play');assert((await at())>1350)
  await key('pause');const pauseAt=await at()
  await switchTo('rack',n);assert.equal((await state()).paused,'true');assert.equal(await at(),pauseAt)
  await switchTo('rack',i);await key('back');await ready('levels');assert.equal((await state()).chapter,'6')
  const entries=await p.evaluate(()=>window.entries)
  assert.deepEqual(entries,low||b20?[]:[120,165])
  if(b20){
   await goto('win')
   const seq=await p.evaluate(()=>{
    const s=document.querySelector('#stage').dataset,states=[]
    for(const key of ['stats','closeStats','stats']){
     document.querySelector('[data-key="'+key+'"]').click()
     states.push([s.fx,s.expanded])
    }
    window.dispatchEvent(new Event('blur'))
    states.push([s.fx,s.expanded])
    return states
   })
   assert.deepEqual(seq,[[low?'':'panel','true'],[low?'':'return','false'],[low?'':'panel','true'],['','true']])
   assert.deepEqual(await p.evaluate(()=>window.entries),[])
   await key('closeStats')
  }
  await goto('win');await key('stats');await switchTo('win',n);assert.equal((await state()).expanded,'true')
  await switchTo('win',i);await key('closeStats');await key('next');await ready('selected')
  await key('pause');await key('back');await ready('levels')
  assert.equal((await state()).chapter,'4');assert.equal(await p.isEnabled('[data-key="lv31"]'),true)
  await goto('final');await key('demo-clear');await key('ad')
  await switchTo('final',n);assert.equal((await state()).pick,'true');await switchTo('final',i)
  await p.touchscreen.tap(width/2,height*.30)
  assert.equal((await state()).ads,'2');assert.equal((await state()).pick,'false')
  await key('clear');await key('ad');await key('zone0');assert.equal((await state()).ads,'1')
  await switchTo('final',n);assert.equal((await state()).ads,'1');await switchTo('final',i)
  await key('pause');await key('retry');await ready('final');assert.equal((await state()).stock,'')
  assert.equal(await p.textContent('#play'),'停住')
  await goto('lesson')
  await p.mouse.move(...await center('parcel'));await p.mouse.down();await p.mouse.move(width/2,height*.6)
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.mouse.up()
  assert.equal((await state()).miss,'false');assert.equal((await state()).landed,'false')
  await key('parcel');assert.equal((await state()).landed,'true')
  await goto('tasks')
  await p.evaluate(()=>{const b=document.querySelector('[data-key="claim0"]');b.click();b.click()})
  await p.waitForFunction(()=>document.querySelector('#stage').dataset.cash==='2000')
  assert.equal(await p.locator('[data-key="claim0"]').count(),0)
  await p.evaluate(()=>{for(const id of ['upgrades','checkin','book','poor'])document.querySelector('[data-id="'+id+'"]').click()})
  await ready('poor');await p.waitForTimeout(240)
  assert.equal((await state()).cash,'180');assert.equal((await state()).ready,'poor_'+i)
  result.runs.push({win,low,entries});console.log(win,low,'OK')
 }catch(e){console.error(win,low,await state(),result.errors);throw e}
 finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  for(const i of OpeningData.windows.keys())for(const low of [false,true])await run(b,i,low)
 }finally{await b.close()}
 assert.deepEqual(result.errors,[]);json('interruptions',result)
})().catch(e=>{console.error(e);process.exitCode=1})
