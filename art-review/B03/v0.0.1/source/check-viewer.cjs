'use strict'

// Offline browser checks. Write a small evidence summary only when run directly.
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')

async function check(html) {
  const browser = await chromium.launch({channel:'chrome',headless:true})
  const errors = []
  try {
    const p = await browser.newPage({viewport:{width:1120,height:950},offline:true,hasTouch:true})
    p.setDefaultTimeout(5000)
    p.on('pageerror',error=>errors.push(error.message))
    p.on('request',r=>{if (/^https?:/.test(r.url())) errors.push(r.url())})
    p.on('console',m=>{if(m.type()==='error') errors.push(m.text())})
    if (html) await p.setContent(html)
    else await p.goto(pathToFileURL(path.join(__dirname,'../index.html')).href)
    const click = id=>p.locator('#'+id).click()
    const ready = (level=2,id='390x845')=>p.waitForSelector('#screen[data-ready=true][data-size="'+id+'"][data-level="'+level+'"]')
    const state = ()=>p.locator('#screen').evaluate(el=>({...el.dataset}))
    const pixels = ()=>p.evaluate(()=>{
      const scene = document.querySelector('#scene')
      const rgba = scene.getContext('2d').getImageData(0,0,scene.width,scene.height).data
      let hash=2166136261
      for(const value of rgba) hash=Math.imul(hash^value,16777619)
      return hash
    })
    const motion = ()=>p.evaluate(()=>({elapsed,x:boxes[0].x}))
    const point = async (x,y)=>{
      const rect = await p.locator('#screen').boundingBox()
      const [W,H] = (await state()).size.split('x').map(Number)
      return {x:rect.x+x/W*rect.width,y:rect.y+y/H*rect.height}
    }
    await ready()
    assert.equal((await state()).view,'still')
    const configs = await p.evaluate(()=>screens.map(({id,W,H,level,lanes,targets})=>({id,W,H,level,lanes,targets})))
    assert.equal(configs.length,12)
    const streamed=await p.evaluate(()=>typeof SortLayers!=='undefined')
    const iconIds=new Set()
    async function checkParcels(level){
      const keys=await p.evaluate(()=>Object.keys(icons).filter(k=>icons[k]?.naturalWidth>0))
      assert.deepEqual(keys.sort(),Array.from({length:level===56?6:level===1?2:3},(_,i)=>(level===56?'fresh_':'region_')+i))
      keys.forEach(k=>iconIds.add(k))
    }
    if(streamed)await checkParcels(2)
    else assert.equal(await p.evaluate(()=>Object.keys(icons).length),9)
    await click('actual')
    assert.equal((await p.locator('#screen').boundingBox()).width,390)
    for(const host of ['wx','dy']) {
      await p.selectOption('#platform',host)
      assert(await p.isChecked('#safe'))
      assert(await p.evaluate(key=>{
        const [x,y] = win[key]
        return [1, y+15].every((py,i)=>mask.getImageData(i?(x+13)*2:2,py*2,1,1).data[3]>0)
      },host))
    }
    await click('targets')
    assert(await p.evaluate(()=>mask.getImageData(2*(win.targets[0][0]+5),2*(win.targets[0][1]+5),1,1).data[3]>0))
    await click('gray')
    assert.equal(await p.locator('#scene').evaluate(el=>getComputedStyle(el).filter),'grayscale(1)')
    await click('reset')
    await ready()
    for(const id of ['gray','targets','safe','actual']) assert.equal(await p.isChecked('#'+id),false)
    assert.equal(await p.inputValue('#platform'),'')

    // Test a moving lane with a real mouse pointer and capture outside the pickup strip.
    await click('view-run')
    await p.waitForFunction(()=>elapsed>.08)
    const a = await motion()
    await p.waitForFunction(t=>elapsed>t+.05,a.elapsed)
    const b = await motion()
    assert(b.x<a.x)
    const start = await point(b.x,configs.find(o=>o.id==='390x845'&&o.level===2).lanes[0].cy)
    await p.mouse.move(start.x,start.y)
    await p.mouse.down()
    assert.equal((await state()).dragging,'true')
    const frozen = await motion()
    await p.mouse.move(start.x, start.y+130, {steps:3})
    assert.deepEqual(await motion(),frozen)
    await p.keyboard.press('Escape')
    await p.mouse.up()
    assert.equal((await state()).result,'cancel')
    await p.waitForFunction(t=>elapsed>t+.04,frozen.elapsed)
    await click('view-drag')
    const paused = await motion()
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    assert.deepEqual(await motion(),paused)
    await click('view-still')

    // Touch dispatch exercises browser capture, CSS fit and inverse pointer transforms.
    const session = await p.context().newCDPSession(p)
    const touch = (type,pt)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:1}]:[]})
    let trials=0,topChecks=0,hudChecks=0,tiltChecks=0
    const full=[]
    const firstOpen=[]
    const verified=[]
    const hudPixels=()=>p.evaluate(()=>{
      const pixels=ctx.getImageData(0,0,win.W*2,win.work*2).data
      let hash=2166136261
      for(const v of pixels) hash=Math.imul(hash^v,16777619)
      return hash
    })
    const markPixels=col=>p.evaluate(j=>{
      const [x,y,w,h]=slot(j)
      const pixels=ctx.getImageData(Math.round(2*x+w-23),Math.round(2*y+h-23),46,46).data
      let red=0,green=0,teach=0
      for(let i=0;i<pixels.length;i+=4) {
        const rgb=pixels[i]*65536+pixels[i+1]*256+pixels[i+2]
        if(rgb===0xa52924) red++
        if(rgb===0x086446) green++
        if(rgb===0x125b4b) teach++
      }
      return {correct:green,wrong:red,teach}
    },col)
    // Check the rendered pixels, including the moment the lifted box passes
    // behind the sign and the moment it covers the landing slot itself.
    const signPixels=()=>p.evaluate(()=>{
      const [l,t,w]=win.cells[0].at(-1), head=win.targets[0][1]
      return Array.from(ctx.getImageData(2*(l+w*.12),2*(head+(t-head)*.25),w*1.52,(t-head)*1.1).data)
    })
    async function verifyTop(sign) {
      const {cx,ys}=await p.evaluate(()=>{
        const [l,t,w,h]=win.cells[0].at(-1), head=win.targets[0][1], cx=l+w/2
        const box=drag.box
        const lift=clamp(box.lane.boxW*1.07*.75,35,45)
        let prev=heldPose(box,cx,head-1).cy
        for(let y=head;y<=win.targets[0][1]+win.targets[0][3];y++) {
          const {cy}=heldPose(box,cx,y)
          if(cy-prev<-.001||cy-prev>3||y-cy<lift-.001) throw Error(win.id+' 顶格附近手中箱跳动或过低')
          prev=cy
        }
        return {cx,ys:[head+3,t+h*.5,t+Math.min(h,lift+3),t+h*.5+lift]}
      })
      for(const y of ys) {
        await touch('touchMove',await point(cx,y))
        await p.waitForFunction(y=>Math.abs(drag.y-y)<1.2,y)
        await p.waitForFunction(()=>performance.now()-drag.entered>95)
        assert.equal((await state()).over,'0')
        assert.equal((await state()).result,'')
        assert.deepEqual(await signPixels(),sign,'生鲜列名发生遮挡')
        const edges=await p.evaluate(()=>{
          const [l,t,w,h]=win.cells[0].at(-1)
          const strips=[[l+6,t,w-12,3],[l+6,t+h-3,w-12,3],[l,t+6,3,h-12],[l+w-3,t+6,3,h-12]]
          return strips.map(a=>{
            const rgba=ctx.getImageData(...a.map(v=>Math.round(2*v))).data
            let gold=0
            for(let i=0;i<rgba.length;i+=4) if(rgba[i]>245&&rgba[i+1]>235&&rgba[i+2]>=140&&rgba[i+2]<170) gold++
            return gold
          })
        })
        assert(edges.every(count=>count>=10),'落点边缘不完整 '+edges)
        topChecks++
      }
    }
    async function attempt(o,lane,index,kind,low=false) {
      const col = lane.order[index]
      const target = kind==='wrong'||kind==='teach'?(col+1)%o.targets.length:col
      const [x,y,w,h] = o.targets[target]
      const from = await point(o.W*lane.positions[index],lane.cy)
      const to = await point(x+w/2,y+h/2)
      const sign=!low&&o.level===56&&lane===o.lanes[1]&&target===0 ? await signPixels() : null
      const hud=kind==='cancel'?await hudPixels():null
      await touch('touchStart',from)
      assert.equal((await state()).dragging,'true')
      if(sign) await verifyTop(sign)
      if(hud!==null) {
        await touch('touchMove',await point(o.W*.8,96))
        await p.waitForFunction(()=>drag&&Math.abs(drag.y-96)<1.2)
        assert.equal(await hudPixels(),hud,'手中件进入仪表')
        hudChecks++
      }
      await touch('touchMove',to)
      await p.waitForSelector('#screen[data-over="'+target+'"]')
      assert.equal((await state()).result,'')
      assert.equal(await p.locator('#notice').innerText(),await p.evaluate(j=>'指向'+win.labels[j]+' · 松手试放',target))
      assert.deepEqual(await markPixels(target),{correct:0,wrong:0,teach:0})
      if(o.level===2&&kind==='correct'&&index!==1) {
        const angles=await p.evaluate(()=>[0,40,80,160].map(t=>poseAt(drag,drag.last+t).angle*180/Math.PI))
        const [start,mid,end,rest]=angles
        assert(Math.abs(start)<=4.001)
        if(low) assert.equal(start,0)
        else assert(index===0?start>0:start<0)
        assert(Math.abs(mid-start*.5)<.001&&Math.abs(end)===0&&Math.abs(rest)===0)
        await p.waitForFunction(()=>!animation)
        assert(await p.evaluate(()=>poseAt(drag,performance.now()).angle===0))
        tiltChecks++
      }
      if(kind==='outside'){
        await touch('touchMove',await point(o.W/2,y+h+4))
        await p.waitForSelector('#screen[data-over="-1"]')
        assert.equal((await state()).over,'-1')
        assert.equal((await state()).result,'')
      }
      await touch(kind==='cancel'?'touchCancel':'touchEnd')
      const end = await state()
      const outcome=kind==='outside'?'cancel':kind
      assert.equal(end.dragging,'false')
      assert.equal(end.result,outcome)
      assert.equal(end.over,'')
      const expected=outcome==='teach'?col:target
      const ink=await markPixels(expected)
      if(outcome==='cancel') {
        assert.deepEqual(ink,{correct:0,wrong:0,teach:0})
        await p.waitForFunction(()=>!feedback)
      }else{
        assert(ink[outcome]>500,'松手后标记缺失 '+JSON.stringify({outcome,ink}))
        if(outcome==='wrong')assert.equal(await p.locator('#notice').innerText(),'请放'+await p.evaluate(c=>win.labels[c],col))
        if(outcome==='teach') assert.equal((await markPixels(target)).wrong,0)
      }
      verified.push({screen:o.id,level:o.level,low,kind})
      trials++
    }
    async function immersiveCheck(o){
      await click('focus')
      await p.waitForSelector('body.immersive #leave')
      const stage=await p.locator('#screen').boundingBox()
      assert.deepEqual(stage,{x:0,y:0,width:o.W,height:o.H})
      assert.equal((await state()).view,'drag')
      const frame=await p.evaluate(()=>{
        const rect=id=>{
          const {x,y,width,height}=$(id).getBoundingClientRect()
          return [x,y,width,height]
        }
        return {pause:rect('pause'),exit:rect('leave'),belt:2*radius(),shelf:Math.min(...win.targets.map(a=>a[2])),
          minBox:win.boxW,inset:win.inset,top:win.hud.y,hit:win.hits.find(h=>h.id==='pause').rect}
      })
      const mid=([x,y,w,h])=>({x:x+w/2,y:y+h/2})
      assert(frame.shelf>=44&&frame.belt>=44)
      for(const r of [frame.pause,frame.exit])assert(r[2]>=44&&r[3]>=44)
      assert(frame.exit[1]>=frame.inset&&frame.exit[1]+frame.exit[3]<=frame.top+1)
      assert(frame.pause.every((v,i)=>Math.abs(v-frame.hit[i])<.05))
      const button=mid(frame.pause),leave=mid(frame.exit)
      const tap=async pt=>{await touch('touchStart',pt);await touch('touchEnd')}
      const pointOnBelt={x:o.lanes[1].positions[1]*o.W,y:o.lanes[1].cy}
      const [l,t,w]=o.targets[0],onShelf={x:l+w/2,y:t+75}
      for(const pt of [button,leave]){
        await touch('touchStart',pt)
        await touch('touchMove',{...pt,y:pt.y+62})
        await touch('touchMove',pt)
        await touch('touchEnd')
        assert.equal((await state()).view,'drag')
        assert(await p.evaluate(()=>immersed&&!press))
        await touch('touchStart',pt);await touch('touchCancel')
        assert(await p.evaluate(()=>immersed&&!press&&view==='drag'))
      }
      await touch('touchStart',pointOnBelt)
      const pose=await p.evaluate(()=>{
        const at=t=>poseAt(drag,drag.start+t),a=at(0),b=at(55),c=at(161)
        return {press:b.compress,initial:a.cy,base:drag.box.lane.cy,scale:c.w/drag.box.lane.boxW,lift:drag.y-c.cy}
      })
      assert(Math.abs(pose.initial-pose.base)<1&&pose.press>.96)
      assert(Math.abs(pose.scale-1.07)<.001)
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pointOnBelt,id:1},{...leave,id:2}]})
      assert(await p.evaluate(()=>immersed&&drag&&!press))
      await touch('touchCancel')
      // A second touch cannot replace the captured pointer or confirm its drop.
      assert.equal((await state()).result,'cancel')
      const exitEvents=['blur','pagehide','reduce','resize']
      for(const reason of exitEvents){
        await touch('touchStart',pointOnBelt)
        await touch('touchMove',onShelf)
        await p.waitForSelector('#screen[data-over="0"]')
        if(reason==='reduce')await p.emulateMedia({reducedMotion:'reduce'})
        else if(reason==='resize')await p.setViewportSize({width:o.W,height:o.H+1})
        else await p.evaluate(k=>window.dispatchEvent(new Event(k)),reason)
        await p.waitForSelector('#screen[data-result=cancel][data-dragging=false]')
        await touch('touchEnd')
        assert.equal((await state()).result,'cancel')
        assert.equal((await state()).over,'')
        if(reason==='reduce'){
          // Wait for the restore event to finish cancelling the previous gesture before testing resize.
          await p.evaluate(()=>{window.motionRestored=new Promise(resolve=>reduced.addEventListener('change',()=>resolve(!reduced.matches),{once:true}))})
          await p.emulateMedia({reducedMotion:'no-preference'})
          assert(await p.evaluate(()=>window.motionRestored))
        }
        if(reason==='resize'){
          await p.setViewportSize({width:o.W,height:o.H})
          await p.waitForFunction(()=>frame.getBoundingClientRect().y===0)
        }
        await p.waitForFunction(()=>!feedback)
      }
      // Directly follow a long swipe, then keep the sign and the face disjoint at rest.
      await touch('touchStart',pointOnBelt)
      for(const k of [5,0]){
        const [x,y,width]=o.targets[k],pt={x:x+width/2,y:y+77}
        await touch('touchMove',pt)
        await p.waitForSelector('#screen[data-over="'+k+'"]')
        await p.waitForFunction(()=>drag&&!animation)
        assert(await p.evaluate(()=>{
          const {cx,cy,w}=poseAt(drag,performance.now())
          const top=win.cells[0].at(-1)[1],head=win.targets[0][1]
          return Math.abs(cx-drag.x)<1&&w>=win.boxW-.01&&w<=drag.box.lane.boxW*1.07&&
            (cy+w*.446<=head||cy-w*.446>=top-.02)
        }))
      }
      await touch('touchEnd')
      assert.equal((await state()).result,'correct')
      for(const low of [false,true]){
        await p.emulateMedia({reducedMotion:low?'reduce':'no-preference'})
        await p.waitForFunction(v=>reduced.matches===v,low)
        await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
        const a=await motion()
        await tap(button)
        assert.equal((await state()).view,'run')
        await p.waitForFunction(t=>elapsed>t+.05,a.elapsed)
        const stamp=await p.evaluate(()=>BeltFX.lanePose(win,win.lanes[0],elapsed*win.W*940/1080/win.lanes[0].seconds))
        assert(stamp.angle<0&&stamp.offset>0)
        await tap(button)
        assert.equal((await state()).view,'drag')
        const stopped=await motion()
        await p.waitForFunction(()=>!animation)
        assert.deepEqual(await motion(),stopped)
      }
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>!reduced.matches)
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      await tap(leave)
      assert.deepEqual(await p.evaluate(()=>[immersed,!!drag,!!press]),[false,false,false])
      await click('view-still')
      full.push({id:o.id,stage,controls:frame,pose,exitEvents,edgeColumns:[5,0],multiTouchCancel:true,
        buttonCancel:['pause','leave'],pauseRestart:['normal','reduced']})
    }
    for(const id of ['360x640','390x845','430x932','360x840']) {
      const [width,height] = id.split('x').map(Number)
      const mobile=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,offline:true})
      mobile.setDefaultTimeout(5000)
      mobile.on('pageerror',error=>errors.push(error.message))
      try{
        if(html)await mobile.setContent(html)
        else await mobile.goto(pathToFileURL(path.join(__dirname,'../index.html')).href)
        await mobile.waitForSelector('body.immersive #screen[data-ready=true][data-view="drag"][data-level="2"][data-size="'+id+'"]')
        const rendered=await mobile.locator('#scene').boundingBox()
        assert.deepEqual(rendered,{x:0,y:0,width,height})
        await mobile.locator('#leave').tap()
        await mobile.waitForSelector('body:not(.immersive) #screen[data-view="still"]')
        assert((await mobile.locator('#scene').boundingBox()).height<height)
        firstOpen.push({id,rendered,start:'drag',exit:'still'})
      }finally{await mobile.close()}
      await p.setViewportSize({width,height})
      await click('tab-sizes')
      await click('size-'+id)
      for(const level of [1,2,56]) {
        const o = configs.find(s=>s.id===id&&s.level===level)
        await click('tab-levels')
        await click('level-'+level)
        await ready(level,id)
        if(streamed)await checkParcels(level)
        const rect = await p.locator('#screen').boundingBox()
        assert(rect.x>=0 && rect.y>=0 && rect.x+rect.width<=width+.5 && rect.y+rect.height<=height+.5)
        assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&
          document.querySelector('#controls').getBoundingClientRect().bottom<=innerHeight+1))
        assert(await p.evaluate(()=>ctx.canvas.width===win.W*2&&ctx.canvas.height===win.H*2&&
          ctx.getImageData(win.W,win.H,1,1).data[3]===255))
        await click('tab-trial')
        await click('view-drag')
        // After repeated getImageData calls Chrome may switch its backing store.
        // Compare the same rasterizer before/after, with no per-pixel tolerance.
        await p.evaluate(()=>{ctx.getImageData(0,0,1,1);redraw()})
        const before = await pixels()
        for(const lane of o.lanes) {
          const n = lane.order.length
          for(let i=0;i<n;i++) await attempt(o,lane,i,'correct')
        }
        const retry=level===1?'teach':'wrong'
        await attempt(o,o.lanes[0],1,retry)
        await attempt(o,o.lanes[0],0,'cancel')
        if(level===2) await attempt(o,o.lanes[0],1,'outside')
        assert.equal(await pixels(),before)
        await p.emulateMedia({reducedMotion:'reduce'})
        await attempt(o,o.lanes[0],0,'correct',true)
        await attempt(o,o.lanes[0],1,retry,true)
        await attempt(o,o.lanes[0],0,'cancel',true)
        assert.equal(await pixels(),before)
        await p.emulateMedia({reducedMotion:'no-preference'})
        await click('view-still')
        if(level===56)await immersiveCheck(o)
      }
    }
    if(streamed)assert.equal(iconIds.size,9)
    assert.equal(topChecks,16)
    assert.equal(trials,116)
    assert.equal(hudChecks,24)
    assert.equal(tiltChecks,12)
    assert.equal(full.length,4)
    assert.equal(firstOpen.length,4)
    console.log('第 56 关四屏共 '+topChecks+' 处悬停通过列名和落点四边像素检查。')
    assert.deepEqual(errors,[])
    if(require.main===module){
      const screens=configs.map(({id,level})=>{
        const group=verified.filter(a=>a.screen===id&&a.level===level)
        const cases=low=>group.filter(a=>a.low===low).map(a=>a.kind)
        return {id,level,standard:cases(false),reduced:cases(true)}
      })
      const result={engine:'Chrome offline · CDP touch',trials,topChecks,hudChecks,tiltChecks,screens,full,firstOpen}
      fs.writeFileSync(path.join(__dirname,'drag-checks.json'),JSON.stringify(result,null,2)+'\n')
    }
    console.log('离线预览通过，12 张静态画面、9 个货物图、双平台占位、热区与灰度、运行抓取、停带和 '+trials+' 次触屏拖放。')
    return {trials,topChecks,hudChecks,tiltChecks,verified,full,firstOpen,errors}
  } finally {
    await browser.close()
  }
}

module.exports = check
if (require.main===module) check().catch(error=>{console.error(error);process.exitCode=1})
