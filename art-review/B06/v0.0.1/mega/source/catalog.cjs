'use strict'
const {assert,src,items,fs}=require('./base.cjs')
const {createHash}=require('node:crypto')
const sources={fresh:'../fresh/market',night:'../night'}
const old=Object.entries(sources).map(([theme,dir])=>({theme,dir,...require(src(dir+'/source/parts.json'))}))
const previous=items.flatMap((item,i)=>{
 if(!item.reuse)return []
 const origin=old.find(o=>o.items.some(j=>j.id===item.id))
 const j=origin.items.find(v=>v.id===item.id)
 assert.equal(j.key,item.key);assert.equal(j.name,item.name)
 assert.equal(src(origin.dir+'/'+j.dir),src(item.dir))
 const plate=origin.sources[j.zone]
 const file=item.dir+'/png/'+item.key+'.png'
 return [{i,id:item.id,name:j.name,from:origin.theme==='fresh'?'鲜活':'夜市',old:j.label,zone:j.zone,now:item.label,
  target:item.zone,package:origin.dir+'/packages/'+item.key+'.png',tag:origin.dir+'/'+plate.tag,file,
  sha256:createHash('sha256').update(fs.readFileSync(src(file))).digest('hex')}]
})
assert.equal(previous.length,6)
assert.deepEqual(previous.filter(x=>x.now!==x.old).map(x=>x.name),['蛋糕','奶茶','手柄'])
module.exports=previous
