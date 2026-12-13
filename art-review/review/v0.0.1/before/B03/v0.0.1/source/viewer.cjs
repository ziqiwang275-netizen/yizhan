'use strict'

const fs = require('node:fs/promises')
const path = require('node:path')
const sharp = require('sharp')

async function encode(root, directory, {level,id,W,H}) {
  const file = path.join(root, directory, 'L'+level, id+'.png')
  const original = sharp(file)
  const meta = await original.metadata()
  if (meta.width !== W*3 || meta.height !== H*3) throw Error('请核对 3× 原图尺寸 '+file)
  const bytes = await original.resize(W*2,H*2).webp({quality:94,smartSubsample:true}).toBuffer()
  return 'data:image/webp;base64,'+bytes.toString('base64')
}

module.exports = async function build(root,wins) {
  const template = await fs.readFile(path.join(__dirname,'viewer.template.html'),'utf8')
  const screens = []
  for (const o of wins) {
    const {W,H,id,wx,dy,inset,bottom,level,lanes,hits,rack,layout} = o
    const {labels,counts} = rack
    const {targets,cells} = layout
    const still = await encode(root,'hd',o)
    const plate = await encode(root,'plates',o)
    screens.push({W,H,id,wx,dy,inset,bottom,level,lanes,hits,labels,counts,targets,cells,still,plate})
  }
  const packages = {}
  for (const [prefix,n] of [['region',3],['fresh',6]]) {
    for (let index=0; index<n; index++) {
      const key = prefix+'_'+index
      const bytes = await sharp(path.join(root,'packages',key+'.png'))
        .resize({width:216,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
      packages[key] = 'data:image/webp;base64,'+bytes.toString('base64')
    }
  }
  const data = JSON.stringify({screens,packages}).replace(/</g,'\\u003c')
  await fs.writeFile(path.join(root,'index.html'),template.replace('__DATA__',()=>data),'utf8')
}
