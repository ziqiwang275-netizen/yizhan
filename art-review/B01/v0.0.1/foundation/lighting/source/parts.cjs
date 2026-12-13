// Standalone B01 studio components. Reads the approved art, writes only ../png.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const {createCanvas, loadImage} = require('@napi-rs/canvas')
const dir = path.resolve(__dirname, '..')
const root = path.resolve(dir, '..', '..')
const names = ['counter', 'counter_top', 'counter_lip', 'contact', 'hover', 'rim', 'vignette']
const png = name => path.join(dir, 'png', name + '.png')
const clamp = x => Math.min(1, Math.max(0, x))
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
function surface(width, height, paint) {
  const c = createCanvas(width, height)
  const ctx = c.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  if (paint) paint(ctx)
  return c
}

// Section of bare wood beyond the plant. Blend a 48px lap into the left side,
// leaving the right border unchanged. First and last columns have identical RGB.
function counter(stage) {
  const w = 864, h = 144, x = 277, y = 1110, lap = 48
  assert.equal(stage.width, 1254)
  assert.equal(stage.height, 1254)
  const patch = surface(w + lap, h, g => g.drawImage(stage, -x, -y))
  const g = patch.getContext('2d')
  const t = g.getImageData(0, 0, w, h)
  const bridge = g.getImageData(w - 1, 0, lap, h)
  for (let row = 0; row < h; row++) {
    for (let i = 0; i < lap; i++) {
      const f = smooth(i / (lap - 1))
      for (let c = 0; c < 3; c++) {
        const p = (row * w + i) * 4 + c
        t.data[p] = Math.round(t.data[p] * f + bridge.data[(row * lap + i) * 4 + c] * (1 - f))
      }
    }
  }
  return surface(w, h, ctx => ctx.putImageData(t, 0, 0))
}

// Light components use straight alpha. Coordinates are normalized to [-1, 1].
function layer(h, rgb, field) {
  const w = 512
  return surface(w, h, g => {
    const im = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4
      const a = field((x + .5) * 2 / w - 1, (y + .5) * 2 / h - 1)
      im.data.set(rgb, idx)
      im.data[idx+3] = Math.round(255 * clamp(a))
    }
    g.putImageData(im, 0, 0)
  })
}
const lobe = (x, y, w, h, n = 2) => Math.exp(-(Math.abs(x / w) ** n) - (y / h) ** 2)
function feather(field) {
  return (x,y) => field(x,y) * smooth((1-Math.abs(x))/.12) * smooth((1-Math.abs(y))/.12)
}
function build(stage) {
  const shelf = counter(stage)
  return {
    counter: shelf,
    counter_top: surface(864, 100, ctx => ctx.putImageData(shelf.getContext('2d').getImageData(0,0,864,100),0,0)),
    counter_lip: surface(864, 44, ctx => ctx.putImageData(shelf.getContext('2d').getImageData(0,100,864,44),0,0)),
    // Narrow occlusion at contact, a soft warm cast at lower right.
    contact: layer(96, [79, 36, 17], feather((x,y) =>
      .38 * lobe(x, y, .72, .16, 10) + .30 * lobe(x-.078, y-.075, .74, .38, 4))),
    hover: layer(128, [77, 43, 30], feather((x,y) =>
      .28 * lobe(x-.07, y-.034, .61, .50) + .08 * lobe(x, y, .48, .28))),
    // Receiver-side light, centered below the object's footprint, drawn before AO.
    rim: layer(64, [255, 236, 175], feather((x,y) =>
      .33 * lobe(x+.08, y, .66, .49, 4) + .28 * lobe(x+.14, y+.04, .65, .12, 6))),
    // Fade the outer corners only. UI and parcel labels render above this layer.
    vignette: layer(512, [46, 31, 50], (x,y) =>
      .34 * smooth((Math.hypot(x,y) - .66) / .8) * (.88 + .12 * y))
  }
}
async function run() {
  const stage = await loadImage(path.join(root, 'mobile/source/stage_only.png'))
  const parts = build(stage)
  fs.mkdirSync(path.join(dir, 'png'), {recursive:true})
  for (const key of names) fs.writeFileSync(png(key), parts[key].toBuffer('image/png'))
}
module.exports = {dir, root, names, png, surface}
if (require.main === module) run().catch(e => { console.error(e); process.exitCode = 1 })
