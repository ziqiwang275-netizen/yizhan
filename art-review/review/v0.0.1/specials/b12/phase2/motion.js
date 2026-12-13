// ENV-01 and ENV-02. Distances in the original B06 prop coordinate systems.
// Only the small exposed region is repainted. The opaque plate stays at rest.
;(function(root){
 'use strict'
 const {min,max,sin,cos,PI}=Math,period=root.ShopFocus.period
 const ease=x=>.5-.5*cos(PI*min(1,max(0,x)))
 const arc=(t,a,b,c)=>ease((t-a)/(b-a))*ease((c-t)/(c-b))
 function sample(theme,ms,amount=1){
  const t=(ms%period+period)%period,k=min(1,max(0,amount))
  if(theme==='promo'){
   // The tip catches first. The bend propagates back along the strip and
   // unrolls onto the sill before the short second lift.
   const tip=x=>arc(x,840,1780,2720)+.14*arc(x,2510,2870,3410)+.46*arc(x,6870,7720,8620)
   return {tip:tip(t)*k,curl:tip(t-157)*k}
  }
  // The two broad overlapping hems are read together. Keep the follow-up
  // gust quieter than the narrower tape while retaining the stitched edge.
  const lift=x=>.42*(arc(x,1230,2590,4040)-.115*arc(x,3910,4320,4990)+
   .32*arc(x,7120,8060,9110)-.035*arc(x,9030,9420,10000))
  // The neighboring hem takes up the slack a little later.
  return {first:k*lift(t),next:k*.79*lift(t-263)}
 }
 function gradient(g,x,y,u,v,colors){
  const grad=g.createLinearGradient(x,y,u,v)
  colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color))
  return grad
 }
 function stroke(g,color,w){
  g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=color;g.stroke()
 }
 function loose(g,{tip:a,curl:b}){
  // Same tangent and glued end as afternoon/source/props.cjs::reels.
  const u=37.4-2.7*a*a-.4*b,v=30.3-7.65*a,heel=30.1-2.65*b
  const upper=()=>{
   g.moveTo(6.9,23);g.bezierCurveTo(12,31,16,28,21,27.1)
   g.quadraticCurveTo(29-1.25*b,25.7-.36*b,35-3.7*a*a,28.9-8.5*a)
   g.lineTo(u,v)
  }
  const lower=()=>{
   g.quadraticCurveTo(32.7-.88*b,29.2-5*b,28.8-.64*b,heel)
   g.quadraticCurveTo(18.4,32.9,14,30)
  }
  g.save()
  // Short contact remains under the roll. The shadow of the raised end
  // becomes lighter, further right and broader across the wooden ledge.
  g.translate(28+2.1*a,30.5+.38*a);g.scale(12+.96*a,1.25+1.02*a)
  const dark=g.createRadialGradient(0,0,0,0,0,1)
  dark.addColorStop(0,'rgba(117,56,22,'+(.45-.26*a)+')')
  dark.addColorStop(1,'rgba(117,56,22,0)')
  g.fillStyle=dark;g.fillRect(-1,-1,2,2);g.restore()
  g.save()
  g.beginPath();upper();lower();g.closePath()
  g.shadowColor='rgba(111,54,17,.36)';g.shadowOffsetX=1.2*a;g.shadowOffsetY=2.4+3*a;g.shadowBlur=2.6+2*a
  g.fillStyle=gradient(g,23,26,24+2*b,32,['#ffda82','#ffeab6','#e9ad5d']);g.fill()
  g.restore()
  g.save();g.clip()
  const fold=gradient(g,22,27,36-a,28,['#fff5bd00','#ebae5d','#d18137','#ffe39b','#fff6cb'])
  g.fillStyle=fold;g.globalAlpha=.87*b;g.fillRect(19,14,20,21);g.restore()
  g.beginPath();g.moveTo(u,v);lower();stroke(g,'#a85f2e',.55)
  g.beginPath();g.moveTo(14.3,28.1);g.quadraticCurveTo(17.8,27.8,21,27.33)
  g.quadraticCurveTo(29-1.25*b,25.95-.36*b,35-3.7*a*a,29.12-8.5*a)
  stroke(g,'#fff5c4',.72)
  g.beginPath();g.moveTo(35-3.7*a*a,28.9-8.5*a);g.lineTo(u,v)
  stroke(g,'#ffefad',.73)
 }
 function hems(g,{first,next}){
  // The two top seams and the shared stitch do not separate. Only the hanging
  // lobes roll up. Redraw the static third panel in front to preserve the overlap.
  const colors=[['#d9f8e7','#7bdcc3','#3cac96','#237266'],['#ffffed','#cbf1d2','#9ddfc0','#45a184']]
  for(let i=8;i<=10;i++){
   const n=i===8?first:i===9?next:0
   const h=14+(i-5)*1.46,sk=(i-5)*.81
   const a=h-6-(i===8?0:2.25*(i===9?first:next))
   const b=h-6-2.25*n,dx=1.65*n
   g.save();g.translate(31*i+7,0)
   g.beginPath();g.moveTo(sk,-3);g.lineTo(32+sk,-3);g.lineTo(32,b)
   g.bezierCurveTo(32+dx,h+8-8.65*n,dx,h+9-7.7*n,0,a);g.closePath()
   g.shadowOffsetY=2+2.8*n;g.shadowOffsetX=1.5*n;g.shadowBlur=1.8+3.2*n
   g.shadowColor='#324c4366'
   g.fillStyle=gradient(g,0,-5,0,h+5-6*n,colors[i%2]);g.fill()
   g.shadowColor='transparent'
   g.save();g.clip()
   // A reflected strip of mint on the rolled underside, lit from upper left.
   if(n>0){
    g.beginPath();g.moveTo(0,a)
    g.bezierCurveTo(dx,h+8-10*n,32+dx,h+8-11*n,32,b)
    g.lineTo(32,h+10);g.lineTo(0,h+10);g.closePath()
    g.globalAlpha=.61*n
    g.fillStyle=gradient(g,0,0,32,0,['#3c977b','#bef5d5','#66c7ac','#297962']);g.fill()
   }
   g.restore()
   g.beginPath();g.moveTo(2+sk,0);g.lineTo(2,a)
   g.quadraticCurveTo(2+dx,h+2-6.3*n,13+dx,h+2-6.38*n)
   stroke(g,'#edfff581',1.1)
   g.restore()
  }
 }
 function alphaMask(g,theme,w,h){
  g.globalCompositeOperation='destination-in'
  for(const axis of [0,1]){
   const span=axis?h:w,fade=axis?(theme==='fresh'?15:8):13
   const grad=g.createLinearGradient(0,0,axis?0:w,axis?h:0)
   grad.addColorStop(0,'#0000');grad.addColorStop(fade/span,'#000')
   grad.addColorStop(1-8/span,'#000');grad.addColorStop(1,'#0000')
   g.fillStyle=grad;g.fillRect(0,0,w,h)
  }
 }
 function layer(theme,layout,img,make){
  const [x,y,w,h]=layout.box,[ox,oy,s]=layout.origin
  const c=make(w*3,h*3),g=c.getContext('2d')
  function draw(screen,ms,amount){
   const pose=sample(theme,ms,amount)
   const amplitude=max(...Object.values(pose).map(Math.abs))
   if(amplitude<.001)return false
   g.save();g.clearRect(0,0,c.width,c.height);g.drawImage(img,0,0)
   g.save();g.scale(3,3);g.translate(ox-x,oy-y);g.scale(s,s)
   if(theme==='promo')loose(g,pose)
   else hems(g,pose)
   g.restore()
   alphaMask(g,theme,c.width,c.height);g.restore()
   screen.save()
   screen.globalAlpha*=ease(amplitude*5)
   screen.drawImage(c,x,y,w,h)
   screen.restore()
   return true
  }
  return {draw,box:layout.box}
 }
 root.ShopWind={sample,layer,period}
})(globalThis)
