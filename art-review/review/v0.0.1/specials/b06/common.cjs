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
const groups={promo:'',fresh:'fresh/market/',night:'night/',mega:'mega/',modes:'modes/'}
const names={promo:'电商大促',fresh:'同城鲜活',night:'夜市潮玩',mega:'超级云仓',modes:'每日与解压'}
const apis={promo:'PromoFX',fresh:'FreshFX',night:'NightFX',mega:'MegaFX',modes:'ModesFX'}
const source=f=>fs.readFileSync(local(prefix('B06')+f),'utf8').replaceAll('\r','')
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
const refs=base.rows('references').filter(r=>r[0]==='B06')
assert.equal(refs.length,68);assert.equal(refs.filter(r=>r[2].startsWith('保留参考')).length,44)
const selection=get('../final/selection')
module.exports={...base,file,bytes,save,json,get,csv,proof,createCanvas,loadImage,art,c,bench,groups,names,apis,source,original,refs,selection}
