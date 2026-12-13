// FX assets only. The caller owns hit testing, reinforcement and scoring.
;(function(root){
'use strict'
const files={
 fragZone0:'../../../B03/v0.0.1/packages/region_0.png',
 fragZone1:'../../../B03/v0.0.1/packages/region_1.png',
 fragZone2:'../../../B03/v0.0.1/packages/region_2.png',
 fragGuard:'parts/corners.png',fragCup:'parts/cup.png',
 fragSleeve:'parts/sleeve_ready.png',fragBubble:'parts/bubble.png'
}
const {min,max,sin,PI}=Math
const ramp=(v,a,b)=>max(0,min(1,(v-a)/(b-a)))
const pulse=(ms,a,b)=>sin(PI*ramp(ms,a,b))
const cells=[
 [124,305,13],[180,305,14],[232,305,13],
 [32,253,23],[327,253,23],[31,196,25],[328,196,25],
 [31,140,23],[328,140,23],
 [49,71,24],[114,71,24],[180,71,25],
 [83,23,15],[148,23,15],[213,23,15]
]
// One continuous wrap rising from the bottom. The face of the film has
// a pre-cut transparent waybill window. All edge effects honour it too.
function wrap(g,im,p,reduced){
 if(p<=0)return
 g.save()
 const moving=p<1&&!reduced
 const y=355-365*p,slope=.081
 if(moving){
   g.beginPath();g.moveTo(0,y);g.lineTo(360,y-360*slope)
   g.lineTo(360,321);g.lineTo(0,321);g.closePath();g.clip()
 }
 if(reduced)g.globalAlpha*=p
 g.drawImage(im.fragSleeve,0,0,360,321)
 // Only bubbles crossing the fold move. The resting studs are baked once
 // into the transparent film to avoid one draw per bubble per cabinet slot.
 if(moving)for(const [x,b,r] of cells){
   const t=ramp(b+x*slope-y,-3,32)
   if(t===0||t===1)continue
   const k=r*(1+.13*pulse(t,0,1))
   g.drawImage(im.fragBubble,x-k,b-k,k*2,k*2)
 }
 if(moving){
   // Soft folded lip immediately behind the leading edge.
   g.beginPath();g.roundRect(1,6,358,313,56);g.roundRect(58,101,244,195,33)
   g.clip('evenodd')
   const light=g.createLinearGradient(0,y,2,y+20)
   light.addColorStop(0,'#124e75a0');light.addColorStop(.16,'#e6feff')
   light.addColorStop(.45,'#bcf4ffba');light.addColorStop(1,'#c1faff00')
   g.beginPath();g.moveTo(0,y);g.lineTo(360,y-360*slope)
   g.lineTo(360,y-360*slope+20);g.lineTo(0,y+20);g.closePath()
   g.fillStyle=light;g.fill()
 }
 g.restore()
}
function glint(g,x,y,r){
 g.save();g.translate(x,y)
 g.beginPath();g.moveTo(0,-r)
 // Avoid rotating a live path. Canvas implementations disagree on when to apply it.
 const u=.18*r,v=.16*r,k=.84*r
 g.quadraticCurveTo(u,-v,k,0);g.quadraticCurveTo(u,v,0,r)
 g.quadraticCurveTo(-u,v,-k,0);g.quadraticCurveTo(-u,-v,0,-r)
 g.closePath();g.lineWidth=3.5;g.strokeStyle='#d4902b';g.lineJoin='round';g.stroke()
 g.fillStyle='#fff5a6';g.fill();g.restore()
}
function draw(g,im,{x,y,w,h=w*.891,zone=0,progress=0,done=false,age=-1,reduced=false,angle=0}){
 const p=done?1:ramp(progress,0,1)
 const active=done&&age>=0&&!reduced&&age<180
 const settle=active?.055*pulse(age,0,94):0
 const parcel=im['fragZone'+zone]
 let live=0
 g.save();g.translate(x,y);g.rotate(angle)
 g.scale(w/360,h/321);g.translate(-180,-160.5)
 // Fold compression about the contact line. Never change the assigned footprint.
 g.translate(0,321*settle);g.scale(1,1-settle)
 g.drawImage(parcel,0,0,360,321)
 g.drawImage(im.fragGuard,0,0,360,321)
 wrap(g,im,p,reduced)
 g.drawImage(im.fragCup,238,0,119,109)
 if(active){
   for(const [cx,cy,a,r] of [[75,78,0,26],[206,46,27,20]]){
     if(age<=a||age>=a+150)continue
     const u=(age-a)/150
     glint(g,cx+12*u,cy-21*u,r*pulse(u,0,1));live++
   }
 }
 g.restore()
 return live
}
const api={files,draw}
if(typeof module==='object'&&module.exports){
 // Export the shared mould data for the offline PNG builder, not the web preview.
 Object.defineProperty(api,'studs',{value:cells})
}
root.FragileFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
