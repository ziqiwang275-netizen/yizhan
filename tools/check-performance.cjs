'use strict'
// node tools/check-performance.cjs <Web Mobile 调试目录> hardware|software [输出.json]
// hardware 按实际帧间隔推进。software 只跑 30 Hz 固定输入的兼容性检查，图像回归仍用原脚本。
// 四档均为本机 Web 模拟。只统计进入场景后的短时回放，不含进关加载，也不代表手机持续帧率。
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')
const {open} = require('./check-daylight.cjs')
const {launch: launchSoftware} = require('./check-modes.cjs')
const {windows, applyWindow} = require('./check-host-window.cjs')
const {start} = require('./check-dispatch-batches.cjs')

const scenes = [
  {key:'home', ms:4000, expected:null},
  {key:'rush', ms:2100, expected:[56790,3,3]},
  {key:'peak', ms:4200, expected:[8447,5,21]},
]

function launchHardware() {
  const args = ['--no-proxy-server']
  if (process.platform === 'darwin') args.push('--use-gl=angle','--use-angle=metal')
  if (process.platform === 'win32') args.push('--use-gl=angle','--use-angle=d3d11')
  return chromium.launch({channel:'chrome', args})
}

// Chrome 在 SwiftShader 下也可能返回 webgl=enabled。无法确认实际设备时不出硬件成绩。
function rendererType(name) {
  if (!name) return 'unknown'
  if (/swiftshader|llvmpipe|softpipe|lavapipe|software|basic render|\bwarp\b|virtualbox|vmware/i.test(name)) return 'software'
  if (/Apple (?:M\d|GPU)|NVIDIA|GeForce|Quadro|Radeon|\bAMD\b|\bIntel\b|Adreno|Mali-/i.test(name)) return 'hardware'
  return 'unknown'
}

async function renderer(page, browser, mode) {
  const context = await page.evaluate(() => {
    const gl = src.getContext('webgl2') || src.getContext('webgl')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    if (!ext || gl.isContextLost()) throw Error('无法识别游戏画布的 WebGL 渲染器')
    return gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
  })
  const session = await browser.newBrowserCDPSession()
  try {
    const {gpu} = await session.send('SystemInfo.getInfo')
    const processRenderer = gpu.auxAttributes?.glRenderer
    if (rendererType(context) !== mode || rendererType(processRenderer) !== mode) {
      throw Error('渲染器不符合 '+mode+' 要求，画布 '+context+'，浏览器 '+processRenderer)
    }
    return {context, processRenderer}
  } finally {
    await session.detach()
  }
}

async function replay(page, scene, hardware) {
  // 使用与发货回归相同的拖动、上架及计分，不在计时区间截图、写文件或跨进程逐帧取数。
  if (scene.key !== 'home') await start(page,scene.key)
  const sample = await page.evaluate(async ({key,ms,hardware}) => {
    const device = cc.director.root.device
    const active = key !== 'home'
    const next = () => frame(() => performance.now())
    const draws = [], intervals = []
    let texturePeakBytes = 0
    let timeout
    async function measure() {
      await next()
      const begin = await next()
      let elapsed = 0
      while (elapsed < ms) {
        if (document.hidden || flow.pending) throw Error('采样期间页面不可见或正在切换')
        if (active) step(elapsed)
        const time = await next()
        draws.push(device.numDrawCalls)
        texturePeakBytes = Math.max(texturePeakBytes,device.memoryStatus.textureSize)
        if (hardware) intervals.push(time-begin-elapsed)
        elapsed = hardware ? time-begin : draws.length*1000/30
      }
      const result = active ? [g.score,g.packs,g.placed] : null
      const sorted = draws.slice().sort((a,b) => a-b)
      const row = {frames:draws.length, minDraws:sorted[0], medianDraws:sorted[sorted.length>>1],
        peakDraws:sorted.at(-1), texturePeakBytes, result}
      if (!hardware) return row
      intervals.sort((a,b) => a-b)
      return {...row, elapsedMs:elapsed, fps:draws.length*1000/elapsed,
        p95Ms:intervals[Math.ceil(intervals.length*.95)-1], maxMs:intervals.at(-1),
        framesAtLeast50ms:intervals.filter(t=>t>=50).length}
    }
    try {
      const stalled = new Promise((_,reject) => {
        timeout = setTimeout(() => reject(Error('采样超时 '+key)),30000)
      })
      return await Promise.race([measure(),stalled])
    } finally {
      clearTimeout(timeout)
    }
  }, {key:scene.key,ms:scene.ms,hardware})
  return sample
}

async function runWindow(fixture, mode, report) {
  const {api,width,height} = fixture
  const hardware = mode === 'hardware'
  const browser = await (hardware ? launchHardware() : launchSoftware())
  try {
    const page = await open(browser,width,height)
    await applyWindow(page,fixture)
    await page.waitForTimeout(800)
    const gpu = await renderer(page,browser,mode)
    const canvas = await page.evaluate(() => [src.width,src.height,devicePixelRatio])
    assert.deepEqual(canvas,[width*2,height*2,2])
    const record = {api,width,height,canvas,browser:browser.version(),gpu,samples:[]}
    report.windows.push(record)
    console.log(api,width+'x'+height,gpu.context)
    for (const scene of scenes) {
      const row = await replay(page,scene,hardware)
      assert.deepEqual(await renderer(page,browser,mode),gpu,'采样过程中渲染器发生变化')
      assert.deepEqual(page.errors,[])
      record.samples.push({scene:scene.key,...row})
      console.log(scene.key, hardware ? row.fps.toFixed(2)+' fps，P95 '+row.p95Ms+' ms' : '兼容性回放',
        '绘制峰值',row.peakDraws)
      assert.deepEqual(row.result,scene.expected,scene.key+' 分数、打包、上架结果不一致')
      assert(row.minDraws > 0 && row.peakDraws <= 50,scene.key+' 绘制调用超出预算')
    }
  } finally {
    await browser.close()
  }
}

async function main() {
  const [folder,mode,output,...extra] = process.argv.slice(2)
  if (!folder || !['hardware','software'].includes(mode) || extra.length) {
    throw Error('用法 node tools/check-performance.cjs <Web Mobile 调试目录> hardware|software [输出.json]')
  }
  assert(fs.existsSync(path.join(folder,'index.html')),'缺少 Web Mobile 构建')
  const report = {mode,scope:'Web Mobile local synthetic windows',status:'incomplete',windows:[]}
  try {
    for (const fixture of windows) await runWindow(fixture,mode,report)
    report.status = mode === 'hardware' ? 'measured' : 'compatibility-only'
  } catch (error) {
    report.error = error.message
    throw error
  } finally {
    if (output) fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n')
  }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode=1 })
