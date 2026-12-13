'use strict'
// B07, FLOW-01. All positions are in phone units. The caller owns every
// caption, card, arrow, lock and action. There are no hit zones in the scenery.
const path=require('node:path'),fs=require('node:fs'),Zip=require('jszip')
const {loadImage,createCanvas}=require('@napi-rs/canvas'),sharp=require('sharp')
const im={},root=path.resolve(__dirname,'../../../../..')
const sources={
 promo:['afternoon/source/afternoon',206],
 fresh:['fresh/market/source/window',214],
 night:['night/source/window',232],
 mega:['mega/source/window',227]
}
const themes=['region',...Object.keys(sources)]
const assets={
 timber:'B01/foundation/lighting/png/counter_top',sill:'B01/foundation/lighting/png/counter',
 pin:'B01/foundation/png/rivet',awning:'B02/scene/canopy',street:'B02/source/art/street',
 van:'B02/scene/van_far',plant:'B02/tokens/png/flowers',leaves:'B02/scene/leaves',
 head:'B03/actor/avatar',paw:'B02/actor/parts/paw_l'
}
const resolve=key=>path.resolve(root,key.slice(0,3),'v0.0.1',key.slice(4))
let loading
async function read(){
 for(const [k,name]of Object.entries(assets))im[k]=await loadImage(resolve(name+'.png'))
 // Trace the curved cream cuff of B02's left forepaw. Keep the cut wrist
 // behind the transom so neither cheek has a straight seam.
 const pad=createCanvas(156,164),g=pad.getContext('2d')
 g.translate(0,-79)
 g.beginPath();g.moveTo(0,177);g.bezierCurveTo(19,103,83,91,133,128)
 g.lineTo(156,132);g.lineTo(156,243);g.lineTo(0,243);g.closePath();g.clip()
 g.drawImage(im.paw,0,0);im.paw=pad
 // Extract the upper daylight band at master resolution before sizing it to
 // the live inset. The playfield and lower counter are discarded.
 for(const [k,[file]]of Object.entries(sources)){
  const z=await Zip.loadAsync(fs.readFileSync(resolve('B06/'+file+'.ora')))
  const merged=await z.file('mergedimage.png').async('nodebuffer')
  im[k]=await loadImage(await sharp(merged).extract({left:0,top:0,width:1080,height:270}).png().toBuffer())
 }
}
function load(){return loading||(loading=read())}
function block(g,x,y,w,h,r,col){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=col;g.fill()
}
function fade(g,y,h,...stops){
 const f=g.createLinearGradient(0,y,0,y+h)
 stops.forEach((v,i)=>f.addColorStop(i/(stops.length-1),v));return f
}
function inset(g,x,y,w,h,r,f){
 g.save();g.beginPath();g.roundRect(x,y,w,h,r);g.clip();f();g.restore()
}
function drop(g,b,d,color,f){
 g.save()
 const s=g.getTransform().a
 g.shadowBlur=b*s;g.shadowOffsetY=s*d;g.shadowOffsetX=.18*s*d;g.shadowColor=color
 f();g.restore()
}
function layout(o){
 const {W,H,s,inset:pad,bottom,gridY,gridEnd}=o
 const shelf=(pad+43)/s-10
 return {W:360,H:H/s,top:gridY/s-7,end:gridEnd/s+7,shelf,bottom:bottom/s,
   headW:Math.min(60,(shelf-8)*240/186),headX:53}
}
function wood(g,o){
 const {H,top,end,shelf}=o
 block(g,0,0,360,H,0,'#d59663')
 // Separate table boards keep the grain at a natural scale on long screens.
 for(const [y,h]of [[0,top+32],[end-28,H-end+28]]){
  const n=Math.ceil(h/45)
  for(let i=0;i<n;i++){
   g.save()
   if(i%2){g.translate(360,0);g.scale(-1,1)}
   g.drawImage(im.timber,0,y+i*h/n,360,h/n+1)
   g.restore()
  }
 }
 block(g,0,shelf,360,top-shelf+12,0,fade(g,shelf,top-shelf,'#91451b55','#fff1c141','#f3c9a44d','#97541f20'))
 block(g,0,end-21,360,H-end+21,0,fade(g,end-10,H-end+10,'#ac532652','#ffc48c16','#fff0d631','#9d522b3d'))
}
function street(g,{shelf}){
 const width=380,y=shelf-.731*width
 g.drawImage(im.street,-10,y,width,width)
 block(g,0,0,360,shelf,0,fade(g,0,shelf,'#ddf1fc50','#fff9db3d','#fffbde28'))
 g.drawImage(im.leaves,-24,-8,105,95)
 for(const x of [86,234]){
  drop(g,1.5,1,'#63321866',()=>block(g,x,0,6,shelf,1.5,'#aa6541'))
  block(g,x+.5,0,4,shelf,1.4,'#ffd292')
 }
 const w=Math.min(52,shelf*.78)
 drop(g,1.5,2,'#4b311c65',()=>g.drawImage(im.van,181-w/2,shelf-w*.907-2,w,w*.907))
 g.drawImage(im.plant,99,shelf-35,31,36)
}
function windowView(g,o,theme){
 const {shelf}=o
 inset(g,0,0,360,shelf+1,0,()=>{
  if(theme==='region')street(g,o)
  else{
   const floor=sources[theme][1],a=Math.max(356/1080,shelf/floor)
   g.drawImage(im[theme],180-a*540,shelf-floor*a,1080*a,270*a)
  }
  block(g,0,0,360,10,0,fade(g,0,10,'#3b240f48','#291b1700'))
 })
}
function frame(g,{shelf}){
 for(const x of [0,351]){
  drop(g,3,1,'#4f2d2555',()=>block(g,x,-2,9,shelf+5,1,'#b16939'))
  g.save();g.translate(x+7,0);g.rotate(Math.PI/2);g.drawImage(im.timber,0,0,shelf,6);g.restore()
 }
 // Only the left scallops of the canopy sit above the mascot. Keep the
 // right end of the transom free for the two platform capsules.
 drop(g,2,2,'#6338214a',()=>g.drawImage(im.awning,-146,-18,246,40))
 drop(g,3,2,'#53251c63',()=>g.drawImage(im.sill,0,0,864,144,-2,shelf-2,364,10))
}
function helper(g,{shelf,headX:x,headW:w}){
 const h=w*186/240
 drop(g,2.5,1,'#5a2e2160',()=>g.drawImage(im.head,x-w/2,shelf-h+1,w,h))
 // The two rounded fingertips come from B02's separate forepaw. Keep the
 // wrists behind the sill and the pads just over its lip.
 for(const side of [-1,1]){
  g.save();g.translate(x+side*w*.3,shelf-.6);g.scale(side,1)
  const d=w*.25
  drop(g,1.5,1.2,'#63332067',()=>g.drawImage(im.paw,-d/2,-d*.5,d,d*164/156))
  g.restore()
 }
}
function rail(g,{top,end}){
 const h=end-top
 drop(g,4,3,'#67341d78',()=>block(g,1.5,top,357,h,14,'#8a472c'))
 block(g,1.5,top,357,h-2.25,14,fade(g,top,h,'#ffe3ac','#e59652','#d88b48','#bf6e36'))
 inset(g,2.5,top+1,355,h-4,13,()=>{
  g.drawImage(im.timber,0,top,360,40)
  g.drawImage(im.timber,0,end-42,360,40)
  for(const side of [-1,1]){
   g.save();g.translate(side<0?14:361,top+4);g.rotate(Math.PI/2)
   g.drawImage(im.timber,0,0,h-10,15);g.restore()
  }
  block(g,1.5,top,357,h,13,fade(g,top,h,'#fff2b950','#d27b2d3a','#99502242'))
 })
 block(g,5.5,top+3,349,h-7,11,fade(g,top,h,'#955532','#cd8447','#ffdda2'))
}
function cushion(g,{top,end}){
 const y=top+4,h=end-top-9
 block(g,6.5,y,347,h,10,fade(g,y,h,'#b2e8bc','#59be9e','#37997e','#226452'))
 block(g,7,y+1,346,h-3,9.5,fade(g,y,h,'#65c5a3','#53b597','#50a88a','#43977e'))
 inset(g,7,y+1,346,h-3,9.5,()=>{
  // Low-contrast light falloff only. No preprinted slots behind the final
  // wide card and no dots that might be mistaken for earned stars.
  const shine=g.createRadialGradient(68,y+13,4,90,y+40,h*.72)
  shine.addColorStop(0,'#d5f9ca38');shine.addColorStop(1,'#8fdbd100')
  block(g,0,y,360,h,0,shine)
  g.save();g.setLineDash([2.6,3.6]);g.strokeStyle='#e5ffed9a'
  g.lineWidth=.85;g.lineCap='round';g.beginPath();g.roundRect(9,y+2.4,342,h-6,8);g.stroke();g.restore()
 })
}
const layers={wood,windowView,frame,helper,rail,cushion}
function draw(g,o,theme,layer){
 if(!im.head||!im.mega)throw Error('Call await load() before drawing the room')
 if(!themes.includes(theme))throw Error('Unknown chapter theme '+theme)
 const d=layout(o)
 g.save();g.scale(o.s,o.s)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 for(const [k,paint]of Object.entries(layers))if(!layer||k===layer)paint(g,d,theme)
 g.restore()
 return d
}
module.exports={load,draw,layout,themes,layers}
