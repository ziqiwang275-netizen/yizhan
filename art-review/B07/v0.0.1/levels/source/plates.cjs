'use strict'
const {createCanvas,out,json,assert}=require('./base.cjs')
const layouts=require('./layout.cjs'),room=require('../room/source/build.cjs'),sharp=require('sharp')
async function build(){
 await room.load()
 json('source/layouts.json',layouts)
 for(const o of layouts)for(const theme of room.themes){
  const page=createCanvas(o.W*3,o.H*3),g=page.getContext('2d')
  g.scale(3,3);room.draw(g,o,theme)
  const file=page.toBuffer('image/png')
  assert((await sharp(file).stats()).isOpaque)
  out('plates/'+theme+'_'+o.id+'.webp',await sharp(file).resize(o.W*2).webp({quality:93,smartSubsample:true}).toBuffer())
 }
 console.log(room.themes.length*layouts.length,'backgrounds')
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})

