'use strict'
// ENV-04. Cloud depot, daylight roof above the meter, quiet storage lanes under it.
// The unmarked tote and its arm stay inside the glass, away from the parcel queue.
const {c,bench,loadImage,out,image}=require('./base.cjs')
const {canvas,block,rect,ellipse,fade,shade,put,im}=c
const Zip=require('jszip')
let picker
async function load(){
 if(!c.img.street)await c.load()
 picker=await image('signs/png/picker.png')
}
function segment(g,x,y,a,b,w,color){
 g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.lineCap='round'
 g.lineWidth=w;g.strokeStyle=color;g.stroke()
}
function arm(o){
 const {s,hud}=o,d=Math.min(65*s,hud.y-12*s)
 return [o.W*.461,hud.y-8*s-d,d,d]
}
function sky(g,o){
 const {s,hud}=o,y=hud.y/s
 g.save();g.scale(s,s)
 rect(g,0,0,360,y+5,0,fade(g,0,y,'#66b9df','#a9e2ef','#fff3cb'))
 for(const [x,v,k]of [[62,25,.85],[118,37,.65],[274,21,1],[206,42,.6]]){
  const paint=fade(g,v-18*k,23*k,'#fffef1','#fffcf2a1')
  g.save();g.beginPath()
  for(const [d,h,r]of [[-15,0,9],[-3,-5,14],[13,-1,10],[24,1,6]]){
   g.moveTo(x+(d+r)*k,v+h*k)
   g.arc(x+d*k,v+h*k,r*k,0,Math.PI*2)
  }
  g.fillStyle=paint;g.fill();g.restore()
 }
 const sun=g.createRadialGradient(105,12,0,105,12,83)
 sun.addColorStop(0,'#fff8dcb9');sun.addColorStop(1,'#fffcdc00')
 rect(g,0,0,360,y,0,sun)
 g.restore()
}
function beams(g,o){
 const {s,hud}=o,y=hud.y/s
 g.save();g.scale(s,s)
 for(const t of [-2,-1,0,1,2]){
  const a=180+t*90,b=180+t*48
  segment(g,a,-5,b,y-11,10,'#6fa6b9')
  segment(g,a-2,-5,b-2,y-12,7,'#f7fbef')
  segment(g,a+13,-5,b+6,y-12,6,'#ffffff25')
 }
 for(const v of [y*.30,y*.67]){
  rect(g,0,v,360,5,1,fade(g,v,5,'#feffff','#cee7e5','#86b5c1'))
 }
 // Diagonal tinted glazing stops at the steel beams.
 for(const side of [0,1]){
  g.save();if(side){g.translate(360,0);g.scale(-1,1)}
  g.beginPath();g.moveTo(0,-1);g.lineTo(85,y-10);g.lineTo(0,y-10);g.closePath()
  g.fillStyle=fade(g,0,y,'#5295b2','#a5d9e0');g.fill()
  segment(g,-1,-3,86,y-11,9,'#78aaba')
  segment(g,-1,-6,86,y-14,5,'#fff5d6')
  g.restore()
 }
 g.restore()
}
const colours=[['#f6d296','#c49367'],['#aedbd7','#659da4'],['#c9d7e6','#879ec4'],['#e8b88d','#b87955']]
function tote(g,x,y,w,h,i){
 const [a,b]=colours[i%4]
 rect(g,x,y,w,h,h*.16,fade(g,y,h,a,b))
 rect(g,x-1,y-1,w+2,h*.27,1.5,fade(g,y-1,h*.27,'#fff4d7',a))
 rect(g,x+w*.37,y+h*.32,w*.26,h*.16,1.4,'#254e6859')
}
function overhead(g,o){
 const {s,hud}=o,y=hud.y/s-11
 g.save();g.scale(s,s)
 for(let i=0;i<13;i++){
  if(i>=4&&i<=7)continue
  const x=i*29-5,n=(i*7)%4
  tote(g,x,y-17,26,17,n)
  if(i<3||i>8)tote(g,x,y-34,26,16,(n+1)%4)
 }
 for(const x of [21,81,272,333]){
  rect(g,x,y-40,5,46,2,fade(g,y-40,46,'#e0f2f5','#6b96a6'))
 }
 rect(g,0,y,360,12,1,fade(g,y,12,'#e7f0ee','#73aab3','#48718a'))
 rect(g,0,y+3,360,2,0,'#f8bd70')
 g.restore()
}
function handling(g,o){
 const [x,y,d]=arm(o)
 put(g,im.contact,x,y+d*.89,d,d*.13)
 shade(g,1,1,()=>g.drawImage(picker,x,y,d,d),'#2252754d')
 rect(g,0,0,o.W,o.hud.y-4,0,fade(g,0,o.hud.y,'#e5ffff0d','#eefdfd27','#c4edfa30'))
}
function aisle(g,o){
 const {s,hud,sy,work}=o,a=hud.y/s+20,b=sy/s-5,h=work/s+(b-work/s)*.26
 g.save();g.scale(s,s);g.beginPath();g.rect(0,a,360,b-a);g.clip()
 rect(g,0,a,360,b-a,0,fade(g,a,b-a,'#91bccc','#faf8de','#86afbf'))
 for(let i=0;i<7;i++){
  rect(g,66+i*33,h-95,30,96,1,fade(g,h-95,95,'#a6dbf0','#fcfcef'))
 }
 rect(g,0,h,360,b-h,0,fade(g,h,b-h,'#d9e9e5','#87b4bf'))
 for(const d of [-250,-120,-62,62,120,250])
  segment(g,180,h,180+d,b,1.2,'#6193a54c')
 for(const f of [.08,.24,.54,.95])rect(g,0,h+(b-h)*f,360,2*f+.5,0,'#6092a244')
 for(const sign of [-1,1]){
  g.save();g.translate(180,h);g.scale(sign,1)
  for(let j=5;j>=0;j--){
   const x=140*Math.pow(.765,j),k=x/140
   g.save();g.translate(x,0);g.scale(k,k)
   rect(g,-10,-95,56,133,1,'#6688a2')
   for(let i=0;i<4;i++){
    const y=36-i*32
    rect(g,-9,y-29,54,28,1,'#7393a8')
    tote(g,-4,y-24,19,23,i+j)
    tote(g,20,y-18,19,17,i+3*j+1)
    rect(g,-10,y,56,4,1,fade(g,y,4,'#e9d5a1','#b38255'))
   }
   rect(g,-12,-97,5,139,1,'#b8d9db')
   rect(g,-15,-97,4,139,1,'#83adc3')
   g.restore()
  }
  g.restore()
 }
 rect(g,0,a,360,b-a,0,fade(g,a,b-a,'#defcf54f','#deedf772','#fad89128'))
 g.restore()
}
function trim(g,o){
 const {s,W,hud,sy}=o,a=hud.y+hud.h*.4,b=sy-16*s
 for(const x of [-4,352])shade(g,2,2,()=>block(g,x*s,a,12*s,b-a,2*s,'wood',4*s,true),'#21486466')
 block(g,0,b-2*s,W,20*s,3*s,'wood',5*s,true)
}
const layers={木作:bench.wall,晴天天窗:sky,拱架与玻璃:beams,周转筐:overhead,取货臂:handling,远柜与通道:aisle,窗台:trim}
function draw(g,o){g.save();for(const fn of Object.values(layers))fn(g,o);g.restore()}
async function archive(){
 const o=c.config([360,780,42,26],56),zip=new Zip()
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 const entries=[]
 const drawLayer=fn=>canvas(1080,2340,g=>{g.scale(3,3);fn(g,o)})
 const board=canvas(1080,2340)
 board.getContext('2d').imageSmoothingEnabled=false
 for(const [i,[name,fn]]of Object.entries(layers).entries()){
  const layer=drawLayer(fn).toBuffer('image/png')
  zip.file('data/'+i+'.png',layer)
  board.getContext('2d').drawImage(await loadImage(layer),0,0)
  entries.unshift('<layer name="'+name+'" x="0" y="0" src="data/'+i+'.png" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>')
 }
 zip.file('stack.xml','<image name="超级云仓" w="1080" h="2340" version="0.0.3"><stack>'+entries.join('')+'</stack></image>')
 zip.file('mergedimage.png',board.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',c.scaled(board,118).toBuffer('image/png'))
 out('source/window.ora',await zip.generateAsync({type:'nodebuffer'}))
}
module.exports={load,draw,arm,layers,archive}
if(require.main===module)load().then(archive).catch(e=>{console.error(e);process.exitCode=1})
