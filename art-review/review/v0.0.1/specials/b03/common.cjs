'use strict'
const base=require('../b13/phase3/source.cjs')
const {fs,path,local,prefix,assert}=base
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const file=f=>path.resolve(__dirname,f),bytes=f=>fs.readFileSync(file(f))
const save=(f,b)=>{
 const name=file(f)
 assert(name.startsWith(__dirname+path.sep))
 fs.mkdirSync(path.dirname(name),{recursive:true})
 fs.writeFileSync(name,b)
}
const json=(n,data)=>save(n+'.json',JSON.stringify(data,null,2)+'\n')
const get=n=>JSON.parse(bytes(n+'.json').toString())
const csv=(n,lines)=>save(n+'.csv','\ufeff'+lines.map(r=>r.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const proof=(n,c)=>save('proof/'+n+'.png',c.toBuffer('image/png'))
const art=(batch,f)=>require(local(prefix(batch)+f))
const b3=f=>art('B03',f),c=b3('source/common.cjs'),bench=b3('source/bench.cjs')
const levels=[1,2,56],layouts=b3('source/windows.json')
const sources=base.rows('references').filter(r=>r[0]==='B03')
const layout=(k,i)=>layouts.find(o=>o.level===k&&o.id===base.windows[i])
assert.equal(layouts.length,12);assert.equal(sources.length,12)
const selection=get('../final/selection')
const scripts=['B04/v0.0.1/meter/meter.js','B04/v0.0.1/belt/belt.js','B05/v0.0.1/weigh/device.js','B05/v0.0.1/returns/device.js']
const modules=scripts.map(f=>require(local('art-review/'+f)))
module.exports={...base,file,bytes,save,json,get,csv,proof,createCanvas,loadImage,art,b3,c,bench,sources,levels,layouts,layout,selection,scripts,modules}
