'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp')
const {write,pathTo,file,layouts,actions}=require('./layout.cjs')
const {load,draw,scale}=require('./render.cjs')

async function build(){
 write()
 fs.mkdirSync(pathTo('plates'),{recursive:true})
 await load()
 for(const [key,set]of Object.entries(layouts)){
  if(process.argv.includes('--used-only')&&!Object.hasOwn(actions,key))continue
  let bytes=0
  for(const [i,d]of set.entries()){
   const {c}=draw(key,i),name=pathTo(file(key,d))
   const {width,height}=c
   const data=await sharp(Buffer.from(c.data()),{raw:{width,height,channels:4}}).webp({quality:96,smartSubsample:true}).toBuffer()
   const meta=await sharp(data).metadata()
   assert.deepEqual([meta.width,meta.height,meta.format,meta.hasAlpha],[d.W*scale,d.H*scale,'webp',false])
   fs.writeFileSync(name,data)
   bytes+=data.length
  }
  console.log(key,set.length,bytes)
 }
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
