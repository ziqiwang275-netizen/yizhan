'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url')
const {file,json}=require(process.argv.includes('--b20')?'../b20/source.cjs':'./source.cjs'),assert=require('node:assert/strict')
const report={errors:[],cases:[],flows:[],views:0,presses:0}
const url=pathToFileURL(file('index.html')).href
async function group(browser,i,low){
 const win=OpeningData.windows[i],[width,height]=win.split('x').map(Number)
 const p=await browser.newPage({viewport:{width,height},isMobile:true,offline:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:low?'reduce':'no-preference'})
 p.setDefaultTimeout(6500)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,300))})
 p.on('requestfailed',r=>report.errors.push(r.url().slice(-78)))
 const ready=id=>p.waitForFunction(x=>document.querySelector('#stage').dataset.ready===x,id+'_'+i)
 const state=()=>p.locator('#stage').evaluate(n=>({...n.dataset}))
 const go=async id=>{
  const group=Routes17.pagesById[id].group
  if(await p.inputValue('#group')!==group){
   await p.selectOption('#group',group);await ready(Routes17.pages.find(q=>q.group===group).id)
  }
  if((await state()).ready!==id+'_'+i){
   await p.locator('[data-id="'+id+'"]').evaluate(b=>b.click());await ready(id)
  }
 }
 const center=async k=>{
  const a=await p.getAttribute('[data-key="'+k+'"]','data-rect')
  const [x,y,w,h]=a.split(',').map(Number)
  return [Math.round(x+w*.5),Math.round(y+h*.5)]
 }
 const tap=async(k,to)=>{
  await p.touchscreen.tap(...await center(k));report.presses++
  if(to)await ready(to)
 }
 const slide=async(a,b,back=false)=>{
  await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:3})
  if(back)await p.mouse.move(...a)
  await p.mouse.up()
 }
 const wait=async()=>p.waitForFunction(()=>document.querySelector('#stage').dataset.pending==='')
 try{
  await p.goto(url);await ready('home')
  assert.equal(await p.getAttribute('#low','aria-pressed'),String(low))
  assert.equal(await p.evaluate(()=>document.fonts.check('700 18px "Yizhan Round"')),true)
  const size=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('2d');g.font='700 100px "Yizhan Round"';return [...'0123456789'].map(n=>g.measureText(n).width)})
  assert.equal(new Set(size).size,1);assert(Math.abs(size[0]-58.9)<.1)
  for(const {id}of Routes17.pages){
   await go(id)
   const errors=await p.evaluate(()=>{
    const q=[],a=document.querySelector('#screen').getBoundingClientRect(),els=[...document.querySelectorAll('[data-key]')].map(b=>({id:b.dataset.key,r:b.dataset.rect.split(',').map(Number)}))
    if(a.x!==0||a.y!==0||a.width!==innerWidth||a.height!==innerHeight||document.documentElement.scrollWidth>innerWidth)q.push([a.x,a.y,a.width,a.height,innerWidth,innerHeight])
    for(const [i,{id,r:[x,y,w,h]}]of els.entries()){
     if(w<44||h<44||x<0||y<0||x+w>innerWidth+.01||y+h>innerHeight+.01)q.push(id)
     for(const b of els.slice(i+1)){
      const [l,t,bw,bh]=b.r
      if(Math.min(x+w,l+bw)>Math.max(x,l)+.01&&Math.min(y+h,t+bh)>Math.max(y,t)+.01)q.push([id,b.id])
     }
    }
    return q
   })
   assert.deepEqual(errors,[],id+' '+win+' '+JSON.stringify(errors))
   report.views++
  }
  await go('home')
  await tap('daily');assert.equal((await state()).mode,'daily')
  await tap('start','daily');await tap('challenge','tournament')
  await tap('pause');assert.equal((await state()).paused,'true')
  await tap('resume');assert.equal((await state()).paused,'false')
  await go('home');await tap('relax');await tap('start','relax');await tap('pause');await tap('back','done')
  await go('home');await tap('start','levels');await tap('lv26')
  assert.match(await p.textContent('#status'),/先通过/)
  await tap('lv25','selected');await tap('pause');await tap('back','levels')
  await tap('next');await p.waitForFunction(()=>document.querySelector('#stage').dataset.chapter==='4')
  await go('lesson')
  const e=OpeningData.frames[OpeningData.cases.L1.cards[i]]
  const zones=e.o.layout.targets.map(([x,y,w,h])=>[x+w/2,y+h/2])
  await slide(await center('parcel'),zones[0])
  assert.equal((await state()).miss,'true')
  await slide(await center('parcel'),zones[1])
  assert.equal((await state()).landed,'true')
  await tap('againLesson')
  await tap('overview');assert.equal(await p.getAttribute('#pair','aria-pressed'),'true')
  await p.tap('#pair')
  await go('props')
  await slide(await center('breath'),await center('clear'),true)
  assert.equal((await state()).stock,'1')
  await tap('breath');assert.equal((await state()).stock,'0')
  await go('clear');await tap('ad')
  assert.equal((await state()).ads,'2')
  await tap('zone4');assert.equal((await state()).ads,'2')
  await tap('clear');await tap('ad');await tap('zone1')
  assert.equal((await state()).ads,'1')
  await go('revive');await tap('video','saved')
  await go('win');await tap('stats');assert.equal((await state()).expanded,'true')
  await tap('closeStats');await tap('double');await wait()
  assert.equal(await p.isDisabled('[data-key="double"]'),true)
  await tap('next','selected')
  await go('tasks')
  await tap('claim0');await wait()
  assert.equal((await state()).cash,'2000')
  await tap('checkin','checkin');await tap('sign');await wait()
  assert.equal((await state()).cash,'2200')
  await tap('back','home');await tap('upgrade','upgrades');await tap('shelf');await wait()
  assert.equal((await state()).cash,'1400')
  await tap('back','home');await tap('book','book');await tap('n_box')
  await p.waitForFunction(()=>document.querySelector('#stage').dataset.detail==='true')
  await tap('close');await p.waitForFunction(()=>document.querySelector('#stage').dataset.detail==='false')
  await tap('tab-special');await p.waitForSelector('[data-key="s_furniture"]',{state:'attached'})
  await tap('s_furniture')
  await p.waitForFunction(()=>document.querySelector('#stage').dataset.detail==='true')
  await tap('close');await p.waitForFunction(()=>document.querySelector('#stage').dataset.detail==='false')
  await go('seventh');await tap('sign');await wait()
  assert.equal((await state()).praise,'310')
  report.cases.push({win,low,loaded:Routes17.pages.length,digitWidth:size[0]})
  console.log(win,low,'OK')
 }catch(e){console.error('Failed at',win,await state(),report.errors.slice(-1));throw e}
 finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  report.chrome=b.version()
  for(const i of OpeningData.windows.keys())for(const low of [false,true])await group(b,i,low)
  const p=await b.newPage({viewport:{width:1320,height:960},offline:true})
  await p.goto(url+'#win');await p.waitForSelector('#stage[data-ready="win_1"]')
  if(process.argv.includes('--b20'))await p.waitForSelector('#stage[data-fx=""]')
  await p.screenshot({path:file('viewer.png')})
 }finally{await b.close()}
 assert.deepEqual(report.errors,[])
 report.flows=['home / daily / pause','home / relax / result','levels / locked / selected / return / next chapter','lesson retry / drop / overview','props cancel / stock / empty / clear','revive / saved','result details / double once / next','tasks / checkin / upgrade','book / detail / category / locked','day 7 praise']
 json('browser',report);console.log(report.views,report.presses)
})().catch(e=>{console.error(e);process.exitCode=1})
