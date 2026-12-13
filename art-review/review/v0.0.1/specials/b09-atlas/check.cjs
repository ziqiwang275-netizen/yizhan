'use strict'
// Validate decoded, exported atlases. Original coordinates are the UV boundaries.
// Include corners. Transparent RGB is undefined in WebP, so use associated colour.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sharp=require('sharp')
const {folder}=require('../../alignment/measure.cjs')
const {createCanvas}=require('@napi-rs/canvas')
const {extrude}=require('../../../../shared/v0.0.1/atlas.cjs')
const local=f=>path.resolve(__dirname,f),root=(batch,f)=>path.join(folder(batch),f)
const pages=[],layouts=require(root('B07','levels/source/atlas.json'))
const previous=require('./before/atlas.json')
const add=(batch,file,rects,pad,baseline)=>pages.push({batch,file,rects,pad,baseline})
const base=require(root('B03','mobile/atlas.json'))
add('B03','mobile/atlas.webp',Object.values(base.parts),base.stats.pad)
for(const sub of ['','fresh/market/','night/','mega/']){
 const dir=sub+'mobile/',meta=require(root('B06',dir+'atlas.json'))
 add('B06',dir+meta.file,Object.values(meta.sprites),meta.extrude)
}
const daily='modes/daily/'
for(const [key,rects]of Object.entries(require(root('B06',daily+'source/card.js')).slices))
 add('B06',daily+'mobile/'+key+'.webp',rects,2,'../b09-daily/before-'+key+'.webp')
for(const [id,p]of Object.entries(layouts)){
 assert.deepEqual(p.rects,previous[id].rects)
 add('B07','levels/mobile/'+id+'.webp',Object.values(p.rects),p.extrude,'before/'+id+'.webp')
}
const decode=f=>sharp(f).ensureAlpha().raw().toBuffer({resolveWithObject:true})
const round=n=>Number(n.toFixed(5))
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

