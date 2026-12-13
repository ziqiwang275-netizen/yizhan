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
const b8=f=>require(local(prefix('B08')+f))
const layouts=b8('station/source/layouts.json'),D=b8('station/source/data.json')
const sources=base.rows('references').filter(r=>r[0]==='B08')
assert.deepEqual(layouts.map(o=>o.id),base.windows)
assert.equal(sources.length,4)
module.exports={...base,file,bytes,save,json,get,csv,proof,createCanvas,loadImage,b8,layouts,D,sources}
