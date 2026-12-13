'use strict'
// Only the standalone parcel renderer is injected into an offline blank page.
const {chromium}=require('playwright'),sharp=require('sharp'),path=require('node:path')
const assert=require('node:assert/strict')
const {dims}=require('./check.cjs')
const {write}=require('./build.cjs')
const fx=require('../parcel.js')
async function main(){
 const sources={}
 for(const [name,rel]of Object.entries(fx.files)){
   const bytes=await sharp(path.resolve(__dirname,'..',rel)).resize({width:420,withoutEnlargement:true}).webp({lossless:true}).toBuffer()
   sources[name]='data:image/webp;base64,'+bytes.toString('base64')
 }
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
   const page=await browser.newPage({offline:true})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')})
   await page.addScriptTag({path:path.resolve(__dirname,'../parcel.js')})
   const result=await page.evaluate(async({sources,dims})=>{
     const im={}
     await Promise.all(Object.entries(sources).map(async([k,url])=>{
       const img=new Image()
       img.src=url
       await img.decode()
       im[k]=img
     }))
     const c=document.createElement('canvas')
     c.width=c.height=86
     const g=c.getContext('2d',{willReadFrequently:true})
     const sample=(pose,ordinary=false)=>{
       g.clearRect(0,0,86,86)
       if(ordinary){
         const {x,y,w,zone}=pose
         g.save();g.translate(x,y)
         g.drawImage(im['scanZone'+zone],-w/2,-w*.4455,w,w*.891)
         g.restore()
       }else ScanFX.draw(g,im,pose)
       return new Uint32Array(g.getImageData(0,0,86,86).data.buffer)
     }
     const equal=(a,b,label,start=0)=>{
       for(let i=start;i<a.length;i++)if(a[i]!==b[i])throw Error(label+' at '+[i%86,Math.floor(i/86)])
     }
     const results=[]
     for(const [W,H,w,rack]of dims){
       const count={id:W+'x'+H,hidden:0,visible:0,auto:0}
       for(const reduced of [false,true]){
         for(let j=-1;j<=600;j++){
           const ms=j===600?599.999:j
           const pose={x:43+Math.cos(ms*.01)*3,y:43,w,angle:Math.sin(ms*.013)*.15,reduced,ms}
           const ref=sample({...pose,zone:0})
           for(let zone=1;zone<4;zone++){
             equal(sample({...pose,zone}),ref,'hidden '+zone+'/'+ms)
             count.hidden++
           }
         }
         for(const width of [w,rack])for(let zone=0;zone<4;zone++){
           const pose={x:43,y:43,w:width,zone,reduced}
           const ref=sample(pose,true)
           for(const ms of [-1,0,250,550,599.999,600,644,752]){
             equal(sample({...pose,ms,auto:true}),ref,'automatic '+ms);count.auto++
             if(ms<600)continue
             const start=reduced||ms>=752?0:86*Math.ceil(43+(107/321-.5)*width*.891)
             equal(sample({...pose,ms}),ref,'visible '+ms,start);count.visible++
           }
         }
       }
       results.push(count)
     }
     return results
   },{sources,dims})
   assert.deepEqual(errors,[])
   write('web-checks.json',JSON.stringify({format:'lossless WebP',results:result,errors},null,2)+'\n')
   console.log(result)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
