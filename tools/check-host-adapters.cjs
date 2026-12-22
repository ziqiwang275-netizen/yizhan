'use strict'
// node tools/check-host-adapters.cjs <Creator 3.8.8 本地构建根目录> [输出 JSON] [--wechat-tap]
// 只针对本项目可信的本地构建。抽取生成的适配函数，注入进程内假宿主，不启动小游戏、不访问手机。
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')

function inspect(root, platform, key) {
  const base = path.join(root, platform)
  const read = name => fs.readFileSync(path.join(base, name), 'utf8')
  const web = read('web-adapter.js')
  const adapter = key === 'tt' ? read('engine-adapter.js') : web
  // TapTap 转换器会格式化代码，并给匿名函数补上名称。
  const loader = adapter.match(/'loadSubpackage':\s*(function(?: loadSubpackage)?\([^]*?\}),\s*'unzip':/)
  const storage = web.match(/c\['default'\]\s*=\s*(\{\s*get 'length'\(\)\s*\{\s*return (?:wx|tt)\['getStorageInfoSync'\][^]*?\}\s*\});\s*\},\s*\{\}\]/)
  assert(loader && storage, platform + ' 适配器结构已变更，请重新核对构建')
  const packages = JSON.parse(read('game.json')).subpackages
  const names = [...Object.keys(require('./clay-paths.cjs').bundles),
    'musicM01','musicM02','musicM03','musicM04','musicM05']
  assert.deepEqual(packages.map(p=>p.name).sort(), names.sort())
  const store = new Map()
  let request, progress, fallback
  const host = {
    getStorageInfoSync: () => ({ keys: [...store.keys()] }),
    setStorageSync: (k, v) => store.set(k, v),
    getStorageSync: k => store.get(k) ?? '',
    removeStorageSync: k => store.delete(k),
    clearStorageSync: () => store.clear(),
    loadSubpackage: options => {
      request = options
      return { onProgressUpdate: callback => { progress = callback } }
    },
  }
  const globals = { [key]: host, console: { warn() {} }, b: name => { fallback = name } }
  if (key === 'tap') {
    // 用实际入口执行到 Android 的首帧调度，验证纯 tap 和已有 wx 兼容层两种宿主。
    host.getSystemInfoSync = () => ({ platform: 'android' })
    for (const existing of [undefined, { ...host }]) {
      let frame
      const env = { tap: host, wx: existing, fetch() {}, requestAnimationFrame(fn) { frame = fn } }
      env.GameGlobal = env
      vm.runInNewContext(read('game.js'), env, { timeout: 1500 })
      assert.equal(typeof frame, 'function')
      if (existing) assert.equal(env.wx, existing)
      else {
        assert(Object.keys(env.wx).includes('getSystemInfoSync'))
        assert.equal(typeof env.wx.onDeviceOrientationChange, 'function')
        assert.equal(host.onDeviceOrientationChange, undefined)
        globals.wx = env.wx
      }
    }
  }
  const compile = text => vm.runInNewContext('(' + text + ')', globals, {timeout: 500})
  const load = compile(loader[1])
  const results = []
  for (const {name} of packages) {
    const sequence = []
    for (const outcome of ['success', 'fail', 'retry']) {
      request = progress = undefined
      const events = []
      load(name, x => events.push(x.progress), err => events.push(err ? err.message : 'ok'))
      assert.equal(request.name, name)
      progress({progress: 35})
      if (outcome === 'fail') {
        request.fail({errMsg: 'offline_fixture'})
        assert.equal(events.length, 2)
        assert.equal(events[0], 35)
        assert(events[1].includes(name) && events[1].includes('offline_fixture'))
      } else {
        request.success()
        assert.deepEqual(events, [35, 'ok'])
      }
      sequence.push(outcome)
    }
    results.push({name, sequence})
  }
  // 字节端旧接口分支仅验证交给 require 的相对路径，未运行原生加载器。
  if (key === 'tt') {
    delete host.loadSubpackage
    for (const pkg of packages) {
      fallback = undefined
      let calls = 0
      load(pkg.name, null, err => { assert(!err); calls++ })
      assert.equal(calls, 1)
      assert.equal(fallback, path.posix.join(pkg.root, 'game.js'))
      assert(read(fallback).length > 0)
      results.find(r => r.name === pkg.name).sequence.push('fallbackPath')
    }
  }
  const kv = compile(storage[1])
  const sample = JSON.stringify({version: 1, records: {}, label: '驿站·A01'})
  kv.setItem('fixture', sample)
  const reopened = compile(storage[1])
  assert.equal(reopened.length, 1)
  assert.equal(reopened.key(0), 'fixture')
  assert.equal(reopened.getItem('fixture'), sample)
  reopened.removeItem('fixture')
  assert.equal(kv.length, 0)
  return {packages:results, memoryStorageRoundTrip:true}
}
const report = {type:'mock', success:true, platforms:{}}
const other = process.argv.includes('--wechat-tap') ? ['TapBuild/game','tap'] : ['bytedance-mini-game','tt']
for (const [platform, key] of [['wechatgame','wx'], other]) {
  const result = inspect(path.resolve(process.argv[2]), platform, key)
  report.platforms[platform] = result
  console.log(platform, 'mock callbacks:', result.packages.reduce((n,p) => n + p.sequence.length, 0), 'storage:', result.memoryStorageRoundTrip)
}
if (process.argv[3] && process.argv[3] !== '--wechat-tap') fs.writeFileSync(process.argv[3], JSON.stringify(report,null,2) + '\n')
