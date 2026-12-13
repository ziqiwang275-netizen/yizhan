'use strict'
// B05 art only. The owner decides which item occupies the pan and when it flies out.
;(function(root){
 const files={
   weighHeavy:'png/heavy.png',weighDeck:'parts/deck.png',weighPan:'parts/pan.png',
   weighDial:'parts/dial.png',weighHand:'parts/hand.png',
   weighLock:'../../../B01/v0.0.1/foundation/icons/png/lock.png',
   weighCross:'../../../B01/v0.0.1/foundation/icons/png/error.png'
 }
 const {min,max,PI}=Math,clamp=v=>max(0,min(1,v))
 function ease(v){const t=clamp(v);return t*t*(3-2*t)}
 function put(g,p,x,y,w,h){g.drawImage(p,x-w/2,y-h/2,w,h)}
 function round(g,x,y,w,h,r,c){
   g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function text(g,value,x,y,size,limit,c='#35251f'){
   g.save();g.font='700 '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
   g.fillStyle=g.strokeStyle=c;g.lineJoin='round';g.lineWidth=.019*size
   g.textAlign='center';g.textBaseline='alphabetic'
   const m=g.measureText(value),b=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
   g.strokeText(value,x,b,limit);g.fillText(value,x,b,limit);g.restore()
 }
 function anchor([x,y,w,h]){
   const size=.23*w
   return {x:x+w*.201,y:y+h*.69-size*.4455,w:size,h:size*.891}
 }
 function parcel(g,im,{x,y,w,h=.891*w,angle=0,reduced=false}){
   g.save();g.translate(x,y);g.rotate(angle);put(g,im.weighHeavy,0,0,w,h);g.restore()
   return 0
 }
 function draw(g,im,{rect,ms=-1,locked=false,label='西区',pic,reduced=false,hover=false,error=''}){
   const [x,y,w,h]=rect,a=anchor(rect)
   const waiting=ms>=800&&locked,weighing=ms>=0&&ms<800,occupied=weighing||waiting
   const release=ms>=800&&!locked
   const sink=occupied?(reduced?1:ease(ms/85)+.13*(ease(ms/85)-ease((ms-85)/80))):
     release&&!reduced?1-ease((ms-800)/110)-.12*(ease((ms-800)/110)-ease((ms-910)/85)):0
   const progress=weighing?ms/800:waiting?1:release&&!reduced?1-ease((ms-800)/175):0
   g.save()
   g.beginPath();g.rect(x,y,w,h);g.clip()
   g.translate(x,y);g.scale(w/150,h/50)
   g.drawImage(im.weighDeck,0,0,150,50)
   const foot=31+3.5*sink,cx=30.15,aspect=w/(3*h)
   put(g,im.weighPan,cx,foot+1,53,17)
   if(occupied){
     const size=a.w*150/w,ph=a.h*50/h*(1-.06*max(0,1-sink))
     g.beginPath();g.ellipse(cx,foot,size*.57,2.5,0,0,2*PI);g.fillStyle='#48322786';g.fill()
     // Unrevealed items never request a region texture or a destination name.
     put(g,waiting&&pic?pic:im.weighHeavy,cx,foot-ph/2,size,ph)
   }
   if(error){
     const cy=waiting?14:occupied?20:23
     put(g,im.weighCross,66,cy,16,16*aspect)
     text(g,error,109,cy,13.4,65,'#932b26')
     if(waiting){
       put(g,im.weighLock,67,29,13,13*aspect)
       text(g,'等'+label+'解锁',108,29,12,64,'#214452')
     }
   }else if(waiting){
     put(g,im.weighLock,67.5,21,19,19*aspect)
     text(g,'等'+label+'解锁',109,21,13.5,63,'#214452')
   }else{
     const cy=weighing?20:22,sz=weighing?31:35
     put(g,im.weighDial,75,cy,sz,sz*aspect)
     g.save();g.translate(75,cy+sz*.112*aspect);g.scale(1,aspect)
     g.rotate((progress*2-1)*1.13)
     g.drawImage(im.weighHand,-sz*.109,-sz*.401,sz*.218,sz*.515);g.restore()
     text(g,weighing?'称重中':'磅秤',117.5,cy+.2,weighing?14.9:17.7,46)
   }
   if(occupied){
     round(g,58,36,82,6,3,'#345664')
     if(progress>0)round(g,59,37,80*progress,4,min(2,40*progress),'#ffdc72')
   }
   if(hover&&!error&&!occupied){
     g.beginPath();g.roundRect(2.3,2.3,145.4,44.6,12)
     g.lineWidth=3.3;g.strokeStyle='#874315';g.stroke()
     g.lineWidth=2;g.setLineDash([6,4]);g.strokeStyle='#fff5a0';g.stroke()
   }
   g.restore();return 0
 }
 const api={files,parcel,draw,anchor}
 root.WeighFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
