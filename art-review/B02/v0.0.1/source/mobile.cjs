// WebP size trial. Re-open the exported assets for a fresh full composition.
'use strict'
const {loadImage}=require('@napi-rs/canvas')
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp')
const assert=require('node:assert/strict')
const {base,load,config,windows,save,json,out,rig,dog,sheet,create}=require('./home.cjs')
const {im,scaled}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const inv=require('./inventory.json')
const assets=[]
const streetWidths=require('./windows.json').map(({width,panel})=>Math.max(width,panel.table+22*width/360))
const size={
 cash:[27,34.7],heart:[27,34.7],star:[27,34.7],
 clock:[47.36,65.39],flame:[47.36,65.39],cup:[47.36,65.39],
 book:[42.9,62.82],task:[42.9,62.82],calendar:[42.9,62.82],upgrade:[42.9,62.82],
 tape:[60,71.67],flowers:[60,71.67],
 street:[Math.min(...streetWidths),Math.ceil(100*Math.max(...streetWidths))/100],sign:[239.4,316.91],canopy:[340.2,406.35],stockroom:[268.92,321.21],
 leaves:[112,133.78],vine:[67,80.03],van_far:[60,81.22]
}
function margins(data,w,h){
 let l=w,r=0,t=h,b=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[4*(w*y+x)+3]>=8){
 l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b)
 }
 assert(r>l&&b>t)
 return [l,t,w-1-r,h-1-b]
}
async function emit(group,name,src,options){
 const srcFile=path.join(base,src),meta=await sharp(srcFile).metadata()
 const job=sharp(srcFile),dest='mobile/'+group+'/'+name+'.webp'
 const actor=group==='actor'
 const limit=group==='tokens'?(name==='book'?264:['cash','heart','star'].includes(name)?112:240):({leaves:416,vine:336,sign:1000,stockroom:980})[name]
 if(limit)job.resize({width:limit,height:limit,fit:'inside',withoutEnlargement:true})
 const encoded=await job.webp(options).toBuffer()
 out(dest,encoded)
 const part=await loadImage(path.join(base,dest))
 const {width:w,height:h}=part
 const raw=await sharp(encoded).ensureAlpha().raw().toBuffer()
 assert(w<=meta.width&&h<=meta.height&&raw.length===w*h*4)
 const entry=inv.files.find(a=>a.src===src)
 assert(entry,src)
 const pad=margins(raw,w,h)
 if(actor){
 assert.equal(w,meta.width)
 assert.equal(h,meta.height)
 dog[name]=part
 }else im[name]=part
 assets.push({src:dest,from:src,width:w,height:h,bytes:encoded.length,rgba8:w*h*4,alphaMarginLTRB:pad,
 layout:actor?'actor/idle.js':group==='tokens'?'icon fit box, short and wide':name==='van_far'?'square fit box':'width',
 logicalPx:actor?[180.28,300.26]:size[name],options})
}
async function main(){
 await load()
 const quality=q=>({quality:q,alphaQuality:100,smartSubsample:true,effort:5})
 for(const src of inv.exampleScene){
 const n=path.parse(src).name
 if(n==='street'){
 const data=fs.readFileSync(path.join(base,src))
 out('mobile/'+src,data)
 im.street=await loadImage(data)
 const {width,height}=im.street
 assets.push({src:'mobile/'+src,from:src,width,height,bytes:data.length,rgba8:width*height*4,alphaMarginLTRB:[0,0,0,0],layout:'width',logicalPx:size.street,options:'WebP 96 as exported'})
 }else await emit('scene',n,src,quality(n==='sign'?96:92))
 }
 for(const x of inv.files.filter(f=>f.src.startsWith('tokens/')))await emit('tokens',path.parse(x.src).name,x.src,quality(95))
 for(const [key,src] of Object.entries(rig.files))await emit('actor',key,'actor/'+src,{lossless:true,effort:5})
 const bytes=assets.reduce((n,a)=>n+a.bytes,0),rgba8=assets.reduce((n,a)=>n+a.rgba8,0)
 assert.equal(assets.length,inv.sizes.example.files)
 const proofs=[],diffs=[]
 for(const spec of windows){
 const w=config(spec)
 const {draw}=create(w,true)
 const c=scaled(draw(),w.width,w.height)
 save('mobile/screens/'+w.id,c)
 const orig=path.join(base,'screens/'+w.id+'.png')
 if(proofs.length<4)proofs.push(await loadImage(orig),c)
 const p=await sharp(orig).removeAlpha().raw().toBuffer()
 const q=await sharp(c.toBuffer('image/png')).removeAlpha().raw().toBuffer()
 assert.equal(p.length,q.length)
 let d=0
 for(let i=0;i<p.length;i++)d+=(p[i]-q[i])**2
 diffs.push({id:w.id,rgbRMSE:+Math.sqrt(d/p.length).toFixed(3)})
 }
 save('mobile/proof',sheet(proofs,['短屏 · 原稿','短屏 · WebP','基准屏 · 原稿','基准屏 · WebP'],'手机压缩试样'))
 const stats={files:assets.length,bytes,rgba8,original:inv.sizes.example,diffs}
 json('mobile/inventory',{...stats,notes:'B02 only. No B01, UI, atlas padding, package overhead, preview files or runtime costs. Logical size is a layout constraint. Actor values refer to the whole character.',assets})
 console.log(stats)
}
main().catch(e=>{console.error(e);process.exitCode=1})
