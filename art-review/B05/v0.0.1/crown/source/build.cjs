'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
const fx=require('../art.js'),root=path.resolve(__dirname,'..')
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
async function load(){
 const im={}
 for(const [key,file]of Object.entries(fx.files))im[key]=await loadImage(src(file))
 return im
}
const P=(g,pts,c,width=0,edge='')=>{
 g.beginPath();g.lineJoin='round';g.lineCap='round'
 for(let i=0;i<pts.length;i++)g[i?'lineTo':'moveTo'](...pts[i])
 g.closePath();if(width){g.lineWidth=width;g.strokeStyle=edge;g.stroke()}
 g.fillStyle=c;g.fill()
}
const block=(fn)=>grain(paint(360,321,fn),11)
function ribbon(){
 return block(g=>{
  rect(g,135,4,91,315,15,ramp(g,7,310,'#fd9563','#ca4e2c','#9e3525'))
  rect(g,140,6,81,306,11,ramp(g,5,307,'#ffe496','#ee674d','#cd4733'))
  rect(g,0,143,360,78,10,ramp(g,143,78,'#feb48b','#ce5033','#a0381e'))
  rect(g,0,148,360,62,9,ramp(g,148,62,'#ff8860','#f37653','#da5038'))
  rect(g,7,152,346,8,4,'#ffad7d')
 })
}
function crown(){
 return block(g=>{
  P(g,[[106,108],[86,33],[136,58],[180,16],[223,58],[274,33],[254,108]],
   ramp(g,10,100,'#ffefa7','#ffd44c','#f1a22d'),17,'#733818')
  for(const [x,y]of [[86,33],[180,17],[274,33]]){
   oval(g,x,y,17,17,'#723217')
   oval(g,x,y-1,12,12,ramp(g,y-13,24,'#fff1b5','#ffca41'))
   oval(g,x-3,y-6,6,4,'#fffbcc')
  }
  stroke(g,'#fff0a1',6,[101,49],[137,68],[176,30])
  rect(g,98,84,164,33,14,'#8e421b')
  rect(g,101,86,158,22,10,ramp(g,86,22,'#fffab2','#ffca46','#e99717'))
  oval(g,180,76,20,20,'#ae511d')
  oval(g,179,74,15,16,ramp(g,58,32,'#ffaf73','#ed5540','#ab3020'))
  oval(g,175,68,6,5,'#fff0ca')
 })
}
function star(){
 return block(g=>{
  rect(g,63,105,234,188,33,ramp(g,105,187,'#e5ae44','#cf7425'))
  rect(g,64,99,232,187,33,ramp(g,99,187,'#fffceb','#ffedc5','#f4c579'))
  rect(g,75,109,210,165,25,ramp(g,109,165,'#1c4744','#297466','#27625a'))
  const points=[]
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2?37:71
    points.push([180+Math.sin(a)*r,200-Math.cos(a)*r])
  }
  P(g,points.map(([x,y])=>[x,y+5]),'#96521c',11,'#73381b')
  P(g,points,ramp(g,126,132,'#fff6a0','#ffdd67','#ed9b18'),8,'#fff3ae')
  for(let i=0;i<10;i+=2){
   P(g,[[178,196],points[i],points[i+1]],i===8?'#fff0a5af':'#e79b1c66')
  }
  stroke(g,'#fffad3',5,[157,166],[178,133])
 })
}
function rim(){
 return paint(360,321,g=>{
   for(let i=0;i<2;i++){
    g.beginPath();g.roundRect(10,14,340,297,48)
    g.lineWidth=i?9:17;g.strokeStyle=i?'#fff7b7':'#ffbc39';g.stroke()
   }
 })
}
function bell(){
 return grain(paint(240,240,g=>{
  oval(g,120,195,34,40,'#733c25');oval(g,119,195,26,31,'#e87932')
  oval(g,120,37,32,36,'#673b23');oval(g,120,36,22,24,'#ffb12f')
  oval(g,119,37,11,12,'#793e26')
  g.beginPath();g.moveTo(27,180);g.bezierCurveTo(65,150,21,43,120,43)
  g.bezierCurveTo(219,43,174,150,213,180);g.closePath()
  g.lineWidth=18;g.strokeStyle='#814624';g.lineJoin='round';g.stroke()
  g.fillStyle=ramp(g,45,133,'#fff7b6','#ffda52','#e79a23');g.fill()
  rect(g,13,156,214,51,24,'#70381a')
  rect(g,21,158,198,37,19,ramp(g,159,36,'#ffefa1','#ffc136','#cf6a19'))
  g.beginPath();g.moveTo(81,126);g.quadraticCurveTo(81,82,107,78)
  g.lineWidth=16;g.lineCap='round';g.strokeStyle='#fff9ca';g.stroke()
 }),10)
}
function arrows(){
 return grain(paint(144,120,g=>{
  for(const x of [27,83])stroke(g,'#153e4c',48,[x,94],[x+36,60],[x,26])
  for(const x of [27,83])stroke(g,'#e6ffff',24,[x,94],[x+36,60],[x,26])
 }))
}
function service(){
 return grain(paint(164,164,g=>{
   rect(g,0,0,164,164,35,ramp(g,1,163,'#d5f0f6','#8cb8c8','#497484'))
   rect(g,7,8,150,148,28,ramp(g,8,147,'#366682','#1c4157'))
   g.translate(80,89);g.rotate(.76)
   stroke(g,'#fdf2cc',26,[0,-19],[0,52])
   oval(g,0,49,18,18,'#fdf2cc');oval(g,0,50,8,8,'#294f67')
   g.fillStyle='#fff4d5';g.beginPath();g.arc(0,-44,37,-1.06,Math.PI+1.06)
   g.lineTo(-18,-40);g.lineTo(0,-28);g.lineTo(18,-40);g.closePath();g.fill()
 }),6)
}
function seal(){
 return grain(paint(300,120,g=>{
  rect(g,2,4,296,114,25,'#753e21')
  rect(g,5,4,290,102,23,ramp(g,4,102,'#ffdb84','#ff9857','#e66537'))
  rect(g,18,11,264,88,17,ramp(g,11,88,'#fffadc','#ffe6a9','#ffce74'))
  for(const x of [42,252])for(let y=24;y<88;y+=25)rect(g,x,y,7,15,3,'#ae6036')
 }))
}

