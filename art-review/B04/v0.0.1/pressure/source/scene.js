'use strict'
// Random access player for recorded core decisions. The UI never awards points.
;(function(root){
const slots=root.SlotFX||require('../../source/slot.js')
const breath=root.BreathFX||require('../../../../B03/v0.0.1/source/breath.js')
const {min,max,PI,sin}=Math
const clamp=(u,a=0,b=1)=>min(b,max(a,u)),mix=(a,b,u)=>a+(b-a)*u
const span=(v,a,b)=>clamp((v-a)/(b-a))
function smooth(t,a,b){const u=span(t,a,b);return u*u*(3-2*u)}
const age=(t,start)=>start==null?-1:t-start
const fix=n=>Math.round(n*1e5)/1e5
function read(q,t){
 t=clamp(t,0,q.duration)
 const a=q.frames.findLast(f=>f.t<=t),dt=a.failed?0:(t-a.t)/1000
 const move=a.stopped?0:dt
 const s={...a,t,travel:a.travel+move/a.beltTime,mode:q.mode,level:q.level,limit:q.limit,goal:q.goal,
  seconds:fix(a.seconds+(q.mode==='daily'?dt:-dt)),flowLeft:max(0,fix(a.flowLeft-dt)),pauseLeft:max(0,fix(a.pauseLeft-dt)),
  boxes:a.boxes.map(b=>({...b,p:b.p+(b.drag?0:move/a.beltTime),urgent:b.urgent===undefined?null:max(0,fix(b.urgent-move))})),
  events:q.events.filter(e=>e.t<=t),motion:q.motions.find(p=>p.start<=t&&p.end>t)}
 for(const k of ['clock','wave','leak','clear','flow','flowEnd','warning','boost'])s[k+'Age']=age(t,s[k+'At'])
 return s
}
const px=(o,p)=>o.W*(1010-940*clamp(p))/1080
function plate(g,x,y,w,h,r,fill){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
}
function text(g,label,x,y,size,maxW,color='#fff'){
 g.save();g.fillStyle=color;g.textAlign='center';g.textBaseline='alphabetic'
 g.font='bold '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
 const mm=g.measureText(label)
 g.fillText(label,x,y+(mm.actualBoundingBoxAscent-mm.actualBoundingBoxDescent)/2,maxW);g.restore()
}
function center(g,img,x,y,w,h=w*img.height/img.width){g.drawImage(img,x-w/2,y-h/2,w,h)}
function badge(g,x,y,w,h,fill,label,size=13,color){
 plate(g,x-w/2,y-h/2+1.4,w,h,h*.37,'#5c2e1e8a')
 plate(g,x-w/2,y-h/2,w,h,h*.37,fill)
 text(g,label,x,y-.3,size,w-6,color)
}
function gradient(g,y,h,top,bottom){
 const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,top);f.addColorStop(1,bottom);return f
}
const src=(o,im,col)=>col<0?im.vip:im[(o.twin?'fresh':'region')+col]
function drawItem(g,im,o,b,x,y,w,angle=0,clock=true){
 g.save();g.translate(x,y);g.rotate(angle)
 center(g,src(o,im,b.col),0,0,w)
 // Keep the B05 lid markings attached to the rotating box even when the
 // double lane timer is drawn separately, above the restored shelf header.
 if(b.urgent!=null){
  g.scale(w/360,w/360);g.translate(-180,-160.5)
  g.drawImage(im.rushLeft,5,2,120,80)
  g.drawImage(im.rushRight,126,2,120,80)
  g.drawImage(im.rushBolt,254,-1,98,88)
 }
 g.restore()
 if(clock&&b.urgent!=null)urgent(g,o,b,x,y,w,false)
}
function deadline(b){
 const ratio=clamp(b.urgent/b.urgentTotal)
 return {ratio,late:b.urgent*100<b.urgentTotal*35}
}
function urgent(g,o,b,x,y,w,held){
 const {ratio,late}=deadline(b)
 // Reserve a fixed text height. Side padding, not the digits, yields on a crowded belt.
 const seconds=max(1,Math.ceil(b.urgent)),size=16,ww=seconds<10?32:38,h=20.75
 // Anchor to the pickup side for the whole drag. Flip only at a screen edge.
 const inset=w*.338+ww+1
 const dir=x<inset?1:x>o.W-inset?-1:held&&px(o,b.p)<o.W/2?-1:1
 const u=clamp(x+dir*(w*.338+ww*.5),ww/2+1,o.W-ww/2-1)
 const head=o.layout.heads[0]
 let v=max(o.work+h*.5+1,y-w*.327)
 if(held){
  // A lower-lane lift can put the clock on a passing upper-lane label.
  const upper=o.lanes[0]
  if(b.l===1&&y>upper.cy+upper.boxW*.36)
   v=max(v,upper.cy+upper.boxW*.36+h*.5+1)
  const lower=o.lanes[1]
  if(b.l===0&&lower){
   // Ease the trailing badge into the gap below the second row of labels.
   const clear=lower.cy+lower.boxW*.35+h*.5+1.08
   v=mix(v,max(v,clear),smooth(y,lower.cy-w*.75,lower.cy+w*.15))
  }
  const ceiling=head[1]-h*.5-2.3
  if(v>ceiling&&v-h*.5<head[1]+head[3]+1)v=ceiling
 }
 const left=u-ww*.5,top=v-h*.5
 const rim=late?'#74221a':'#713a11'
 plate(g,left,top+1.25,ww,h,h*.34,rim)
 plate(g,left,top,ww,h,h*.34,gradient(g,top,h,late?'#c03b2d':'#a6530b',late?'#94221c':'#7a370d'))
 plate(g,left+3,top+.4,ww-6,1.25,.6,late?'#ff9980':'#ffca77')
 text(g,seconds+'s',u,v-1.6,size,ww-5)
 const a=left+4,width=ww-8,base=top+h-3.8
 plate(g,a,base,width,2.8,1.4,'#471912')
 plate(g,a,base,max(1.3,width*ratio),2.8,1.4,'#ffea83')
 if(late)for(const k of [.35,.66]){
   plate(g,a+width*k-.65,base-.65,1.3,4,0.6,'#fff5d3')
 }
}
function activeItems(g,im,o,q,s,low,drag){
 for(const b of s.boxes){
  const l=o.lanes[b.l],w=l.boxW,x=clamp(px(o,b.p),w*.51,o.W-w*.51),y=l.cy
  const lifted=drag?.id===b.id||b.drag
  center(g,lifted?im.hover:im.contact,x,l.foot,w*1.14,w*(lifted?.184:.105))
  if(lifted)continue
  const auto=q.events.find(e=>e.id===b.id&&e.auto&&s.t<e.t&&e.t-s.t<195)
  if(auto&&!low){
   const [cx,cy,cw,ch]=o.layout.cells[auto.zone][auto.row],u=smooth(s.t,auto.t-195,auto.t)
   drawItem(g,im,o,b,mix(x,cx+cw/2,u),mix(y,cy+ch/2,u)-sin(PI*u)*13,mix(w,o.layout.boxW,u))
   continue
  }
  if(b.p>.90&&!low){
   const u=smooth(b.p,.90,1)
   g.save();g.translate(x,y);g.rotate(-.17*u)
   g.globalAlpha=1-.32*u
   drawItem(g,im,o,b,-1.5*u,3.6*u,w*(1-.07*u),0,false);g.restore()
   if(b.urgent!=null)urgent(g,o,b,x,y,w,false)
  }else drawItem(g,im,o,b,x,y,w)
 }
}
function grip(g,im,o,s,low,drag){
 const motion=s.motion
 if(!drag&&!motion)return
 const b=s.boxes.find(b=>b.id===(drag?.id??motion.id))
 if(!b)return
 const lane=o.lanes[b.l],z=drag?drag.zone:motion.zone
 const slot=z>=0?o.layout.cells[z][s.counts[z]]:null
 const [tx,ty,tw,th]=slot||[0,0,0,0]
 const start=drag?.start??motion.start,age=s.t-start
 const u=drag?1:smooth(s.t,start+125,motion.end-(motion.expired?10:120))
 const lift=low?1:smooth(age,25,148)
 const w=lane.boxW*(1+.066*lift),pad=w*.53
 const x0=px(o,b.p)
 const x=clamp(drag?drag.x:mix(x0,tx+tw*.5,u),pad,o.W-pad)
 const liftY=min(44,max(35,w*.79))
 const aim=ty+th*.5
 const first=z>=0&&s.counts[z]===o.rack.rows-1
 const y=drag?slots.lift(o,drag.y,drag.y-liftY,pad,first,drag.settle)
   :clamp(mix(lane.cy-min(liftY*.65,lane.cy-o.work-pad)*lift,aim,u),o.work+pad,o.shelfEnd-pad)
 if(!low)center(g,im.hover,x,y+w*.55,w,w*.158)
 const size=first&&(drag||u>.54)?mix(w,min(w,th*.89),drag?1:smooth(u,.54,1)):w
 drawItem(g,im,o,b,x,y,size,low?0:drag?(drag.angle??0):Math.sign(x-x0)*.069*sin(PI*u),false)
 slots.foreground(g,im[o.key],o,y,size*.55)
 if(slot&&(drag||u>.56))slots.rim(g,slot)
 if(b.urgent!=null)urgent(g,o,b,x,y,size,true)
 return {id:b.id,x,y,z}
}
function stock(g,im,o,s,low){
 const {cells,boxW:w}=o.layout
 for(let j=0;j<cells.length;j++){
  const n=s.counts[j],land=s.events.findLast(e=>e.kind==='land'&&e.zone===j)
  const dt=land?s.t-land.t:1e4
  for(let r=0;r<n;r++){
   const [x,y,width,height]=cells[j][r],cx=x+width/2,foot=y+height
   const f=low?0:(smooth(dt,0,70)-smooth(dt,70,155))*(r===n-1?1:.28)
   const h=w*.891*(1-.09*f)
   center(g,im.contact,cx,foot,w*1.09,w*.107)
   center(g,src(o,im,j),cx,foot-h/2,w*(1+.08*f),h)
   if(dt<375&&r===n-1){
    const d=min(22,height*.48),tx=x+width-d*.34,ty=y+d*.43
    g.save();g.globalAlpha=1-smooth(dt,275,375)
    plate(g,tx-d*.5,ty-d*.5,d,d,d*.5,'#147b54')
    center(g,im.check,tx,ty,d*.68)
    g.restore()
   }
  }
 }
}
function groupPacks(events){
 const groups=[]
 for(const e of events.filter(e=>e.pack)){
  const head=groups.at(-1)
  if(!head||e.t-head.t>250)groups.push({t:e.t,members:[e]})
  else head.members.push(e)
 }
 return groups
}
function replaced(events,e){
 return events.some(n=>n.zone===e.zone&&n.t>e.t&&(n.kind==='land'||n.pack||n.kind==='timeout'))
}
function rewards(g,im,o,s,low,drag,stats){
 const {cells,boxW}=o.layout
 for(const group of groupPacks(s.events)){
  const ms=s.t-group.t,all=group.members
  if(ms>=620+250)continue
  const lead=all[0],latest=all.at(-1),vip=all.some(e=>e.pack.vipBonus>0)
  for(const a of all){
   const age=s.t-a.t,main=a===lead
   if(age>=(low?140:620)||s.counts[a.zone]>0||a.zone===drag?.zone||replaced(s.events,a))continue
   const boxes=Array(a.pack.count).fill(src(o,im,a.zone))
   if(a.pack.vipBonus)boxes[boxes.length-1]=im.vip
   const strong=main?vip:!!a.pack.vipBonus,chain=main?latest.pack.chain:a.pack.chain
   stats.particles+=root.PackFX.draw(g,im,{cells:cells[a.zone],boxW,boxes,ms:age,strong,chain,lead:main,reduced:low,budget:max(0,(s.alarm?6:36)-stats.particles)})
   if(main&&!low&&age>=275&&age<350)stats.main++
  }
  // The ticket occupies space released by the dispatch. It never crosses an occupied column.
  if(ms>=620||stats.tickets>=2)continue
  let right=lead.zone
  while(all.some(e=>e.zone===right+1&&s.t-e.t>=110)&&right-lead.zone<1)right++
  const [x,y,w,h]=cells[lead.zone].at(-1),[rx,,rw]=cells[right].at(-1)
  const ww=rx+rw-x
  if(all.some(a=>a.zone<=right&&a.zone>=lead.zone&&(s.counts[a.zone]>0||replaced(s.events,a))))continue
  if((drag?.zone>=lead.zone&&drag.zone<=right)||s.motion&&s.motion.zone>=lead.zone&&s.motion.zone<=right)continue
  const points=all.reduce((sum,e)=>sum+e.points,0)
  if(ww<78&&o.twin)continue
  if(root.TicketFX.draw(g,im,{ms,x:x-3,y:y+2,w:ww+6,h:o.twin?min(h*2.8,88):h-2,packed:true,points,chain:latest.pack.chain,multiplier:latest.pack.multipliers.chain,vip,grouped:all.length>1,urgent:all.every(e=>e.pack.multipliers.alert===2),reduced:low})){
   stats.tickets++;stats.ticketSum+=points
  }
 }
 for(const e of s.events.filter(e=>e.kind==='land'&&s.t-e.t<490)){
  if(stats.tickets>=2||drag?.zone===e.zone||s.motion?.zone===e.zone)continue
  const [x,y,w,h]=cells[e.zone][min(o.rack.rows-1,e.row+1)]
  if(e.row===o.rack.rows-1||s.counts[e.zone]!==e.row+1||replaced(s.events,e))continue
  if(root.TicketFX.draw(g,im,{ms:s.t-e.t,x,y,w,h,points:e.points,reduced:low}))stats.tickets++
 }
}
function dock(g,im,o,s){
 if(s.inventory===2)return
 breath.draw(g,{icon:im.breath,clay:im.breathClay},o.dock[0].rect,o.s,
  {seconds:s.stopped&&!s.revived?s.pauseLeft:0,amount:s.inventory})
}
function info(g,o,s,low){
 const timeout=s.events.findLast(e=>e.kind==='timeout')
 if(s.failed&&timeout){
  const age=s.t-timeout.t
  if(age<180&&!low){
   const [x,y,w,h]=o.layout.cells[timeout.zone][s.counts[timeout.zone]]
   const d=12+age*.075
   g.save();g.globalAlpha=1-age/180
   g.lineWidth=3;g.strokeStyle='#aa3223';g.beginPath();g.arc(x+w*.5,y+h*.5,d,0,2*PI);g.stroke();g.restore()
  }
  badge(g,o.W*.5,o.sy+o.rack.h*.36,138,30,'#992c24','急件超时  −'+timeout.cost,15)
 }
 if(s.revived&&s.stopped){
  const l=o.lanes[0]
  badge(g,o.W*.5,l.cy,154,25,'#146258','复活后停带  '+Math.ceil(s.pauseLeft)+'s',14)
 }
}
function render(g,im,o,q,t,reduced=false,probe=null,playback=null){
 const s=read(q,t),stats={particles:0,tickets:0,ticketSum:0,main:0}
 const drag=probe?{...probe,start:t-210,zone:target(o,probe.x,probe.y)}:null
 g.save();g.imageSmoothingQuality='high'
 g.drawImage(im[o.key],0,0,o.W,o.H)
 const freeze=s.stopped||s.failed
 root.BeltFX.draw(g,im,{...s,o,reduced,travel:o.W*940/1080*s.travel,stopped:freeze,leakAge:s.events.at(-1)?.kind==='timeout'?-1:s.leakAge})
 activeItems(g,im,o,q,s,reduced,drag)
 const head=root.MeterFX.draw(g,im,{...o.hud,...s,reduced,playback})
 stats.pause=head.pause
 stats.danger=head.danger;stats.flow=head.flow
 stock(g,im,o,s,reduced)
 rewards(g,im,o,s,reduced,drag,stats)
 dock(g,im,o,s)
 if(o.actor){
  const leads=groupPacks(s.events)
  const first=leads.findLastIndex((p,i)=>s.t-p.t<555&&(!i||p.t-leads[i-1].members.at(-1).t>=620))
  const packed=first>=0?leads[first]:leads.at(-1)
  const again=first<0&&leads.length>1&&packed.t-leads.at(-2).members.at(-1).t<620
  root.ShiftFX.draw(g,im,{...o.actor,t,reduced,alarm:s.alarm,release:s.clearAge,look:s.motion?s.motion.zone/(o.rack.cols-1)*2-1:.56,ms:packed?t-packed.t:-1,again,dragging:!!(drag||s.motion)})
 }
 info(g,o,s,reduced)
 stats.held=grip(g,im,o,s,reduced,drag)
 g.restore()
 return {s,stats}
}
function target(o,x,y){
 return o.layout.targets.findIndex(([l,a,w,h])=>x>=l&&x<l+w&&y>=a&&y<a+h)
}
function pick(o,s,x,y){
 let nearest=o.W*94/1080,p=null
 if(s.failed||s.motion)return null
 for(const b of s.boxes){
  if(b.drag)continue
  const d=Math.hypot(px(o,b.p)-x,o.lanes[b.l].cy-y)
  if(d<=nearest){p=b;nearest=d}
 }
 return p
}
const api={deadline,read,render,px,target,pick,groupPacks}
root.PressureFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
