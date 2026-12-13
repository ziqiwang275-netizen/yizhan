'use strict'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const Zip=require('jszip'),{PNG}=require('pngjs')
const {loadImage}=require('@napi-rs/canvas')
const {fx,images,art,write}=require('./build.cjs')
const {screens,limits}=require('./proof.cjs')
const root=path.resolve(__dirname,'..')
const read=n=>fs.readFileSync(path.join(root,n))
const report={spec:'v0.0.1',ids:['SPEC-17','SPEC-18'],unit:'logical px, local samples',files:[],assembly:[],surfaces:[],mobileBytes:0,mobileRGBA:0}
function bounds({data,width:w,height:h},threshold){
 let l=w,r=-1,t=h,b=-1
 for(let i=0;i<w*h;i++)if(data[4*i+3]>=threshold){
   const x=i%w,y=i/w|0
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 assert(r>=l)
 return [l,t,w-1-r,h-1-b]
}
function info(file){
 const bytes=read(file),img=PNG.sync.read(bytes)
 const m=bounds(img,1)
 assert(Math.min(...m)>0,file+' edge')
 if(file.startsWith('mobile/')){
   report.mobileBytes+=bytes.length
   report.mobileRGBA+=img.width*img.height*4
 }
 report.files.push({file,px:[img.width,img.height],transparentLTRB:m,bytes:bytes.length})
 return img
}
function connected(d,w){
 const mask=new Set()
 for(let i=0;i<d.length/4;i++)if(d[4*i+3]>=64)mask.add(i)
 const todo=[mask.values().next().value]
 while(todo.length){
   const i=todo.pop()
   if(mask.delete(i))todo.push(i-1,i+1,i-w,i+w)
 }
 assert.equal(mask.size,0,'disconnected')
}
async function layers(id,ref,n){
 const zip=await Zip.loadAsync(read('source/'+id+'.ora'))
 const paths=[...(await zip.file('stack.xml').async('string')).matchAll(/src="(.+?)"/g)].map(m=>m[1]).reverse()
 assert.equal(paths.length,n)
 const stack=await Promise.all(paths.map(async name=>loadImage(await zip.file(name).async('nodebuffer'))))
 const merged=await loadImage(await zip.file('mergedimage.png').async('nodebuffer'))
 const flat=await loadImage(read('png/'+ref+'.png'))
 const compose=parts=>art(g=>{g.imageSmoothingEnabled=false;parts.forEach(p=>g.drawImage(p,0,0))},flat.width,flat.height).data()
 const check=Buffer.from(compose(stack))
 assert(check.equals(compose([merged])),'layer recomposition')
 assert(check.equals(compose([flat])),'PNG export')
 report.assembly.push({id,layers:n,identical:true})
}
async function main(){
 const sandbox={}
 vm.runInNewContext(read('art.js').toString(),sandbox)
 assert.equal(JSON.stringify(sandbox.CrewFX.files),JSON.stringify(fx.files))
 for(const [name,file]of Object.entries(fx.files)){
   assert(name.startsWith('crew'))
   const plate=info(file.replace('mobile/','parts/')),small=info(file)
   assert.equal(plate.width,small.width*2)
   assert.equal(plate.height,small.height*2)
 }
 for(const n of ['idle','hold','tag'])info('png/'+n+'.png')
 await layers('drone','idle',6)
 await layers('tag','tag',2)
 const im=await images(),blank=art(()=>{},1,1)
 const hull={...im,crewLeft:blank,crewRight:blank}
 const sample=(w,mode,opt={},imgs=im,api=fx,scale=1)=>{
   const c=art(g=>{
     g.scale(scale,scale)
     const before=g.getTransform()
     api[mode](g,imgs,{x:48,y:48,w,...opt})
     const after=g.getTransform()
     for(const key of ['a','b','c','d','e','f'])assert.equal(before[key],after[key])
   },96*scale,96*scale)
   return {data:Buffer.from(c.data()),width:c.width,height:c.height}
 }
 for(const o of [...screens,...limits]){
   const d=(ms,grip=1,reduced=false)=>sample(o.drone,'drone',{ms,grip,reduced}).data
   const t=(ms,reduced=false)=>sample(o.tag,'tag',{ms,reduced}).data
   assert(d(0).equals(d(137,1,true)))
   assert(d(0,0).equals(d(550,0,true)))
   assert(!d(0,1).equals(d(81,1)))
   assert(!d(0,0).equals(d(0,1)))
   assert(!t(-1).equals(t(35)))
   for(const ms of [0,260,300,5000])assert(t(-1).equals(t(ms)))
   for(const ms of [0,20,80,135,259])assert(t(-1).equals(t(ms,true)))
   for(const [key,ms]of [['drone',83],['tag',47]]){
     const frame=sample(o[key],key,{ms},im,sandbox.CrewFX)
     assert(frame.data.equals(sample(o[key],key,{ms}).data))
   }
   const at=2,span=at*96,mid=at*48,W=o.drone*at
   let low=0,minGap=Infinity
   for(let i=0;i<=10;i++){
     const opt={grip:i/10,ms:i*43}
     const bot=sample(o.drone,'drone',opt,im,fx,at)
     connected(bot.data,span)
     const [l,u,r,b]=bounds(bot,16)
     const [,top,,base]=bounds(sample(o.drone,'drone',opt,hull,fx,at),16)
     assert(Math.min(l,r)>=mid-.5*W-1)
     assert(Math.min(top,base,u)>=mid-.26*W-1)
     const bottom=mid-b
     assert(bottom<=W*.395+1)
     low=Math.max(low,bottom/at)
     // The first 20% of this B03 box is free of all label content.
     minGap=Math.min(minGap,.33*o.drone+o.box*.891*.20-bottom/at)
     if(i===10)for(const side of [-1,1]){
       const x=Math.round(mid+side*W*.21),y=Math.round(mid+W*.33)
       assert(bot.data[(y*span+x)*4+3]>128,'lost contact')
     }
     const margins=bounds(sample(o.tag,'tag',{ms:i*26},im,fx,at),16)
     assert(Math.min(...margins)>=mid-o.tag*at/2-1)
   }
   assert(minGap>0)
   report.surfaces.push({...o,gripSamples:11,dpr:2,bottomPx:low,minLabelGapPx:Number(minGap.toFixed(2)),capsAndSockets:true,stillAt260:true,reducedStatic:true})
 }
 report.video=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height,r_frame_rate,nb_frames,duration,codec_name','-of','json',path.join(root,'crew.mp4')],{windowsHide:true})).streams[0]
 assert.equal(report.video.nb_frames,'360')
 assert.equal(report.video.r_frame_rate,'60/1')
 write('source/checks.json',JSON.stringify(report,null,2)+'\n')
 console.log({mobileBytes:report.mobileBytes,RGBA:report.mobileRGBA,surfaces:report.surfaces.length,video:report.video})
}
main().catch(e=>{console.error(e);process.exitCode=1})
