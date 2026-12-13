'use strict'
// One activated sandglass for the static dock, pressure recording and prop demo.
// The face uses the clay tile of the resting control. Seconds and stock stay live.
;(function(root){
 const {min,max,ceil}=Math
 const skin=tile=>tile('sky',104,70,18)
 function panel(g,x,y,w,h,r,colors){
  const fill=g.createLinearGradient(x,y,x+.24*w,y+h)
  colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color))
  g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function label(g,word,x,y,size,width){
  g.font='800 '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
  g.fillStyle='#35251f';g.textAlign='center';g.textBaseline='alphabetic'
  const m=g.measureText(word)
  g.fillText(word,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,width)
 }
 function draw(g,{icon,clay},rect,s,{seconds=0,amount,pressed=0,low=false,snap=0}){
  const [x,y,w,h]=rect,cx=x+w/2,active=seconds>0,r=min(18*s,h*.27)
  const push=low?0:pressed*min(1.8*s,h*.035),top=y+push
  g.save()
  // Keep the blue face and raised edge. Only the narrow clasp changes colour.
  if(active){
   panel(g,x-2*s,y-2*s,w+4*s,h+4.5*s,r+2*s,['#25856a','#135a4a'])
   panel(g,x-1.3*s,y-1.4*s,w+2.3*s,h+2.3*s,r+1.2*s,['#bef9d5','#79cdb3','#288263'])
  }
  if(pressed)panel(g,x,y,w,h,r,['#407886','#6ba8bf'])
  g.drawImage(clay,x,top,w,h-push)
  if(pressed){
   g.save();g.globalAlpha=pressed*.13
   panel(g,x,top,w,h-push,r,['#3b3b27','#553621'])
   g.restore()
   if(low){g.beginPath();g.roundRect(x+1,y+1,w-2,h-2,r);g.strokeStyle='#5d5444';g.lineWidth=2;g.stroke()}
  }
  const size=min(49*s,h*.555),cy=top+h*.328,ratio=icon.width/icon.height
  const pulse=low?0:snap
  g.save()
  g.translate(cx-(active?11:1)*s,cy+2*s*pulse)
  g.rotate(pulse*.15);g.scale(1+.045*pulse,1-.12*pulse)
  g.shadowColor='#64260660';g.shadowBlur=2.6*s*g.getTransform().a;g.shadowOffsetY=1.7*s*g.getTransform().a
  g.drawImage(icon,-size*ratio/2,-size/2,size*ratio,size)
  g.restore()
  if(active){
   const d=min(16*s,h*.24),u=cx+min(7*s,size*.43-10*s)
   for(const dx of [0,6*s])panel(g,u+dx,cy-d*.48,3.8*s,d,1.9*s,['#17735c','#10493d'])
  }
  const name=active?'停带 '+ceil(seconds)+'s':amount?'喘息':'喘息用尽'
  label(g,name,cx,top+h*.757,active?min(15.5*s,h*.275):min(18*s,h*.287),w-6*s)
  const d=min(24*s,h*.38),bw=d+(active?12:1)*s,bx=x+w-bw,by=top-.13*d
  panel(g,bx,by,bw,d+1.1*s,d/2,['#d8ad73','#ad7543'])
  panel(g,bx,by,bw,d-1.1*s,d/2,['#fffef8','#fff3dd','#f2d1a6'])
  label(g,String(amount)+(active?'次':''),bx+bw/2,by+d*.456,active?12.5*s:max(12*s,d*.664),bw-3*s)
  g.restore()
 }
 const api={skin,draw}
 root.BreathFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
