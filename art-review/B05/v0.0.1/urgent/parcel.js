'use strict'
// Pure illustration layer. The caller owns time, pause, hit tests and timeout costs.
;(function(root){
 const files={rushLeft:'parts/wing_l.png',rushRight:'parts/wing_r.png',rushBolt:'parts/bolt.png'}
 const {min,max,PI,cos,sin}=Math
 const clamp=(n,a,b)=>max(a,min(b,n))
 function plate(g,x,y,w,h,r,color){
   g.fillStyle=color
   g.beginPath()
   g.roundRect(x,y,w,h,r)
   g.fill()
 }
 function deadline(g,o,x,y,w,h,angle,ratio,critical,seconds,dragging){
   // B04 shoulder clock, now parked above the lid on the packed single lane.
   // The complete plate, including its lower lip, stays clear of the callouts.
   // A short single belt has only 24.8 logical pixels above the lid.
   const s=o.s,size=16,width=seconds<10?32:38,height=22.25
   const [,head,,headH]=o.layout.heads[0]
   const halfX=.5*(w*Math.abs(cos(angle))+h*Math.abs(sin(angle)))
   const halfY=.5*(h*Math.abs(cos(angle))+w*Math.abs(sin(angle)))
   let top=y-halfY-height-1.4*s, left=x-width/2
   const overHeader=top<head+headH+1&&top+height>head-1
   if(top<o.work+1 || overHeader){
     // At the top limit turn the timer inwards, away from the screen edge.
     const dir=x+halfX+width+4>o.W?-1:1
     left=dir>0?x+halfX+1.5:x-halfX-width-1.5
     if(overHeader)top=y>=head+headH?head+headH+1.4:head-height-1.4
     else top=o.work+1
   }
   left=clamp(left,1,o.W-width-1)
   top=clamp(top,o.work+1,o.shelfEnd-height)
   const face=height-1.25
   const color=g.createLinearGradient(0,top,0,top+face)
   color.addColorStop(0,critical?'#c03b2d':'#a6530b')
   color.addColorStop(1,critical?'#94221c':'#7a370d')
   plate(g,left,top+1.25,width,face,face*.34,critical?'#74221a':'#713a11')
   plate(g,left,top,width,face,face*.34,color)
   plate(g,left+3,top+.4,width-6,1.25,.6,critical?'#ff9980':'#ffca77')
   const value=seconds+'s'
   g.fillStyle='#fff'
   g.textAlign='center'
   g.textBaseline='alphabetic'
   g.font='bold '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
   const m=g.measureText(value)
   g.fillText(value,left+width*.5,top+face*.5-1.6+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,width-5)
   const a=left+4,length=width-8,base=top+face-3.8
   plate(g,a,base,length,2.8,1.4,'#471912')
   plate(g,a,base,max(1.3,length*ratio),2.8,1.4,'#ffea83')
   if(critical)for(const k of [.35,.66])plate(g,a+length*k-.65,base-.65,1.3,4,.6,'#fff5d3')
   return [left,top,width,height]
 }
 function expiredClock(g,o,x,y,w,age,reduced){
   const u=age/(reduced?130:180)
   if(u>=1)return
   // One interrupted dial, with no reward sparkles or surviving box silhouette.
   const radius=min(16*o.s,w*.362)
   g.translate(x,y)
   g.scale(radius,radius)
   g.globalAlpha*=reduced?1-u:1-u*u
   g.lineJoin='round'
   g.lineCap='round'
   const r=reduced?.84:.62+.38*(1-(1-u)**2)
   for(const [size,paint] of [[.32,'#fff1ca'],[.18,'#a52924']]){
     g.lineWidth=size
     g.strokeStyle=paint
     g.beginPath()
     for(const a of [0,PI]){
       const v=.18+(reduced?.15:u*.48)
       g.moveTo(cos(a+v)*r,sin(a+v)*r)
       g.arc(0,0,r,a+v,a+PI-v)
     }
     g.moveTo(0,-.3);g.lineTo(0,0);g.lineTo(.25,.14)
     g.stroke()
   }
 }
 function draw(g,im,{o,x,y,w,h=w*.891,angle=0,pic,left,total,expired=-1,stopped=false,reduced=false,dragging=false}){
   if(expired>=0||left<=0){
     if(expired>=0){g.save();expiredClock(g,o,x,y,w,expired,reduced);g.restore()}
     return {badge:null,critical:false,seconds:0}
   }
   // No local clock: stopped and moving frames with the same inputs are identical.
   const seconds=Math.ceil(left),ratio=clamp(left/total,0,1)
   const critical=left<total*.35
   const tilt=reduced?0:angle
   g.save()
   g.save()
   if(tilt){g.translate(x,y);g.rotate(tilt);g.translate(-x,-y)}
   g.drawImage(pic,x-w/2,y-h/2,w,h)
   g.translate(x-w/2,y-h/2)
   g.scale(w/360,h/321)
   g.drawImage(im.rushLeft,5,2,120,80)
   g.drawImage(im.rushRight,126,2,120,80)
   g.drawImage(im.rushBolt,254,-1,98,88)
   g.restore()
   const badge=deadline(g,o,x,y,w,h,tilt,ratio,critical,seconds,dragging)
   g.restore()
   return {badge,critical,seconds}
 }
 const api={files,draw}
 if(typeof module==='object'&&module.exports)module.exports=api
 root.UrgentFX=api
})(globalThis)
