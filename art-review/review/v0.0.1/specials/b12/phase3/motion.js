// ENV-03 / ENV-04. A fixed cord with two pendant sockets, or a telescopic clamp.
// The three-times local surface is allocated once per scene. No full-screen filter.
;(function(root){
 'use strict'
 const {min,max,abs,cos,PI}=Math,period=root.ShopFocus.period
 const ease=x=>.5-.5*cos(PI*min(1,max(0,x)))
 const arc=(t,a,b,c)=>ease((t-a)/(b-a))*ease((c-t)/(c-b))
 function sample(theme,ms,amount=1){
  const t=(ms%period+period)%period,k=min(1,max(0,amount))
  if(theme==='night'){
   // A soft gust travels left to right. Angles are radians. The emitter and its
   // diffuse pool are one physical piece, with no gain, tint or blink track.
   const gust=x=>arc(x,660,1520,2190)-.42*arc(x,2190,2790,3370)+
    .14*arc(x,3370,3920,4510)-.40*arc(x,6840,7550,8180)+.12*arc(x,8180,8780,9420)
   return {a:-.222*k*gust(t),b:-.168*k*gust(t-184)}
  }
  // One unhurried seating stroke in 10.8 s. The two jaws first take the load.
  // Keep the upper U and its axle rigid. Distances use the 256-unit picker mould.
  const stroke=(x)=>ease((x-1110)/1250)*ease((4440-x)/1440)
  return {jaw:10.5*k*stroke(t),load:10.5*k*stroke(t-52)}
 }
 function lampPair(g,{origin,s},im,{a,b}){
  for(const [i,[x,y]]of origin.entries()){
   g.save();g.translate(x,y-10*s);g.rotate(i?b:a)
   g.drawImage(im['lamp'+i],-18*s,-8*s,36*s,36*s)
   g.restore()
  }
 }
 function enamel(g,img,x,y,w,h,mist){
  // Transparent glass tint from the B06d window painter.
  g.save();g.clearRect(0,0,g.canvas.width,g.canvas.height)
  g.drawImage(img,x,y,w,h)
  g.globalCompositeOperation='source-atop';g.fillStyle=mist
  g.fillRect(0,0,g.canvas.width,g.canvas.height);g.restore()
 }
 function layer(theme,geom,im,make){
  const [x,y,w,h]=geom.box,W=3*w,H=3*h
  const c=make(W,H),g=c.getContext('2d')
  const part=theme==='mega'?make(W,H):null,p=part?.getContext('2d')
  let fog
  if(p){
   fog=p.createLinearGradient(0,-3*y,0,3*(geom.ceiling-y))
   ;['#e5ffff0d','#eefdfd27','#c4edfa30'].forEach((v,i)=>fog.addColorStop(i/2,v))
  }
  const fades=[W,H].map((n,i)=>{
   const f=g.createLinearGradient(0,0,i?0:W,i?H:0),span=theme==='night'?12:6
   f.addColorStop(0,'#0000');f.addColorStop(span/n,'#000')
   f.addColorStop(1-span/n,'#000');f.addColorStop(1,'#0000')
   return f
  })
  function picker({jaw,load}){
   const [u,v,d]=geom.origin,k=3*d/256,left=3*(u-x)+138*k,top=3*(v-y)+168*k
   g.save()
   // The bed shadow contracts as the tote approaches the shelf. It never covers
   // the rail, which stays in the static B06 plate.
   g.translate(left+56*k,3*(v-y+.938*d));g.scale((56-.48*load)*k,7*k)
   const contact=g.createRadialGradient(0,0,0,0,0,1)
   contact.addColorStop(0,'rgba(32,78,104,'+(.10+.009*load)+')')
   contact.addColorStop(1,'#204e6800');g.fillStyle=contact;g.fillRect(-1,-1,2,2);g.restore()
   enamel(p,im.tote,left,top+load*k,112*k,74*k,fog)
   g.save();g.shadowColor='#2252754d';g.shadowBlur=3;g.shadowOffsetY=3
   g.drawImage(part,0,0);g.restore()
   enamel(p,im.grip,left,top+jaw*k,112*k,74*k,fog)
   g.drawImage(part,0,0)
  }
  function draw(screen,ms,amount){
   const pose=sample(theme,ms,amount)
   const travel=theme==='night'?10*max(abs(pose.a),abs(pose.b)):max(pose.jaw,pose.load)*geom.origin[2]/256
   if(travel<.001)return false
   g.save();g.clearRect(0,0,W,H);g.drawImage(im.background,0,0)
   if(theme==='night'){
    g.save();g.scale(3,3);g.translate(-x,-y);lampPair(g,geom,im,pose);g.restore()
   }else picker(pose)
   g.globalCompositeOperation='destination-in'
   for(const f of fades){g.fillStyle=f;g.fillRect(0,0,W,H)}
   g.restore()
   // Cross the small lossless-to-compressed seam only while the displacement
   // is subpixel. Rest and accessibility modes always use the original plate.
   screen.save();screen.globalAlpha*=ease(travel/.55)
   screen.drawImage(c,x,y,w,h);screen.restore()
   return true
  }
  return {draw,box:geom.box}
 }
 root.ShopWind={sample,layer,period}
})(globalThis)
