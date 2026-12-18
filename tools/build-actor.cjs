'use strict'
// B35 只打包正式角色分件。首页继续使用 home 图集。
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const {dir,atlasPath}=require('./clay-paths.cjs')
async function packActor(frames) {
  const table = frames.actor = {}
  const sources = [
    ['B04/v0.0.1/actor/parts', 'face shirt tail ear_l ear_r paw_l paw_r eye muzzle'],
    ['B07/v0.0.1/results/actor', 'head cap slip parcel']
  ]
  const parts = []
  for (const [group,keys] of sources) {
    for (const key of keys.split(' ')) {
      const image = sharp(path.join(__dirname,'../art-review',group,key+'.png'))
      const {width} = await image.metadata()
      const {data,info} = await image.resize(Math.round(width*.45)).png().toBuffer({resolveWithObject:true})
      parts.push({key,input:data,w:info.width,h:info.height})
    }
  }
  const width=768, layers=[]
  let x=2,y=2,row=0
  for (const {key,input,w,h} of parts.sort((a,b)=>b.h-a.h)) {
    if (x+w>width-2) { x=2; y+=row+4; row=0 }
    layers.push({input,left:x,top:y})
    table[key]=[x,y,w,h,0,0]
    row=Math.max(h,row)
    x+=w+4
  }
  const height=y+row+2
  const create={width,height,channels:4,background:'#00000000'}
  await sharp({create}).composite(layers).png({compressionLevel:9}).toFile(atlasPath('actor'))
  console.log('actor',layers.length,width,height)
}
module.exports=packActor
if (require.main===module) {
  const file=path.join(dir,'frames.json')
  const frames=JSON.parse(fs.readFileSync(file,'utf8'))
  packActor(frames).then(()=>fs.writeFileSync(file,JSON.stringify(frames,null,1)+'\n')).then(()=>require('./build-batch-tiles.cjs')())
}
