'use strict'
const base=require('../b13/phase3/source.cjs')
const {fs,path,assert,local,rel,prefix}=base
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const file=f=>path.resolve(__dirname,f)
const save=(f,b)=>{
 const name=file(f)
 assert(name.startsWith(__dirname+path.sep))
 fs.mkdirSync(path.dirname(name),{recursive:true})
 fs.writeFileSync(name,b)
}
const json=(f,v)=>save(f+'.json',JSON.stringify(v,null,2)+'\n')
const read=f=>JSON.parse(fs.readFileSync(file(f+'.json'),'utf8'))
const csv=(f,r)=>save(f+'.csv','\ufeff'+r.map(a=>a.map(t=>'"'+String(t??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const art=(b,s)=>require(local(prefix(b)+s))
const b07=s=>art('B07',s)
const scenes=base.rows('references').filter(r=>r[0]==='B07')
assert.equal(scenes.length,100)
const proof=(name,c)=>save('proof/'+name+'.png',c.toBuffer('image/png'))
module.exports={...base,file,save,json,read,csv,art,b07,scenes,createCanvas,loadImage,proof}
