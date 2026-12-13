'use strict'
// Standalone B05 art. No timing, scoring or targeting decisions are made here.
;(function(root){
 const files={
  crVIP:'png/vip.png',crRim:'parts/rim.png',crBell:'parts/bell.png',crArrows:'parts/arrows.png',
  crVan:'parts/van.png',crService:'parts/service.png',crWheels:'parts/wheels.png',crSeal:'parts/seal.png'
 }
 const {sin,PI,min,max}=Math
 function put(g,img,x,y,w,h=w){g.drawImage(img,x-w*.5,y-h*.5,w,h)}
 function ease(v){const u=min(1,max(0,v));return u*u*(3-2*u)}
 function clip(g,x,y,w,h){g.beginPath();g.rect(x,y,w,h);g.clip()}
 function parcel(g,im,{x,y,w,h=w*.891,angle=0,ms=-1,reduced=false}){
  g.save();g.translate(x,y);g.rotate(angle)
  put(g,im.crVIP,0,0,w,h)
  if(ms>0&&ms<360&&!reduced){
   g.scale(w/360,h/321);g.translate(-180,-160.5);clip(g,0,0,360,321)
   const t=ms/360,k=sin(t*PI)
   g.globalAlpha*=k
   const glow=g.createRadialGradient(180,21,3,180,21,78)
   glow.addColorStop(0,'#fffdef');glow.addColorStop(1,'#fff19300')
   g.fillStyle=glow;g.fillRect(101,0,158,100)
   g.translate(180,24);g.scale(.47+.53*k,.47+.53*k)
   g.fillStyle='#fffef4';g.beginPath();g.moveTo(0,-24)
   g.quadraticCurveTo(6,-6,45,1);g.quadraticCurveTo(7,9,0,56)
   g.quadraticCurveTo(-7,8,-45,1);g.quadraticCurveTo(-6,-7,0,-24);g.fill()
  }
  g.restore();return 0
 }
 function bell(g,im,{x,y,w,ms=-1,reduced=false,locked=false}){
  g.save();g.translate(x,y);clip(g,-w/2,-w/2,w,w)
  const k=!reduced&&ms>=0&&ms<460?sin(ms/460*PI*3)*(1-ms/460):0
  g.save();g.translate(locked?-.088*w:0,locked?-.07*w:0);g.rotate(k*.24)
  put(g,im.crBell,0,0,w*(locked?.86:1));g.restore()
  if(locked)put(g,im.crArrows,w*.195,w*.212,w*.61,w*.51)
  g.restore();return 0
 }
 function van(g,im,{x,y,w,ms=0,reduced=false}){
  const v=ease((ms-3000)/400),k=reduced?0:v
  g.save();g.translate(x,y);g.scale(w/483,w/483);clip(g,-241.5,-193.2,483,386.4)
  // B02 tricycle faces the infeed. Only the wheel hubs turn as it restarts.
  g.scale(-.836,.836);g.translate(-241.5,-219)
  g.drawImage(im.crWheels,0,0)
  for(const [a,b,r] of [[94,352,23],[386,375,24]]){
   g.save();g.translate(a,b);g.scale(.76,1);g.rotate(k*PI*1.35)
   g.lineWidth=9;g.lineCap='round';g.strokeStyle='#8b664a'
   g.beginPath();g.moveTo(0,-r*.59);g.lineTo(0,-r);g.stroke();g.restore()
  }
  const stopped=ms>=0&&ms<3000
  const nod=reduced?0:stopped?sin(min(1,ms/180)*PI)*5:sin(k*PI*2)*4
  g.drawImage(im.crVan,0,nod)
  if(stopped)g.drawImage(im.crService,13,96+nod,155,155)
  g.restore();return 0
 }
 function seal(g,im,{rect,ms=-1,reduced=false,pressed=false}){
  const [x,y,w,h]=rect
  const intro=!reduced&&ms>=0?1-ease(ms/130):0
  g.save();clip(g,x,y,w,h)
  g.translate(x+w/2,y+h/2+(!reduced&&pressed?1.1:0))
  g.scale(1-.055*intro-(pressed&&!reduced?.016:0),1-.1*intro-(pressed&&!reduced?.056:0))
  put(g,im.crSeal,0,0,w,h)
  if(pressed){g.fillStyle='#6c300744';g.beginPath();g.roundRect(-w*.455,-h*.424,w*.91,h*.8,h*.18);g.fill()}
  const t='清仓',size=min(19,h*.55)
  g.fillStyle=g.strokeStyle='#35251f';g.lineJoin='round';g.lineWidth=size*.019
  g.font='700 '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
  g.textAlign='center';g.textBaseline='alphabetic'
  const m=g.measureText(t),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5-h*.045
  g.strokeText(t,0,base);g.fillText(t,0,base)
  g.restore();return 0
 }
 const api={files,parcel,bell,van,seal}
 root.CrownFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

