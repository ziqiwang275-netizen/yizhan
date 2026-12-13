'use strict'
const {fx,root,save,load,paint}=require('./build.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {loadImage}=require('@napi-rs/canvas'),vm=require('node:vm')
const browser={}
vm.runInNewContext(fs.readFileSync(path.join(root,'parcel.js'),'utf8'),browser)
assert.deepEqual(Object.keys(browser.FragileFX),['files','draw'])
assert.equal(JSON.stringify(browser.FragileFX.files),JSON.stringify(fx.files))
const dims=[73,64,53,40,35.67],zones=[0,1,2]
const progress=[0,.12,.24,.37,.5,.62,.75,.87,.99,1]
const metrics={zones,widths:dims,progress,testedFrames:0,maxStars:0,minVisibleInk:Infinity,minFilmGain:1,files:[]}
const read=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
async function inspect(filename,w,h){
 const src=path.join(root,filename),img=await loadImage(src)
 assert.equal(img.width,w);assert.equal(img.height,h)
 const data=read(paint(w,h,g=>g.drawImage(img,0,0)))
 let clear=0,ink=0
 for(let i=3;i<data.length;i+=4){clear+=data[i]===0;ink+=data[i]>230}
 assert(clear>200&&ink>200,filename)
 metrics.files.push({filename,w,h,bytes:fs.statSync(src).size,rgba8:w*h*4})
 return data
}
function full(im,zone,state){
 return read(paint(360,321,g=>fx.draw(g,im,{x:180,y:160.5,w:360,h:321,zone,...state})))
}
// For every transformed test compare visible lettering with the original
// printed carton observed at the very same scale, angle and compression.
function sample(im,zone,w,angle,state){
 const reference=paint(128,128,()=>{}),ref=reference.getContext('2d')
 let count=0,stars,dy
 const c=paint(128,128,g=>{
   ref.imageSmoothingQuality=g.imageSmoothingQuality='high'
   const draw=g.drawImage.bind(g)
   g.drawImage=(img,...p)=>{
     if(img===im['fragZone'+zone]){
       const {a,b,c,d,e,f}=g.getTransform()
       ref.setTransform(a,b,c,d,e,f);ref.drawImage(img,...p)
       dy=Math.hypot(c,d)
     }
     draw(img,...p);count++
   }
   stars=browser.FragileFX.draw(g,im,{zone,w,angle,x:64,y:64,...state})
   assert.equal(g.getTransform().a,1);assert.equal(g.getTransform().e,0)
   assert.equal(g.globalAlpha,1)
 })
 assert(stars>=0&&stars<=2)
 if(!state.done||state.reduced||state.age>=180)assert.equal(stars,0)
 if(state.done&&state.age===72&&!state.reduced)assert.equal(stars,2)
 if(state.done&&state.age===47&&!state.reduced)assert(dy<.95*w*.891/321)
 else if(state.reduced||!state.done||state.age>=94)assert(Math.abs(dy-w*.891/321)<1e-6)
 if(state.done&&state.age>=180)assert.equal(count,4)
 let dark=0,sky=0
 const a=read(reference),b=read(c)
 for(let i=0;i<a.length;i+=4){
   if(a[i+3]>250&&a[i]<88&&a[i+1]<85&&a[i+2]<83){
     dark++
     assert(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2],
       'obscured glyph '+JSON.stringify({zone,w,angle,state,i}))
   }
   if(b[i+3]>140&&b[i+2]>b[i]+40&&b[i+2]>170)sky++
 }
 assert(dark>26,'ink '+dark)
 metrics.minVisibleInk=Math.min(metrics.minVisibleInk,dark)
 metrics.maxStars=Math.max(metrics.maxStars,stars)
 metrics.testedFrames++
 return sky
}
async function main(){
 const im=await load()
 for(const [k,file] of Object.entries(fx.files)){
   assert(k.startsWith('frag'))
   if(!k.startsWith('fragZone'))await inspect(file,im[k].width,im[k].height)
 }
 const runtime=metrics.files
 metrics.addedBytes=runtime.reduce((s,item)=>s+item.bytes,0)
 metrics.addedRGBA8=runtime.reduce((s,item)=>s+item.rgba8,0)
 await inspect('parts/sleeve.png',360,321)
 for(const zone of zones){
   const bare=await inspect('png/bare_'+zone+'.png',360,321)
   const ready=await inspect('png/wrapped_'+zone+'.png',360,321)
   assert.deepEqual(full(im,zone,{progress:-.1}),bare)
   assert.deepEqual(full(im,zone,{progress:1.2}),ready)
   assert.deepEqual(full(im,zone,{progress:.375,done:true,age:188}),ready)
   assert.deepEqual(full(im,zone,{done:true,reduced:true,age:47}),ready)
   const flash=full(im,zone,{done:true,age:72})
   const star=(x,y)=>flash[(360*y+x)*4]>240&&flash[(360*y+x)*4+1]>220
   // Four lobes and both luminous centers. In particular, no rotated slash.
   for(const [x,y] of [[81,77],[68,77],[94,77],[81,61],[81,90],[209,49]])assert(star(x,y),'star '+[x,y])
   for(const w of dims)for(const angle of [0,-.13,.18]){
     for(const reduced of [false,true]){
       let first,last
       for(const p of progress){
         const sky=sample(im,zone,w,angle,{progress:p,reduced})
         if(!p)first=sky
         if(p===1)last=sky
       }
       const gain=(last-first)/(w*w*.891)
       assert(gain>.19,'blue coverage '+gain)
       metrics.minFilmGain=Math.min(metrics.minFilmGain,gain)
       for(const age of [0,47,72,94,180,960])sample(im,zone,w,angle,{done:true,age,reduced})
     }
   }
 }
 metrics.minFilmGain=Number(metrics.minFilmGain.toFixed(4))
 save('checks.json',JSON.stringify(metrics,null,2)+'\n')
 const {files,...summary}=metrics
 console.log(summary)
}
main().catch(e=>{console.error(e.message.slice(0,400),e.stack.split('\n').slice(-4));process.exitCode=1})
