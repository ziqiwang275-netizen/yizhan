'use strict'
// B05 · 3. Timelines are local presentation examples. No live game subscriptions.
;(function(root){
 const story=root.ShiftStory
 const {min,max,sin,PI}=Math,clamp=v=>max(0,min(1,v))
 const ease=v=>(v=clamp(v),v*v*(3-2*v)),mix=(a,b,v)=>a+(b-a)*v
 const {center,shape,notice,dock,rescue}=root.CounterFX
 const move=(a,b,u,arc=0)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-arc*sin(PI*u),w:mix(a.w,b.w,u),h:mix(a.h,b.h,u)})
 function slot(o,z,r){
  const [x,y,w,h]=o.layout.cells[z][r],d=o.layout.boxW
  return {x:x+w*.5,y:y+h-d*.4455-1,w:d,h:d*.891}
 }
 function lock(g,im,o,z){
  const [x,y,w,h]=o.layout.cells[z].at(-1),[ ,a,,b]=o.layout.cells[z][0]
  const d=min(28*o.s,h-5)
  shape(g,x-1,y-1,w+2,a+b-y+2,6,null,'#235575',3.2)
  shape(g,x-1,y-1,w+2,a+b-y+2,6,null,'#bceeff',1.65)
  shape(g,x+w/2-d/2,y+3,d,d,d/2,'#bef0ff','#377594',1.3)
  center(g,im.lock,x+w/2,y+3+d/2,d*.9)
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {SlotFX,MeterFX,BeltFX,TicketFX,ShiftFX,CrownFX,CrewFX,PackFX,ReturnFX,WeighFX,FragileFX,ScanFX,UrgentFX}=root
  const {W,H,s,layout:L}=o,l=o.lanes[0],kind=story.family(id),plate=im[kind+o.id],data=root.CueSheet
  const f=story.state(o,id,t,data,live),{V,B,C,H:helper,R,age,z,ms,packed,counts,locks}=f
  const urge=id==='urge',stall=id==='stall',clerk=id==='clerk'
  const pic=i=>im[(helper?'fresh':B||f.daily?'promo':'scanZone')+i]
  const draw=(p,img,base=true)=>{
   if(base)center(g,im.contact,p.x,p.y+p.h*.5,p.w*1.14,p.w*.134)
   center(g,img,p.x,p.y,p.w,p.h)
  }
  const ribbon=(n,a,pts,full=false)=>{
   const [x,y,w]=L.cells[n].at(-1),width=full?max(78,w+7):w
   return TicketFX.draw(g,im,{ms:a,x:x+(w-width)/2,y,w:width,h:57*s,points:pts,
    packed:full,vip:V&&full,chain:1,multiplier:1,reduced:low})
  }
  const sp=W*940/1080/7,boxW=l.boxW
  const belt=(x,w=boxW)=>({x,y:l.cy+(boxW-w)*.4455,w,h:w*.891})
  const box=belt(.836*W-f.travel)
  const dest=V?slot(o,z,counts[z]):null
  const held=live.drag||V&&!live.interactive&&t>=800&&age<0&&move(belt(.836*W-800/t*f.travel),dest,ease(ms/820),low?0:19*s)
  const hover=held?(held.target??story.target(o,held.x,held.y)):-1
  const result={...f,box,held:held||null,hover,clock:null,particles:0,locks:[],panel:null,receipt:false}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(plate,0,0,W,H)
  const hud=MeterFX.draw(g,im,{...o.hud,mode:f.daily?'daily':'challenge',level:f.level,
   goal:data.levels[f.level]?.goal||0,seconds:f.seconds,score:f.score,combo:f.combo,packed:f.packedCount,
   overflow:f.overflow,flowLeft:f.flow,flowAge:B?ms:-1,flowEndAge:B?ms-6000:-1,
   clearAge:f.clearAge,leakAge:f.failed?ms:-1,reduced:low,playback})
  result.pause=hud.pause
  BeltFX.draw(g,im,{o,travel:f.travel,stopped:f.stop>0||f.failed,reduced:low,leakAge:f.failed?ms:-1})
  if(!o.scale)ShiftFX.draw(g,im,{...o.actor,t,reduced:low,look:.42,alarm:f.failed,release:f.clearAge,ms:packed?age:-1,dragging:!!held})
  else WeighFX.draw(g,im,{rect:o.scale,ms:B?ms:-1,locked:false,label:o.rack.labels[2],reduced:low})
  if(o.bin)ReturnFX.draw(g,im,{rect:o.bin,ms:t-1216,count:+(t>=1216),reduced:low})
  notice(g,im,o,f,low,live)
  dock(g,im,o,f,low,live)
  // The upper lip is drawn again over parcels crossing the labelled planks.
  const mask=p=>SlotFX.foreground(g,plate,o,p.y,p.h*.56)
  const shadow=p=>center(g,im.hover,p.x,p.y+p.h*.46,p.w*1.32,p.w*.3)
  const at=(a,b,u)=>move(a,b,low?Number(u>=1):ease(u),low?0:14*s)
  for(let i=0;i<counts.length;i++){
   const n=counts[i],locked=locks.includes(i)
   if(packed&&z===i){
    const boxes=Array.from({length:n},(_,j)=>locked&&j===n-1?im['bare'+i]:pic(i))
    if(V)boxes.push(im.crVIP)
    result.particles=PackFX.draw(g,im,{ms:age,cells:L.cells[i],boxes,boxW:L.boxW,strong:V,reduced:low,budget:16})
    result.receipt=ribbon(i,age,f.bonus,true)
    continue
   }
   const span=data.levels[7].rescue*1000/(i===1?2:1),manual=live.manual?.[i]
   const due=urge?min(800+span,manual==null?Infinity:manual+400):Infinity
   const done=t>=due,progress=urge?clamp(max(ms/span,manual==null?0:(t-manual)/400)):0
   for(let j=0;j<n;j++){
    const p=slot(o,i,j)
    if(locked&&j===n-1){
     center(g,im.contact,p.x,p.y+p.h/2,p.w*1.1,p.w*.12)
     FragileFX.draw(g,im,{...p,zone:i,progress,done,age:done?t-due:-1,reduced:low})
    }else draw(p,pic(i))
   }
   if(locked&&!done){lock(g,im,o,i);result.locks.push(i)}
   if(urge&&i===1&&ms>=0&&ms<10000){
    const [x,y,w,h]=L.cells[i][n]
    CrownFX.bell(g,im,{x:x+w/2,y:y+h/2,w:min(34*s,h*.89),ms,reduced:low,locked:!done})
   }
   if(f.selecting&&n){
    const [x,y,w,h]=L.targets[i],d=min(w*.91,75*s)
    CrownFX.seal(g,im,{rect:[x+(w-d)/2,y+h*.49-d*.27,d,d*.54],ms,reduced:low,pressed:live.press==='zone'+i})
   }
   if(held&&V&&!locked)SlotFX.rim(g,L.cells[i][n],i===hover?1:.65)
  }
  if(V){
   for(const [offset,i] of [[-3,3],[-1,2],[1,0]])draw(belt(box.x+offset*sp),pic(i))
   if(f.taken){
    if(!packed){
     draw(dest,im.crVIP)
     if(!low&&age<250){g.save();g.globalAlpha*=1-ease(age/250);draw(dest,im.crRim,false);g.restore()}
     result.receipt=ribbon(z,age,f.bonus)
    }
   }else{
    const p=held||box
    if(held)shadow(p)
    else center(g,im.contact,p.x,l.foot,p.w*1.1,p.w*.12)
    CrownFX.parcel(g,im,{...p,angle:held&&!low?(held.angle||-.055*sin(PI*clamp(ms/820))):0,ms:t,reduced:low})
    if(held)mask(p)
   }
  }else if(B){
   const a=belt(W*.69-f.travel),b=belt(a.x+sp*1.52)
   result.left=2.4+(max(-ms,0)-max(ms-10000,0))/1000
   result.clock=UrgentFX.draw(g,im,{o,...a,pic:pic(3),total:4.552,left:result.left,stopped:f.stop>0,reduced:low})
   ScanFX.draw(g,{...im,scanZone1:pic(1)},{...b,zone:1,ms,reduced:low})
   if(ms<0)WeighFX.parcel(g,im,{...belt(a.x-1.67*sp),reduced:low})
   if(f.scale){draw(slot(o,2,0),pic(2));result.receipt=ribbon(2,ms-800,f.bonus)}
  }else if(helper){
   const times=story.targets,launch=[805,845,884,1740,2640]
   const positions=[.32,.49,.66,.83,1.025]
   const droneW=min(58*s,68)
   const parts=data.crew.map(({kind,z:i},j)=>{
    const when=times[j],now=launch[j],u=clamp((t-now)/(when-now))
    const source=belt(W*positions[j]-f.travel*(t>now?now/t:1))
    const bin=kind==='return'
    const goal=bin?ReturnFX.anchor(o.bin):slot(o,i,counts[i])
    const p=at(source,goal,u)
    if(t>=when){
     if(!bin)draw(goal,pic(i))
    }else{
     if(u>0)shadow(p)
     if(j===0)ScanFX.draw(g,{...im,scanZone1:pic(1)},{...p,zone:1,ms:-1,auto:t>=now})
     if(j===1)WeighFX.parcel(g,im,{...p,reduced:low})
     if(j===2)ReturnFX.parcel(g,im,p)
     if(j>2)draw(p,pic(i),u===0)
     mask(p)
    }
    return {...p,y:p.y-p.h/2-.33*droneW}
   })
   // The player's raised parcel remains out of the automatic pickup stream.
   const p=slot(o,4,2)
   p.x-=8*s;p.y+=4*s
   shadow(p);g.save();g.translate(p.x,p.y);g.rotate(low?0:-.085)
   center(g,pic(4),0,0,p.w*1.07,p.h*1.07);g.restore();SlotFX.rim(g,L.cells[4][1])
   if(ms>=0&&t<3510){
    const first=parts[0],k=t<=times[0]?0:t<=times[3]?3:4
    let dest=parts[k],u=1
    if(k===0)u=ease(ms/100)
    else u=ease((t-times[k===3?0:3])/470)
    const prev=k===0?{x:first.x-30*s,y:first.y}:parts[k===3?0:3]
    const leave=ease((t-2960)/520)
    const x=low?dest.x:mix(prev.x,dest.x,u)+leave*64*s
    const y=max(o.work+droneW*.265,low?dest.y:mix(prev.y,dest.y,u)-20*s*sin(u*PI)-leave*74*s)
    const grip=max(ease((t-3020)/120),ease((t-launch[k]+90)/140)*(1-ease((t-times[k]+40)/110)))
    g.save();g.globalAlpha*=ease(ms/120)*(1-leave)
    CrewFX.drone(g,im,{x,y,w:droneW,ms,grip,reduced:low})
    g.restore();mask({y,h:droneW*.72})
   }
  }else if(clerk){
   const a=.68*W-f.travel,goal=slot(o,1,0)
   draw(belt(a-sp*1.38,boxW*1.25),im.large)
   draw(belt(a+sp*1.5),pic(2))
   const p=at(belt(.68*W-f.travel*(ms>0?800/t:1)),goal,ms/365)
   draw(p,pic(1),ms<0||ms>=365);mask(p)
   result.receipt=ribbon(1,ms-350,f.bonus)
  }else if(R){
   if(!f.revived){
    for(let j=0;j<7;j++)draw(belt(W*.178+j*sp-f.travel),pic((j*3+1)%4))
   }else if(!f.stop)draw(belt(W*.972-f.travel),pic(2))
   else if(!low&&f.clearAge<240){
    const u=ease(f.clearAge/240)
    g.save();g.globalAlpha*=1-u
    for(let j=0;j<7;j++){
     const p=belt(W*.178+j*sp-W*940/1080*.8/(data.levels[f.level]?.travel||7.35)+u*23*s,boxW*(1-u*.27))
     p.y-=u*(7+j*1.8)*s;draw(p,pic((j*3+1)%4),false)
    }
    g.restore()
   }
  }else{
   for(let j=0;j<12;j++){
    const x=W*.42+j*sp*1.32-f.travel
    if(x<0||x>W||stall&&j>2)continue
    draw(belt(x),pic((j+1)%4))
   }
   if(stall)CrownFX.van(g,im,{x:W*.92-f.travel*.6,y:l.cy,w:53*s,ms,reduced:low})
  }
  result.panel=rescue(g,im,o,f,low,live)
  g.restore();return result
 }
 const api={...story,render}
 root.DispatchFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
