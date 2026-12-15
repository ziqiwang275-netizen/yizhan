'use strict'
// B16. Orthographic rounded moulds. Depth and light are in material space.
// Export straight-alpha plates, never a baked caption, stock counter or score.
const {createCanvas}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const out=(name,buf)=>fs.writeFileSync(path.join(__dirname,name),buf)
fs.mkdirSync(path.join(__dirname,'parts'),{recursive:true})
const specs={},min=Math.min,max=Math.max,clamp=x=>min(1,max(0,x))
const rgb=s=>s.match(/../g).map(h=>parseInt(h,16))
const mix=(a,b,t)=>a+(b-a)*t
function bake(name,c,slice,role){
 const bytes=c.toBuffer('image/png'),src='parts/'+name+'.png'
 out(src,bytes)
 specs[name]={src,role,width:c.width,height:c.height,slice,anchor:[0,0],padding:0,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}
}
function surface(w,h,r,edge,hex,foot=0,grain=3,curve=.2){
 const c=createCanvas(w,h),g=c.getContext('2d'),im=g.createImageData(w,h),a=im.data
 const color=rgb(hex),hh=h-foot,lip=[.72,.58,.52]
 let seed=2137
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i+.5,y=j+.5,dx=x-min(w-r,max(r,x)),dy=y-min(hh-r,max(r,y))
  const len=Math.hypot(dx,dy),d=r-len,yn=y/hh
  const side=y>hh-r?r-Math.hypot(dx,max(0,dy-foot)):d
  if(side<-.5)continue
  const k=4*(j*w+i),q=clamp(1-d/edge),nx=q*dx/(len||1),ny=q*dy/(len||1)
  const nz=Math.sqrt(max(0,1-nx*nx-ny*ny))
  const light=-nx*.46-ny*.64+nz*.62
  const scatter=Math.exp(-((nx+.32)**2+(ny+.39)**2)*5.6)
  const rim=clamp((-nx*.34-ny*.87))*Math.exp(-(((d-1.7)/1.65)**2))
  const soft=(.54-x/w)*.038+(.55-yn)*.105+curve*(.25-(yn-.46)**2)*.28
  const highlight=clamp((light-.62)*.88+scatter*.23+rim*.24+soft)
  const dark=clamp((.62-light)*.35-soft)
  const grainValue=(rand()+rand()+rand()-1.5)*grain
  const underside=clamp(.5-d)
  for(let z=0;z<3;z++){
   const base=color[z]
   const face=mix(base,[255,249,225][z],highlight)*(1-dark*[.75,.97,1][z])
   const strip=base*(lip[z]+.084*Math.sin(Math.PI*clamp(-d/max(1,foot)))+.1*(1-x/w))
   a[k+z]=mix(face,strip,underside)+grainValue
  }
  a[k+3]=255*clamp(side+.5)
 }
 g.putImageData(im,0,0);return c
}
// width, height, corner radius, rolled edge, body, lower return, protected cap
for(const [id,w,h,r,b,hex,f,s,role]of [
 ['coral',304,150,68,24,'f87950',12,73,'首页主键'],
 ['biscuit',318,164,74,16,'ffdc99',12,79,'主键承托'],
 ['sky',176,134,36,18,'9edafa',10,42,'喘息键'],
 ['apricot',176,134,36,18,'ffab80',10,42,'清仓键'],
 ['mint',176,134,36,18,'8cdcb7',10,42,'帮手键'],
 ['cream',228,180,45,19,'ffedc8',12,52,'弹窗陶框'],
 ['paper',182,128,28,7,'fff9e7',4,34,'领取单'],
 ['oat',146,112,28,14,'ffda97',10,36,'取消键'],
 ['teal',146,112,28,14,'106755',10,36,'模拟确认键'],
 ['ticket',146,112,28,14,'18556a',10,36,'好评键'],
 ['brass',216,152,42,18,'ffbe54',14,52,'挂牌包边'],
 ['wine',190,136,33,14,'893459',8,42,'章节牌'],
 ['vermilion',190,136,33,14,'9c202f',8,42,'终章牌'],
 ['jade',190,136,33,14,'106559',8,42,'冲分牌'],
 ['pin',48,48,22,13,'ffc96c',4,0,'铆钉']
])bake(id,surface(w,h,r,b,hex,f,5),s,role)
function pathFill(g,str,fn){
 g.fillStyle=str;g.beginPath();fn(g);g.closePath();g.fill()
}
function linear(g,x,y,X,Y,...colors){
 const c=g.createLinearGradient(x,y,X,Y);colors.forEach((s,i)=>c.addColorStop(i/(colors.length-1),s));return c
}
function round(g,x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function carton(){
 const c=createCanvas(360,321),g=c.getContext('2d')
 // Thin visible top plane and compressed front rim. The centre is reserved for the existing waybill.
 pathFill(g,linear(g,0,4,3,84,'#ffda8b','#f8ac4d','#ffcb7a','#bd672b'),a=>{
  a.moveTo(1,103);a.quadraticCurveTo(9,55,33,24);a.quadraticCurveTo(46,6,72,6)
  a.lineTo(291,6);a.quadraticCurveTo(319,6,333,30);a.quadraticCurveTo(354,65,359,103)
 })
 for(const [y,col]of [[25,'#ffc572'],[28,'#be6d30'],[31,'#ffe3a2']]){
  pathFill(g,col,a=>{a.moveTo(29,y+5);a.quadraticCurveTo(44,y,57,y);a.lineTo(303,y)
   a.quadraticCurveTo(320,y,331,y+5);a.lineTo(303,y+2.5);a.lineTo(57,y+2.5)})
 }
 g.drawImage(surface(360,272,48,32,'f59a35',3,7),0,49)
 // Broad fillet and a tiny compressed fold on either side, never on the face label.
 for(const [x,y,angle,scale]of [[32,74,-.68,1],[328,74,.68,-1]]){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,1)
  for(const [z,col]of [[0,'#9a481c72'],[2,'#ffefba9c']]){
   pathFill(g,col,a=>{a.moveTo(-12,z);a.quadraticCurveTo(4,z-3,24,z+2);a.quadraticCurveTo(3,z+1,-12,z+3)})
  }
  g.restore()
 }
 // Raised tape crosses the lid seam, catches a broad shoulder light and ends on the front.
 g.save();g.shadowColor='#79351199';g.shadowBlur=6;g.shadowOffsetX=1.8;g.shadowOffsetY=4
 pathFill(g,linear(g,0,0,0,102,'#ffcf72','#ffe3a6','#fff0b7','#ffd169','#fbc255'),a=>{
  a.moveTo(144,7);a.quadraticCurveTo(145,0,151,0);a.lineTo(209,0);a.quadraticCurveTo(215,0,216,7)
  a.lineTo(223,54);a.lineTo(223,91);a.quadraticCurveTo(223,99,216,99)
  for(let i=0;i<8;i++){a.lineTo(211-i*9,96);a.lineTo(207-i*9,99)}
  a.quadraticCurveTo(137,99,137,90);a.lineTo(137,54)
 });g.restore()
 round(g,139,51,82,6,3,'#fff6c79e')
 for(const x of [144,215])round(g,x,61,1.6,31,1,'#fff5ae99')
 round(g,64,113,234,182,24,'#7c370f40')
 return c
}
bake('carton',carton(),0,'纸箱与封口胶带，面单另叠')
// Cut a short, curved canopy and channel for the wooden recess. Multiply only in the well.
function recess(){
 const c=createCanvas(228,150),g=c.getContext('2d')
 g.beginPath();g.roundRect(0,0,c.width,c.height,9);g.clip()
 g.fillStyle=linear(g,0,0,0,150,'#4824109c','#64311646','#8c49190b','#ffbd5704','#ffcf7119','#ffa04434')
 g.fillRect(0,0,228,150)
 g.fillStyle=linear(g,0,0,29,0,'#652a105e','#69361922','#56250700');g.fillRect(0,0,29,150)
 g.fillStyle=linear(g,186,0,228,0,'#64310d00','#48210818','#45150772');g.fillRect(186,0,42,150)
 pathFill(g,'#57240344',a=>{a.moveTo(0,0);a.lineTo(228,0);a.lineTo(215,14);a.lineTo(15,14)})
 pathFill(g,linear(g,0,133,0,150,'#87330735','#ffc27838','#ffc47888'),a=>{a.moveTo(0,150);a.lineTo(16,134);a.lineTo(209,134);a.lineTo(228,150)})
 round(g,5,146,218,3,2,'#fff3bc74')
 return c
}
bake('well',recess(),22,'柜内顶影与层板前缘')
function contact(){
 const c=createCanvas(288,48),g=c.getContext('2d')
 const im=g.createImageData(288,48)
 for(let y=0;y<48;y++)for(let x=0;x<288;x++){
  const u=(x-145)/144,v=(y-23)/24
  const core=Math.exp(-((u/.76)**8+(v/.27)**2))
  const floor=Math.exp(-(((u-.06)/.83)**6+(v/.58)**2))
  const a=(.53*core+.31*floor)*clamp(9*(1-Math.abs(u)))*clamp(6*(1-Math.abs(v)))
  im.data.set([83,35,12,Math.round(a*255)],(y*288+x)*4)
 }
 g.putImageData(im,0,0);return c
}
bake('contact',contact(),0,'箱底接触影，按底面中心对齐')
const h=require('../b11/phase1/home/bundle.cjs')
const bundle=h.scripts.map(s=>';(function(module){\n'+s.replaceAll('\r','')+'\n})();').join('\n')
out('home.js',bundle+'\nglobalThis.B16HomeData='+JSON.stringify(h.data)+';\n')
out('parts.js','globalThis.B16Parts='+JSON.stringify(specs,null,2)+';\n')
console.log(Object.keys(specs).length,Object.values(specs).reduce((a,b)=>a+b.bytes,0))
