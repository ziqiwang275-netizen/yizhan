'use strict'
const fs=require('node:fs'),path=require('node:path')
const Zip=require('jszip'),sharp=require('sharp')
const {sculpt}=require('./studio.cjs')
const models={...require('./normal.cjs'),...require('./special.cjs'),...require('./weird.cjs')}
const src=file=>path.resolve(__dirname,'..',file)
const meta=fs.readFileSync(src('../../../../assets/scripts/core/meta.ts'),'utf8')
const entries=[...meta.matchAll(/{ id: '([nsw]_\w+)', name: '([^']+)', category: '(normal|special|weird)', icon: '[^']+', kind: '([^']+)'/g)]
 .map(([,id,name,category,kind],i)=>({index:'BOOK-'+String(i+1).padStart(2,'0'),id,name,category,kind}))
if(entries.length!==30||new Set(entries.map(e=>e.id)).size!==30)throw Error('Collection mismatch')
function out(file,bytes){
 fs.mkdirSync(path.dirname(src(file)),{recursive:true});fs.writeFileSync(src(file),bytes)
}
const png={compressionLevel:9,adaptiveFiltering:true}
async function archive(entry,layers,master,card){
 const zip=new Zip(),put=(name,bytes)=>zip.file(name,bytes,{date:new Date('2026-12-12T00:00:00Z'),compression:'STORE'})
 put('mimetype','image/openraster')
 const nodes=layers.map(([name,img],i)=>{
  const file='data/layer_'+i+'.png'
  put(file,img.toBuffer('image/png'))
  return '  <layer name="'+name+'" src="'+file+'" x="0" y="0" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>'
 }).reverse()
 put('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image name="'+entry.name+'" w="512" h="512" version="0.0.3">\n <stack>\n'+nodes.join('\n')+'\n </stack>\n</image>')
 put('mergedimage.png',master);put('Thumbnails/thumbnail.png',card)
 return zip.generateAsync({type:'nodebuffer'})
}
async function build(requested){
 const selected=requested.length?entries.filter(e=>requested.includes(e.id)):entries
 if(requested.length&&selected.length!==requested.length)throw Error('Check requested IDs')
 for(const entry of selected){
  const {id}=entry
  if(!models[id])throw Error('Missing original '+id)
  const {merged,layers}=sculpt(models[id]),master=merged.toBuffer('image/png')
  const resize=n=>sharp(master).resize(n,n).png(png).toBuffer()
  const [card,detail]=await Promise.all([resize(144),resize(320)])
  const rgba=await sharp(card).raw().toBuffer()
  for(let i=0;i<rgba.length;i+=4){
   const visible=rgba[i+3]>0
   rgba[i]=visible?83:0;rgba[i+1]=visible?103:0;rgba[i+2]=visible?116:0
  }
  const lock=await sharp(rgba,{raw:{width:144,height:144,channels:4}}).png(png).toBuffer()
  out('source/'+id+'.ora',await archive(entry,layers,master,card))
  for(const [dir,bytes]of Object.entries({png:master,card,detail,lock}))out(dir+'/'+id+'.png',bytes)
  console.log(entry.index,id,layers.length,'layers',card.length,'card bytes')
 }
}
module.exports={src,out,entries,build}
if(require.main===module)build(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1})
