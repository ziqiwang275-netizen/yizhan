'use strict'
// Cocos Creator 3.8.8 Web Mobile 调试构建。仅测试本机，独立浏览器上下文，不使用玩家存档。
const assert = require('node:assert/strict')
const { chromium } = require('playwright')

async function check(page) {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (!response.ok() && response.status() >= 400 && !response.url().endsWith('/favicon.ico')) {
      errors.push(response.url())
    }
  })
  const local=process.argv[2]&&!/^\d+$/.test(process.argv[2])
  const port=local?8126:Number(process.argv[2]||8126)
  if(local){
    const fs=require('node:fs'),path=require('node:path'),folder=path.resolve(process.argv[2])
    await page.route('**/*',r=>{
      const u=new URL(r.request().url())
      const file=path.resolve(folder,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname))
      if(u.host!=='127.0.0.1:8126'||!file.startsWith(folder+path.sep)||!fs.existsSync(file))return r.abort()
      return r.fulfill({path:file})
    })
  }
  await page.goto('http://127.0.0.1:' + port + '/')
  await page.waitForFunction(() => window.cc?.director?.getScene() && cc.find('Canvas/Boot/AppRoot/home'))
  await page.evaluate(() => {
    cc.profiler?.hideStats()
    window.flow = cc.find('Canvas/Boot/AppRoot').getComponent('AppFlow')
  })
  const start = await page.evaluate(() => {
    const button = flow.screenNode.getChildByName('start')
    return button.children.map(c => c.name)
  })
  assert.ok(start.includes('startCap') && start.includes('play'), '首页主键缺少基础分件')
  const cd = await page.context().newCDPSession(page)
  const touch = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{x,y}] : [] })
  const wait = ms => page.waitForTimeout(ms)
  await touch('touchStart', 190, 640)
  await touch('touchMove', 180, 350)
  await touch('touchMove', 190, 640)
  await touch('touchEnd')
  assert.equal(await page.evaluate(() => flow.screen === 'home' && !flow.pending), true)

  const coverage = {},draws=[]
  // 直接切关仅用于结构抽查，不代表玩家实际逐关通关。
  for (let id=1; id<=99; id++) {
    await page.evaluate(i => flow.startLevel(i), id)
    await page.waitForFunction(i => !flow.pending && flow.gameView?.game.level.id === i, id)
    const theme = await page.evaluate(async () => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      const { node, game } = flow.gameView
      const rack = node.getChildByName('shelves')
      const tracks = node.getChildByName('belt').getChildByName('beltBg')
      const fail = reason => { throw Error('Level ' + game.level.id + ' ' + reason) }
      if (tracks.children.length !== game.beltCount) fail('tracks')
      if (rack.getChildByName('frames').children.length !== game.zones.length) fail('zones')
      const theme=game.sortTheme.id
      const sky=node.getChildByName('room').getChildByName('transom')
      if (!sky || sky.children[0].name!==theme+'Sky') fail('theme')
      const tints=rack.getChildByName('cellLight').children
      if(tints.length!==game.zones.length*game.slotsPerZone || tints.some(n=>n.name!==theme+'Cell')) fail('cell light')
      if(!node.getChildByName('hudRoot').getChildByName('header').getChildByName('titleBadge').getChildByName(theme+'Badge')) fail('theme badge')
      const signs = rack.getChildByName('signs')
      for (const zone of game.zones) {
        const sign = signs.children[zone.index].getChildByName('sign')
        const label = sign.getComponent(cc.Label)
        const expected = game.sortTheme.zones[zone.index].name + (game.sortTheme.id === 'region' ? '区' : '')
        if (!label.font || label.string !== expected) fail('sign label')
        const width = sign.getComponent('cc.UITransform').width
        if (width <= 0 || width > flow.gameView.layout.zones[zone.index].w - 50) fail('sign width')
        if (rack.getChildByName('slots').children[zone.index].children.length !== zone.slots) fail('slots')
        if (rack.getChildByName('items').children[zone.index].children.length !== zone.items.length) fail('prefill')
      }
      for (const sprite of node.getComponentsInChildren(cc.Sprite)) {
        if (!sprite.spriteFrame?.texture?.isValid) fail(sprite.node.name)
      }
      return game.sortTheme.id
    })
    draws.push(await page.evaluate(async()=>{
      const frame=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(cc.director.root.device.numDrawCalls)))
      return [await frame(),await frame(),await frame()]
    }))
    coverage[theme] = (coverage[theme] || 0)+1
  }
  if(process.argv[3])require('node:fs').writeFileSync(process.argv[3],JSON.stringify(draws))
  console.log('Cocos scene coverage', coverage, 'draw peak',Math.max(...draws.flat()))
  await wait(1700)
  await page.touchscreen.tap(320,750)
  await wait(160)
  assert.ok(await page.evaluate(() => flow.gameView.propModal.visible))
  await touch('touchStart',200,474)
  await touch('touchMove',200,150)
  await touch('touchEnd')
  assert.ok(await page.evaluate(() => flow.gameView.propModal.visible))
  await page.touchscreen.tap(194,538)
  await wait(140)
  assert.ok(await page.evaluate(() => !flow.gameView.propModal.visible))

  // 隔离夹具：定位到第 99 关首波高峰，暂停自然刷件，轮流给前两列各发八件。
  await page.evaluate(() => {
    const v = flow.gameView, g = v.game
    window.effects = { contact:false, press:false, imprint:false }
    // 跟随实际绘制帧采样，独立于触控事件与自动化等待的快慢。
    const inspect = () => {
      if (!v.isValid || flow.gameView !== v) return
      if (v.contact.active && v.dragging) window.effects.contact = true
      for (const fly of v.packFlys) {
        const stamp = fly.node.getChildByName('stamp')
        if (stamp.active && stamp.position.y < -5) window.effects.press = true
        if (fly.node.getChildByName('package').getChildByName('seal_ink').active) window.effects.imprint = true
      }
      requestAnimationFrame(inspect)
    }
    requestAnimationFrame(inspect)
    g.time = g.level.duration*0.25
    g.belt.length = 0
    g.spawnTimer = -30
  })
  const place = async i => {
    const [x, y, target] = await page.evaluate(i => {
      const { game, layout } = flow.gameView
      let pkg
      do {
        game.spawn()
        pkg = game.belt.pop()
      } while (pkg.kind !== 'normal')
      pkg.progress = 0.25
      pkg.zone = i%2
      pkg.itemName = game.sortTheme.zones[pkg.zone].items[0].name
      game.belt.push(pkg)
      const rect = layout.zones[pkg.zone]
      const scale = 390/1080
      return [(1010-940*pkg.progress)*scale, layout.beltYs[pkg.belt]*scale, (rect.x+rect.w/2)*scale]
    }, i)
    await wait(24)
    await touch('touchStart',x,y)
    await touch('touchMove',target,469)
    if (!i) {
      await page.waitForFunction(() => window.effects.contact)
      await touch('touchCancel')
      await wait(220)
      const back = await page.evaluate(() => {
        const v = flow.gameView
        if (v.game.placed || v.dragging || v.returning.size) throw Error('cancel')
        return (1010-940*v.game.belt[0].progress)*390/1080
      })
      await touch('touchStart',back,y)
      await touch('touchMove',target,469)
    }
    await touch('touchEnd')
  }
  for (let i=0; i<16; i++) await place(i)
  await wait(720)
  const result = await page.evaluate(() => {
    const v = flow.gameView, g = v.game
    return { placed: g.placed, packs: g.packs, belt: g.belt.length, drag: !!v.dragNode,
      returning: v.returning.size, flights: v.packFlys.length, rush: g.rushActive }
  })
  console.log('Peak fixture', result)
  assert.deepEqual(result, { placed:16, packs:4, belt:0, drag:false, returning:0, flights:0, rush:true })
  // 同列快速补货会主动撤章。保持上面的连续输入测试，再单独补满第一列观察完整盖章。
  await page.evaluate(() => {
    window.effects.press = window.effects.imprint = false
    flow.gameView.game.spawnTimer = -30
  })
  const remaining = await page.evaluate(() => {
    const column = flow.gameView.game.zones[0]
    return column.slots-column.items.length
  })
  for (let i=0; i<remaining; i++) await place(16+i*2)
  await page.waitForFunction(() => flow.gameView.game.packs === 5 && !flow.gameView.packFlys.length, null, {timeout:3000})
  const effects = await page.evaluate(() => ({...window.effects, clean: !flow.gameView.contact.active}))
  console.log('Drag and uninterrupted seal', effects)
  assert.deepEqual(effects, { contact:true, press:true, imprint:true, clean:true })
  // 新局验证选列撤销，前两列有预置件，测试仅使用项目本地模拟广告。
  await page.evaluate(() => flow.startLevel(99))
  await page.waitForFunction(() => !flow.pending && flow.gameView.game.placed === 0)
  await page.evaluate(() => { flow.gameView.game.spawnTimer = -30 })
  const clearState = () => page.evaluate(() => {
    const v = flow.gameView
    return [v.game.propLeft('clear'), v.adQuota.remainingFor('prop'), v.game.packs, v.game.zones[0].items.length]
  })
  const before = await clearState()
  await page.touchscreen.tap(195, 747)
  await page.waitForFunction(() => flow.gameView.propModal.visible)
  await page.touchscreen.tap(195, 474)
  await page.waitForFunction(() => !!flow.gameView.pickingClear)
  await touch('touchStart', 42, 425)
  await touch('touchMove', 203, 425)
  await touch('touchMove', 42, 425)
  await touch('touchEnd')
  assert.deepEqual(await clearState(), before)
  await touch('touchStart', 42, 425)
  await touch('touchCancel')
  assert.deepEqual(await clearState(), before)
  await page.touchscreen.tap(42, 425)
  assert.ok(await page.evaluate(()=>flow.gameView.video.busy))
  assert.deepEqual(await clearState(),before)
  await page.waitForFunction(()=>!flow.gameView.video.busy)
  assert.deepEqual(await clearState(), [before[0]-1, before[1]-1, before[2]+1, 0])

  await page.touchscreen.tap(334, 102)
  await page.waitForFunction(() => flow.gameView.pauseOverlay.visible)
  const frozen = await page.evaluate(() => flow.gameView.game.time)
  await wait(200)
  assert.equal(await page.evaluate(() => flow.gameView.game.time), frozen)
  await page.touchscreen.tap(195, 443)
  await page.waitForFunction(() => !flow.gameView.pauseOverlay.visible && flow.gameView.game.time > 0)
  console.log('Clear cancellation, single use and pause edge passed')
  // B28 实际窗口变化仍保留当前关卡与暂停面板。按屏幕像素测试热区，独立于布局公式。
  await page.setViewportSize({width:360,height:640})
  await page.waitForFunction(() => flow.gameView.frame.width===360)
  await wait(360)
  assert.equal(await page.evaluate(() => flow.gameView.game.level.id),99)
  await page.touchscreen.tap(302, 100)
  await wait(120)
  assert.ok(await page.evaluate(() => !flow.gameView.pauseOverlay.visible))
  await touch('touchStart',304,77)
  await touch('touchMove',250,158)
  await touch('touchMove',304,77)
  await touch('touchEnd')
  await wait(100)
  assert.ok(await page.evaluate(() => !flow.gameView.pauseOverlay.visible))
  await page.touchscreen.tap(304,77)
  await page.waitForFunction(() => flow.gameView.pauseOverlay.visible)
  const paused = await page.evaluate(() => flow.gameView.game.time)
  await page.touchscreen.tap(292,582)
  assert.ok(await page.evaluate(() => flow.gameView.pauseOverlay.visible && !flow.gameView.propModal.visible))
  await page.setViewportSize({width:360,height:840})
  await page.waitForFunction(() => flow.gameView.frame.height===2520)
  await wait(360)
  assert.equal(await page.evaluate(() => flow.gameView.game.time),paused)
  await page.touchscreen.tap(180,441)
  await page.waitForFunction(() => !flow.gameView.pauseOverlay.visible)
  console.log('Short screen, edge cancellation, modal isolation and paused resize passed')
  assert.deepEqual(errors, [])
}

async function main() {
  const browser = await chromium.launch({ channel:'chrome', args:['--enable-unsafe-swiftshader','--no-proxy-server'] })
  try {
    await check(await browser.newPage({viewport:{width:390,height:845}, isMobile:true, hasTouch:true}))
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
