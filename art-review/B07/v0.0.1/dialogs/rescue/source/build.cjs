'use strict'
const fs=require('node:fs'),path=require('node:path')
const Zip=require('jszip'),sharp=require('sharp')
const {size}=require('../../../../../B06/v0.0.1/goods/source/clay.cjs')
// FLOW-06 icons appear up to 54 logical pixels wide on mobile.
const px=192
function workspace(root,{products,names}){
 const src=p=>path.join(root,p)
 function out(file,bytes){
  fs.mkdirSync(path.dirname(src(file)),{recursive:true});fs.writeFileSync(src(file),bytes)
 }
 async function build(){
  for(const [key,render] of Object.entries(products)){
   const {merged,layers}=render(),master=merged.toBuffer('image/png')
   const mobile=await sharp(master).resize(px,px).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
   const archive=new Zip(),put=(name,bytes)=>archive.file(name,bytes,{date:new Date('2026-12-12T00:00:00Z'),compression:'STORE'})
   put('mimetype','image/openraster')
   const nodes=layers.map(([name,img],i)=>{
    const p='data/layer_'+i+'.png'
    put(p,img.toBuffer('image/png'))
    return '  <layer name="'+name+'" src="'+p+'" x="0" y="0" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>'
   }).reverse()
   put('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image name="'+names[key]+'" w="'+size+'" h="'+size+'" version="0.0.3">\n <stack>\n'+nodes.join('\n')+'\n </stack>\n</image>')
   put('mergedimage.png',master);put('Thumbnails/thumbnail.png',mobile)
   out('source/'+key+'.ora',await archive.generateAsync({type:'nodebuffer'}))
   out('png/'+key+'.png',master);out('mobile/'+key+'.png',mobile)
   console.log(key,layers.length,'layers',mobile.length,'mobile bytes')
  }
 }
 return {px,size,src,out,build}
}
module.exports={workspace,...workspace(path.resolve(__dirname,'..'),require('./design.cjs'))}
if(require.main===module)module.exports.build().catch(e=>{console.error(e);process.exitCode=1})
