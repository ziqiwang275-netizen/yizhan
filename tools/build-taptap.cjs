'use strict'
// TAP_MINIAPP_ID=<小游戏 ID> node tools/build-taptap.cjs <Creator 微信包目录> [输出父目录]
// 可选 TAP_LOGIN_ORIGIN 设置登录服务地址。仅写入 TapTap 副本，不改微信包。
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.resolve(__dirname, '..')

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
  const version = require('../package.json').version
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
    // 3.8.8 的启动脚本和引擎适配器仍使用 wx，已提供兼容对象的运行时优先用原对象。
    const entry = path.join(copy, 'game.js')
    // SystemJS 在没有 self 时读取 global。竖屏游戏在缺少横屏方向事件时无需监听。
    const bridge = `(function (root) {
  ${origin ? 'root.__yizhanTapLoginOrigin = ' + JSON.stringify(origin) + ';' : ''}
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
    fs.writeFileSync(entry, bridge + fs.readFileSync(entry, 'utf8'))
    const options = { enableTapConvert: true, tapAppid: id, gameVersion: version, deleteWechatBuild: false }
    await hooks.onAfterBuild({ packages: { [plugin]: options } }, { dest: copy })
    const converted = path.join(work, 'TapBuild')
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
