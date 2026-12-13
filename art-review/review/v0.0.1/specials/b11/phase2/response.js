// Part of the B04 drawing closure. No alternative scoring or spawn logic.
function returning(m,b,t){
 return m.events.findLast(e=>e.i===b.i&&e.from&&!e.retired&&t>=e.t&&t-e.t<e.duration)
}
function returnPose(m,b,e,t,low){
 const q=span(t-e.t,0,e.duration),u=1-(1-q)**3,p=belt(m,b,t),w=m.o.lanes[0].boxW
 if(low)return {x:p.x,y:p.y,w,h:w*.891,alpha:q,angle:0}
 return {x:lerp(e.from.x,p.x,u),y:lerp(e.from.y,p.y,u)-sin(PI*q)*11,
  w:lerp(e.from.w,w,u),h:lerp(e.from.h,w*.891,u),alpha:1,angle:-.069*sin(PI*q)}
}
function pick(m,t,x,y,low=false){
 if(m.drag)return -1
 let nearest=m.o.W*94/1080,which=-1
 for(const b of m.boxes){
  if(b.used||t<b.born)continue
  const e=returning(m,b,t),p=e?returnPose(m,b,e,t,low):belt(m,b,t)
  if(p.alpha===0)continue
  const distance=Math.hypot(p.x-x,p.y-y)
  if(distance<=nearest){nearest=distance;which=b.i}
 }
 return which
}
// As soon as a new touch enters the column, retire older drawings for good.
// Record the hand-off on the preview object, never on a shared asset or track.
function yieldColumn(m,zone,t){
 if(zone<0)return
 for(const e of m.events){
  if(e.zone!==zone||t<e.t)continue
  if(e.from)e.dismissed=true
  if(e.points)e.yielded=true
 }
}
function visibleBatches(m,t,low){
 const slots=new Map(),packs=new Map()
 // A placement belongs only to its individual landing. A receipt combines
 // dispatch events sharing the exact lead ID, including their own landing.
 for(const e of m.events){
  if(t<e.t)continue
  if(e.points||e.from)slots.set(e.zone,e)
  if(e.packed&&t-e.group<620){
   const group=packs.get(e.group)||[]
   group.push(e);packs.set(e.group,group)
  }
 }
 const free=e=>slots.get(e.zone)===e&&!e.yielded&&m.drag?.target!==e.zone
 const boxes=[],tickets=[],leads=[]
 for(const members of packs.values()){
  const first=members[0],last=members.at(-1)
  for(const e of members){
   if(!free(e)||m.counts[e.zone]||t-e.t>=(low?140:620))continue
   boxes.push({...e,chain:e.lead?last.chain:e.chain})
   if(e.lead)leads.push(e)
  }
  if(!free(first)||m.counts[first.zone])continue
  tickets.push({...first,chain:last.chain,points:members.reduce((a,b)=>a+b.points,0),grouped:members.length>1})
 }
 for(const e of slots.values())if(e.kind==='land'&&free(e)&&t-e.t<490)tickets.push(e)
 return {boxes,leads,tickets:tickets.sort((a,b)=>b.t-a.t)}
}
function drawResponses(g,im,m,t,low,layout,telemetry){
 const {cells,boxW}=m.o.layout
 const budget=30
 for(const e of layout.boxes){
  const age=t-e.t
  if(e.lead)telemetry.main++
  if(e.lead&&!low&&age>=275&&age<350)telemetry.stamps++
  if(e.lead&&age>=(low?32:300)&&age<(low?140:340))telemetry.impacts++
  telemetry.zones.push(e.zone)
  telemetry.particles+=root.PackFX.draw(g,im,{ms:age,cells:cells[e.zone],
   boxes:Array(e.count).fill(im['pkg'+e.zone]),boxW,reduced:low,lead:e.lead,chain:e.chain,budget:max(0,budget-telemetry.particles)})
 }
 for(let j=0;j<3;j++)telemetry.particles+=stock(g,im,m,t,low,j)
 const palm=m.drag?held(m,t,low):null
 for(const e of layout.tickets){
  if(telemetry.tickets>=2)break
  const [x,y,w,h]=cells[e.zone][2],height=min(h-2,e.packed?82:59)
  if(palm&&palm.x+palm.w*.54>x&&palm.x-palm.w*.54<x+w&&palm.y+palm.h*.56>y&&palm.y-palm.h*.56<y+height)continue
  if(!root.TicketFX.draw(g,im,{...e,ms:t-e.t,x,y:y+1,w,h:height,reduced:low}))continue
  telemetry.tickets++
  telemetry.receipts.push({zone:e.zone,gain:e.points,chain:e.chain||0,grouped:!!e.grouped})
 }
}
function render(g,im,m,t,low=false){
 const {o}=m,layout=visibleBatches(m,t,low)
 const leader=layout.leads.find(e=>!e.again&&t-e.t<555)||layout.leads.at(-1)
 const telemetry={particles:0,tickets:0,main:0,stamps:0,impacts:0,zones:[],receipts:[],
  points:m.score,counts:m.counts.slice(),combo:m.combo}
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 g.drawImage(im[o.id],0,0,o.W,o.H)
 counter(g,im,m,t,low,leader);runBelt(g,im,m,t,low)
 const focus=m.drag?m.drag.x/o.W*2-1:leader?(leader.zone-1)*.9:.55
 root.ShiftFX.draw(g,im,{...o.actor,t,ms:leader?t-leader.t:-1,look:focus,dragging:!!m.drag,
  alarm:false,again:leader?.again??false,release:-1,reduced:low})
 drawResponses(g,im,m,t,low,layout,telemetry)
 const latest=m.events.at(-1)
 if(latest?.from&&!latest.dismissed&&!latest.retired)rejection(g,im,m,t,latest,low)
 dragLayer(g,im,m,t,low)
 g.restore()
 return telemetry
}
