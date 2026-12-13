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
const b4=f=>art('B04',f),b11=require('../b11/phase2/build.cjs')
const raw=b11.read4('pressure/index.html').split('<script>const PRESSURE=')[1].split('</script>')[0]
const pressure=JSON.parse(raw.trim().replace(/;$/,''))
const groups={first:'首次发货',one:'单带充能',daily:'每日换波',six:'六列高压'}
const selection=get('../final/selection')
module.exports={...base,file,bytes,save,json,get,csv,proof,createCanvas,loadImage,art,b3,b4,c,bench,pressure,b11,selection,groups}
