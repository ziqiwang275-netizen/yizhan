'use strict'
// TAP_MINIAPP_ID=<小游戏 ID> node tools/build-taptap.cjs <Creator 微信包目录> [输出父目录]
// 可选 TAP_LOGIN_ORIGIN 设置登录服务地址。仅写入 TapTap 副本，不改微信包。
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.resolve(__dirname, '..')
const version = '0.2.6'

// 复用本次 Creator 构建的无依赖分包入口。原分包及其引用关系不变，保留无 WebP 的回退路径。
async function createStarter(copy, game) {
  const sharp = require('sharp')
  const { bundles } = require('./clay-paths.cjs')
  const folder = path.join(copy, 'subpackages/starter')
  fs.mkdirSync(folder)
  const source = path.join(copy, 'subpackages/region')
  const entry = fs.readFileSync(path.join(source, 'game.js'), 'utf8')
  assert(entry.includes('chunks:///_virtual/region'))
  fs.writeFileSync(path.join(folder, 'game.js'), entry.replaceAll('/region', '/starter'))
  const config = JSON.parse(fs.readFileSync(path.join(source, 'config.json')))
  assert.deepEqual(config.deps, [])
  assert.deepEqual(config.packs, {})
  Object.assign(config, { name: 'starter', paths: {}, types: [], uuids: [] })
  fs.writeFileSync(path.join(folder, 'config.json'), JSON.stringify(config))
  game.subpackages.push({ name: 'starter', root: 'subpackages/starter/' })
  fs.writeFileSync(path.join(copy, 'game.json'), JSON.stringify(game))
  const settingsPath = path.join(copy, 'src/settings.json')
  const settings = JSON.parse(fs.readFileSync(settingsPath))
  settings.assets.projectBundles.push('starter')
  settings.assets.subpackages.push('starter')
  fs.writeFileSync(settingsPath, JSON.stringify(settings))
  require('./taptap-font.cjs')(copy)
  for (const bundle of ['lobby', 'shared', 'workshop', 'region']) {
    const home = bundle === 'lobby'
    for (const name of bundles[bundle]) {
      const meta = path.join(root, 'assets/resources/clay', bundle, name + '.png.meta')
      const { uuid } = JSON.parse(fs.readFileSync(meta))
      const png = path.join(copy, 'subpackages', bundle, 'native', uuid.slice(0, 2), uuid + '.png')
      // 只压缩预览图的透明通道，保持 VP8 颜色层、尺寸和后续替换用的 PNG。
      await sharp(png).webp({ quality: home ? 27 : 74, alphaQuality: 70, effort: 6 })
        .toFile(path.join(home ? copy : folder, name + '.webp'))
    }
  }
}

// TapTap 的启动装饰图不应成为引擎启动的硬依赖。超时后忽略迟到的解码，
// 避免首屏已经释放 WebGL 资源后又调用 updateLogoTexture。
async function guardSplash(copy) {
  const sharp = require('sharp')
  for (const name of ['logo.png', 'slogan.png']) {
    const file = path.join(copy, name)
    const original = fs.readFileSync(file)
    const packed = await sharp(original).png({ palette: true, colours: 256, effort: 10 }).toBuffer()
    if (packed.length < original.length) fs.writeFileSync(file, packed)
  }
  const file = path.join(copy, 'first-screen.js')
  let source = fs.readFileSync(file, 'utf8')
  for (const call of ['loadImage(logoName)', "loadSlogan('slogan.png')"]) {
    assert(source.includes(call + '.then('), 'Creator 启动图片加载方式已改变')
    source = source.replace(call + '.then(', 'boundedSplash(' + call + ').then(')
  }
  const end = '}),\n        useCustomBg && loadBackground'
  assert(source.includes(end), 'Creator 启动图片回调已改变')
  source = source.replace(end, `}).catch(err => {
            console.warn('[yizhan] splash skipped', err);
        }),
        useCustomBg && loadBackground`)
  fs.writeFileSync(file, source + `
function boundedSplash(image) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('splash timeout')), 800);
        image.then(value => { clearTimeout(timer); resolve(value); },
                   error => { clearTimeout(timer); reject(error); });
    });
}
`)
}

