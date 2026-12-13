'use strict'
// The rendered HTML files drive all checks below. Desktop fit mode is tested
// separately by each existing check-viewer.cjs and is not a hit-size baseline.
const assert=require('node:assert/strict'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {root,out}=require('./bake.cjs')
const windows=require('./windows.json')
const {label}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const report={browser:'Offline Chrome, CDP touch, CSS pixels',screens:[],multi:0,cancel:0,errors:[]}
const seen=[]
const middle=(b,id=1)=>({x:b.x+b.width/2,y:b.y+b.height/2,id})
const close=(x,y)=>assert(Math.abs(x-y)<.05,x+' != '+y)
const pauseLabel=p=>p.locator('#hudPlay').getAttribute('aria-label')
async function phone(browser,o) {
  const {W:width,H:height}=o
  const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,offline:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(4000)
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
  p.on('console',e=>{if(e.type()==='error')report.errors.push(e.text())})
  const session=await p.context().newCDPSession(p)
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const start=(...a)=>touch('touchStart',...a),move=a=>touch('touchMove',a),end=()=>touch('touchEnd')
  const tap=async a=>{await start(a);await end()}
  const dual=async(a,b)=>{
    await start(a)
    await start(a,{...b,id:2})
    await end()
    report.multi++
  }
  const box=s=>p.locator(s).boundingBox()
  const read=s=>p.locator(s).evaluate(a=>({...a.dataset}))
  const click=s=>p.locator(s).evaluate(e=>e.click())
  const open=async dir=>{
    await p.goto(pathToFileURL(path.join(root,dir,'index.html')).href)
    await p.waitForSelector(dir==='buttons'?'#screen[data-ready="true"]':'#stage[data-ready="1"]')
    assert(await p.isChecked('#low'))
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  const sample={id:o.id}
  for(const dir of ['','pressure']) {
    await open(dir)
    const stage=await box('#stage'),exit=await box('#compact'),hud=await box('#hudPlay')
    for(const [x,y] of [[stage.width,width],[stage.height,height],[stage.x,0],[stage.y,0],
      [exit.width,64],[exit.height,44],[hud.width,48],[hud.height,48],[hud.x,o.pause[0]],[hud.y,o.pause[1]]])close(x,y)
    const face=await box('#compact span')
    close(exit.y,o.inset)
    assert(face.y>=o.inset&&face.y+face.height<=o.hud.y)
    assert(exit.x+exit.width+8<=Math.min(o.dy[0],o.wx[0],hud.x))
    assert(hud.y>=Math.max(o.dy[1]+o.dy[3],o.wx[1]+o.wx[3]))
    const data=await read('#stage')
    if(dir) {
      assert.deepEqual([data.clip,+data.score,+data.sum,+data.parts],['rush',56790,8160,0])
      seen.push(await loadImage(await p.screenshot()))
    }
    sample[dir||'dispatch']={stage,hud,exit,face}
    const a=middle(hud),b=middle(exit)
    for(const key of [hud,exit]){
      const pt=middle(key)
      for(const how of ['outside','interrupt','escape']) {
        await start(pt)
        assert.equal((await read(key===hud?'#hudPlay':'#compact')).down,'1')
        if(how==='outside'){
          await move({...pt,x:width/2})
          await move(pt)
          await end()
        }else if(how==='interrupt')await touch('touchCancel')
        else {await p.keyboard.press('Escape');await end()}
        assert.equal(await pauseLabel(p),'继续回放')
        assert.deepEqual(await box('#stage'),stage)
        assert.equal((await read('#compact')).down,undefined)
        assert.equal((await read('#hudPlay')).down,undefined)
        report.cancel++
      }
    }
    await dual(a,b)
    assert.equal(await pauseLabel(p),'暂停回放')
    assert.deepEqual(await box('#stage'),stage)
    await tap(a)
    assert.equal(await pauseLabel(p),'继续回放')
    await dual(b,a)
    assert.equal(await pauseLabel(p),'继续回放')
    assert((await box('#stage')).height<=height*.7+.1)
    assert(!await p.locator('#compact').isVisible())
    await click('#one')
    assert.deepEqual(await box('#stage'),stage)
    if(!dir){
      await click('#trial')
      assert.match(await p.textContent('#result'),/先试右侧/)
      await click('#lock')
      assert.match(await p.textContent('#result'),/东区已锁/)
      await click('#lock')
      await tap(a)
      assert.equal(await pauseLabel(p),'继续试拖')
      assert(!await p.locator('#grab').isVisible())
      await tap(a)
      assert.equal(await pauseLabel(p),'暂停试拖')
      const from={x:o.W*(1010-940*.05)/1080,y:o.lanes[0].cy,id:1}
      await start(from)
      assert.equal((await read('#stage')).drag,'2')
      await start(from,{...a,id:2})
      await end()
      assert.equal(await pauseLabel(p),'暂停试拖')
      assert.equal((await read('#stage')).drag,'')
      assert.equal((await read('#stage')).score,'1560')
      report.multi++
      await click('#reset')
      await start(from)
      await click('#low')
      await end()
      assert.equal((await read('#stage')).drag,'')
      assert.match(await p.textContent('#result'),/取消/)
      report.cancel++
    }
  }
  await open('buttons')
  const buttons=await p.locator('#screen button').all()
  const rects=await Promise.all(buttons.map(b=>b.boundingBox()))
  assert.equal(rects.length,4)
  assert(rects.every(b=>b.width>=44&&b.height>=44))
  const bt=rects.map(b=>middle(b))
  await dual(bt[1],bt[3])
  const rest=await read('#screen')
  assert.deepEqual([rest.count,rest.chosen,rest.state,rest.owner],['1','1','ready',''])
  await start(bt[2]);await start(bt[2],{...bt[0],id:2})
  await touch('touchCancel')
  const cancelled=await read('#screen')
  assert.deepEqual([cancelled.count,cancelled.chosen,cancelled.owner],['1','1',''])
  report.cancel++;report.multi++
  sample.buttons={minWidth:Math.min(...rects.map(r=>r.width)),minHeight:Math.min(...rects.map(r=>r.height))}
  for(const {id} of windows){
    await p.selectOption('#size',id)
    await p.waitForSelector('#screen[data-ready="true"][data-size="'+id+'"]')
    const r=await Promise.all(buttons.map(b=>b.boundingBox()))
    assert(r.every(b=>b.width>=44&&b.height>=44&&b.x>=-.05&&b.x+b.width<=width+.05))
  }
  await p.close();report.screens.push(sample)
  console.log(o.id,'1:1 OK')
}
async function main(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{for(const o of windows)await phone(browser,o)}
  finally{await browser.close()}
  assert.deepEqual(report.errors,[])
  const w=seen.reduce((s,c)=>s+20+c.width,20),h=98+Math.max(...seen.map(c=>c.height))
  const sheet=createCanvas(w,h),g=sheet.getContext('2d')
  g.fillStyle='#14312c';g.fillRect(0,0,w,h)
  label(g,'双带高峰   /   原大试按',20,23,21,'heading','#f6fff9','left')
  label(g,'低动效   ·   1.56 秒    /    48 × 48 暂停与继续    /    64 × 44 缩览',w-20,23,16,'body','#bde4d5','right')
  let x=20
  for(const c of seen){
    label(g,c.width+' × '+c.height,x,56,16,'heading','#93eccb','left')
    g.drawImage(c,x,78);x+=c.width+20
  }
  out('native.png',sheet.toBuffer('image/png'))
  out('source/alignment-checks.json',JSON.stringify(report,null,2)+'\n')
  console.log(report.multi,'multi-touch sequences,',report.cancel,'cancellations')
}
main().catch(e=>{console.error(e);process.exitCode=1})
