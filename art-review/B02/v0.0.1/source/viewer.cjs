'use strict'

const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')

const layers = [
  'back', 'leaf', 'front', 'normal', 'large', 'zero', 'challenge', 'dailyRank',
  'dailySeed', 'relax', 'alerts', 'quiet', 'start',
]
const names = ['短屏', '基准屏', '宽屏', '长屏']

async function encode(file, rect, lossless) {
  const image = sharp(file)
  // A fractional placement rounds only at rasterization. Keep all four edges intact.
  if (rect) image.resize(Math.round(rect[2] * 2), Math.round(rect[3] * 2), {fit: 'fill'})
  const buffer = await image.webp(lossless ? {lossless: true} : {quality: 94, smartSubsample: true}).toBuffer()
  return 'data:image/webp;base64,' + buffer.toString('base64')
}

module.exports = async function build(base, windows) {
  const template = await fs.readFile(path.join(__dirname, 'viewer.template.html'), 'utf8')
  const actorFile = path.join(base, 'actor', 'idle.js')
  const actorCode = await fs.readFile(actorFile, 'utf8')
  const pressCode = await fs.readFile(path.join(__dirname,'press.js'),'utf8')
  const actor = {}
  // The rig uses pixel-space pivots. Keep its parts at their authored size.
  for (const [key, file] of Object.entries(require(actorFile).files)) {
    actor[key] = await encode(path.join(base, 'actor', file), null, true)
  }

  const screens = []
  for (const [i, win] of windows.entries()) {
    const {id, width, height, inset, bottom, wx, dy, targets} = win
    const frames = {}
    for (const key of layers) {
      const {src, rect} = win.layers[key]
      const textLayer = !['back', 'front', 'leaf', 'start'].includes(key)
      frames[key] = {rect, src: await encode(path.join(base, src), rect, textLayer)}
    }
    screens.push({id, width, height, inset, bottom, wx, dy, targets,
      actor: win.actor, label: names[i], frames})
  }

  const data = JSON.stringify({screens, actor}).replace(/</g, '\\u003c')
  const html = template.replace('__ACTOR_JS__', () => actorCode)
    .replace('__PRESS_JS__', () => pressCode)
    .replace('__HOME_DATA__', () => data)
  await fs.writeFile(path.join(base, 'index.html'), html, 'utf8')
}
