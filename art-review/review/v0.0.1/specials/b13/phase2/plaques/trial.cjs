'use strict'
// In-memory only. Evaluate both total inventory and one-theme-at-a-time cost.
const {fs,path,local,assert,hash,csv,output}=require('../../inventory.cjs')
const sharp=require('sharp')
const {atlases}=require('../../atlas/atlases.json')
const {scenes}=require('../daily/manifest.json')
const sources=atlases.filter(a=>a.slices.some(s=>s.usage==='列牌底板'))
const pages={},refs=[],palette=new Map(),used=new Set()
function page(id,width,height){
 pages[id]={id,width,height,rgba8:4*width*height,pixels:Buffer.alloc(width*height*4),items:[]}
}
function position(id,s){
 const i=parseInt(s.id.replace(/\D/g,''),10)
 if(s.usage==='列牌底板')return ['shared',4+320*(i%3),4+138*Math.floor(i/3)]
 if(id==='promo'){
  if(s.id==='carton')return [id,4,172]
  if(s.id.startsWith('paper'))return [id,4+i*200,4]
  if(s.id.startsWith('parcel'))return [id,282+144*i,172]
  if(s.id.startsWith('symbol'))return [id,282+152*i,301]
 }else{
  if(s.id.startsWith('parcel'))return [id,4+160*(i%6),4+144*Math.floor(i/6)]
  if(s.id.startsWith('symbol'))return [id,4+i*152,580]
 }
 throw Error(s.id)
}
function rect(buffer,stride,{x,y,w,h},pad=0){
 const b=Buffer.alloc((w+pad*2)*(h+pad*2)*4),n=(w+pad*2)*4
 for(let i=-pad;i<h+pad;i++){
  const start=4*((i+y)*stride+x-pad)
  buffer.copy(b,n*(i+pad),start,start+n)
 }
 for(let i=0;i<b.length;i+=4)if(!b[i+3])b.writeUInt32LE(0,i)
 return b
}
async function main(){
 page('shared',960,276)
 const dailyKeys=Object.assign({},...scenes.map(e=>e.keys))
 for(const a of sources){
  const id=path.basename(a.path,'.webp'),buf=fs.readFileSync(local(a.path))
  assert.equal(a.pad,2);assert.equal(hash(buf),a.sha256)
  const src=await sharp(buf).ensureAlpha().raw().toBuffer()
  if(id==='promo')page(id,1040,452)
  else page(id,960,728)
  for(const s of a.slices){
   const [target,x,y]=position(id,s),p=pages[target],{w,h}=s
   const key=id+'Plaque'+s.id.slice(6),daily=target==='shared'?dailyKeys[key]:null
   const cut=rect(src,a.width,s,2)
   refs.push({from:a.path,id:s.id,semantic:s.key,catalog:s.catalogId,group:s.duplicateGroup,page:target,x,y,w,h,daily})
   if(target==='shared'){
    if(daily){
     const raw=await sharp(path.join(__dirname,'../daily',daily)).ensureAlpha().raw().toBuffer()
     assert.equal(hash(rect(raw,w,{x:0,y:0,w,h})),s.rgbaSha256,key)
     used.add(daily)
    }
    if(palette.has(s.duplicateGroup)){
     assert.deepEqual(palette.get(s.duplicateGroup),[x,y,hash(cut)])
     continue
    }
    palette.set(s.duplicateGroup,[x,y,hash(cut)])
   }
   assert(x>=4&&y>=4&&x+w<=p.width-4&&y+h<=p.height-4,s.id)
   for(const t of p.items)assert(x>=t.x+t.w+8||x+w+8<=t.x||y>=t.y+t.h+8||y+h+8<=t.y,s.id)
   p.items.push({id:s.id,x,y,w,h,expected:s.rgbaSha256,edge:hash(cut)})
   const n=(w+4)*4
   for(let i=0;i<h+4;i++)cut.copy(p.pixels,4*((i+y-2)*p.width+x-2),i*n,(i+1)*n)
  }
 }
 assert.equal(palette.size,6);assert.equal(refs.length,129)
 assert.equal(used.size,4);assert.equal(refs.filter(r=>r.daily).length,16)
 for(const p of Object.values(pages)){
  const {width,height,pixels}=p
  const buf=await sharp(pixels,{raw:{width,height,channels:4}}).webp({lossless:true,effort:5}).toBuffer()
  const decoded=await sharp(buf).ensureAlpha().raw().toBuffer()
  for(const s of p.items){
   assert.equal(hash(rect(decoded,width,s)),s.expected)
   assert.equal(hash(rect(decoded,width,s,2)),s.edge)
  }
  p.bytes=buf.length;p.sha256=hash(buf);delete p.pixels
 }
 const sum=(list,k)=>list.reduce((n,p)=>n+p[k],0)
 function row(title,old,now){
  return [title,old.length,now.length,...['bytes','rgba8'].flatMap(k=>[sum(old,k),sum(now,k),sum(old,k)-sum(now,k)])]
 }
 const rows=sources.map(a=>row(a.theme,[a],[pages[path.basename(a.path,'.webp')],pages.shared]))
 rows.push(row('四主题去重合计',sources,Object.values(pages)))
 csv('phase2/plaques/budget',[['范围','原页数','试排页数','原文件字节','试排文件字节','少用文件字节','原RGBA8','试排RGBA8','少用RGBA8'],...rows])
 csv('phase2/plaques/map',[['原主题图集','原列牌','主题键','品类','像素组','试排页','X','Y','宽','高','当前每日分件'],
 ...refs.filter(r=>r.page==='shared').map(r=>[r.from,r.id,r.semantic,r.catalog,r.group,r.page,r.x,r.y,r.w,r.h,r.daily?'daily/'+r.daily:'本轮五题未用'])])
 output('phase2/plaques/trial',{mode:'in-memory',pages,refs})
 console.table(rows)
}
main().catch(e=>{console.error(e);process.exitCode=1})
