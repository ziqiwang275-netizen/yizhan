'use strict'
// This probe loads artwork and renderer scripts only. No game or timer is started.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const Zip=require('jszip')
const {PNG}=require('pngjs')
const {write,region,load,frame}=require('./build.cjs')
const {k,shelf}=require('../../../../B03/v0.0.1/source/common.cjs')
const fx=require('../parcel.js')
const read=rel=>fs.readFileSync(path.resolve(__dirname,'..',rel))
const dims=require('../../special/source/layouts.json').scan.map(o=>{
 assert.equal(o.level,14)
 assert.deepEqual(o.rack.labels,['东区','西区','南区','北区'])
 return [o.W,o.H,o.lanes[0].boxW,o.layout.boxW]
})
assert.equal(dims.length,4)
const radians=[0,-.18,.155]
function exact(a,b,description){
 assert.equal(Buffer.compare(a,b),0,description)
}
function sample(g,im,params,renderer=fx.draw){
 g.clearRect(0,0,g.canvas.width,g.canvas.height)
 renderer(g,im,params)
 return Buffer.from(g.getImageData(0,0,g.canvas.width,g.canvas.height).data.buffer)
}
function reference(g,im,{x,y,w,h=w*.891,zone,angle=0}){
 g.save();g.translate(x,y);g.rotate(angle)
 g.drawImage(im['scanZone'+zone],-w/2,-h/2,w,h);g.restore()
}
async function check(){
 const im=await load()
 const web={}
 vm.runInNewContext(read('parcel.js').toString(),web)
 assert.deepEqual({...web.ScanFX.files},fx.files)
 const results={windows:dims.map(([w,h,belt,rack])=>({window:[w,h],belt,rack})),radians,parts:{},hiddenComparisons:0,faceChecks:0,autoChecks:0,lowChecks:0}
 for(const [name,rel]of Object.entries(fx.files)){
   assert(name.startsWith('scan'))
   const bytes=read(rel)
   const {width,height,data}=PNG.sync.read(bytes)
   assert(width<=360&&height<=321)
   const alpha=data.filter((_,n)=>n%4===3)
   assert(alpha.includes(0)&&alpha.some(a=>a>224),rel)
   results.parts[name]={path:rel,width,height,bytes:bytes.length,decoded:width*height*4}
 }
 await k.load();await shelf.load()
 for(let z=0;z<4;z++){
   exact(read(fx.files['scanZone'+z]),region(z).toBuffer('image/png'),'B03 source mismatch zone '+z)
 }
 for(const [id,opts]of [['covered',{}],['scanning',{ms:300}],['lift',{ms:510}],['still',{ms:200,reduced:true}]]){
   exact(read('png/'+id+'.png'),frame(im,opts).toBuffer('image/png'),id+' export')
 }
 const archive=await Zip.loadAsync(read('source/sticker.ora'),{checkCRC32:true})
 const layers=[...(await archive.file('stack.xml').async('string')).matchAll(/<layer name="[^"]+" src="([^"]+)" x="(\d+)" y="(\d+)" visibility="([^"]+)"/g)]
 assert.equal(layers.length,6)
 const flat=createCanvas(360,321),brush=flat.getContext('2d')
 brush.imageSmoothingQuality='high'
 for(const [,src,x,y,visibility]of layers.reverse()){
   if(visibility==='visible')brush.drawImage(await loadImage(await archive.file(src).async('nodebuffer')),+x,+y)
 }
 exact(flat.toBuffer('image/png'),await archive.file('mergedimage.png').async('nodebuffer'),'OpenRaster visible layers')
 exact(flat.toBuffer('image/png'),read('png/covered.png'),'OpenRaster export')
 results.ora={layers:layers.length,hidden:layers.filter(a=>a[4]==='hidden').length,mergedMatches:true}
 const guard=new Proxy(im,{get(target,key){
   assert(!key.startsWith('scanZone'),'destination texture accessed before reveal')
   return target[key]
 }})
 const autoOnly=new Proxy(im,{get(target,key){
   assert(key.startsWith('scanZone'),'automatic scan read non-destination texture')
   return target[key]
 }})
 // Four independent mobile sizes and motions. Every integer ms plus the
 // immediate left limit is compared in full RGBA across all four regions.
 for(const [W,H,w]of dims){
   const g=createCanvas(74,74).getContext('2d')
   const key=W+'x'+H
   const states=[]
   for(const reduced of [false,true]){
     const stationary={x:37,y:37,ms:0,w,zone:0,reduced}
     const fixed=sample(g,guard,stationary)
     for(let ms=-1;ms<600.5;ms++){
       const age=ms===600?599.999:ms
       const opts={x:37+Math.sin(age*.015)*4,y:37+Math.cos(age*.02)*4,
        angle:.15*Math.sin(age*.012),w,ms:age,reduced}
       const initial=sample(g,guard,{...opts,zone:0})
       for(let zone=1;zone<4;zone++){
         const other=sample(g,guard,{...opts,zone},zone===3?web.ScanFX.draw:fx.draw)
         exact(initial,other,[key,age,zone,reduced]+' hidden RGBA')
         results.hiddenComparisons++
       }
       if(reduced&&ms>=0){
         exact(fixed,sample(g,guard,{...stationary,ms:age,zone:2}),key+' drift in low motion')
         results.lowChecks++
       }
     }
     for(const ms of [-1,0,220,410,490,560,599])states.push(sample(g,guard,{...stationary,ms}))
     if(!reduced){
       for(let i=0;i<states.length-1;i++)assert.notEqual(Buffer.compare(states[i],states[i+1]),0,'missing scan/peel motion')
     }
   }
 }
 // The first frame after release has the entire B03 label. The roll
 // is restricted to the tape. Check every ms of the remaining lift.
 const raw=createCanvas(360,321).getContext('2d')
 for(let zone=0;zone<4;zone++){
   const pose={x:180,y:160.5,w:360,h:321,zone}
   const ordinary=sample(raw,im,pose,reference)
   for(let ms=600;ms<=752;ms++){
     const live=sample(raw,im,{...pose,ms})
     exact(live.subarray(103*360*4),ordinary.subarray(103*360*4),zone+' label occluded at '+ms)
     if(ms===600)assert.notEqual(Buffer.compare(live,ordinary),0,'roll missing at reveal')
     if(ms===752)exact(live,ordinary,'roll not cleared')
     results.faceChecks++
   }
 }
 const g=createCanvas(90,90).getContext('2d')
 for(const [, ,belt,rack] of dims)for(const w of [belt,rack])for(const angle of radians)for(let zone=0;zone<4;zone++){
   const pose={x:45,y:45,w,angle,zone}
   const referencePixels=sample(g,im,pose,reference)
   for(const ms of [-1,0,140,599.999,600,652,751,752,1400]){
     const opts={...pose,ms}
     for(const reduced of [false,true]){
       exact(sample(g,autoOnly,{...opts,reduced,auto:true}),referencePixels,'automatic scan leaked a frame')
       results.autoChecks++
     }
     if(ms>=600){
       exact(sample(g,autoOnly,{...opts,reduced:true}),referencePixels,'low reveal mismatch')
       results.lowChecks++
       const live=sample(g,im,opts)
       for(let y=0;y<90;y++)for(let x=0;x<90;x++){
         const dx=x+.5-pose.x,dy=y+.5-pose.y
         const v=(-Math.sin(angle)*dx+Math.cos(angle)*dy)/(w*.891)
         if(v<107/321-.5)continue
         const i=(y*90+x)*4
         for(let k=0;k<4;k++)assert.equal(live[i+k],referencePixels[i+k],'rotated label occluded')
       }
       results.faceChecks++
     }
     const m=g.getTransform()
     assert(m.a===1&&m.b===0&&m.c===0&&m.d===1&&m.e===0&&m.f===0,'transform escaped')
   }
 }
 results.local=Object.values(results.parts).filter(p=>!p.path.startsWith('..')).reduce(
   (a,p)=>({count:a.count+1,bytes:a.bytes+p.bytes,decoded:a.decoded+p.decoded}),{count:0,bytes:0,decoded:0})
 write('checks.json',JSON.stringify(results,null,2)+'\n')
 console.log({...results,parts:Object.keys(results.parts).length})
}
module.exports={dims}
if(require.main===module)check().catch(e=>{console.error(e);process.exitCode=1})