// 注入 TapTap 副本。预取和正式加载可重叠，独立计时，不改写宿主对象。
function tracePackage(host, method, name, progress, done) {
  const start = Date.now()
  const prefix = '[yizhan] ' + method + ' ' + name + ' '
  let finished = false, last = -1, bucket = -1, bytes = ''
  function log(event, detail) {
    // 缓存命中或没有 100% 通知时，完成状态以宿主回调为准。
    const sample = last < 0 || event === 'success' ? '' : ' progress=' + last + '%' + bytes
    console.info(prefix + event + ' ms=' + Math.max(0, Date.now() - start) +
      sample + (detail || ''))
  }
  function complete(error) {
    if (finished) return
    finished = true
    if (!error) {
      log('success')
      if (done) done()
      return
    }
    // 宿主错误可能包含签名下载地址。只输出原因类别和数字错误码。
    const message = String(error.errMsg || error.message || (typeof error === 'string' ? error : ''))
    const reason = message.match(/timeout|timed out|offline|network|dns|ssl|connection|not found|cancel|abort|unzip|checksum|md5|permission|storage|disk|超时|网络|解压|校验|空间不足/i)
      || message.match(/download|invalid|unsupported|http|下载|解包/i)
    const code = error.errCode ?? error.errno ?? error.errorCode ?? error.code ?? error.statusCode
    const detail = ' reason=' + (reason ? reason[0] : 'unknown') +
      (/^-?\d{1,10}$/.test(code) ? ' code=' + code : '')
    log('fail', detail)
    if (done) done(new Error('Failed to load subpackage ' + name + ':' + detail))
  }
  log('start')
  let task
  try {
    task = host[method]({ name, success: () => complete(), fail: err => complete(err || {}) })
  } catch (error) {
    if (finished) throw error
    complete(error || {})
    return
  }
  if (!finished && task && typeof task.onProgressUpdate === 'function') {
    try {
      task.onProgressUpdate(event => {
        if (finished || !event) return
        const value = event.progress
        if (typeof value === 'number' && value >= 0 && value <= 100) {
          last = Math.floor(value)
          bytes = typeof event.totalBytesWritten === 'number' && typeof event.totalBytesExpectedToWrite === 'number'
            ? ' bytes=' + event.totalBytesWritten + '/' + event.totalBytesExpectedToWrite : ''
          const next = Math.floor(last / 25)
          if (next > bucket) {
            bucket = next
            log('progress')
          }
        }
        if (progress) progress(event)
      })
    } catch { log('progress unavailable') } // 旧宿主仍由成功或失败回调收尾。
  }
  return task
}

function traceAdapter(copy) {
  const file = path.join(copy, 'web-adapter.js')
  const source = fs.readFileSync(file, 'utf8')
  const loader = /'loadSubpackage':function\(i,j,k\)\{var l=wx\['loadSubpackage'\]\([^]*?return j&&l\['onProgressUpdate'\]\(j\),l;\}/
  assert(loader.test(source), '请检查 Creator 分包加载回调')
  fs.writeFileSync(file, source.replace(loader,
    "'loadSubpackage':function(i,j,k){return GameGlobal.__yizhanPackage(wx,'loadSubpackage',i,j,k);}"))
}

// 复用插件自己的 Babel 和 ZIP 库。适配脚本只压紧空白，保留属性、函数名和注释。
async function compactScripts(converted) {
  const babel = require('../extensions/taptap-minigame-tools/converter/node_modules/@babel/core')
  const archiver = require('../extensions/taptap-minigame-tools/node_modules/archiver')
  const folder = path.join(converted, 'game')
  for (const relative of ['assets/main/index.js', 'assets/internal/index.js', 'first-screen.js', 'application.js',
    'web-adapter.js', 'engine-adapter.js', 'src/system.bundle.js', 'src/polyfills.bundle.js']) {
    const file = path.join(folder, relative)
    const source = fs.readFileSync(file, 'utf8')
    const { code } = babel.transformSync(source, {
      configFile: false, babelrc: false, compact: true, minified: !relative.endsWith('-adapter.js'), comments: true
    })
    assert(code && code.length > 0)
    if (code.length < source.length) fs.writeFileSync(file, code)
  }
  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(path.join(converted, 'game.zip'))
    const archive = archiver('zip', { zlib: { level: 9 } })
    output.on('close', resolve).on('error', reject)
    archive.on('error', reject).on('warning', reject)
    archive.pipe(output)
    archive.directory(folder, false)
    archive.finalize().catch(reject)
  })
}

