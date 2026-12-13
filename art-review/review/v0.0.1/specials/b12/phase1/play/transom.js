// Community station, chapter 2. Logical phone pixels, no timers or sprite atlas.
;(function(root){
 'use strict'
 const {sin,cos,PI,max,min}=Math
 const clamp=x=>max(0,min(1,x))
 const rise=x=>(1-cos(PI*clamp(x)))/2
 const span=(t,a,b,c,d)=>rise((t-a)/(b-a))*rise((d-t)/(d-c))

 // Edges sit inside the wood of B03/source/bench.cjs, including the soft shadow.
 function panes({W,s,hud}){
  const top=7*s,bottom=hud.y-20*s,rail=W*.315
  return {top,bottom,left:rail-1.5*s,right:rail+9*s}
 }
 function pose(o,ms){
  const {W,s,inset}=o,{top,bottom}=panes(o)
  const t=(ms%10800+10800)%10800
  const u=clamp((t-2360)/2480)
  // The first push takes the leaf past the jamb. A short updraft checks its fall;
  // a final yaw exposes its underside before it slips behind the sill.
  const wave=2*PI*u,drift=.5-.5*cos(PI*u)
  // Shorten the path across the sky and ease through the open pane.
  const x=W*(.292+.21*drift+.011*sin(wave))
  const progress=u+.065*sin(wave)-.009*sin(2*wave)
  // At mid-flight the entire blade fits between the safe inset and the sill.
  // Preserve entry/exit behind the rails without a per-screen snap or hard clamp.
  const y=top-10*s+(bottom-top+20*s)*progress+.5*(inset-top)*sin(PI*progress)
  const yaw=.34-.57*sin(wave-.72)+.11*sin(2*wave+.4)
  const turn=cos(wave+.27)
  const shine=span(t,2430,3190,3520,4760)+.42*span(t,8450,9200,9290,10300)
  return {x,y,yaw,turn,shine,drift,leaf:u>0&&u<1}
 }

 function light(g,x,y,r,opacity){
  g.save()
  g.globalAlpha*=opacity
  const glaze=g.createRadialGradient(x,y,0,x,y,r)
  glaze.addColorStop(0,'#fff5b6')
  glaze.addColorStop(.47,'rgba(255,237,161,.51)')
  glaze.addColorStop(1,'rgba(255,237,161,0)')
  g.fillStyle=glaze;g.fillRect(x-r,y-r,r*2,r*2)
  g.restore()
 }
 function leaf(g,p,s){
  // Two curved faces meet along the midrib. A narrow, visible rim at edge-on
  // angles prevents a one-frame pop when the broad blade turns over.
  const face=(1+p.turn)*.5,depth=.19+.81*Math.abs(p.turn)
  g.translate(p.x,p.y);g.rotate(p.yaw);g.scale(s,s)
  g.globalAlpha*=.72
  g.lineCap='round'
  g.strokeStyle='#817545';g.lineWidth=.83
  g.beginPath();g.moveTo(-10.9,1.3);g.quadraticCurveTo(-9,.6,-6.6,-.5);g.stroke()
  g.scale(1,depth)
  const edge=g.createLinearGradient(-4,-4,1,5)
  const rgb=(r,g,b)=>'rgb('+[r,g,b].map(v=>Math.round(v)).join(',')+')'
  edge.addColorStop(0,rgb(187-21*face,202-18*face,119-24*face))
  edge.addColorStop(.4,rgb(144-15*face,174-21*face,90-12*face))
  edge.addColorStop(1,'#607f4c')
  g.fillStyle=edge
  g.beginPath();g.moveTo(-7.5,0)
  g.bezierCurveTo(-6.2,-5.3,1.1,-7.2,9.6,-1.2)
  g.quadraticCurveTo(8.9,-.8,8,.4)
  g.bezierCurveTo(2.7,6.8,-3.3,5.4,-7.5,0)
  g.fill()
  g.beginPath();g.moveTo(-7.4,0);g.quadraticCurveTo(.4,-2.1,8.2,-1.2)
  g.strokeStyle='#d5d992';g.lineWidth=.78;g.stroke()
  g.beginPath();g.moveTo(-3,-1);g.quadraticCurveTo(-1,.1,-.6,2.7)
  g.moveTo(.2,-1.4);g.quadraticCurveTo(1.8,-2.9,3.9,-3.2)
  g.strokeStyle='rgba(194,217,147,.65)';g.lineWidth=.56;g.stroke()
 }
 function draw(g,o,{ms,amount}){
  const {W,s}=o,k=clamp(amount)
  if(!k||o.hud.level!==2||o.lanes.length!==1)return
  const p=pose(o,ms)
  if(!p.shine&&!p.leaf)return
  const {top,bottom,left,right}=panes(o),h=bottom-top
  g.save();g.globalAlpha*=k
  if(p.shine){
   // Sun peeking through the tree over the left pane, never onto a label.
   g.save();g.beginPath();g.rect(12*s,top,left-12*s,h);g.clip()
   light(g,(31+40*p.drift)*s,(24+6*p.drift)*s,32*s,.095*p.shine)
   light(g,(49+30*p.drift)*s,top+.65*h,14*s,.09*p.shine)
   g.restore()
  }
  if(p.leaf){
   g.beginPath();g.rect(.254*W,top,left-.254*W,h);g.rect(right,top,.61*W-right,h);g.clip()
   leaf(g,p,s*.92)
  }
  g.restore()
 }
 root.B12Transom={draw,pose,panes}
})(globalThis);
