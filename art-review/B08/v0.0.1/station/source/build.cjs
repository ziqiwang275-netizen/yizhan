'use strict'
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp'),Zip=require('jszip')
const {products,names}=require('./design.cjs')
const src=f=>path.resolve(__dirname,'..',f)
const out=(f,b)=>{fs.mkdirSync(path.dirname(src(f)),{recursive:true});fs.writeFileSync(src(f),b)}
async function build(){
 for(const [key,draw]of Object.entries(products)){
  const {merged,layers}=draw()
  const master=merged.toBuffer('image/png'),mobile=await sharp(master).resize(192,192).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
  const archive=new Zip(),put=(name,bytes)=>archive.file(name,bytes,{date:new Date('2026-12-12T00:00:00Z'),compression:'STORE'})
  put('mimetype','image/openraster')
  const nodes=layers.map(([name,img],i)=>{
   const file='data/layer_'+i+'.png'
   put(file,img.toBuffer('image/png'))
   return '  <layer name="'+name+'" src="'+file+'" x="0" y="0" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>'
  }).reverse()
  put('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image name="'+names[key]+'" w="512" h="512" version="0.0.3">\n <stack>\n'+nodes.join('\n')+'\n </stack>\n</image>')
  put('mergedimage.png',master);put('Thumbnails/thumbnail.png',mobile)
  out('source/'+key+'.ora',await archive.generateAsync({type:'nodebuffer'}))
  out('png/'+key+'.png',master)
  out('mobile/'+key+'.png',mobile)
  console.log(key,layers.length,mobile.length)
 }
}
module.exports={build,src,out}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