async function build() {
  const id = process.env.TAP_MINIAPP_ID?.trim()
  const origin = process.env.TAP_LOGIN_ORIGIN?.trim()
  if (origin) {
    const url = new URL(origin)
    assert(url.origin === origin && (url.protocol === 'https:' ||
      (url.protocol === 'http:' && url.hostname === '127.0.0.1')), '登录服务仅允许 HTTPS 源或本机回环地址')
  }
  assert(id && /^tapm[\w-]+$/.test(id), '请提供 TAP_MINIAPP_ID，不能使用商店数字编号')
  assert(process.argv[2], '缺少 Creator 微信包路径')
  const input = fs.realpathSync(process.argv[2])
  const output = path.resolve(process.argv[3] || path.join(root, 'build'))
  const dest = path.join(output, 'TapBuild')
  assert(!fs.existsSync(dest), 'TapBuild 已存在，请指定其他输出父目录或先移走旧包')
  assert(!output.startsWith(input + path.sep) && input !== output, '不能在微信包内写入')
  const game = JSON.parse(fs.readFileSync(path.join(input, 'game.json'), 'utf8'))
  const plugin = 'taptap-minigame-tools'
  const hooks = require('../extensions/taptap-minigame-tools/dist/hooks.js')
  fs.mkdirSync(output, { recursive: true })
  const work = fs.mkdtempSync(path.join(output, '.tap-'))
  try {
    const copy = path.join(work, 'wechatgame')
    fs.cpSync(input, copy, { recursive: true, filter: f => path.basename(f) !== 'project.private.config.json' })
    // 1.2.2 的 hooks.js 只转发 gameVersion，转换器会原样复制 project.config.json。
    const file = path.join(copy, 'project.config.json')
    const project = JSON.parse(fs.readFileSync(file, 'utf8'))
    project.appid = id
    fs.writeFileSync(file, JSON.stringify(project, null, 2))
    // 只修改转换副本，微信产物仍只引用原 PNG 和原字库。
    await createStarter(copy, game)
    await guardSplash(copy)
    traceAdapter(copy)
    const entry = path.join(copy, 'game.js')
    // SystemJS 在没有 self 时读取 global。竖屏游戏在缺少横屏方向事件时无需监听。
    const bridge = `(function (root) {
  ${origin ? 'root.__yizhanTapLoginOrigin = ' + JSON.stringify(origin) + ';' : ''}
  root.__yizhanTapStart = Date.now();
  console.info('[yizhan] ${version} game.js start');
  GameGlobal.__yizhanPackage = ${tracePackage.toString()};
  // 主包已经就绪。优先预取字库和首关图集，不阻塞脚本启动。
  if (typeof tap !== 'undefined' && typeof tap.preDownloadSubpackage === 'function') {
    GameGlobal.__yizhanPackage(tap, 'preDownloadSubpackage', 'starter');
  }
  if (typeof global === 'undefined' && typeof self === 'undefined') root.global = root;
  if (typeof wx !== 'undefined' || typeof tap === 'undefined') return;
  var adapter = tap;
  if (typeof tap.onDeviceOrientationChange !== 'function') {
    // Cocos enumerates own keys on wx. Keep native calls bound to the original host.
    adapter = {};
    Object.keys(tap).forEach(function (key) {
      var value = tap[key];
      adapter[key] = typeof value === 'function' ? value.bind(tap) : value;
    });
    adapter.onDeviceOrientationChange = function () {};
  }
  GameGlobal.wx = root.wx = adapter;
})(typeof globalThis !== 'undefined' ? globalThis : GameGlobal);\n`
    // 旧版 Android 高密屏避免全屏多重采样，保留实际像素尺寸和纹理滤波。
    let script = fs.readFileSync(entry, 'utf8')
    // 保留首帧和结束进度，不为中间进度更新额外等待 RAF。
    for (const [progress, value] of [[0.2, 'module'], [0.4, 'application'], [0.6, 'module']]) {
      const wait = `return firstScreen.setProgress(${progress}).then(() => Promise.resolve(${value}));`
      assert(script.includes(wait), '请检查 Creator 启动进度回调')
      script = script.replace(wait, 'return ' + value + ';')
    }
    const start = "firstScreen.start('default', 'default', 'false')"
    assert(script.includes(start), '请检查 Creator 首屏参数')
    fs.writeFileSync(entry, bridge + script.replace(start,
      "firstScreen.start('default', info.platform === 'android' && info.devicePixelRatio >= 3 && /^Android (?:[5-9]|10)(?:[. ]|$)/i.test(info.system) ? 'false' : 'default', 'false')"))
    const options = { enableTapConvert: true, tapAppid: id, gameVersion: version, deleteWechatBuild: false }
    await hooks.onAfterBuild({ packages: { [plugin]: options } }, { dest: copy })
    const converted = path.join(work, 'TapBuild')
    await compactScripts(converted)
    const read = f => JSON.parse(fs.readFileSync(path.join(converted, 'game', f), 'utf8'))
    assert(read('project.config.json').appid === id, 'MiniApp ID 不匹配')
    const manifest = read('game.json')
    assert.equal(manifest.productVersion, version)
    assert.deepEqual(manifest.subpackages, game.subpackages)
    assert(fs.statSync(path.join(converted, 'game.zip')).size > 0)
    fs.renameSync(converted, dest)
    console.log('TapTap:', path.join(dest, 'game.zip'))
  } finally {
    fs.rmSync(work, { recursive: true, force: true })
  }
}
build().catch(error => { console.error(error.message); process.exitCode = 1 })
