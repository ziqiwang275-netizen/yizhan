'use strict'
// Composition for B06c. The inputs are review timings, not live gameplay.
;(function(root){
 const story=root.NightStory
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,p)=>a+(b-a)*p
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function unpack(im,atlas,make){
  for(const [k,[x,y,w,h]] of Object.entries(atlas.sprites)){
   if(!/^(symbol|plaque|parcel)/.test(k))continue
   const c=make(w,h)
   c.getContext('2d').drawImage(im.atlas,x,y,w,h,0,0,w,h)
   im[k]=c
   if(k.startsWith('parcel'))im['scanZone'+k.slice(6)]=c
  }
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
  root.FreshSign.draw(g,im,o.layout.heads[i],i,o.rack.labels[i])
 }
 function high(g,o,im,plate,p){
  root.SlotFX.foreground(g,plate,o,p.y,p.h*.56)
  for(const [i,[,y,,h]]of o.layout.heads.entries()){
   if(p.y+p.h*.56>y&&p.y-p.h*.56<y+h)face(g,im,o,i)
  }
 }
 function corners(g,p,s){
  g.save();g.translate(p.x,p.y)
  for(let i=0;i<4;i++){
   g.save();g.scale(i&1?-1:1,i&2?-1:1)
   const x=p.w/2+2*s,y=p.h/2+1.7*s
   g.beginPath();g.moveTo(x,y-8*s);g.quadraticCurveTo(x,y,x-5*s,y);g.lineTo(x-8*s,y)
   g.lineCap='round';g.strokeStyle='#66361ebb';g.lineWidth=4*s;g.stroke()
   g.strokeStyle='#fffef0';g.lineWidth=2.25*s;g.stroke();g.restore()
  }
  g.restore()
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {W,H,s,layout:L}=o,plate=im[o.plate],row=story.rows[id],l=o.lanes[row.lane]
  const item=live.item??row.item,z=item>>2,{stock}=row,{land,start}=story.timing(id),age=t-land,after=age>=0
  const times=story.timing(),scan=id==='scan',interactive=live.interactive
  const waiting=scan&&(t<times.scan||(interactive&&!live.scanning&&t===times.scan))
  const visible=!scan||t>=times.reveal
  const scanAge=waiting?-1:t-times.scan
  const receipt=live.wrong?(live.graced?'retry':'wrongOnly'):(live.graced?'back':'direct')
  const bonus=o.rewards[z][receipt]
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
  const step=after?pack?'pack':'land':live.back?live.mistake?'wrong':'back':p?'drag':waiting?'hidden':!visible?'scan':'ready'
  const info={item:visible?item:null,neighbors:[],box,step,age,held:p||null,score,combo,z:visible?z:null,packed:pack,
   particles:0,travel,clock:null,hover:p&&!live.back?p.target:-1,points:after?bonus.score:0,visible}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(plate,0,0,W,H)
  const hud=root.MeterFX.draw(g,im,{...o.hud,score,combo,seconds:o.hud.seconds-t/1000,
   packed:o.hud.packed+Number(pack),reduced:low,playback})
  info.pause=hud.pause;info.danger=hud.danger;info.urgent=hud.urgent
  root.BeltFX.draw(g,im,{o,travel,reduced:low})
  if(o.scale)root.WeighFX.draw(g,im,{rect:o.scale,ms:-1,locked:false,reduced:low})
  root.ReturnFX.draw(g,im,{rect:o.bin,ms:-1,reduced:low})
  const stored=(i,j)=>i*4+(j+[1,0,1,0,2,0][i])%4
  for(let i=0;i<stock.length;i++){
   face(g,im,o,i)
   const n=stock[i]
   if(i===z&&pack){
    info.particles=root.PackFX.draw(g,im,{ms:age,cells:L.cells[z],boxes:Array.from({length:n+1},(_,j)=>im['parcel'+(j===n?item:stored(z,j))]),boxW:L.boxW,reduced:low,budget:12})
    continue
   }
   for(let j=0;j<n;j++)drawParcel(g,im,place(o,i,j),stored(i,j))
   if(i===info.hover)root.SlotFX.rim(g,L.cells[i][n])
  }
  function neighbor(at,i,lane){
   const x=W*at-(t-start)/1000*W*940/1080/lane.seconds
   if(x<=-lane.boxW/2||x>=W+lane.boxW/2)return
   const other={...box,x,y:lane.cy}
   info.neighbors.push(other)
   if(i===-1){
    center(g,im.contact,x,lane.foot,other.w*1.12,other.w*.14)
    root.ScanFX.draw(g,im,{...other,ms:-1,reduced:low})
   }else drawParcel(g,im,other,i)
  }
  for(const [at,i]of row.queue)neighbor(at,i,l)
  if(row.other)row.other.forEach((i,j)=>neighbor(.147+.19*j,i,o.lanes[1-row.lane]))
  if(after){
   if(!pack){
    const pulse=low||age>=230?0:age<62?ease(age/62):age<152?1-1.34*ease((age-62)/90):-.34*(1-ease((age-152)/78))
    const h=goal.h*(1-.085*pulse)
    drawParcel(g,im,{...goal,y:goal.y+(goal.h-h)/2,w:goal.w*(1+.06*pulse),h},item)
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
   if(scan)root.ScanFX.draw(g,im,{...a,zone:item,ms:scanAge,reduced:low})
   else drawParcel(g,im,a,item,false)
   if(interactive&&!p)corners(g,a,s)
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
 root.NightFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
