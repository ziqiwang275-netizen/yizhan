'use strict'
// All painters in this review are art fixtures. Never call the game or rewrite its files.
const {path,fs,assert,local,hash,doc,sum,sharp,rgba,cut}=require('../b13/phase3/source.cjs')
const {open,windows}=require('../b12/compare/source.cjs')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const atlas=doc('atlas'),catalog=doc('catalog')
const selected=new Set(catalog.items.filter(r=>r.tier==='正式候选').map(r=>r.file))
const dir=f=>path.join(__dirname,f),pictures=new Map()
const themes=['promo','fresh','night','mega']
const names=['电商大促','同城鲜活','夜市潮玩','超级云仓']
const find=(theme)=>atlas.sources.find(p=>p.theme===theme)
const rows=[],levels=[],used=new Set()
async function image(f){
 assert(selected.has(f))
 if(!pictures.has(f))pictures.set(f,loadImage(fs.readFileSync(local(f))))
 return pictures.get(f)
}
function pixels(g){
 return hash(Buffer.from(g.getImageData(0,0,g.canvas.width,g.canvas.height).data))
}
async function unpack(v){
 const source=find(names[themes.indexOf(v.theme)])
 const cuts=atlas.routes.filter(r=>r.source===source.source&&r.unpacked)
 const before={...v.im},after={...before}
 delete after.atlas
 for(const p of cuts){
  const c=createCanvas(p.w,p.h)
  c.getContext('2d').drawImage(await image(p.page),...p.xywh,0,0,p.w,p.h)
  const original=before[p.id]
  assert(original,p.id)
  assert.equal(pixels(c.getContext('2d')),pixels(original.getContext('2d')),v.id+'/'+p.id)
  for(const [key,im]of Object.entries(before))if(im===original)after[key]=c
  used.add(p.page)
 }
 assert.equal(sum(cuts,'rgba8'),source.wasCache)
 return {before,after}
}
async function samples(){
 for(const win of windows){
  const [w,h]=win.split('x').map(Number)
  const pair=[1,2].map(k=>createCanvas(k*w,k*h).getContext('2d'))
  for(const id of ['five','four','dense','single','twin','lower','open','scan','rush','arrival','brisk','finale']){
   const v=await open(win,id),{before,after}=await unpack(v)
   const times=[null,v.first,v.q.land-25,v.q.land+100,v.q.land+300]
   for(const low of [false,true])for(const [i,ms]of times.entries()){
    const scale=i===0||i===4?2:1,g=pair[scale-1]
    function draw(map){
     delete v.im.atlas;Object.assign(v.im,map)
     g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,w,h)
     const result=v.draw(g,ms??v.peak,{low,pass:ms!==null})
     return {state:result.state,hash:pixels(g),level:result.amount}
    }
    const a=draw(before),b=draw(after)
    assert.deepEqual(a,b,win+' '+id+' '+ms+' '+low)
    if(low||v.alarm)assert.equal(b.level,0)
    rows.push({win,id,ms,low,scale,score:a.state.score,sha256:b.hash})
   }
   Object.assign(v.im,before)
  }
  console.log(win,rows.length,'theme pairs')
 }
}
// Rebuild a coordinate-preserving reference from the B13 cutouts, including
// the bleed. This is an audit fixture only. Original B07 pages stay available.
async function reference(maps,source){
 const input=await rgba(fs.readFileSync(local(source.source)))
 const pages=new Map(),raw=Buffer.alloc(input.data.length)
 for(const r of maps){
  if(!pages.has(r.page))pages.set(r.page,await rgba(fs.readFileSync(local(r.page))))
  const [x,y,w,h]=r.xywh,[a,b]=r.original,n=4*(w+4)
  const region=cut(pages.get(r.page),{x,y,w,h},2)
  for(let j=0;j<h+4;j++)region.copy(raw,4*((b-2+j)*input.w+a-2),n*j,n*(j+1))
 }
 assert.equal(hash(raw),hash(input.data),source.source)
 return loadImage(await sharp(raw,{raw:{width:input.w,height:input.h,channels:4}}).webp({lossless:true}).toBuffer())
}
function difference(a,b,w){
 let max=0,pixels=0,first=null
 for(let i=0;i<a.length;i+=4){
  let d=0
  for(let c=0;c<4;c++)d=Math.max(d,Math.abs(a[i+c]-b[i+c]))
  if(!d)continue
  pixels++
  if(max<d){max=d;first=[i/4%w,Math.floor(i/4/w)]}
 }
 return {pixels,max,first}
}
async function chapters(){
 const fixture=require(local('art-review/B07/v0.0.1/levels/source/render.cjs'))
 await fixture.load()
 const {layouts,im,fx,data}=fixture
 for(const o of layouts){
  const source=find('选关 '+o.id)
  const maps=atlas.routes.filter(r=>r.source===source.source)
  const byRect=new Map(maps.map(r=>[r.original.join(','),r]))
  const newPages=new Map(),restored=await reference(maps,source)
  for(const p of source.pages)newPages.set(p,await image(p))
  const pair=[1,2].map(k=>createCanvas(o.W*k,o.H*k).getContext('2d'))
  for(const [i]of data.chapters.entries())for(const [profile,scale]of [['route',1],['perfect',2]]){
   const g=pair[scale-1],chapter=i+1
   const live=scale===2?{from:i||2,pageMs:70,press:i?'next':'prev',push:.6}:{low:true}
   const calls=new Set()
   function draw(review){
    const native=g.drawImage
    g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,o.W,o.H)
    if(review)g.drawImage=function(pic,...args){
     if(pic!==im[o.id])return native.call(g,pic,...args)
     if(review==='restored')return native.call(g,restored,...args)
     const p=byRect.get(args.slice(0,4).join(','))
     assert(p,'unmapped chapter sprite')
     used.add(p.page);calls.add(p.id)
     return native.call(g,newPages.get(p.page),...p.xywh,...args.slice(4))
    }
    try{return {state:fx.render(g,im,o,data,profile,chapter,live),hash:pixels(g)}}
    finally{g.drawImage=native}
   }
   const read=()=>g.getImageData(0,0,g.canvas.width,g.canvas.height).data
   const a=draw(false),pixelsA=read(),b=draw(true)
   const diff=difference(pixelsA,read(),g.canvas.width)
   const restoredFrame=draw('restored')
   assert(calls.size>0)
   assert.deepEqual(a.state,b.state,o.id+' chapter state')
   assert.deepEqual(a,restoredFrame,o.id+' '+profile+' '+chapter+' rendered pixels at original coordinates')
   assert.equal(diff.pixels===0,a.hash===b.hash)
   levels.push({win:o.id,chapter,profile,scale,sprites:[...calls],reference:a.hash,restored:restoredFrame.hash,compact:b.hash,diff})
  }
  console.log(o.id,levels.length,'selection pairs')
 }
}
async function main(){
 await chapters()
 await samples()
 assert.equal(rows.length,480);assert.equal(levels.length,80)
 assert.deepEqual([...used].sort(),atlas.pages.filter(p=>p.effort).map(p=>p.path).sort())
 const summary={themes:rows.length,levels:levels.length,pages:used.size,windows,compactExact:levels.filter(r=>!r.diff.pixels).length,maxDelta:Math.max(...levels.map(r=>r.diff.max)),maxChanged:Math.max(...levels.map(r=>r.diff.pixels))}
 fs.writeFileSync(dir('atlas.json'),JSON.stringify({summary,rows,levels},null,2)+'\n')
 console.log(summary)
}
module.exports={unpack}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
