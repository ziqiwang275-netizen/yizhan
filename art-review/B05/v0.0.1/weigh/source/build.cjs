'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
const fx=require('../device.js'),root=path.resolve(__dirname,'..')
const src=n=>path.resolve(root,n)
const save=(n,b)=>{
 const f=src(n);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,b)
}
function paint(w,h,fn,s=1){
 const c=createCanvas(w*s,h*s),g=c.getContext('2d')
 g.save();g.scale(s,s);fn(g);g.restore();return c
}
const png=(n,c)=>save(n+'.png',c.toBuffer('image/png'))
function ramp(g,t,h,...colors){
 const v=g.createLinearGradient(0,t,0,t+h)
 colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));return v
}
function rect(g,x,y,w,h,r,c){
 g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
}
function oval(g,x,y,a,b,c){
 g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI);g.fill()
}
function grain(c,amount=8){
 let seed=24081
 const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 const g=c.getContext('2d'),b=g.getImageData(0,0,c.width,c.height)
 for(let k=0;k<b.data.length;k+=4){
   if(!b.data[k+3])continue
   const v=amount*(rnd()+rnd()-1)
   for(let i=k;i<k+3;i++)b.data[i]+=v
 }
 g.putImageData(b,0,0)
 return c
}
function stroke(g,color,width,...points){
 g.lineCap='round';g.strokeStyle=color;g.lineWidth=width
 g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()
}
function deck(){
 return grain(paint(150,50,g=>{
   rect(g,7,41,37,9,4,'#46342e')
   rect(g,106,41,36,9,4,'#46342e')
   rect(g,.7,6,148.6,42.7,13,ramp(g,8,41,'#466377','#324d5d','#1e3f4d'))
   rect(g,.7,1,148.6,44,13,ramp(g,1,44,'#edfaff','#91cef2','#619dc4','#346d87'))
   rect(g,2.3,3.2,145.4,39.5,11.5,ramp(g,3,39,'#aadff6','#89cae8','#77badd','#5c9ac2'))
   rect(g,54,4.8,90.5,37.8,10.5,'#3d7894')
   rect(g,54.7,6.7,89.1,35,9.4,ramp(g,7,34,'#f9f3d8','#fff7df','#ffedc8'))
   // Recess and bearing below the moving pan.
   oval(g,30.15,38.8,23,5.8,'#316680')
   oval(g,30.15,38.2,21,4.8,'#294553')
   rect(g,20,25.4,20,15,5.4,ramp(g,26,14,'#41607a','#95b5bf','#55727d'))
   stroke(g,'#e3f8ffad',1.1,[10,5],[39,5])
 },5),10)
}
function pan(){
 return grain(paint(53,17,g=>{
   oval(g,26.5,10.2,25.2,6.7,'#405462')
   oval(g,26.5,8.8,26.3,6.7,ramp(g,5,10,'#ffda79','#e59037','#985327'))
   oval(g,26.5,6.5,26.3,6.25,ramp(g,0,13,'#fff7c1','#ffe296','#ffce68'))
   oval(g,26.5,6.3,22.9,4.65,ramp(g,2,9,'#7b482e','#c88442','#f0ad51'))
   oval(g,26.5,7.4,21.5,3.3,ramp(g,3,6,'#f4b552','#ffd887'))
 },7),10)
}
function dial(){
 return grain(paint(200,200,g=>{
   oval(g,100,100,100,100,ramp(g,0,200,'#62839a','#2c5169','#153443'))
   oval(g,100,96,92,91,ramp(g,4,181,'#bcdfeb','#6d9fb5','#426177'))
   oval(g,100,95,82,80,'#263f4b')
   oval(g,100,99,79,77,ramp(g,20,155,'#f9e4bc','#fff9df','#ffe6b8'))
   for(let i=-2;i<=2;i++){
     g.save();g.translate(100,122)
     g.rotate(i*.545)
     stroke(g,'#364853',i%2?8:13,[0,-82+(i===0?-3:Math.abs(i)*8)],[0,-64+Math.abs(i)*6])
     g.restore()
   }
   stroke(g,'#9b7650',8,[74,151],[126,151])
 }))
}
function hand(){
 return grain(paint(44,103,g=>{
   g.fillStyle='#8b3422';g.beginPath();g.moveTo(10,78)
   g.lineTo(16,10);g.quadraticCurveTo(21,-7,29,10);g.lineTo(37,78);g.fill()
   stroke(g,'#ec5935',10,[21,12],[21,77])
   oval(g,22,81,21,21,'#783021');oval(g,22,78,19,18,'#ec6843')
   oval(g,19,75,8,8,'#ffc270')
 }))
}
function reinforce(){
 return grain(paint(360,321,g=>{
   for(const x of [0,278]){
     rect(g,x,230,82,73,20,ramp(g,230,73,'#b3c9cb','#556d7c','#394959'))
     rect(g,x+3,235,76,57,18,ramp(g,235,57,'#809cad','#4e6676'))
     oval(g,x===0?26:334,254,10,10,'#344551')
     oval(g,x===0?25:333,252,8,8,'#d6dde1')
   }
   rect(g,2,276,356,45,23,ramp(g,276,45,'#92acb4','#516775','#253f4d','#162b37'))
   rect(g,14,282,332,21,11,ramp(g,281,23,'#76949f','#506b7a'))
   for(const x of [12,278]){
     rect(g,x,39,70,60,17,ramp(g,39,60,'#d3dfdf','#6d8b9e','#334d5c'))
     rect(g,x+4,45,62,41,14,'#718d9c')
     oval(g,x+34,65,11,11,'#344551');oval(g,x+33,62,8,8,'#dae1df')
   }
 }),12)
}
async function load(){
 const im={}
 for(const [key,file]of Object.entries(fx.files))im[key]=await loadImage(src(file))
 return im
}
async function main(){
 const carton=await loadImage(src('../scan/parts/neutral.png'))
 const parts={deck:deck(),pan:pan(),dial:dial(),hand:hand(),guard:reinforce()}
 for(const [k,v]of Object.entries(parts))png('parts/'+k,v)
 const badge=paint(360,321,g=>{
   rect(g,54,93,252,188,35,ramp(g,92,189,'#a9c1ca','#506c7b','#304954'))
   rect(g,60,99,240,171,30,ramp(g,100,170,'#698ca1','#395769','#253e4b'))
   g.drawImage(parts.dial,89,88,182,182)
   g.save();g.translate(180,199);g.rotate(.6);g.drawImage(parts.hand,-20,-73,40,94);g.restore()
   g.drawImage(parts.pan,65,35,230,73.8)
 })
 png('parts/badge',badge)
 png('png/heavy',paint(360,321,g=>{
   g.drawImage(carton,0,0,360,321)
   g.drawImage(parts.guard,0,0);g.drawImage(badge,0,0)
 }))
 const im=await load()
 const pic=await loadImage(src('../stations/promo/box1.png'))
 for(const [n,state]of Object.entries({
   idle:{},active:{ms:420},waiting:{ms:800,locked:true,pic,label:'食品'},
   error:{error:'只称超重件'}
 })){
   png('png/'+n,paint(150,50,g=>fx.draw(g,im,{rect:[0,0,150,50],...state}),5))
 }
}
module.exports={fx,src,save,paint,png,load,rect}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
