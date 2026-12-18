'use strict'
// 原版沿用 WindowView 上窗坐标及按帧采样的 windowPose。改版只在上窗内运动。
const {canvas,sprite,joint,glow,oval,shine,beat,ease}=require('./rig.cjs')
const poses=require('path').resolve(process.argv[2],'windows.json')
const track=require(poses),{sin,cos,PI}=Math
function pane(c,key,i,rev){
 const p=track[key][i],t=i*1000/30,a=2*PI*i/324
 const paint=(k,...v)=>sprite(c,'daylight',k,...v)
 const alpha=(v,fn)=>{c.save();c.globalAlpha=v;fn();c.restore()}
 const leaf=(x,y,yaw,depth,opacity,w)=>alpha(opacity,()=>joint(c,x,y,yaw,()=>paint('blade',-w/2,-w*.273,w,w*.546),1,depth))
 const sun=(x,width,power)=>{
   c.save();c.transform(1,0,-.44,1,x,0)
   const g=c.createLinearGradient(-width,0,width,0)
   g.addColorStop(0,'#fff4b300');g.addColorStop(.54,'#fff6c1');g.addColorStop(1,'#fff4b300')
   c.globalAlpha=power;c.fillStyle=g;c.fillRect(-width,0,width*2,55);c.restore()
 }
 paint(key+'Sky',0,0,390,55)
 if(key==='region'){
    if(rev){
      sun(205+51*sin(a),56,.13+.05*sin(a))
      glow(c,42+42*sin(a),6,64,'#ffef9161')
      for(const [start,d,x,k]of [[425,2690,53,1],[6640,2920,205,-1]]){
         const u=(t-start)/d
         if(u>0&&u<1)leaf(x+k*(76*u+6*sin(PI*3*u)),1+55*u-4*sin(PI*4*u),.52+.83*sin(PI*3*u),.17+.83*Math.abs(cos(u*6.7)),.9*beat(u,0,.16,.82,1),16)
      }
    }
    alpha((rev?.31:.12)*p.shine,()=>paint('glint',2+40*p.drift,6*p.drift,58,48))
    leaf(390*p.x,p.y,p.yaw,p.depth,p.alpha,20.24)
 }else if(key==='promo'){
   if(rev){
     sun(140+66*sin(a),35,.29);sun(171+66*sin(a),5,.17)
     for(let j=0;j<11;j++){
        const x=91+(j*47)%140+12*sin(j+a),y=26+16*cos(j*4.12+a*2)
        oval(c,x,y,.95,.95,'#fff8cecc')
     }
     shine(c,330,28,3.5*p.tip)
   }
   joint(c,390*.81,55*.426,0,()=>{
     const w=p.tip,b=p.curl
     const kick=rev?beat(t,2490,2800,2830,3280):0
     for(const [color,width]of [['#a45920',4.2],['#ffde8c',3.4],['#fff2c1',1]]){
       c.beginPath();c.moveTo(20,26)
       c.bezierCurveTo(30,25,43,28-(rev?10:3)*b,52+(rev?6:0)*b,25-(rev?16:9)*w+2*kick)
       c.strokeStyle=color;c.lineWidth=width;c.stroke()
     }
   },1.056,1.056)
 }else if(key==='fresh'){
   for(let j=0;j<2;j++){
    const h=j?p.next:p.first
    joint(c,(.36+j*.09)*390+17.55,-4,rev?-.142*h:0,()=>{
      paint('hem'+j,-17.73,0,35.46,30.25)
    },1,1-(rev?.53:.16/.55)*h)
   }
   if(rev){
     sun(64+25*sin(a*2),43,.17)
     for(const start of [1420,7100]){
       const u=(t-start)/1800
       if(u<=0||u>=1)continue
       c.save();c.beginPath();c.roundRect(300,28,38,23,4);c.clip()
       sun(298+71*ease(u,0,1),7,.49);c.restore()
       shine(c,334,29,3.8*beat(u,.45,.65,.68,.93),'#faffff')
     }
   }
 }else if(key==='night'){
   if(rev){
     for(const [x,y,z]of [[82,21,0],[187,9,1],[32,6,2],[253,28,3],[373,12,4]]){
       shine(c,x,y,2.15*Math.pow(.5+.5*sin(3*a+z*2.45),4),'#fff7c4')
     }
     for(let j=0;j<8;j++){
       const f=PI*j/4
       glow(c,324+28*cos(f),36+28*sin(f),9,'#ffc463'+Math.round(88+77*cos(f-2*a)).toString(16).padStart(2,'0'))
     }
   }
   for(let j=2;j<=3;j++){
     const x=.147+j*.083,y=55*(.04+.24*sin((x-.11)*PI*1.59)),s=42.35
     joint(c,x*390,y,(j===2?p.a:p.b)*(rev?1.88:1),()=>{
       const light=.5+.5*cos(3*a-1.25*j)
       if(rev)glow(c,0,11,22+7*light,'#ff993556')
       paint('lamp'+j%2,-s*.5,-s*.255,s,s)
       if(rev)alpha(.18+light*.49,()=>glow(c,0,10,14,'#fff8afde'))
     })
   }
 }else{
   const s=55/256,x=390*.565+194*s
   const lift=rev?beat(t,1230,2470,2950,4350)+.48*beat(t,6810,7900,8060,9340):0
   const y=205*s-10.5*lift+(rev?0:s*p.jaw)
   if(rev){
     // 让夹具收至关节下沿，不遮挡肘轴。
     glow(c,241,14,10,'#ffe29463')
     alpha(lift,()=>oval(c,241.5,13.4,3.4,3.4,'#a3edbd'))
     sun(65+55*sin(a),23,.23)
   }
   paint('tote',x-56*s,y-37*s+(rev?0:s*(p.load-p.jaw)),112*s,74*s)
   paint('clamp',x-56*s,y-37*s,112*s,74*s)
   c.fillStyle='#d8f1ff26';c.fillRect(0,0,390,55)
 }
 paint('sill',0,52,390,6)
}
module.exports=(key,i,rev)=>canvas(780,110,c=>{c.scale(2,2);pane(c,key,i,rev)})

