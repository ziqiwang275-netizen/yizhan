'use strict'
// ENV-03. Two window heights respond separately to the phone insets.
// Paint in the room first. The belt, shelf, labels and warning lamps go on later.
const {c,bench,loadImage,out}=require('./base.cjs')
const {canvas,block,rect,ellipse,fade,shade,put,im}=c
const Zip=require('jszip')
async function load(){if(!c.img.street)await c.load()}
function haze(g,x,y,w,h,light,edge){
 g.save();g.translate(x,y);g.scale(w,h)
 const f=g.createRadialGradient(0,0,0,0,0,1)
 f.addColorStop(0,light);f.addColorStop(1,edge)
 ellipse(g,0,0,1,1,f);g.restore()
}
function wire(g,x1,y1,cx,cy,x2,y2,color,width){
 g.beginPath();g.moveTo(x1,y1);g.quadraticCurveTo(cx,cy,x2,y2)
 g.lineWidth=width;g.lineCap='round';g.strokeStyle=color;g.stroke()
}
function town(g,foot,k,seed){
 g.save();g.translate(0,foot);g.scale(k,k)
 for(let j=0;j<2;j++){
  for(let x=-5,i=0;x<366/k;i++){
   const n=(i*11+17*j+seed)%27,w=13+n*.54,h=13+((n*7+11)%28)-j*6
   const a=j?'#3d416a':'#54568c',b=j?'#282a51':'#373469'
   rect(g,x,-h,w+.8,h+3,2,fade(g,-h,h,a,b))
   if(n%4<2)rect(g,x+4,-h-4,7,5,1,a)
   for(let col=0;col<(w-6)/6;col++)for(let y=-h+5;y<-3;y+=6){
    if((Math.floor(y)*17+n+col*7)%5!==0)continue
    rect(g,x+3+col*6,y,3,3,.7,n%3?'#ffcb8780':'#8cbeff66')
   }
   x+=w
  }
 }
 g.restore()
}
function transom(g,o){
 const {s,hud}=o,y=hud.y/s-6
 g.save();g.scale(s,s)
 rect(g,0,0,360,y+10,0,fade(g,0,y,'#121d4b','#333b78','#956e98','#fcc48c'))
 for(let i=0;i<23;i++){
  const x=(i*137+9)%360,t=(i*23+11)%37
  ellipse(g,x,t,.55,.55,'#fff9d688')
 }
 haze(g,139,y-31,25,25,'#ffdab866','#ffbf7f00')
 g.beginPath();g.arc(139,y-31,10,.12,Math.PI*1.45)
 g.bezierCurveTo(132,y-34,141,y-27,149,y-30);g.fillStyle='#ffe9ae';g.fill()
 town(g,y-2,.73,18)
 g.restore()
}
function wheel(g,o){
 const {s,hud}=o,y=hud.y/s-21
 g.save();g.scale(s,s);g.translate(211,y-3);g.beginPath();g.rect(-35,-40,70,54);g.clip()
 g.lineWidth=2.8;g.strokeStyle='#372c52'
 g.beginPath();g.moveTo(-13,18);g.lineTo(0,0);g.lineTo(13,18);g.stroke()
 g.lineWidth=2;g.strokeStyle='#fbaf74'
 g.beginPath();g.arc(0,0,20,0,Math.PI*2);g.stroke()
 for(let j=0;j<10;j++){
  const t=Math.PI*j/5,x=Math.sin(t)*20,v=-Math.cos(t)*20
  wire(g,0,0,x/2,v/2,x,v,'#ffce908c',.9)
  rect(g,x-2.85,v,5.7,5,1.8,j%2?'#66ced3':'#f9936b')
  rect(g,x-2,v+.4,4,2,.9,'#ffedbc')
 }
 ellipse(g,0,0,3.5,3.5,'#ffe6a7')
 g.restore()
}
function stall(g,x,y,k,purple=false){
 g.save();g.translate(x,y);g.scale(k,k)
 const stripes=purple?['#b6799f','#ffcf96']:['#68a5a4','#fadea2']
 rect(g,3,0,66,31,3,fade(g,0,31,'#452847','#ae6049','#3b2547'))
 rect(g,8,6,56,13,1,fade(g,6,13,'#ab4f43','#ffc662','#ffeca9'))
 for(const u of [10,23,49,61])rect(g,u,3,2,20,1,'#622e3a')
 rect(g,4,17,64,5,1,fade(g,17,5,'#ffc982','#a26250','#5f3443'))
 for(let i=0;i<7;i++){
  const x=11*i-2
  g.beginPath();g.moveTo(x+(3-i)*1.7,-7);g.lineTo(x+11.2+(2-i)*1.7,-7)
  g.lineTo(x+11.3,4);g.quadraticCurveTo(x+5.5,13,x,4);g.closePath()
  g.fillStyle=fade(g,-7,15,stripes[i%2],stripes[i%2],i%2?'#d28e75':'#564374')
  g.fill()
 }
 rect(g,3,-10,66,5,2.5,fade(g,-10,5,'#cc9172','#7f535e'))
 haze(g,37,14,44,15,'#ffba4e62','#ffb24d00')
 g.restore()
}
function lane(g,o){
 const {s,sy,hud,work}=o,a=hud.y/s+18,b=sy/s-9,y=work/s+(sy-work)/s*.24
 g.save();g.scale(s,s)
 g.beginPath();g.rect(0,a,360,b-a);g.clip()
 rect(g,0,a,360,b-a,0,fade(g,a,b-a,'#20255a','#4c4e83','#845573','#533857'))
 town(g,y,1.42,13)
 rect(g,0,y-8,360,b-y+8,0,fade(g,y-8,b-y+8,'#654463','#604772','#3a3862'))
 for(let j=0;j<25;j++){
  const x=(j*127+40)%360,t=y+(j*13)%(b-y)
  rect(g,x,t,5+j*.8,1.55,.9,j%3?'#b29bc32b':'#ffcd8e40')
 }
 stall(g,73,y-16,.84,true);stall(g,211,y-17,.89)
 stall(g,-12,y-18,1.36);stall(g,264,y-20,1.43,true)
 // A soft dusk wash gives the actual cream labels first priority.
 rect(g,0,a,360,b-a,0,fade(g,a,b-a,'#1e204a66','#35396062','#2f294368'))
 g.restore()
}
function awnings(g,o){
 const {s,hud}=o,y=hud.y/s-10
 g.save();g.scale(s,s);g.beginPath();g.rect(0,0,360,y);g.clip()
 stall(g,-14,y-17,.95,true);stall(g,49,y-16,1.05)
 stall(g,260,y-14,.96);stall(g,324,y-19,1.08,true)
 g.restore()
}
function frame(g,o){
 const {s,W,hud,sy}=o,a=hud.y+hud.h*.4,b=sy-14*s
 put(g,im.counter,0,hud.y-10*s,W,12*s)
 for(const x of [-4,348])shade(g,1.4,1,()=>block(g,x*s,a,16*s,b-a,3*s,'wood',3*s,true))
 block(g,0,b-1*s,W,17*s,3*s,'wood',4*s,true)
}
function bulbs(o){
 const {s,hud}=o,y=Math.min(hud.y/s-50,26)
 return [11,39,68,97,150,180,221,255,291,321,350].map((u,i)=>{
  const x=u<=180?u:u-180,t=x/180
  return {x:u*s,y:(7+(y-4)*4*t*(1-t)+(i%2?1:0))*s,r:(i%3?3.35:4.1)*s}
 })
}
function festoon(g,o){
 const {s,hud}=o,y=Math.min(hud.y/s-50,26)
 for(const x of [0,180])wire(g,x*s,-s,(x+90)*s,(2*y-9)*s,(x+180)*s,-s,'#19152e',2.45*s)
 for(const {x,y,r}of bulbs(o)){
  rect(g,x-s,y-10*s,2*s,9*s,s,'#28213b')
  haze(g,x,y,4*r,4*r,'#ffbc55a1','#ffbb5100')
  rect(g,x-r*.73,y-r*1.58,r*1.46,1.45*r,r/3,'#765549')
  ellipse(g,x,y,r,1.1*r,fade(g,y-r,2*r,'#ffaf56','#ffe996','#fff7c5'))
  ellipse(g,x-r*.18,y-.24*r,.54*r,.6*r,'#fffbe7')
 }
}
function light(g,o){
 const {W,shelfEnd,H,tray,s}=o
 g.save();g.beginPath();g.rect(0,shelfEnd,W,H-shelfEnd);g.clip()
 rect(g,0,shelfEnd,W,H-shelfEnd,0,fade(g,shelfEnd,H-shelfEnd,'#5b284d96','#8b4c4529','#78324f6c'))
 for(const x of [W*.22,W*.78])haze(g,x,tray-34*s,137*s,79*s,'#ffde8ad4','#ffd67900')
 g.restore()
}
const layers={木作:bench.wall,靛蓝城市:transom,摩天轮:wheel,远街与灯摊:lane,近景摊篷:awnings,窗框:frame,暖灯串:festoon,台面暖光:light}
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
 zip.file('stack.xml','<image name="夜市潮玩" w="1080" h="2340" version="0.0.3"><stack>'+entries.join('')+'</stack></image>')
 zip.file('mergedimage.png',board.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',c.scaled(board,118).toBuffer('image/png'))
 out('source/window.ora',await zip.generateAsync({type:'nodebuffer'}))
}
module.exports={load,draw,bulbs,layers,archive}
if(require.main===module)load().then(archive).catch(e=>{console.error(e);process.exitCode=1})
