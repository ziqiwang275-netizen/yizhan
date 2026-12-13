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
const groups={wrap:'',special:'special/',stations:'stations/',dispatch:'dispatch/',lessons:'lessons/'}
const names={wrap:'易碎加固',special:'大件与扫码',stations:'设备与急件',dispatch:'道具与事件',lessons:'时停教学'}
const apis={wrap:'WrapFX',special:'SpecialFX',stations:'StationFX',dispatch:'DispatchFX',lessons:'LessonFX'}
const source=f=>fs.readFileSync(local(prefix('B05')+f),'utf8').replaceAll('\r','')
function original(group){
 const [a,b]=[...source(groups[group]+'index.html').matchAll(/<script.*?>([\s\S]*?)<\/script>/g)].map(r=>r[1])
 const data=JSON.parse(a.slice(a.indexOf('{'),a.lastIndexOf('}')+1))
 const parts=b.split('})();'),code=parts.slice(0,-2).join('})();')+'})();'
 const view=parts.at(-2),root={}
 new Function('globalThis','DATA','module',code)(root,data,undefined)
 const fx=root[apis[group]]
 assert(fx.render&&!code.includes('document.getElementById'))
 return {data,code,view,fx}
}
const refs=base.rows('references').filter(r=>r[0]==='B05'&&r[2].startsWith('保留参考'))
assert.equal(refs.length,44)
const selection=get('../final/selection')
module.exports={...base,file,bytes,save,json,get,csv,proof,createCanvas,loadImage,art,c,bench,groups,names,apis,source,original,refs,selection}
