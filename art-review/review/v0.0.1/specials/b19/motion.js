'use strict'
// Pointer coordinates always select the column. Only the illustrated carton is lifted.
;((root)=>{
 const M=SortMotion,{hit,mid,clamp,mix}=M
 const rect=p=>[p.x-Math.max(22,p.w/2),p.y-Math.max(22,p.h/2),Math.max(44,p.w),Math.max(44,p.h)]
 function zone(o,[x,y]){
  if(o.scale&&hit(o.scale,x,y))return -3
  return M.target(o,x,y)
 }
 function pos(v,s,b){
  const {o,low}=v,h=s.hand,k=s.back
  if(h&&low&&h.x===h.x0&&h.y===h.y0)return {...h.caught,alpha:1}
  const p=h?M.lift(o,b,h,s.now,low):k?M.tuck(o,b,k,s.now,low):M.belt(o,b)
  // The grip anchor may be outside the screen. Keep the rotated outer corners visible.
  const pad=p.w*.5+4
  p.x=clamp(p.x,pad,o.W-pad)
  if(h&&p.y+p.h/2>h.y-22&&Math.abs(p.x-h.x)<p.w/2+22&&s.now-h.born>125){
   const [,y,,height]=o.layout.heads[0]
   const above=h.y-24-p.h/2
   if(above-p.h/2>=o.work&&!(above+p.h/2>y-3&&above-p.h/2<y+height+3))p.y=above
   else{
    const dx=p.w/2+26
    p.x=h.x<o.W/2?h.x+dx:h.x-dx
   }
  }
  return v.grip25?v.grip25(p,s):p
 }
 function hand(v,s,b,[x,y]){
  s.hand={x,y,x0:x,y0:y,dx:0,born:s.now,moved:s.now,caught:{...b.pos},zone:zone(v.o,[x,y])}
  s.back=null;s.error=''
 }
 function move(v,s,[x,y]){
  const h=s.hand
  if(h)Object.assign(h,{x,y,dx:x-h.x,moved:s.now,zone:zone(v.o,[x,y])})
 }
 function retract(v,s,b,reason,z){
  const duration=v.low?125:{cancel:130,miss:145,wrong:190,locked:150}[reason]
  s.back={pos:pos(v,s,b),born:s.now,duration,z:reason==='cancel'?-1:z}
  s.hand=null;s.error=reason;s.until=s.now+960
 }
 function fly(g,v,s,pic,from,to,progress){
  const q=v.low?1:1-(1-clamp(progress))**2
  const w=mix(from.w,Math.min(to[2]*.86,v.o.layout.boxW),q)
  const [x,y]=mid(to)
  const cx=mix(from.x,x,q),cy=mix(from.y,y,q)-Math.sin(q*Math.PI)*18*v.o.s
  g.save()
  if(v.low)g.globalAlpha=.55+.45*clamp(progress)
  else{g.shadowColor='#44170866';g.shadowBlur=8;g.shadowOffsetY=5}
  g.drawImage(pic,cx-w/2,cy-w*.4455,w,w*.891);g.restore()
 }
 // The three independent hand-offs are recorded B15 keyframes. Give control
 // back as soon as the next grab starts, even while the first seal is visible.
 const track=B15Samples[56].track,stops=[1160,1470,2470,3520]
 function peak(v,s){
  const motion=track.motions[s.index],at=stops[s.index]
  const t=s.phase==='rolling'?Math.min(at,s.at+s.now-s.born):at
  const f=M.frame(v.art,t,v.low)
  // Let the carton, seal and ticket settle while waiting for the next finger.
  // Leave the saved score, belt position and urgent timer at the input cue.
  if(s.phase==='drag'&&s.index>0){
   const idle=s.now-s.born-(at-s.at)
   for(const p of f.packs)p.at-=idle
   if(f.land)f.land.at-=idle
  }
  f.hand=null
  for(const b of f.boxes)b.pos=M.belt(v.o,b)
  const b=motion&&f.boxes.find(x=>x.id===motion.id)
  return {f,b,z:motion?.zone}
 }
 function commitPeak(s){
  s.at=track.motions[s.index++].end
  s.phase='rolling';s.born=s.now
  s.settle=s.now+(s.index===1?850:550)
 }
 function tickPeak(s){
  if(s.phase==='rolling'&&s.now-s.born>=stops[s.index]-s.at){
   s.phase=s.index===3?'done':'drag'
  }
 }
 root.Handling19={rect,zone,pos,hand,move,retract,fly,peak,commitPeak,tickPeak}
})(globalThis)
