'use strict'
// ENV-01 · all dimensions below are measured in 360-wide scene units.
// The reserve stock has folded corners and tape, never a front shipping label.
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const {fs,path,k}=require('../../../../B03/v0.0.1/source/common.cjs')
const {rect,ellipse,fade,shade}=k
const root=path.resolve(__dirname,'..')
const save=(n,data)=>{
 const file=path.resolve(root,n)
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file,data)
}
const png=(n,c)=>save(n+'.png',c.toBuffer('image/png'))
function grad(g,x,y,X,Y,...colors){
 const p=g.createLinearGradient(x,y,X,Y)
 colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c))
 return p
}
const paint=(g,d,f)=>{g.fillStyle=f;g.fill(new Path2D(d))}
const stroke=(g,d,color,size)=>{
 g.lineWidth=size;g.lineCap='round';g.lineJoin='round';g.strokeStyle=color;g.stroke(new Path2D(d))
}
const apricot=['#ffdf9f','#fac686','#efa960','#da8948','#b76634','#9d542a']
const wheat=['#ffebbb','#f3d198','#e3ae72','#cc8d50','#b27745','#92512f']
const stock=['#ffe2ad','#f5c380','#e4a465','#c58846','#b46930','#944825']
const tape={
 honey:['#fff4c1','#ffe49d','#f8c76c','#d89042','#af692c','#7e4323'],
 mint:['#daffe8','#9de1bf','#6fbea8','#439c83','#327a63','#285747'],
 coral:['#ffe5b1','#ffc28e','#fa9270','#cf6756','#954a36','#643b2d']
}
// A shallow side bevel faces right. A narrow paper fold follows the same vanishing line.
function carton(g,x,y,w,h,colors,key,mirrored=false){
 const [shine,top,front,lip,side,foot]=colors
 const [a,b,c,d,e]=tape[key]
 g.save();g.translate(x,y);g.scale(w/50,h/29)
 if(mirrored){g.translate(50,0);g.scale(-1,1)}
 const hull='M.4 7Q.3 4.5 4.3 2L7.6 .65Q9 .1 11 .2H45.3Q49.4 .4 49.6 4L49.8 21.9Q49.8 24.5 47.7 25.5L43 28.2Q41.4 28.9 39 28.9H4.2Q.3 28.8 .4 25Z'
 paint(g,hull,fade(g,0,29,shine,front,lip,foot))
 paint(g,'M40 4.7L46 .85Q49.5 1 49.5 4.2L49.7 21Q49.7 24.8 47.1 25.8L41 28Z',grad(g,40,8,50,14,front,side,side,lip))
 paint(g,'M1 6.5Q1 4.7 4.2 2.4L7.7 .9Q9 .25 12 .25H45Q48 .25 48.5 1.8L41.7 6.2Z',grad(g,27,.1,27,6.2,top,top,shine))
 rect(g,.4,4,42.5,24.8,4.3,fade(g,4,25,shine,top,front,lip,foot))
 rect(g,.75,5.4,41.4,22.1,3.55,grad(g,16,4,26,28,top,front,front,lip))
 g.save();g.beginPath();g.roundRect(.7,4.3,41.5,23.5,3.6);g.clip()
 rect(g,.6,4,42,24,0,grad(g,.6,9,42.6,8,shine+'80',front+'00',front+'00',front+'00',front+'00',lip+'66',side+'99'))
 stroke(g,'M2 24V10Q2 6 6 6H34',shine+'85',.81)
 g.restore()
 stroke(g,'M5 2.7L44 2.7',foot+'8a',.76)
 stroke(g,'M5 3.24L43 3.24',shine+'c7',.38)
 stroke(g,'M42.7 5.4L47 2.7',top+'94',.83)
 const strip='M18.3 11.6V6Q18.5 4 21.8 2.1L25 .05H33.4L28 3.9Q26.7 5 26.7 6V11.7Q26.7 13.3 25.2 13.3H19.8Q18.3 13.3 18.3 11.6Z'
 shade(g,.9,.77,()=>paint(g,strip,fade(g,.1,13.5,b,b,a,c,c,d)),'#8a3b1c9c',.36)
 stroke(g,'M19.5 5.2Q20 4.7 22.7 4.7H26',a,1)
 stroke(g,'M19.4 6.8V11.3',b,.69)
 stroke(g,'M25.6 6.6V11.5',e+'44',.69)
 // Woven shipping strap, softened inside the kraft edge.
 if(key==='mint'){
  stroke(g,'M1 18.4Q23 19 42 18.4',lip+'78',1.1)
  stroke(g,'M1 17.8Q23 18.4 42 17.8',shine+'90',.58)
 }
 g.restore()
}
function upright(g,x,y,r,key,lean=0){
 const [a,b,c,d,e,f]=tape[key]
 g.save();g.translate(x,y);g.scale(r/15,r/15);g.rotate(lean)
 const ring=(cx,rx,ry,cx2,rx2,ry2,col)=>{
  g.beginPath();g.ellipse(cx,0,rx,ry,0,0,2*Math.PI);g.ellipse(cx2,0,rx2,ry2,0,0,Math.PI*2)
  g.fillStyle=col;g.fill('evenodd')
 }
 // Curved left wall. A continuous cut-out keeps the hole transparent.
 g.beginPath();g.moveTo(4,-14.6);g.lineTo(-3.1,-14.9);g.bezierCurveTo(-18.5,-14.8,-20.5,14.7,-2.7,14.9)
 g.lineTo(4,14.8);g.lineTo(4,-14.6);g.closePath()
 g.ellipse(3,0,7,8.5,0,0,2*Math.PI)
 g.fillStyle=fade(g,-15,30,b,a,b,c,d,e);g.fill('evenodd')
 ring(3.1,12.3,14.95,2.7,5.3,8,grad(g,-4,-14,9,12,a,b,c,c,d))
 ring(3.1,10.7,13.1,3,10.15,12.6,grad(g,-3,-12,13,12,d,b,b,a))
 ring(3.1,8.71,10.77,2.15,5.2,7.65,fade(g,-11,22,e,'#d39455','#edc090',a))
 ring(3.1,8.03,9.92,2.35,5.26,7.7,fade(g,-10,20,'#fff0ca','#ffdfaf','#d7985b','#cb8c52'))
 ring(3.1,6.63,8.56,.94,4.52,7.86,grad(g,-3,-7,10,7,f,'#a15925','#e5b57e'))
 stroke(g,'M-8.3 3Q-10 -7 -2 -13',a+'dd',.75)
 stroke(g,'M8.8 -12.5Q14 -9 14.7 -3',b,.74)
 g.restore()
}
function flat(g,x,y,w,key){
 const [a,b,c,d,e]=tape[key]
 g.save();g.translate(x,y);g.scale(w/32,w/32)
 paint(g,'M-15.9 0V6Q-16 11 0 11Q16 11 15.9 5.9V0Z',grad(g,-16,0,16,0,c,b,c,d,e))
 ellipse(g,0,0,15.95,4.9,grad(g,-4,-5,4,6,b,a,b))
 ellipse(g,0,.13,10.41,3.1,d)
 ellipse(g,0,.38,9.65,2.85,'#ffebc5')
 ellipse(g,0,.33,8.06,2.18,fade(g,-2,4,'#8c552f','#d29954'))
 stroke(g,'M-14.4 2Q-11 4.5 -1 4.85',a,.74)
 stroke(g,'M-13.6 3.8V7.1',b,.92)
 g.restore()
}
function stack(g){
 carton(g,21,18.9,48,24.6,wheat,'honey')
 shade(g,1.5,.5,()=>carton(g,26.2,1.4,38.7,19.4,stock,'mint'),'#652a187c',.3)
 shade(g,1.4,.7,()=>carton(g,2.1,23,34,22.5,apricot,'coral'),'#7b442469',.8)
 shade(g,1.3,.6,()=>carton(g,51.7,23.9,31.5,20.4,apricot,'honey'),'#733d217d',.7)
}
function reels(g){
 flat(g,39.7,18,28.9,'honey')
 shade(g,1.2,1,()=>flat(g,39.6,11.35,29.6,'mint'),'#6739158d',.65)
 shade(g,1,.7,()=>upright(g,17.6,16,14.15,'honey',-.095),'#7e402369',.4)
 // Curl the loose end over the sill. No arrows or writing on stock.
 paint(g,'M6.9 23C12 31 16 28 21 27.1Q29 25.7 35 28.9L37.4 30.3Q32.7 29.2 28.8 30.1Q18.4 32.9 14 30Z',fade(g,26,6,'#ffd985','#ffe8ac','#e3a555'))
}
const parts={
 stack:[90,52,stack],reels:[61,37,reels]
}
function build(key,ratio){
 const [w,h,fn]=parts[key],c=createCanvas(w*ratio,h*ratio),g=c.getContext('2d')
 g.imageSmoothingQuality='high';g.scale(ratio,ratio);g.translate(2,2);fn(g)
 g.resetTransform()
 const im=g.getImageData(0,0,c.width,c.height)
 let seed=c.width*31155+c.height
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<im.data.length;i+=4)if(im.data[i+3]===255){
  const t=13*(rand()+rand()-1)
  for(let j=0;j<3;j++)im.data[i+j]+=t
 }
 g.putImageData(im,0,0)
 return c
}
if(require.main===module){
 for(const key of Object.keys(parts)){
  const large=build(key,6)
  png('parts/'+key,large)
  png('mobile/'+key,k.scaled(large,parts[key][0]*3))
 }
}
module.exports={root,png,save,parts,build}
