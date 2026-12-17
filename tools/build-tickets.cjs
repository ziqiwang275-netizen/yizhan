'use strict'
// B36 配送票、每日徽标与 B37 弹窗小图标共用一个常驻图集。
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const {dir,atlasPath}=require('./clay-paths.cjs')
async function packTickets(frames) {
  const parts = [], table = frames.tickets = {}
  const inputs = [
    ['B07/v0.0.1/levels/marks/mobile', 'flag crown', 84],
    ['B07/v0.0.1/levels/awards/mobile', 'full empty', 48],
    ['B06/v0.0.1/modes/daily/png', 'heavy_express scan_mystery night_rush dual_turbo return_storm', 104],
    ['B07/v0.0.1/dialogs/signs/mobile','pause video wait',104],
    ['B07/v0.0.1/dialogs/rescue/mobile','sweep reset stop',104],
    ['B01/v0.0.1/foundation/icons/png','alert retry',88]
  ]
  for (const [src,keys,size] of inputs) {
    for (const key of keys.split(' ')) {
      const image = sharp(path.join(__dirname,'../art-review',src,key+'.png'))
      if (src.startsWith('B06/')) image.extract({left:474,top:10,width:114,height:112})
      const {data,info} = await image.resize(size,size,{fit:'inside'}).png().toBuffer({resolveWithObject:true})
      const i=parts.length,left=2+i%3*108,top=2+Math.floor(i/3)*108
      table[key]=[left,top,info.width,info.height,0,0]
      parts.push({input:data,left,top})
    }
  }
  const create={width:324,height:Math.ceil(parts.length/3)*108,channels:4,background:'#00000000'}
  await sharp({create}).composite(parts).png({compressionLevel:9}).toFile(atlasPath('tickets'))
}
module.exports=packTickets
if (require.main===module) {
  const file=path.join(dir,'frames.json')
  const frames=JSON.parse(fs.readFileSync(file,'utf8'))
  packTickets(frames).then(()=>fs.writeFileSync(file,JSON.stringify(frames,null,1)+'\n'))
}
