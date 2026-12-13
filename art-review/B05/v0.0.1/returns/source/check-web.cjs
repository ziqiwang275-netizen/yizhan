'use strict'
// Offline proof only. Mirror the lossless WebP art packing used for station review.
const sharp=require('sharp'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {fx,write}=require('./build.cjs')
const layouts=require('../../stations/source/layouts.json').returns
async function main(){
 const files={}
 for(const [key,relative]of Object.entries(fx.files)){
   const bytes=await sharp(path.resolve(__dirname,'..',relative)).resize({width:420,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
   files[key]='data:image/webp;base64,'+bytes.toString('base64')
 }
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
   const p=await b.newPage({offline:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')})
   await p.addScriptTag({path:path.resolve(__dirname,'../device.js')})
   const results=await p.evaluate(async({files,layouts})=>{
     const im={}
     await Promise.all(Object.entries(files).map(async([id,src])=>{
       const pic=new Image()
       pic.src=src;await pic.decode();im[id]=pic
     }))
     const out=[]
     for(const o of layouts){
       const c=document.createElement('canvas')
       const [x,y,w,h]=o.bin,r=[x-Math.floor(x)+5,y-Math.floor(y)+5,w,h]
       c.width=Math.ceil(w)+12;c.height=Math.ceil(h)+12
       const W=c.width,H=c.height,g=c.getContext('2d',{willReadFrequently:true})
       let samples=0
       function paint(settings){
         g.clearRect(0,0,W,H)
         ReturnFX.draw(g,im,{rect:r,count:12,...settings})
         const bytes=new Uint32Array(g.getImageData(0,0,W,H).data.buffer)
         for(let i=0;i<bytes.length;i++){
           const px=i%W,py=Math.floor(i/W)
           if(px<5||py<5||px>=Math.ceil(r[0]+w)||py>=Math.ceil(r[1]+h)){
             if(bytes[i])throw Error(o.id+' out of bounds')
           }
         }
         samples++
         return bytes
       }
       const same=(a,b)=>a.every((v,i)=>v===b[i])
       const idle=paint({}),accepted=paint({ms:0,reduced:true}),rejected=paint({error:'wrong',reduced:true})
       if(same(idle,accepted)||same(accepted,rejected)||same(idle,rejected)||same(idle,paint({hover:true})))throw Error('state alias')
       for(let ms=0;ms<=420;ms+=10){
         const yes=paint({ms}),no=paint({ms,error:'wrong'})
         if(ms===420&&!same(yes,idle))throw Error('incomplete return')
         if(ms>=185&&!same(no,rejected))throw Error('unexpected rejection afterglow')
         if(!same(paint({ms,reduced:true}),ms<420?accepted:idle))throw Error('low success drift')
         if(!same(paint({ms,error:'wrong',reduced:true}),rejected))throw Error('low rejection drift')
       }
       out.push({id:o.id,samples})
     }
     return out
   },{files,layouts})
   assert.deepEqual(errors,[])
   write('web-checks.json',JSON.stringify({results,errors},null,2)+'\n')
   console.log(results)
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
