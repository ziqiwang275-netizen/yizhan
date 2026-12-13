'use strict'
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const home=path.resolve(__dirname,'..'),windows=require('./windows.json')
const api=require('./press.js')
const stateChecks=[]
function timeline(){
  const d=api.create(),at=t=>d.sample(t).amounts.get('start')||0
  d.begin('start',0,false)
  assert(at(16)>0&&at(69)<1)
  assert.equal(at(70),1)
  d.end('start',92,true)
  assert(at(201)>0)
  assert.equal(at(202),0)
  stateChecks.push('70ms contact and 110ms return')
  d.begin('start',250,false)
  d.end('start',251,true)
  assert.equal(at(320),1)
  const interrupt=at(342)
  d.begin('start',342,false)
  assert.equal(at(342),interrupt)
  d.end('start',349,false)
  assert(at(355)<at(349))
  assert.equal(at(459),0)
  stateChecks.push('1ms tap, repeated tap continuity, cancellation before contact')
  d.begin('start',500,true)
  d.end('start',501,true)
  assert.equal(at(569),1)
  assert.equal(at(570),1)
  assert.equal(at(571),0)
  d.begin('start',620,true)
  d.end('start',625,false)
  assert.equal(at(626),0)
  stateChecks.push('low-motion short tap and immediate cancel')
}
function sheet(samples){
  const W=windows.reduce((sum,w)=>sum+w.width+16,16),H=792
  const art=canvas(W,H,g=>{
    rect(g,0,0,W,H,0,'#15352f')
    label(g,'驿站不慌    /    首页试按',16,26,21,'title','#f4fff9','left')
    label(g,'B02    ·    Chrome 模拟触摸    /    原大局部 1×',W-16,26,16,'heading','#a6e8d0','right')
    let left=16
    for(const [j,w] of windows.entries()){
      label(g,w.id.replace('x',' × '),left,65,18,'heading','#f4fff9','left')
      const rows=[
        ['按住「每日无尽」  ·  尚未提交','daily',1],
        ['松开  ·  勾移到第二张卡','selected',1],
        ['按住「开始分拣」','start',3],
        ['按住「每日任务」  ·  红点跟随','task',6],
        ['低动效  ·  原位描边','low',1]
      ]
      for(const [i,[text,key,index]] of rows.entries()){
        const [,y,,h]=w.targets[index].rect,p=Math.floor(y-5),size=Math.ceil(h+10)
        const top=[93,233,373,493,623][i]
        label(g,text,left,top,14,'heading','#a6e8d0','left')
        g.drawImage(samples[j][key],0,p*2,w.width*2,size*2,left,top+12,w.width,size)
      }
      left+=w.width+16
    }
  })
  fs.writeFileSync(path.join(home,'feedback.png'),art.toBuffer('image/png'))
}
async function check(){
  timeline()
  const browser=await chromium.launch({channel:'chrome',headless:true})
  const errors=[],results=[],samples=[]
  try{
    for(const w of windows){
      const p=await browser.newPage({viewport:{width:w.width,height:w.height},offline:true,hasTouch:true,reducedMotion:'no-preference'})
      p.setDefaultTimeout(4000)
      p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
      p.on('pageerror',e=>errors.push(e.message))
      p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,140))})
      const session=await p.context().newCDPSession(p)
      const touch=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{id:2,...point}]:[]})
      const url=pathToFileURL(path.join(home,'index.html')).href
      await p.goto(url)
      await p.waitForSelector('#screen[data-ready=true][data-size="'+w.id+'"]')
      assert(await p.isChecked('#actual'),w.id+' expected native size on first load')
      const minHeights={}
      for(const tab of ['sizes','state','guides','motion']){
        await p.tap('#tab-'+tab)
        // Wait for the ResizeObserver after the active panel changes height.
        await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
        const sizes=await p.locator('#hits button').evaluateAll(list=>list.map(b=>b.getBoundingClientRect().height))
        assert(await p.evaluate(()=>document.getElementById('controls').getBoundingClientRect().bottom<=document.querySelector('footer').getBoundingClientRect().top&&document.documentElement.scrollWidth<=innerWidth),w.id+' '+tab+' toolbar overlap')
        minHeights[tab]=Math.min(...sizes)
        assert(minHeights[tab]>=44,w.id+' '+tab+' minimum height '+minHeights[tab])
      }
      await p.tap('#idle')
      const read=()=>p.evaluate(()=>({...document.getElementById('screen').dataset}))
      const wait=value=>p.waitForFunction(v=>document.getElementById('screen').dataset.contact===String(v),value)
      const target=id=>p.locator('#hit-'+id)
      const mid=r=>({x:r.x+r.width/2,y:r.y+r.height/2})
      const pixels=async()=>Buffer.from((await p.evaluate(()=>document.getElementById('scene').toDataURL())).split(',')[1],'base64')
      const region=async rect=>p.evaluate(([x,y,w,h])=>{
        const ctx=document.getElementById('scene').getContext('2d')
        const a=ctx.getImageData(x*2,y*2,w*2,h*2).data
        let k=5381
        for(let i=0;i<a.length;i++)k=((k*33)^a[i])>>>0
        return k
      },rect)
      const shots={},moved=[],reasons=['drag-out and back','touchcancel','Escape','blur']
      let expected=0
      for(const [i,{id,rect:area}] of w.targets.entries()){
        await wait(0)
        const button=target(id),bounds=await button.boundingBox(),point=mid(bounds),before=await region(area)
        const original=(await read()).mode
        await touch('touchStart',point)
        await wait(1)
        assert.equal((await read()).owner,id)
        assert.equal((await read()).mode,original)
        assert.deepEqual(await button.boundingBox(),bounds)
        assert.notEqual(await region(area),before,'press invisible '+id)
        moved.push(id)
        if(['daily','start','task'].includes(id))shots[id]=await loadImage(await pixels())
        await touch('touchEnd')
        await wait(0)
        assert.equal(Number((await read()).actions),++expected,id)
        if(i<3){
          assert.equal((await read()).mode,id)
          const route=['进入选关','打开今日榜','直接进入解压'][i]
          assert((await p.textContent('#notice')).includes(route))
          if(i===1)shots.selected=await loadImage(await pixels())
          await target('start').tap()
          assert((await p.textContent('#notice')).includes(route))
          assert.equal(Number((await read()).actions),++expected)
        }else assert.equal(await region(area),before,'did not return '+id)
        const after=await read()
        await touch('touchStart',point)
        const reject=i%4
        if(reject===0){
          const side={x:Math.max(1,bounds.x-7),y:point.y}
          await touch('touchMove',side)
          await touch('touchMove',point)
          await touch('touchEnd')
        }else if(reject===1)await touch('touchCancel')
        else{
          if(reject===2)await p.keyboard.press('Escape')
          else await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
          await touch('touchEnd')
        }
        assert.equal(Number((await read()).actions),expected,id+' '+reasons[reject])
        assert.equal((await read()).mode,after.mode)
        assert.equal((await read()).owner,'')
        await wait(0)
      }
      // A real synthetic tap via CDP, including a release before the next animation frame.
      const quick=mid(await target('daily').boundingBox())
      await touch('touchStart',quick);await touch('touchEnd')
      assert.equal((await read()).mode,'daily')
      assert.equal(Number((await read()).actions),++expected)
      await wait(1);await wait(0)
      await target('start').focus()
      await p.keyboard.press('Enter')
      assert.equal(Number((await read()).actions),++expected)
      await wait(0)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>document.getElementById('low').checked)
      const beforeLow=await pixels()
      await touch('touchStart',mid(await target('daily').boundingBox()))
      await wait(1)
      const during=await pixels()
      assert(!during.equals(beforeLow))
      shots.low=await loadImage(during)
      await touch('touchCancel')
      assert.equal((await read()).contact,'0')
      assert((await pixels()).equals(beforeLow))
      await touch('touchStart',mid(await target('daily').boundingBox()))
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>!document.getElementById('low').checked)
      await touch('touchEnd')
      assert.equal(Number((await read()).actions),expected)
      assert.equal((await read()).owner,'')
      await p.tap('#actual')
      const thumbnail=await p.locator('#screen').boundingBox()
      assert(thumbnail.height<w.height)
      await p.tap('#actual')
      const scene=await p.locator('#screen').boundingBox()
      assert.equal(scene.width,w.width)
      for(const {id,rect:[,,width,height]} of w.targets){
        const r=await target(id).boundingBox()
        assert(r.width>=48&&r.height>=48&&Math.abs(r.width-width)<.05&&Math.abs(r.height-height)<.05)
      }
      // Native-size controls below the scrolled fold must still be usable.
      await target('task').tap()
      assert.equal(Number((await read()).actions),++expected)
      assert((await p.textContent('#notice')).includes('每日任务'))
      assert.equal(p.url(),url)
      samples.push(shots)
      results.push({id:w.id,minHeights,visibleAndFixed:moved,confirmed:expected,cancelled:10,cancelChecks:reasons.concat(['low motion cancel','preference change']),nativeSize:true})
      console.log(w.id,'8 contacts, 3 destinations, 10 interruptions, short tap, Enter, low motion, native bounds')
      await p.close()
    }
    assert.deepEqual(errors,[])
    sheet(samples)
    fs.writeFileSync(path.join(__dirname,'press-checks.json'),JSON.stringify({stateChecks,results,errors},null,2)+'\n')
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
