'use strict'

// Offline browser checks. No output files or network required.
const assert = require('node:assert/strict')
const path = require('node:path')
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
    assert.equal(await p.evaluate(()=>Object.keys(icons).length),9)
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
    let trials=0
    async function attempt(o,lane,index,kind) {
      const col = lane.order[index]
      const target = kind==='wrong'?(col+1)%o.targets.length:col
      const [x,y,w,h] = o.targets[target]
      const from = await point(o.W*lane.positions[index],lane.cy)
      const to = await point(x+w/2,y+h/2)
      await touch('touchStart',from)
      assert.equal((await state()).dragging,'true')
      await touch('touchMove',to)
      await p.waitForSelector('#screen[data-over="'+target+'"]')
      assert.equal((await state()).result,kind==='wrong'?'wrong':'correct')
      await touch(kind==='cancel'?'touchCancel':'touchEnd')
      const end = await state()
      assert.equal(end.dragging,'false')
      assert.equal(end.result,kind)
      assert.equal(end.over,'')
      trials++
    }
    for(const id of ['360x640','390x845','430x932','360x840']) {
      const [width,height] = id.split('x').map(Number)
      await p.setViewportSize({width,height})
      await click('tab-sizes')
      await click('size-'+id)
      for(const level of [1,2,56]) {
        const o = configs.find(s=>s.id===id&&s.level===level)
        await click('tab-levels')
        await click('level-'+level)
        await ready(level,id)
        const rect = await p.locator('#screen').boundingBox()
        assert(rect.x>=0 && rect.y>=0 && rect.x+rect.width<=width+.5 && rect.y+rect.height<=height+.5)
        assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth&&
          document.querySelector('#controls').getBoundingClientRect().bottom<=innerHeight+1))
        assert(await p.evaluate(()=>ctx.canvas.width===win.W*2&&ctx.canvas.height===win.H*2&&
          ctx.getImageData(win.W,win.H,1,1).data[3]===255))
        await click('tab-trial')
        await click('view-drag')
        const before = level===2 ? await pixels() : null
        for(const lane of o.lanes) {
          const n = lane.order.length
          for(let i=0;i<n;i++) await attempt(o,lane,i,'correct')
        }
        if(level===2) {
          await attempt(o,o.lanes[0],1,'wrong')
          await attempt(o,o.lanes[0],0,'cancel')
          assert.equal(await pixels(),before)
        }
        await click('view-still')
      }
    }
    assert.deepEqual(errors,[])
    console.log('离线预览通过，12 张静态画面、9 个货物图、双平台占位、热区与灰度、运行抓取、停带和 '+trials+' 次触屏拖放。')
  } finally {
    await browser.close()
  }
}

module.exports = check
if (require.main===module) check().catch(error=>{console.error(error);process.exitCode=1})
