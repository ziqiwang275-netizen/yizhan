'use strict'
const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas')
const path=require('node:path'),fs=require('node:fs')
const fx=require('../parcel.js')
const root=path.resolve(__dirname,'..')
const {min,max,hypot,exp}=Math
const save=(n,b)=>{
 const file=path.resolve(root,n)
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,b)
}
function paint(w,h,fn){
 const c=createCanvas(w,h),g=c.getContext('2d')
 fn(g,c);return c
}
const png=(n,c)=>save(n+'.png',c.toBuffer('image/png'))
const cap=x=>max(0,min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
function grad(g,y,h,...colors){
 const v=g.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c))
 return v
}
function rounded(g,x,y,w,h,r,fill){
 g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
}
function disk(g,x,y,r,fill){
 g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
function cast(g,blur,dy,paint,tint='#32170988'){
 g.save();g.shadowBlur=blur;g.shadowOffsetY=dy;g.shadowColor=tint;paint();g.restore()
}
// Compute a bevel from the signed distance to each silhouette. Light is fixed
// at the upper left, independently on both halves of a symmetric component.
function clay(w,h,mask,base,dark,edge,grain=7){
 const c=paint(w,h,g=>{g.fillStyle='#ffffff';mask(g)}),g=c.getContext('2d')
 const buf=g.getImageData(0,0,w,h),data=buf.data,dist=new Float32Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x
   dist[i]=!data[i*4+3]?0:min(x+1,y+1,w-x,h-y)
 }
 for(const a of [1,-1])for(let j=1;j<h;j++)for(let k=1;k<w-1;k++){
   const x=a===1?k:w-k-1,y=a===1?j:h-j-1
   const i=y*w+x,v=i-w*a
   dist[i]=min(dist[i],dist[i-a]+1,dist[v]+1,dist[v+1]+1.4142,dist[v-1]+1.4142)
 }
 const read=(x,y)=>x<0||y<0||x>=w||y>=h?0:dist[y*w+x]
 let seed=40003
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,d=dist[i]
   if(!d)continue
   const dx=read(x+3,y)-read(x-3,y),dy=read(x,y+3)-read(x,y-3)
   const f=cap(1-d/edge),sun=(dx*.43+dy*.90)/max(2,hypot(dx,dy))
   const hi=max(0,sun)*(.58*f+.21*exp(-(((d-edge*.25)/max(1,edge*.16))**2)))
   const weight=cap(-sun*f*.89+.11*f+.075*(x/w+y/h))
   const fleck=(rand()+rand()-1)*grain
   for(let k=0;k<3;k++)data[i*4+k]=mix(mix(base[k],dark[k],weight),255,hi)+fleck
 }
 g.putImageData(buf,0,0);return c
}
function corners(){
 const upper='M1 104 Q0 55 24 25 Q38 5 74 5 H99 Q112 5 112 22 L110 35 Q109 48 92 48 H67 Q40 48 38 77 L37 103 Q37 118 18 118 Q1 117 1 104Z'
 const lower='M1 248 Q1 230 19 230 Q37 230 37 247 V260 Q37 290 65 290 H86 Q102 290 102 304 Q102 320 86 320 H56 Q1 320 1 267Z'
 const part=clay(360,321,g=>{
   for(let i=0;i<2;i++){
     g.fill(new Path2D(upper));g.fill(new Path2D(lower))
     g.translate(360,0);g.scale(-1,1)
   }
 },[132,206,248],[28,93,147],13,12)
 return paint(360,321,g=>{
   cast(g,6,4,()=>g.drawImage(part,0,0),'#6738076e')
   g.save();g.globalCompositeOperation='source-atop'
   for(let i=0;i<2;i++){
     const seam=new Path2D('M10 51 Q36 44 61 44 H104')
     g.strokeStyle='#25618455';g.lineWidth=3;g.stroke(seam)
     g.translate(0,3);g.strokeStyle='#f0ffff6b';g.stroke(seam)
     g.translate(360,-3);g.scale(-1,1)
   }
   g.restore()
 })
}
function cup(){
 const mold=(w,h,r)=>(g)=>{g.beginPath();g.roundRect(w===119?3:0,w===119?1:0,w===119?113:w,w===119?104:h,r);g.fill()}
 const rim=clay(119,109,mold(119,109,31),[153,222,253],[29,100,151],9,8)
 const face=clay(98,89,mold(98,89,24),[20,99,143],[16,50,76],9,9)
 const glass=clay(119,109,g=>{
   g.fill(new Path2D('M36 16 H83 Q91 16 91 23 L88 44 Q86 58 68 63 L68 75 H79 Q87 75 87 83 Q87 91 79 91 H40 Q32 91 32 83 Q32 75 40 75 H51 V63 Q33 58 31 44 L28 23 Q28 16 36 16Z'))
 },[255,251,229],[252,188,113],5,4)
 return paint(119,109,g=>{
   cast(g,3,3,()=>g.drawImage(rim,0,0))
   g.drawImage(face,10,8)
   cast(g,4,3,()=>g.drawImage(glass,0,0),'#12242bbc')
 })
}
function sleeve(){
 return paint(360,321,g=>{
   const shape=new Path2D('M65 5 H133 Q139 0 145 0 H214 Q221 0 227 5 H295 Q345 5 356 63 Q360 70 360 108 V262 Q360 321 302 321 H58 Q0 321 0 265 V94 Q0 69 15 42 Q28 5 65 5Z')
   shape.roundRect(59,103,242,192,33)
   g.save();g.clip(shape,'evenodd')
   g.fillStyle=grad(g,5,316,'#98e3ffde','#82d6fbdc','#5ab6edc9','#4cb0edd7','#277ebeeb')
   g.fillRect(0,0,360,321)
   g.lineWidth=12;g.strokeStyle='#0c639557';g.stroke(shape)
   g.save();g.translate(0,4);g.lineWidth=6;g.strokeStyle='#e7ffff90';g.stroke(shape);g.restore()
   // A broad fold in the underlying sheet follows the parcel contour.
   const fold=new Path2D('M9 60 Q25 37 64 39 H312 Q336 39 351 62')
   g.strokeStyle='#2689ae66';g.lineWidth=3;g.stroke(fold)
   g.translate(0,3);g.strokeStyle='#dbffff6b';g.stroke(fold)
   g.restore()
 })
}
function bubble(){
 return paint(128,128,g=>{
   cast(g,6,5,()=>disk(g,64,59,56,grad(g,4,114,'#f2ffff','#82d8fc','#48a6d6','#9ee4ff')),'#0a3e8d77')
   const body=g.createRadialGradient(43,32,5,61,56,55)
   for(const [t,c] of [[0,'#ccfaff'],[.36,'#a8eaff'],[.77,'#78cbf4'],[1,'#369ddd']])body.addColorStop(t,c)
   disk(g,64,59,51,body)
   g.strokeStyle='#ffffffd4';g.lineWidth=10;g.lineCap='round'
   g.beginPath();g.arc(64,59,39,3.64,4.56);g.stroke()
   disk(g,29,59,5,'#f6fffee3')
   g.lineWidth=4;g.strokeStyle='#c1faffab'
   g.beginPath();g.arc(64,59,44,.84,1.69);g.stroke()
 })
}
async function load(){
 const im={}
 for(const [key,src] of Object.entries(fx.files))im[key]=await loadImage(path.resolve(root,src))
 return im
}
async function main(){
 for(const [name,build] of Object.entries({corners,cup,sleeve,bubble}))png('parts/'+name,build())
 const flat=await loadImage(path.join(root,'parts/sleeve.png'))
 const stud=await loadImage(path.join(root,'parts/bubble.png'))
 png('parts/sleeve_ready',paint(360,321,g=>{
   g.drawImage(flat,0,0)
   for(const [x,y,r] of fx.studs)g.drawImage(stud,x-r,y-r,r*2,r*2)
 }))
 const im=await load()
 for(let zone=0;zone<3;zone++)for(const done of [false,true]){
   png('png/'+(done?'wrapped_':'bare_')+zone,paint(360,321,g=>{
     fx.draw(g,im,{x:180,y:160.5,w:360,h:321,zone,done})
   }))
 }
}
module.exports={fx,load,root,paint,png,save,rounded,grad}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