async function main(){
 const carton=await loadImage(src('../scan/parts/neutral.png'))
 const body=paint(360,321,g=>g.drawImage(carton,0,0))
 const ctx=body.getContext('2d'),d=ctx.getImageData(0,0,360,321)
 for(let k=0;k<d.data.length;k+=4){
  if(!d.data[k+3])continue
  const G=d.data[k+1]
  d.data[k+1]=Math.min(d.data[k]*.88,G+(255-G)*.43*Math.min(1,G/155))
  d.data[k+2]+=G*.1
 }
 ctx.putImageData(d,0,0)
 const vehicle={}
 for(const part of ['wheels','cargo','paw','body'])vehicle[part]=await loadImage(src('../../../B02/v0.0.1/scene/van_'+part+'.png'))
 const van=paint(483,438,g=>{
  for(const part of ['body','cargo','paw'])g.drawImage(vehicle[part],0,0)
 })
 const parts={body,ribbon:ribbon(),star:star(),crown:crown(),rim:rim(),service:service(),van,
   wheels:paint(483,438,g=>g.drawImage(vehicle.wheels,0,0)),bell:bell(),arrows:arrows(),seal:seal()}
 for(const [key,p]of Object.entries(parts))png('parts/'+key,p)
 png('png/vip',paint(360,321,g=>{
   for(const layer of ['body','ribbon','star','crown'])g.drawImage(parts[layer],0,0)
 }))
}
module.exports={fx,src,save,paint,png,load,rect}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})

