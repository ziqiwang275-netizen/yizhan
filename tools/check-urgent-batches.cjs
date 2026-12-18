'use strict'
// node tools/check-urgent-batches.cjs <Web Mobile 调试包>
// B50 第 99 关临界告警，使用独立测试存档和正式引擎的帧末计数。
const assert = require('node:assert/strict')
const {open} = require('./check-result.cjs')
const {launch} = require('./check-modes.cjs')

async function check(browser, width, height, language) {
  const page = await open(browser, width, height)
  try {
    if (language === 'en') {
      const point = await page.evaluate(() => {
        const {x,y,w,h} = hits.at(-1).rect, k = flow.frame.k
        return [(x+w/2)/k, (y+h/2)/k]
      })
      await page.touchscreen.tap(...point)
      await page.waitForFunction(() => localStorage.getItem('yizhan.ui.language') === 'en')
    }
    await page.evaluate(() => flow.startLevel(99))
    await page.waitForFunction(() => !flow.pending && flow.gameView?.game.level.id === 99)
    const {clocks, draws} = await page.evaluate(async () => {
      const v = flow.gameView, g = v.game
      v.enabled = false
      v.tutorialDone = true
      v.now = .56
      g.travel = 0
      g.time = 2
      g.score = 6180
      g.overflow = g.overflowLimit - 1
      let id = 5300
      function item(zone, kind, progress, belt, left, variant = 0) {
        return {id:++id, zone, kind, progress, belt, urgentLeft:left, urgentTotal:4,
          graced:false, revealed:true, dragging:false, scanningLeft:0,
          itemName:g.sortTheme.zones[zone].items[variant]?.name}
      }
      for (const z of g.zones) {
        const length = [z.slots-1,1,3,2,2,1][z.index]
        z.items = Array.from({length}, (_,i) => item(z.index,'normal',0,0,0,i%4))
      }
      g.belt = [
        item(0,'urgent',.64,0,.83), item(1,'urgent',.48,0,1.71), item(4,'overweight',.24,0),
        item(5,'fragile',.73,1), item(2,'urgent',.36,1,2.8), item(3,'urgent',.20,1,3.4),
      ]
      v.redraw(0,null)
      const frame = () => new Promise(resolve => cc.director.once(cc.Director.EVENT_AFTER_DRAW,
        () => resolve(cc.director.root.device.numDrawCalls)))
      await frame()
      const draws = []
      for (let i=0; i<5; i++) draws.push(await frame())
      const clocks = v.node.getComponentsInChildren(cc.Label)
        .filter(l => l.node.activeInHierarchy && l.node.name === 'urgentSeconds')
        .map(l => l.string).sort()
      return {clocks, draws}
    })
    const key = language+' '+width+'x'+height
    assert.deepEqual(page.errors, [], key)
    assert.deepEqual(clocks, ['1s','2s','3s','4s'], key)
    console.log(key, draws)
    assert(draws.every(n => n > 0 && n <= 50), key+' draw calls '+draws)
  } finally {
    await page.close()
  }
}

;(async () => {
  const browser = await launch()
  try {
    for (const [w,h] of [[360,640],[390,845],[430,932],[360,840]]) {
      for (const lang of ['zh','en']) await check(browser,w,h,lang)
    }
  } finally {
    await browser.close()
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
