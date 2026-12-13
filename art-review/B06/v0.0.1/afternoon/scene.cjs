'use strict'
// ENV-01. This file replaces B03 wall and street in the offline plate only.
// All new decorations are clipped above the HUD. The glass tint is behind every device.
const {loadImage,Path2D}=require('@napi-rs/canvas')
const {path,rect,ellipse,fade,put,shade,img,im,load:baseLoad}=require('../../../B03/v0.0.1/source/common.cjs')
const bench=require('../../../B03/v0.0.1/source/bench.cjs')
const {parts}=require('./source/props.cjs')
const mobile={}
async function load(){
 if(!img.street)await baseLoad()
 await Promise.all(Object.keys(parts).map(async key=>mobile[key]=await loadImage(path.join(__dirname,'mobile',key+'.png'))))
}
function bounds(o){
 const {s,hud,W,short}=o,k=(short?.91:1)*s
 const edge=hud.y-13*s
 const stockX=Math.round(W*.275)
 const slot=(key,x,under)=>[x,edge-(parts[key][1]-under)*k,parts[key][0]*k,parts[key][1]*k]
 return {edge,stack:slot('stack',stockX,5),reels:slot('reels',stockX+76*k,3.5)}
}
function windowlight(g,o){
 const {s,sy,W,hud}=o,a=hud.y+hud.h*.35,b=sy-24*s
 // No filter on the HUD, labels, belt, or moving stock. The key light enters from upper left.
 g.save();g.beginPath();g.rect(0,0,W,b);g.clip()
 rect(g,0,0,W,b,0,fade(g,0,b,'#ffcd7539','#ffd18446','#ffb96934','#fff3d22b'))
 const r=g.createRadialGradient(.035*W,a*.38,0,.035*W,a*.38,.7*W)
 r.addColorStop(0,'#fffede54');r.addColorStop(.24,'#fff8bb35');r.addColorStop(1,'#fff2c500')
 rect(g,0,0,W,b,0,r)
 for(const [x0,x1,p] of [[-68,-15,.23],[-7,11,.16],[58,94,.13],[181,204,.11]]){
  const shift=.77*b
  g.beginPath();g.moveTo(x0*s,0);g.lineTo(x1*s,0);g.lineTo(x1*s+shift,b);g.lineTo(x0*s+shift,b);g.closePath()
  g.globalAlpha=p;g.fillStyle=fade(g,0,b,'#fffdbb','#fff5b0','#fffac2','#fff0ac00');g.fill()
 }
 g.restore()
}
function awning(g,o){
 const {s}=o
 g.save();g.scale(s,s);g.translate(360,0);g.rotate(.03)
 const stripes=[['#fff6d9','#ffedc9','#f6d9a8','#d99351'],['#dcf1d7','#a6dec1','#7bc9ac','#438772']]
 for(let j=4;j>=0;j--){
  const x=-24*j-6, h=18-j*.53,cols=stripes[j%2]
  g.save();g.translate(x,h)
  const d=new Path2D('M-1 -27 H24 V-6 Q24 4.4 12 4.4 Q0 4.4 0 -5 Z')
  shade(g,2,1.8,()=>{g.fillStyle=fade(g,-18,22,...cols);g.fill(d)},'#5336175a',1)
  g.strokeStyle=cols[0]+'b5';g.lineWidth=1
  g.beginPath();g.moveTo(2.2,-8);g.quadraticCurveTo(2,1.6,11.7,2.2);g.stroke()
  g.restore()
 }
 g.restore()
}
function stock(g,o){
 const {s,hud,W}=o,p=bounds(o)
 g.save();g.beginPath();g.rect(0,0,W,hud.y-3*s);g.clip()
 for(const name of ['stack','reels']){
  const [x,y,w,h]=p[name]
  put(g,im.contact,x-w*.048,p.edge-w*.09,w*1.18,w*.15)
  shade(g,s*1.5,s*.95,()=>put(g,mobile[name],x,y,w,h),'#702d1055',s*1.75)
 }
 g.restore()
}
const layers={wood:bench.wall,courtyard:bench.street,light:windowlight,awning,stock}
function draw(g,o){
 if(!mobile.stack)throw Error('await afternoon.load() before draw()')
 g.save();for(const paint of Object.values(layers))paint(g,o);g.restore()
}
module.exports={load,draw,bounds,layers}
