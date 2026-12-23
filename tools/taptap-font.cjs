'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')

// 仅支持本项目的 B27 字体：长 loca、无复合字形、format 4 单字映射。
// 保留字形编号和度量，去掉首页不需要的轮廓，将对应码点映射到 .notdef。
function homeFont(source) {
  const buf = Buffer.from(source)
  const tables = {}
  const header = buf.subarray(0, 12 + buf.readUInt16BE(4) * 16)
  for (let p = 12; p < header.length; p += 16) {
    const start = buf.readUInt32BE(p + 8)
    tables[buf.toString('ascii', p, p + 4)] = buf.subarray(start, start + buf.readUInt32BE(p + 12))
  }
  const {head, loca, glyf, cmap, maxp} = tables
  assert.equal(head.readInt16BE(50), 1)
  const c = cmap.subarray(cmap.readUInt32BE(8))
  assert.equal(c.readUInt16BE(0), 4)
  const n = c.readUInt16BE(6) / 2
  const keep = new Set([0])
  // 包含首页、十章标题、主按钮、切换语言、加载和重试文案。
  const labels = ['view/HomeView.ts','view/AppFlow.ts','core/levels.ts'].map(file =>
    fs.readFileSync(path.resolve(__dirname, '../assets/scripts', file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')).join('')
  const chars = new Set(labels)
  for (let i = 0; i < n - 1; i++) {
    const cp = c.readUInt16BE(14 + i*2)
    assert.equal(cp, c.readUInt16BE(16 + n*2 + i*2))
    assert.equal(c.readUInt16BE(16 + n*6 + i*2), 0)
    const delta = 16 + n*4 + i*2
    if (cp < 128 || cp === 0xb7 || chars.has(String.fromCharCode(cp))) {
      keep.add((cp + c.readUInt16BE(delta)) & 65535)
    } else c.writeUInt16BE(65536 - cp, delta)
  }
  const parts = []
  let size = 0
  for (let id = 0; id < maxp.readUInt16BE(4); id++) {
    const start = loca.readUInt32BE(4*id), end = loca.readUInt32BE(4*id+4)
    loca.writeUInt32BE(size, 4*id)
    if (!keep.has(id) || start === end) continue
    assert(glyf.readInt16BE(start) > 0)
    parts.push(glyf.subarray(start, end))
    size += end - start
  }
  loca.writeUInt32BE(size, loca.length - 4)
  tables.glyf = Buffer.concat(parts)
  // 独立字体族以免宿主缓存将完整版误识别为首页字体。
  const names = Buffer.from(tables.name).swap16().toString('utf16le')
  assert(names.includes('Yizhan Round Review'))
  tables.name = Buffer.from(names.replaceAll('Review','Launch'), 'utf16le').swap16()
  head.writeUInt32BE(0,8)
  const sum = data => {
    let value = 0
    for (let i = 0; i < data.length; i += 4) value = (value + data.readUInt32BE(i)) >>> 0
    return value
  }
  const chunks = [header]
  let offset = header.length, adjust
  for (let p = 12; p < header.length; p += 16) {
    const data = tables[header.toString('ascii', p, p + 4)]
    const padded = Buffer.concat([data, Buffer.alloc((-data.length) & 3)])
    if (data === head) adjust = offset + 8
    header.writeUInt32BE(sum(padded), p + 4)
    header.writeUInt32BE(offset, p + 8)
    header.writeUInt32BE(data.length, p + 12)
    chunks.push(padded)
    offset += padded.length
  }
  const font = Buffer.concat(chunks)
  font.writeUInt32BE((0xb1b0afba - sum(font)) >>> 0, adjust)
  assert.equal(sum(font), 0xb1b0afba)
  return font
}

module.exports = function splitFont(copy) {
  const resources = path.join(copy, 'assets/resources')
  const starter = path.join(copy, 'subpackages/starter')
  const config = path.join(starter, 'config.json')
  const bundle = JSON.parse(fs.readFileSync(config))
  const { uuid } = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../assets/resources/clay/round.ttf.meta')))
  const full = '9cc7db60-b403-4953-940c-e3a1c9331880'
  const native = (dir, id) => path.join(dir, 'native', id.slice(0,2), id, 'round.ttf')
  const asset = (dir, id) => path.join(dir, 'import', id.slice(0,2), id + '.json')
  const src = native(resources, uuid)
  const data = fs.readFileSync(src)
  const subset = homeFont(data)
  assert(subset.length < data.length / 2)
  assert(!bundle.uuids.includes(full))
  const id = bundle.uuids.push(full) - 1
  bundle.paths[id] = ['roundFull', bundle.types.push('cc.TTFFont') - 1, 1]
  fs.mkdirSync(path.dirname(native(starter, full)), {recursive:true})
  fs.mkdirSync(path.dirname(asset(starter, full)), {recursive:true})
  fs.writeFileSync(native(starter, full), data)
  fs.copyFileSync(asset(resources, uuid), asset(starter, full))
  fs.writeFileSync(config, JSON.stringify(bundle))
  fs.writeFileSync(src, subset)
}
