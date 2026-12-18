'use strict'
// B36 配送票、每日徽标与 B37 弹窗小图标共用一个常驻图集。
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const {createCanvas}=require('@napi-rs/canvas')
const {dir,atlasPath}=require('./clay-paths.cjs')
async function packTickets(frames) {
  const parts = [], table = frames.tickets = {}
  function add(key,input,width,height) {
    const i=parts.length,left=2+i%3*108,top=2+Math.floor(i/3)*108
    table[key]=[left,top,width,height,0,0]
    parts.push({input,left,top})
  }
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
      add(key,data,info.width,info.height)
    }
  }
  // B48 只在原票券末尾续排，局内暂停与结算弹窗使用不同的分件。
  const molds=require('../docs/美术预览/v0.0.2/分批制作预览/B48/r01/parts.cjs')
  for(const [key,make] of Object.entries(molds)){
    const png=await sharp(make().toBuffer('image/png')).resize(104,104).png().toBuffer()
    add('receipt_'+key,png,104,104)
  }
  // 主键只横向拉伸中段，圆头、高光和下沿保持原比例。
  const cap=createCanvas(104,80),g=cap.getContext('2d')
  const band=(x,y,w,h,color)=>{
    g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,h/2);g.fill()
  }
  band(0,1,104,79,'#be7040')
  band(0,0,104,77,'#ffe099')
  const fill=g.createLinearGradient(0,6,0,72)
  for(const [at,color] of [[0,'#ffb57c'],[.12,'#ff9460'],[.78,'#fc7346'],[1,'#d95126']])fill.addColorStop(at,color)
  band(6,5,92,67,fill)
  add('receipt_cap',cap.toBuffer('image/png'),104,80)
  const retry=createCanvas(90,90),r=retry.getContext('2d')
  r.scale(3,3);r.translate(15,15)
  r.fillStyle='#763019';r.beginPath();r.arc(0,0,15,0,Math.PI*2);r.fill()
  r.strokeStyle='#fff7df';r.lineWidth=2.2;r.lineCap=r.lineJoin='round'
  r.beginPath();r.arc(0,0,6.6,-2.48,2.82);r.stroke()
  r.beginPath();r.moveTo(-5,-9);r.lineTo(-8,-3);r.lineTo(-2,-3);r.stroke()
  add('receipt_retry',retry.toBuffer('image/png'),90,90)
  const create={width:324,height:Math.ceil(parts.length/3)*108,channels:4,background:'#00000000'}
  await sharp({create}).composite(parts).png({compressionLevel:9}).toFile(atlasPath('tickets'))
}
module.exports=packTickets
if (require.main===module) {
  const file=path.join(dir,'frames.json')
  const frames=JSON.parse(fs.readFileSync(file,'utf8'))
  packTickets(frames).then(()=>fs.writeFileSync(file,JSON.stringify(frames,null,1)+'\n'))
}