// Mobile filtering model. Compare the page at fractional edge coordinates
// against a standalone sprite using clamp-to-edge, including the corner samples.
function edgeSample(data,width,x,y,w,h,scale){
 const channel=(u,v)=>data[(v*width+u)*4+3]
 const alpha=(u,v,isolated)=>{
  const a=Math.floor(u),b=Math.floor(v),dx=u-a,dy=v-b
  const get=(l,t)=>isolated?channel(clamp(l,x,x+w-1),clamp(t,y,y+h-1)):channel(l,t)
  return (1-dy)*((1-dx)*get(a,b)+dx*get(a+1,b))+dy*((1-dx)*get(a,b+1)+dx*get(a+1,b+1))
 }
 let tested=0,errors=0
 const at=(u,v)=>{
  const d=Math.abs(alpha(u,v,false)-alpha(u,v,true))
  tested++;if(d>1e-6)errors++
 }
 // Half a target pixel is the default sample centre. Quarter-pixel shifts
 // exercise non-integral offsets at both ends of all four sides.
 const delta=.25/scale-.5
 for(let j=0;j<=Math.ceil(h*scale);j++){
  const v=y+Math.min((j+.25)/scale-.5,h-1-delta)
  at(x+delta,v);at(x+w-1-delta,v)
 }
 for(let i=0;i<=Math.ceil(w*scale);i++){
  const u=x+Math.min((i+.25)/scale-.5,w-1-delta)
  at(u,y+delta);at(u,y+h-1-delta)
 }
 return {tested,errors}
}
async function check({batch,file,rects,pad,baseline}){
 const {data,info:{width,height}}=await decode(root(batch,file))
 const old=baseline?await decode(local(baseline)):null
 if(old)assert.deepEqual([old.info.width,old.info.height],[width,height])
 assert(Math.max(width,height)<=2048)
 assert(pad>=2&&pad<=4)
 const scales=[.5,.75,1,1.25,1.5]
 const result={batch,file,width,height,sprites:rects.length,pad,minGap:Infinity,edges:0,visible:0,
  maxAlpha:0,maxRGB:0,meanRGB:0,oldExposed:0,exposed:0,scales:scales.map(scale=>({scale,tested:0,errors:0,previousErrors:0}))}
 let total=0
 for(const [i,r]of rects.entries()){
  const [x,y,w,h]=r
  assert(r.length===4&&r.every(Number.isInteger)&&w>0&&h>0)
  assert(x>=pad&&y>=pad&&x+w+pad<=width&&y+h+pad<=height)
  for(const [a,b,c,d]of rects.slice(0,i))
   result.minGap=Math.min(result.minGap,Math.max(a-x-w,b-y-h,x-a-c,y-b-d))
  let exposed=false,before=false
  for(let v=y-pad;v<y+h+pad;v++)for(let u=x-pad;u<x+w+pad;u++){
   const j=clamp(u,x,x+w-1),k=clamp(v,y,y+h-1)
   const p=(v*width+u)*4,q=(k*width+j)*4
   if(p===q){
    if(old&&!file.endsWith('windows.webp')){
     assert.equal(data[p+3],old.data[p+3])
     if(data[p+3])assert.equal(data.readUInt32LE(p),old.data.readUInt32LE(p),file+' inner texel')
    }
    continue
   }
   if(Math.abs(j-u)+Math.abs(k-v)===1){
    if(data[q+3]>=128&&!data[p+3])exposed=true
    if(old&&old.data[q+3]>=128&&!old.data[p+3])before=true
   }
   result.edges++
   result.maxAlpha=Math.max(result.maxAlpha,Math.abs(data[p+3]-data[q+3]))
   if(!data[q+3])continue
   result.visible++
   for(let ch=0;ch<3;ch++){
    const diff=Math.abs(data[p+ch]-data[q+ch])*data[q+3]/255
    total+=diff
    result.maxRGB=Math.max(result.maxRGB,diff)
   }
  }
  if(before)result.oldExposed++
  if(exposed)result.exposed++
  for(const stat of result.scales){
   const current=edgeSample(data,width,x,y,w,h,stat.scale)
   stat.tested+=current.tested;stat.errors+=current.errors
   if(old)stat.previousErrors+=edgeSample(old.data,width,x,y,w,h,stat.scale).errors
  }
 }
 result.meanRGB=round(total/(result.visible*3||1))
 result.maxRGB=round(result.maxRGB)
 assert(result.minGap>=8&&result.minGap>=2*pad+2)
 assert.equal(result.maxAlpha,0,file)
 assert.equal(result.exposed,0,file)
 assert(result.scales.every(s=>!s.errors),file)
 // B03 is deliberately lossy Q94 with full alpha. Report colour error
 // separately from the exact lossless checks on all ten other pages.
 if(batch==='B03'){
  // Hold the current decoded Q94 colour baseline until a new export is reviewed.
  assert(result.meanRGB<=1.78636&&result.maxRGB<=20,'B03 edge colour drift')
 }else assert.equal(result.maxRGB,0,file)
 return result
}
async function main(){
 const c=createCanvas(20,20)
 assert.throws(()=>extrude(c,[[1,4,10,10]],2),/bounds/)
 assert.throws(()=>extrude(c,[[2,4,6,10],[11,4,5,10]],2),/gutters/)
 assert.equal(pages.length,11)
 const reports=[]
 for(const page of pages)reports.push(await check(page))
 const sum=(fn)=>reports.reduce((s,r,i)=>s+fn(r,i),0)
 const summary={pages:pages.length,sprites:sum(r=>r.sprites),changed:sum((r,i)=>pages[i].baseline?r.sprites:0),
  edges:sum(r=>r.edges),before:sum(r=>r.oldExposed),after:sum(r=>r.exposed),
  samples:sum(r=>r.scales.reduce((n,k)=>n+k.tested,0)),errors:sum(r=>r.scales.reduce((n,k)=>n+k.errors,0)),
  beforeSamples:sum((r,i)=>pages[i].baseline?r.scales.reduce((n,k)=>n+k.tested,0):0),
  beforeErrors:sum(r=>r.scales.reduce((n,k)=>n+k.previousErrors,0))}
 assert.equal(summary.sprites,236)
 assert.equal(summary.changed,70)
 const data={summary,reports}
 fs.writeFileSync(local('checks.json'),JSON.stringify(data,null,2)+'\n')
 console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
