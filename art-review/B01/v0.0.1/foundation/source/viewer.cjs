'use strict'

const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')

const views = ['task', 'play', 'pause']
const labels = ['短屏', '基准屏', '宽屏', '长屏']

// Keep the original 3× exports intact. The self-contained viewer uses smaller 2× copies.
module.exports = async function build(base, windows, interactive) {
  const template = await fs.readFile(path.join(__dirname, 'viewer.template.html'), 'utf8')
  const screens = []
  const response = await fs.readFile(path.join(base, '../source/contact.js'), 'utf8')
  for (const [index, win] of windows.entries()) {
    const {id, width, height, inset, bottom, wx, dy} = win
    if (!Number.isInteger(width) || !Number.isInteger(height) || id !== width + 'x' + height) {
      throw new Error('无效的窗口尺寸 ' + id)
    }
    const frames = {}
    for (const view of views) {
      const {pic,controls}=await interactive(win,view)
      const image = sharp(pic.toBuffer('image/png'))
      const meta = await image.metadata()
      if (meta.width !== 3 * width || meta.height !== 3 * height) {
        throw new Error('请核对 3× 原图尺寸 ' + source)
      }
      const compressed = await image.resize(width * 2, height * 2)
        .webp({quality: 94, smartSubsample: true}).toBuffer()
      const targets=[]
      for(const target of win.views[view]){
        const {name,rect:[x,y,w,h],column}=target
        if(column) { targets.push(target);continue }
        const left=Math.max(0,Math.floor(x)-12),top=Math.max(0,Math.floor(y)-10)
        const a=Math.min(width,Math.ceil(x+w)+12)-left,b=Math.min(height,Math.ceil(y+h)+14)-top
        const bytes=await sharp(controls.get(name).toBuffer('image/png'))
          .extract({left:left*3,top:top*3,width:a*3,height:b*3})
          .resize(a*2,b*2).webp({lossless:true}).toBuffer()
        targets.push({...target,art:[left,top,a,b],src:'data:image/webp;base64,'+bytes.toString('base64')})
      }
      frames[view]={src:'data:image/webp;base64,'+compressed.toString('base64'),targets}
    }
    screens.push({id, width, height, inset, bottom, wx, dy, frames, label: labels[index]})
  }
  const data = JSON.stringify(screens).replace(/</g, '\\u003c')
  await fs.writeFile(path.join(base, 'index.html'), template.replace('__CONTACT__',()=>response).replace('__SCREENS__', () => data), 'utf8')
}
