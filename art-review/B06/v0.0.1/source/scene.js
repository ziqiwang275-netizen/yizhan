'use strict'
// Composition for B06a. The inputs are review timings, not live gameplay.
;(function(root){
 const story=root.PromoStory
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,p)=>a+(b-a)*p
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function unpack(im,atlas,make){
  for(const [k,[x,y,w,h]] of Object.entries(atlas.sprites)){
   if(!/^(symbol|plaque|parcel)/.test(k))continue
   const c=make(w,h)
   c.getContext('2d').drawImage(im.atlas,x,y,w,h,0,0,w,h)
   im[k]=c
  }
  im.scanZone2=im.parcel2
 }
 function place(o,z,r){
  const [x,y,w,h]=o.layout.cells[z][r],d=o.layout.boxW
  return {x:x+w*.5,y:y+h-.4455*d-.65,w:d,h:d*.891}
 }
 function drawParcel(g,im,p,i,base=true){
  const {x,y,w,h,angle=0}=p
  if(base)center(g,im.contact,x,y+h/2,w*1.12,w*.14)
  g.save();g.translate(x,y);g.rotate(angle)
  center(g,im['parcel'+i],0,0,w,h)
  g.restore()
 }
 function face(g,im,o,i){
  root.PromoSign.draw(g,im,o.layout.heads[i],i,o.rack.labels[i])
 }
 function high(g,o,im,plate,p){
  root.SlotFX.foreground(g,plate,o,p.y,p.h*.56)
  for(const [i,[,y,,h]]of o.layout.heads.entries()){
   if(p.y+p.h*.56>y&&p.y-p.h*.56<y+h)face(g,im,o,i)
  }
 }
 function card(g,o,txt,error){
  const s=o.s,w=(o.scale?80:112)*s,h=30*s,x=o.W*(o.scale?.608:.45),y=o.shelfEnd+.47*o.deskH
  g.save()
  g.fillStyle=error?'#8a3627':'#255d65';g.strokeStyle='#ffefce';g.lineWidth=1.8*s
  g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,10*s);g.fill();g.stroke()
  g.textAlign='center';g.textBaseline='middle';g.font='bold '+14.5*s+'px "Microsoft YaHei",sans-serif'
  g.fillStyle='#fff9eb';g.fillText(txt,x,y,w-8*s)
  g.restore()
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {W,H,s,layout:L}=o,plate=im[o.plate],l=o.lanes[0],row=story.rows[id]
  const {z,stock}=row,{land,start}=story.timing(id),age=t-land,after=age>=0
  const urgent=id==='dense',scan=id==='reveal',scanAge=t-600
  const visible=!scan||scanAge>=600,interactive=live.interactive
  const receipt=live.wrong?(live.graced?'retry':'wrongOnly'):(live.graced?'back':'direct')
  const bonus=o.rewards[receipt]
  const pack=after&&!!bonus.packed
  const combo=after?bonus.combo:live.wrong?0:o.hud.combo
  const score=o.hud.score+(after?bonus.score:0)
  const box=story.boxAt(o,id,t,live.graced),goal=place(o,z,stock[z])
  const travel=t/1000*W*940/1080/l.seconds
  const dragging=!interactive&&t>=start&&!after
  let p=live.drag
  if(dragging){
   const u=ease((t-start)/900),a=sin(u*PI),d=mix(box.w,goal.w,ease((t-start-650)/245))
   const w=d*(1+(low?0:.075*a))
   p={x:mix(box.x,goal.x,u),y:mix(box.y,goal.y,u)-(low?0:16*s*a),w,h:w*.891,
    angle:low?0:(z<2?-.066:.066)*a,target:t>start+437?z:-1}
  }
  const step=after?pack?'pack':'land':live.back?live.mistake?'wrong':'back':p?'drag':
   scan&&(live.scanning||scanAge<752)?(scanAge<=0&&!live.scanning?'hidden':'scan'):'ready'
  const info={box,step,age,held:p||null,score,combo,z:visible?z:null,packed:pack,
   particles:0,travel,clock:null,hover:p&&!live.back?p.target:-1,points:after?bonus.score:0,visible}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(plate,0,0,W,H)
  const hud=root.MeterFX.draw(g,im,{...o.hud,score,combo,seconds:o.hud.seconds-t/1000,
   packed:o.hud.packed+Number(pack),reduced:low,playback})
  info.pause=hud.pause
  root.BeltFX.draw(g,im,{o,travel,reduced:low})
  if(o.scale)root.WeighFX.draw(g,im,{rect:o.scale,ms:-1,locked:false,reduced:low})
  if(interactive&&!after&&!p&&!live.back)card(g,o,live.message?'放'+row.name+'列':step==='hidden'?'点问号':step==='scan'?'扫码中':'拖'+row.name+'件',live.message)
  root.ShiftFX.draw(g,im,{...o.actor,t,look:p?p.x/W*2-1:.33,dragging:!!p,ms:pack?age:-1,reduced:low})
  for(let i=0;i<stock.length;i++){
   face(g,im,o,i)
   const n=stock[i]
   if(i===z&&pack){
    info.particles=root.PackFX.draw(g,im,{ms:age,cells:L.cells[z],boxes:Array(n+1).fill(im['parcel'+z]),boxW:L.boxW,reduced:low,budget:12})
    continue
   }
   for(let j=0;j<n;j++)drawParcel(g,im,place(o,i,j),i)
   if(i===info.hover)root.SlotFX.rim(g,L.cells[i][n])
  }
  for(const [at,i]of row.queue){
   const x=W*at-(t-start)/1000*W*940/1080/l.seconds
   if(x>-l.boxW/2&&x<W+l.boxW/2)drawParcel(g,im,{...box,x},i)
  }
  if(after){
   if(!pack){
    const pulse=low||age>=230?0:age<62?ease(age/62):age<152?1-1.34*ease((age-62)/90):-.34*(1-ease((age-152)/78))
    const h=goal.h*(1-.085*pulse)
    drawParcel(g,im,{...goal,y:goal.y+(goal.h-h)/2,w:goal.w*(1+.06*pulse),h},z)
    if(age<380){
     g.save();g.globalAlpha*=1-ease((age-235)/145)
     const d=min(18*s,goal.w*.4)
     center(g,im.check,goal.x+goal.w*.348,goal.y-goal.h*.286,d)
     g.restore()
    }
   }
   const [x,y,w]=L.cells[z].at(-1),tw=pack?max(78,w+7):w
   info.receipt=root.TicketFX.draw(g,im,{ms:age,x:x+(w-tw)/2,y,w:tw,h:56*s,points:bonus.score,packed:pack,chain:1,multiplier:1,reduced:low})
  }else{
   const a=p||(live.touch&&!low?{...box,y:box.y+1.5*s,h:box.h-2*s}:box)
   g.save();g.globalAlpha*=a.alpha??1
   if(!p)center(g,im.contact,box.x,l.foot,box.w*1.16,box.w*.13)
   else center(g,im.hover,a.x,a.y+a.h*.49,a.w*1.26,a.w*.28)
   if(scan)root.ScanFX.draw(g,im,{...a,zone:2,ms:scanAge,reduced:low})
   else if(urgent){
    const left=4.552-l.seconds*row.progress-(t-start)/1000
    info.clock=root.UrgentFX.draw(g,im,{o,...a,pic:im.parcel1,left,total:4.552,dragging:!!p,reduced:low})
   }else drawParcel(g,im,a,z,false)
   if(live.touch&&low)root.SlotFX.rim(g,[a.x-a.w*.52,a.y-a.h*.54,a.w*1.04,a.h*1.08])
   if(p)high(g,o,im,plate,p)
   g.restore()
   if(live.message&&live.bad>=0){
    const [x,y,w,h]=L.cells[live.bad][stock[live.bad]]
    center(g,im.error,x+w/2,y+h/2,min(24*s,h*.71))
   }
  }
  g.restore()
  return info
 }
 const api={...story,unpack,render,place}
 root.PromoFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
