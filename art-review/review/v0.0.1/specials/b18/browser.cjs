'use strict'
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),{assert,save,file}=require('./source.cjs')
const b20=process.argv.includes('--b20')
const url=pathToFileURL(file(b20?'../b20/index.html':'../b18/index.html')).href
const result={runs:[],errors:[],drags:0}
async function run(b,i,low){
 const win=OpeningData.windows[i],[width,height]=win.split('x').map(Number)
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,offline:true,reducedMotion:low?'reduce':'no-preference'})
 p.setDefaultTimeout(7000)
 p.on('pageerror',e=>result.errors.push(e.stack?.slice(0,340)))
 p.on('requestfailed',r=>result.errors.push(r.url().slice(-90)))
 const read=()=>p.locator('#stage').evaluate(s=>({...s.dataset}))
 const wait=(k,v)=>p.waitForFunction(([k,v])=>document.querySelector('#stage').dataset[k]===v,[k,String(v)])
 const ready=id=>wait('ready',id+'_'+i)
 const mid=r=>SortMotion.mid(r.split(',').map(Number))
 const action=async k=>p.touchscreen.tap(...mid(await p.getAttribute('[data-key="'+k+'"]','data-rect')))
 const session=await p.context().newCDPSession(p)
 const send=(type,[x,y]=[])=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]})
 const slide=async (to,cancel=false)=>{
  const [x,y]=mid((await read()).touch)
  await send('touchStart',[x,y])
  await send('touchMove',[(x+to[0])/2,(y+to[1])/2])
  await send('touchMove',to)
  await send(cancel?'touchCancel':'touchEnd')
  result.drags++
 }
 try{
  await p.goto(url);await ready('home')
  await action('start');await ready('levels')
  if(b20){
   await wait('chapter',3)
   for(const chapter of [2,1]){await action('prev');await wait('chapter',chapter)}
  }
  await action('lv1');await ready('L1')
  const scores=[]
  for(const id of Training18.ids){
   await ready(id)
   const screen=await p.locator('#screen').boundingBox()
   assert.deepEqual(screen,{x:0,y:0,width,height})
   if(id==='L4'){
    await wait('phase','drag');assert.equal((await read()).at,'3680')
   }
   if(id==='L1'){
    await slide([width*.27,height*.6],true);await wait('outcome','cancel')
    await wait('returning',false)
    await slide([width*.27,height*.6]);await wait('outcome','miss')
    await wait('returning',false)
   }
   if(id==='L14'){
    await slide([width*.23,height*.6]);assert.equal((await read()).phase,'scan')
    await p.touchscreen.tap(...mid((await read()).touch))
    await wait('phase','scanning')
    await action('pause');await wait('paused',true)
    await p.waitForTimeout(660);assert.equal((await read()).phase,'scanning')
    await action('resume');await wait('phase','drag')
   }
   if(id==='L56'){
    await slide(SortMotion.mid(OpeningData.frames[OpeningData.cases.L56.cards[i]].o.layout.targets[3]))
    await wait('outcome','locked');await wait('returning',false)
    await slide(SortMotion.mid(OpeningData.frames[OpeningData.cases.L56.cards[i]].o.layout.targets[2]))
    await wait('outcome','miss');await wait('returning',false)
   }
   const count=id==='L56'?3:id==='L2'?2:1
   for(let step=0;step<count;step++){
    await wait('phase','drag');await wait('step',step)
    if(id==='L56'&&step===1){
     await slide(SortMotion.mid(OpeningData.frames[OpeningData.cases.L56.cards[i]].o.layout.targets[2]))
     await wait('outcome','wrong');await wait('returning',false)
    }
    await slide(mid((await read()).goal))
    if(id==='L4'){
     await wait('phase','wrap');await action('pause');await wait('paused',true)
     assert.equal(await p.locator('[data-key="practiceAction"]').count(),0)
     await action('tryProps');await ready('props')
     await action('breath');await wait('stock',0)
     await action('returnDrill');await ready('L4');await wait('phase','wrap')
     assert.equal((await read()).score,'13')
     await p.touchscreen.tap(...mid((await read()).touch))
    }
   }
   await wait('phase','done')
   const state=await read(),expected=id==='L56'?56890:TrainingSamples[id.slice(1)].steps.at(-1).score
   assert.equal(+state.score,expected);scores.push(+state.score)
   await action('nextDrill')
  }
  await ready('win');await action('stats');await wait('expanded',true);await action('closeStats')
  await p.locator('[data-jump="L4"]').evaluate(n=>n.click());await ready('L4')
  await action('pause');await action('back');await ready('levels')
  assert.equal((await read()).chapter,'1')
  await action('lv4');await ready('L4')
  assert.equal((await read()).phase,'intro')
  result.runs.push({win,low,scores});console.log(win,low,'ok')
 }catch(e){console.error(await read(),result.errors.slice(0,2));throw e}
 finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  result.chrome=b.version()
  for(let i=0;i<4;i++)await Promise.all([run(b,i,false),run(b,i,true)])
  assert.deepEqual(result.errors,[])
  if(b20){save('../b20/training.json',JSON.stringify(result,null,2)+'\n');return}
  const p=await b.newPage({viewport:{width:1300,height:950},offline:true})
  await p.goto(url+'#L14');await p.waitForSelector('#stage[data-ready="L14_1"]')
  await p.screenshot({path:file('../b18/viewer.png')})
  save('../b18/browser.json',JSON.stringify(result,null,2)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
