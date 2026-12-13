'use strict'
const path=require('node:path'),fs=require('node:fs')
const {loadImage}=require('@napi-rs/canvas')
const {bind}=require('./adapter.js')
const base=path.resolve(__dirname,'../../../../../../..')
const manifest=require('./manifest.json')
for(const f of manifest.modules)require(path.join(base,f))
const layouts=require(path.join(base,manifest.layout))
async function load(id,window,plate=null,includePause=true){
 const entry=manifest.scenes.find(e=>e.id===id&&e.window===window)
 if(!entry)throw Error('Unknown daily scene '+id+' '+window)
 const o=layouts[entry.key].find(x=>x.id===window)
 const images={}
 const files=includePause?entry.files:entry.coreFiles
 await Promise.all(files.map(async f=>{images[f]=await loadImage(fs.readFileSync(path.join(__dirname,f)))}))
 return bind(entry,o,images,plate)
}
module.exports={load,manifest}
