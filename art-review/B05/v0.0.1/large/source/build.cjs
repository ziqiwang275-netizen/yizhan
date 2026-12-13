'use strict'
const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path'),fx=require('../parcel.js')
const root=path.resolve(__dirname,'..')
const src=f=>path.resolve(root,f)
function save(f,bytes){
 const file=src(f)
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes)
}
const png=(name,c)=>save(name+'.png',c.toBuffer('image/png'))
const paint=(w,h,fn)=>{
 const c=createCanvas(w,h)
 fn(c.getContext('2d'))
 return c
}
const shape=(g,d,color)=>{g.fillStyle=color;g.fill(new Path2D(d))}
function round(g,x,y,w,h,r,fill){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
}
function grad(g,a,b,colors){
 const v=g.createLinearGradient(0,a,0,b)
 colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c))
 return v
}
function shadow(g,color,blur,dy,fn){
 g.save();g.shadowColor=color;g.shadowBlur=blur;g.shadowOffsetY=dy;fn();g.restore()
}
function twin(g,fn){
 g.save();fn();g.translate(360,0);g.scale(-1,1);fn();g.restore()
}
// As on the fragile box, build the mould once and light both sides from the
// upper left, not as mirrored highlights. Use a seeded matte texture.
function bevel(w,h,mask,r,grain){
 const layer=paint(w,h,mask),g=layer.getContext('2d')
 const buf=g.getImageData(0,0,w,h),a=buf.data,D=new Float32Array(w*h)
 const {min,max,hypot,exp}=Math
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x
   if(a[4*k+3])D[k]=min(x+1,y+1,w-x,h-y)
 }
 for(const s of [1,-1])for(let i=1;i<h;i++)for(let j=1;j<w-1;j++){
   const k=(s===1?i:h-i-1)*w+(s===1?j:w-j-1),k0=k-s*w
   D[k]=min(D[k],D[k-s]+1,D[k0]+1,D[k0-1]+1.414,D[k0+1]+1.414)
 }
 const read=(x,y)=>x<0||y<0||x>=w||y>=h?0:D[y*w+x]
 let seed=50841
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,d=D[i]
   if(!d)continue
   const dx=read(x+3,y)-read(x-3,y),dy=read(x,y+3)-read(x,y-3)
   const light=(.48*dx+.88*dy)/max(hypot(dx,dy),1)
   const t=max(0,1-d/r),dark=min(1,max(0,-light)*.56*t+.12*t)
   const gloss=max(0,light)*(.44*t+.125*exp(-(((d-r*.42)/(.24*r))**2)))
   const grit=(rand()+rand()-1)*grain
   for(let k=4*i;k<4*i+3;k++)a[k]=a[k]*(1-dark)+(255-a[k])*gloss+grit
 }
 g.putImageData(buf,0,0)
 return layer
}
function corners(){
 const top='M0 115V87 Q1 65 17 32 Q32 4 66 4H100 Q120 4 119 21L117 64Q116 81 100 81H74 Q58 81 57 99L56 116Q55 132 31 132H17Q0 131 0 115Z'
 const foot='M0 250Q0 233 18 233H36Q54 233 54 250V258Q54 271 72 271H104Q120 271 120 287V306Q120 321 104 321H56Q0 321 0 270Z'
 return bevel(360,321,g=>twin(g,()=>{
   shape(g,top,grad(g,4,132,['#ffdda5','#ffcf8a','#e08d47','#d77a38']))
   shape(g,foot,grad(g,233,321,['#eba75c','#ffcf81','#ce7432']))
   g.save();g.clip(new Path2D(top))
   shape(g,'M0 69Q15 48 60 48H125V58H66Q20 58 0 74Z','#b66930')
   shape(g,'M0 71Q20 55 57 55H120V61H61Q25 61 0 76Z','#ffde9e')
   g.restore()
 }),14,14)
}
function straps(){
 // Curved across the upper lid, straight at the sides and taut under the base.
 const side='M36 303V112Q36 73 47 54L69 9Q73 0 82 0H118Q132 0 128 10L100 61 Q88 78 88 111V308Q88 321 74 321H49Q36 321 36 303Z'
 return bevel(360,321,g=>twin(g,()=>{
   const tone=g.createLinearGradient(0,0,0,321)
   for(const [p,c] of [[0,'#965032'],[.135,'#914e30'],[.176,'#c78558'],[.209,'#884831'],[.28,'#743f27'],[.86,'#693821'],[1,'#532e21']])tone.addColorStop(p,c)
   shape(g,side,tone)
   g.save();g.clip(new Path2D(side))
   g.beginPath();g.moveTo(87,0);g.lineTo(61,57);g.quadraticCurveTo(49,80,49,108);g.lineTo(49,321)
   g.lineWidth=4;g.strokeStyle='#ffdda24d';g.stroke()
   g.beginPath();g.moveTo(118,0);g.lineTo(89,57);g.quadraticCurveTo(75,80,75,108);g.lineTo(75,321)
   g.lineWidth=3;g.strokeStyle='#4d220063';g.stroke()
   g.restore()
 }),8,14)
}
function clasp(){
 const belt=bevel(292,96,g=>round(g,0,28,292,46,15,'#744128'),8,11)
 const link=bevel(292,96,g=>{
   g.beginPath();g.roundRect(92,1,108,89,23);g.roundRect(110,19,72,53,10)
   g.fillStyle=grad(g,1,90,['#fffae5','#ffe7a9','#e3aa56']);g.fill('evenodd')
 },7,9)
 return paint(292,96,g=>{
   shadow(g,'#692f0ca3',5,4,()=>g.drawImage(belt,0,0))
   shadow(g,'#4c200b99',6,4,()=>g.drawImage(link,0,0))
   round(g,114,22,64,48,9,'#452b21')
   round(g,114,21,64,43,9,grad(g,21,65,['#ace2cc','#53a68d','#21624f']))
   round(g,138,14,16,57,7,grad(g,14,72,['#fff9dc','#ffe4a7','#db9943']))
 })
}
function label(region){
 return paint(246,201,g=>{
   g.beginPath();g.roundRect(7,8,232,184,26);g.clip()
   g.drawImage(region,-57,-99)
 })
}
async function load(){
 const im={}
 for(const [k,p]of Object.entries(fx.files))im[k]=await loadImage(src(p))
 return im
}
async function build(){
 const base=await loadImage(src('../../../B01/v0.0.1/png/box.png'))
 const body=paint(360,321,g=>g.drawImage(base,70,132,1109,988,0,0,360,321))
 const pads=corners(),bands=straps()
 png('parts/corners',pads);png('parts/straps',bands);png('parts/clasp',clasp())
 png('parts/shell',paint(360,321,g=>{
   g.drawImage(body,0,0)
   shadow(g,'#773d1159',4,4,()=>g.drawImage(pads,0,0))
   shadow(g,'#64350da9',6,3,()=>g.drawImage(bands,0,0))
 }))
 for(const zone of [0,1,2]){
   const region=await loadImage(src('../../../B03/v0.0.1/packages/region_'+zone+'.png'))
   const card=label(region)
   png('parts/face_'+zone,paint(246,201,g=>shadow(g,'#67311366',5,4,()=>g.drawImage(card,0,0))))
 }
 const im=await load()
 for(const zone of [0,1,2])for(const [state,h]of [['single',321],['double',684],['shrunk',321]]){
   png('png/'+state+'_'+zone,paint(360,h,g=>fx.draw(g,im,{x:180,y:h/2,w:360,h,zone,shrunk:state==='shrunk'})))
 }
}
module.exports={paint,png,save,src,root,fx,load,round}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
