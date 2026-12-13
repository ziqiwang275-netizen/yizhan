'use strict'
// All coordinates are phone logical pixels. Rebuild a frame by event time, never by
// setTimeout: scrubbing, pause, speed changes and video use the same renderer.
;(function(root){
const slots=root.SlotFX||require('./slot.js')
const {min,max,PI,sin,cos}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v))
const lerp=(a,b,u)=>a+(b-a)*u,span=(t,a,b)=>clamp((t-a)/(b-a)),ease=u=>u*u*(3-2*u)
const smooth=(t,a,b)=>ease(span(t,a,b))
const names=['东区','西区','南区']
const scenes={
 dispatch:{title:'连续分拣',duration:4800,steps:[[0,'传送带'],[450,'拿起'],[1010,'对准'],[1270,'落位'],[1360,'合盖'],[1430,'拉带'],[1510,'落章'],[1630,'再抓'],[2250,'回弹'],[3720,'二连包']]},
 refill:{title:'同列再放',duration:2800,steps:[[0,'起点'],[1050,'满列'],[1240,'再次抓起'],[1350,'盖章'],[1500,'新件落位'],[1670,'收尾']]},
 many:{title:'三列连发',duration:2400,steps:[[0,'差一件'],[840,'东区'],[940,'西区'],[1040,'南区'],[1140,'合并落章'],[1350,'退场']]},
 wrong:{title:'放错区域',duration:2600},lock:{title:'锁列受阻',duration:2600},cancel:{title:'主动取消',duration:2350},teach:{title:'教学放偏',duration:2600}
}
for(const id of ['wrong','lock','cancel','teach'])scenes[id].steps=[[0,'起点'],[480,'拿起'],[980,'悬停'],[1130,'松手'],[1220,'回带'],[1420,'结果']]
const hit=(o,x,y)=>o.layout.targets.findIndex(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h)
function controls(o,id){
 const flow=id==='dispatch',many=id==='many'
 const boxes=(id==='refill'?[0,1,0]:many?[0,1,2]:[1,2,0]).map((col,i)=>({i,col,start:[.69,.41,.115][i],born:0}))
 if(flow)boxes.push({i:3,col:0,start:0,born:1890})
 const counts=many?[2,2,2]:o.rack.counts.slice()
 return {id,o,boxes,counts,locked:id==='lock'?0:-1,teaching:id==='teach',moving:flow,combo:o.hud.combo,score:o.hud.score,packed:o.hud.packed,chain:0,
         events:[],lastPack:-1e5,leadAt:-1e5,flowUntil:0,drag:null}
}
function belt(m,b,t){
 const o=m.o,l=o.lanes[0],dist=max(0,t-b.born)/(l.seconds*1000)
 const p=clamp(b.start+(m.moving?dist:0))
 return {progress:p,x:clamp(o.W*(1010-940*p)/1080,l.boxW*.52,o.W-l.boxW*.52),y:l.cy}
}
function grab(m,i,t,x,y){
 const b=m.boxes[i]
 if(m.drag||!b||b.used||t<b.born)return
 const pos=belt(m,b,t)
 m.drag={b,start:t,from:pos,x:x??pos.x,y:y??pos.y,angle:0,last:t,target:-1,entered:t}
 return m.drag
}
function move(m,t,x,y){
 const d=m.drag
 if(!d)return
 const next=hit(m.o,x,y)
 if(next!==d.target){d.entered=t;d.target=next}
 const v=(x-d.x)/max(8,t-d.last)
 if(x!==d.x||y!==d.y){d.angle=clamp(v*1.6,-1,1)*PI/45;d.last=t}
 d.x=x;d.y=y
}
function held(m,t,reduced=false){
 const {o,drag:d}=m,l=o.lanes[0],dt=t-d.start
 const lift=reduced?1:smooth(dt,58,160)
 const pressure=reduced?0:sin(PI*span(dt+6,0,115))
 const w=l.boxW*(1+lift*.07+pressure*.034),h=w*.891*(1-pressure*.126)
 const x=clamp(d.x,w*.54,o.W-w*.54)
 const free=d.y-lift*clamp(w*.67,35,45)+pressure*3
 const y=slots.lift(o,d.y,free,h*.56,d.target>=0&&m.counts[d.target]===2,reduced?1:smooth(t-d.last,0,80))
 return {x,y,w,h,angle:reduced?0:d.angle*(1-smooth(t-d.last,0,80))}
}
// The pilot is deliberately limited to normal items and an unmodified three-slot shelf.
// A placement only triggers a visual seal if the result includes a pack event.
function resolve(m,zone,progress,t,auto=false){
 const combo=m.combo+1,fast=!auto&&progress>0&&progress<=.38
 const flow=(combo%12===0)?t+7000:m.flowUntil
 const factor=(combo>=20?3:combo>=10?2:combo>=5?1.5:1)*(flow>t?2:1)
 const gain=Math.round(10*(fast?1.25:1)*factor)
 const count=m.counts[zone]+1
 const chain=t-m.lastPack<=6000?m.chain+1:1
 const multiplier=1+.5*(min(chain,5)-1)
 const pack=count===3?{chain,multiplier,gain:Math.round(100*multiplier*factor),count}:null
 return {combo,fast,flow,gain,pack,count}
}
function accept(m,zone,t,r){
 const e={zone,t,kind:'land',combo:r.combo,points:r.gain,fast:r.fast,packed:!!r.pack,row:r.count-1}
 m.combo=r.combo;m.flowUntil=r.flow;m.counts[zone]=r.count
 if(r.pack){
  const p=r.pack
  e.kind='pack';e.points+=p.gain;e.multiplier=p.multiplier;e.chain=p.chain;e.count=p.count
  e.lead=t-m.leadAt>250
  if(e.lead)m.leadAt=t
  e.group=m.leadAt;e.again=t-m.lastPack<620
  m.counts[zone]=0;m.packed++;m.chain=p.chain;m.lastPack=t
 }
 m.score+=e.points;m.events.push(e)
 return e
}
function release(m,t,cancel=false,low=false){
 const d=m.drag
 if(!d)return
 const pose=held(m,t,low),b=d.b,j=d.target
 m.drag=null
 const reason=cancel||j<0?'cancel':m.teaching&&j!==b.col?'teach':j!==b.col?'wrong':m.locked===j?'lock':null
 if(reason){
  const previous=m.combo
  if(reason==='wrong')m.combo=0
  const duration=low?125:reason==='cancel'?130:reason==='teach'?145:190
  if(reason==='cancel'&&!m.teaching&&!b.graced){b.start=max(0,d.from.progress-.2);b.graced=true}
  else b.start=d.from.progress
  b.born=t
  const e={kind:reason,zone:j,t,before:previous,i:b.i,from:pose,duration}
  m.events.push(e)
  return e
 }
 b.used=true
 return accept(m,j,t,resolve(m,j,d.from.progress,t))
}
function snapshot(o,id,t,low=false){
 const m=controls(o,id)
 const route=(i,a,end,j,arc=0)=>{
  if(t<a)return
  const d=grab(m,i,a),n=m.counts[j]
  const [x,y,w,h]=o.layout.cells[j][n]
  const tx=x+w*.5,ty=y+h*.65+(n===2?h*.26:0)
  const u=smooth(t,a+(end-a<500?110:155),end-(end-a<500?45:131))
  const px=lerp(d.from.x,tx,u)+arc*sin(PI*u),py=lerp(d.from.y,ty,u)
  move(m,t,px,py)
  d.angle=PI/45*Math.sign(tx-d.from.x)*sin(u*PI)
  d.entered=end-290
  if(t>=end)release(m,end,id==='cancel',low)
 }
 if(id==='dispatch'){
  route(2,360,1200,0,-3);route(0,1440,2180,1,5);route(1,2570,3410,2,3)
 }else if(id==='refill'){
  route(2,350,1050,0);route(0,1100,1500,0)
 }else if(id==='many'){
  // Three independent outcomes, a single principal beat. The last two model
  // simultaneous system placements, not extra fingers or duplicate touches.
  route(0,225,840,0)
  for(const [i,at] of [[1,940],[2,1040]]){
   if(t>=at){m.boxes[i].used=true;accept(m,i,at,resolve(m,i,0,at,true))}
  }
 }else route(2,310,1130,id==='lock'||id==='cancel'?0:1)
 return m
}
function pick(m,t,x,y){
 const radius=m.o.W*94/1080
 let nearest=radius,which=-1
 for(const b of m.boxes){
  if(b.used||t<b.born)continue
  if(m.events.some(e=>e.i===b.i&&t-e.t<e.duration))continue
  const p=belt(m,b,t),d=Math.hypot(p.x-x,p.y-y)
  if(d<=nearest){nearest=d;which=b.i}
 }
 return which
}
function round(g,x,y,w,h,r,fill){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
}
function line(g,x,y,w,h,r,stroke,thick,dash=[]){
 g.save();g.lineWidth=thick;g.strokeStyle=stroke;g.lineCap='round';g.setLineDash(dash)
 g.beginPath();g.roundRect(x,y,w,h,r);g.stroke();g.restore()
}
function grad(g,y,h,...colors){
 const f=g.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f
}
function put(g,p,x,y,w,h=w*p.height/p.width){g.drawImage(p,x-w*.5,y-h*.5,w,h)}
function type(g,v,x,y,size,maxWidth,c='#392719'){
 g.save();g.fillStyle=c;g.textAlign='center';g.textBaseline='alphabetic'
 g.font='700 '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
 const measure=g.measureText(String(v))
 g.fillText(String(v),x,y+(measure.actualBoundingBoxAscent-measure.actualBoundingBoxDescent)/2,maxWidth)
 g.restore()
}
function badge(g,cx,y,w,h,bg,edge){
 round(g,cx-w/2,y-h/2+1.6,w,h,h*.44,edge)
 round(g,cx-w/2,y-h/2,w,h,h*.44,bg)
}
function counter(g,im,m,t,low){
 const {o}=m,{W,hud,info}=o,{H0:H,a,b,cc,d,clock,tw,ty,sh}=info
 const cy=hud.y+H*.47,x=(a+b)/2,w=b-a-10,h=min(30,H*.48),top=cy-h*.16
 const last=m.events.at(-1),age=last?t-last.t:1e5,flow=m.flowUntil>t
 // A grouped score follows the first stamp, even when later columns close.
 const lead=m.events.findLast(e=>e.lead)
 const beat=lead?t-lead.t:-1
 const punch=!low&&last?.points?smooth(beat,265,300)-smooth(beat,300,392):0
 const scoreSize=m.score>9999?20:min(25,H*.425)
 type(g,m.score,(a+9)/2,cy-H*.12,scoreSize*(1+.09*punch),a-15)
 const seconds=m.moving?Math.ceil(28-t/1000):28
 type(g,seconds+'s',(cc+clock+d+1)/2,cy,19,d-cc-clock-11)
 const broken=last?.kind==='wrong'&&last.before>0
 const anim=!!(broken||last?.points)&&root.TicketFX.milestone(g,im,{x:a+4,y:top-15,w:w+2,h:30,ms:age,combo:broken?last.before:m.combo,broken,reduced:low})
 if(!anim){
  const icon=m.combo?min(w*.31,h*.98):0
  if(m.combo){
   badge(g,x+icon*.12,top,w-icon*.23,h,grad(g,top-h/2,h,'#fff9b7','#ffcd63','#ffb247'),'#cc782d')
   put(g,im.flame,x-w/2+icon*.5,top-1,icon)
  }
  type(g,m.combo?m.combo+' 连击':'连击',x+icon*.44,top-.5,m.combo>=10?15:16,w-icon-6)
 }
 const y=top+h/2+2,f=flow?(m.flowUntil-t)/7000:m.combo%12/12
 round(g,x-w/2+3.5,y,w-7,4.6,2,'#c69569')
 if(f>0)round(g,x-w/2+4,y,(w-8)*f,3.5,1.75,flow?'#f49f13':'#1b9267')
 const chain=m.chain>1&&t-m.lastPack<=6000
 const tw1=chain?tw:78
 badge(g,8+tw1/2,ty+sh/2,tw1,sh,grad(g,ty,sh,'#fffdf0','#fff3d6'),'#c88d53')
 type(g,chain?'已打包'+m.packed+' · '+m.chain+'连包':'已打包 '+m.packed,8+tw1/2,ty+sh*.49,chain?14:13,tw1-9,'#68472e')
 if(flow){
  badge(g,W-60,ty+sh/2,104,sh,'#ffdf82','#b06732')
  type(g,'狂热 ×2 '+Math.ceil((m.flowUntil-t)/1000)+'s',W-60,ty+sh*.5,13,97)
 }
}
function parcel(g,im,j,x,y,w,h=w*.891,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);put(g,im['pkg'+j],0,0,w,h);g.restore()
}
function runBelt(g,im,m,t,low){
 const {W,s,lanes}=m.o,l=lanes[0],w=l.boxW,h=l.beltH,y=l.foot-h*.44
 const dx=m.moving?(W*940/1080)*t/(l.seconds*1000):0
 if(m.moving&&!low){
  const a=14*s,step=h*.69
  g.save();g.beginPath();g.roundRect(a,y+h*.164,W-2*a,h*.28,3);g.clip()
  for(let rx=a-dx%step;rx<W-a;rx+=step)g.drawImage(im.tread,rx,y+h*.164,step+.45,h*.28)
  g.restore()
  for(const x of [4*s+h*.314,W-4*s-h*.314]){
   g.save();g.translate(x,y+h*.722);g.rotate(-dx/(h*.19));put(g,im.wheel,0,0,h*.392,h*.392);g.restore()
  }
  const shine=.5+.5*cos(dx*.16)
  g.save();g.globalAlpha=.25*shine;put(g,im.arrow,W*.426,y+h*.7,h*.46,h*.40);g.restore()
 }
 for(const b of m.boxes){
  if(b.used||t<b.born)continue
  const drag=m.drag?.b===b,r=m.events.findLast(e=>e.i===b.i&&t-e.t<e.duration)
  const p=drag?m.drag.from:belt(m,b,t)
  g.save()
  if(b.i>=3)g.globalAlpha*=smooth(t,b.born,b.born+180)
  put(g,drag||r?im.hover:im.contact,p.x,l.foot,w*(drag?1.18:1.08),w*(drag?.16:.113))
  if(!drag&&!r){
   if(m.id==='many'&&b.i>0&&!low){
    const at=840+b.i*100,u=smooth(t,at-210,at)
    const [x,a,c,hc]=m.o.layout.cells[b.col][2]
    parcel(g,im,b.col,lerp(p.x,x+c/2,u),lerp(p.y,a+hc*.54,u)-sin(PI*u)*14,lerp(w,m.o.layout.boxW,u))
   }else parcel(g,im,b.col,p.x,p.y,w)
  }
  g.restore()
 }
}
function stock(g,im,m,t,low,j){
 const {o,counts,drag,locked}=m,{cells,boxW:w}=o.layout,slot=cells[j],n=counts[j]
 const l=m.events.findLast(e=>e.zone===j&&e.kind==='land'),age=l?t-l.t:1e5
 if(n===2&&locked!==j&&!drag&&!m.teaching){
  const [x,y,b,h]=slot[2],pulse=low?0:sin(PI*span(age<1400?age:t,0,1400))
  g.save();g.globalAlpha=.6+.35*pulse
  round(g,x+4,y+h-4,b-8,3,1.5,'#ffeb84')
  if(pulse>0){g.globalAlpha=pulse*.65;line(g,x+2,y+2,b-4,h-4,7,'#ffe674',1.9)}
  g.restore()
 }
 for(let i=0;i<n;i++){
  const [x,y,b,h]=slot[i],cx=x+b*.5,bottom=y+h
  const scale=i===l?.row?1:.3
  const squash=low?0:(smooth(age,0,70)-smooth(age,70,150))*scale
  const rebound=low?0:(smooth(age,70,150)-smooth(age,150,280))*scale
  const height=w*.891*(1-.10*squash+.04*rebound)
  put(g,im.contact,cx,bottom,w*1.12,w*.112)
  parcel(g,im,j,cx,bottom-height*.5,w*(1+.08*squash-.035*rebound),height)
 }
 if(locked===j){
  const [x,y,b,h]=slot[max(0,n-1)],cx=x+b-10,cy=y+12
  const e=m.events.findLast(a=>a.kind==='lock'),q=e?span(t-e.t,0,226):1
  g.save();g.translate(cx,cy);g.rotate(low?0:sin(4*PI*q)*(1-q)*.29)
  badge(g,0,0,26,26,'#c4efff','#498daf');put(g,im.lock,0,0,22);g.restore()
 }
 if(age>=420||!n||n-1!==l?.row)return 0
 const [x,y,b,h]=slot[n-1],r=clamp(h*.183,9,14),cx=x+b-r-2,cy=y+r+1
 g.save();g.globalAlpha=1-smooth(age,300,420)
 badge(g,cx,cy,r*2,r*2,'#168459','#0f553c');put(g,im.check_cream,cx,cy,r*1.4)
 if(!low&&l.fast&&age<160){
  const u=span(age,0,160)
  g.globalAlpha=1-smooth(age,100,160)
  const sx=x+b*.14
  root.PackFX.particle(g,'arc',sx,y+h*.55-h*u*.21,r*1.04,-.76,'#ffcb34')
  root.PackFX.particle(g,'star',sx+u*6,y+h*.37-u*h*.23,r*.68,.4*u,'#ffe075')
  g.restore();return 2
 }
 g.restore();return 0
}
function rim(g,cell,alpha){slots.rim(g,cell,alpha)}
function rejection(g,im,m,t,e,low){
 const {o}=m,age=t-e.t
 const j=e.kind==='teach'?0:e.zone
 if(e.kind==='cancel'||j<0||age>1120||m.drag?.target===j||m.drag?.b.i===e.i)return
 const [x,y,b,h]=o.layout.cells[j][2],cx=x+b/2,cy=y+h*.52
 const wrong=e.kind==='wrong',locked=e.kind==='lock'
 const label=wrong?'请放'+names[m.boxes[e.i].col]:locked?'点货架加固':'拖到东区'
 const df=wrong?'#a12f26':locked?'#285880':'#00614b'
 g.save();g.globalAlpha=1-smooth(age,948,1120)
 const width=min(b-2,locked?103:93)
 const off=low?0:sin(span(age,0,185)*PI*2)*2
 badge(g,cx+off,cy,width,30,df,'#60351c')
 if(locked||wrong){
  const iconX=cx+off-width/2+14
  round(g,iconX-10,cy-10,20,20,10,'#fff8e6')
  put(g,locked?im.lock:im.error,iconX,cy,16)
 }else type(g,'↓',cx-width/2+14,cy,15,18,'#ffea74')
 type(g,label,cx+off+10,cy,13,width-28,'#fff')
 g.restore()
}
function dragLayer(g,im,m,t,low){
 const d=m.drag,o=m.o,{cells}=o.layout
 for(const e of m.events){
  if(!e.from||t-e.t>=e.duration||d?.b.i===e.i)continue
  const b=m.boxes[e.i],q=span(t-e.t,0,e.duration),u=1-(1-q)**3,p=belt(m,b,t),w=o.lanes[0].boxW
  g.save()
  if(low){
   g.globalAlpha=q;parcel(g,im,b.col,p.x,p.y,w)
  }else{
   const cy=lerp(e.from.y,p.y,u)-sin(PI*q)*11,h=lerp(e.from.h,w*.891,u)
   parcel(g,im,b.col,lerp(e.from.x,p.x,u),cy,lerp(e.from.w,w,u),h,-.069*sin(PI*q))
   slots.foreground(g,im[o.id],o,cy,h*.56)
  }
  g.restore()
 }
 if(m.teaching){
  const cell=cells[0][m.counts[0]]
  if(cell){
   rim(g,cell,.92)
   const [x,y,b,h]=cell,sx=o.W*.485,sy=y+h*.41,tx=x+b-26,ty=y+h*.49
   g.save();g.strokeStyle='#fff7bb';g.lineWidth=2.4;g.lineCap='round';g.setLineDash([6,5])
   g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(sx,ty,tx+32,ty);g.stroke()
   g.setLineDash([]);g.beginPath();g.moveTo(tx+41,ty-7);g.lineTo(tx+32,ty);g.lineTo(tx+41,ty+7);g.stroke();g.restore()
  }
 }
 if(!d)return
 const p=held(m,t,low),j=d.target
 if(!low){
  const alpha=smooth(t-d.start,35,150)
  g.save();g.globalAlpha=alpha*.82
  put(g,im.hover,p.x,p.y+p.h*.55,p.w*1.15,p.w*.21);g.restore()
 }
 parcel(g,im,d.b.col,p.x,p.y,p.w,p.h,p.angle)
 slots.foreground(g,im[o.id],o,p.y,p.h*.56)
 if(!m.teaching&&j>=0&&j!==m.locked){
  const cell=cells[j][m.counts[j]]
  rim(g,cell,low?1:.55+.45*smooth(t-d.entered,0,70))
 }
}
function render(g,im,m,t,low=false){
 const {o}=m,{cells,boxW}=o.layout
 const packages=m.events.filter(e=>e.packed&&t-e.t<(low?140:620))
 const leader=packages.find(e=>e.lead&&!e.again&&t-e.t<555)||packages.findLast(e=>e.lead)
 const telemetry={particles:0,tickets:0,main:0,stamps:0,points:m.score,counts:m.counts.slice(),combo:m.combo}
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 g.drawImage(im[o.id],0,0,o.W,o.H)
 counter(g,im,m,t,low);runBelt(g,im,m,t,low)
 const focus=m.drag?m.drag.x/o.W*2-1:leader?(leader.zone-1)*.9:.55
 root.ShiftFX.draw(g,im,{...o.actor,t,ms:leader?t-leader.t:-1,look:focus,dragging:!!m.drag,alarm:false,again:leader?.again??false,release:-1,reduced:low})
 const latest=m.events.at(-1)
 for(const e of packages){
  // The just-freed column has no invisible hit box. A new item immediately owns
  // that footprint; retire its predecessor rather than animating over it.
  if(m.events.some(n=>n.zone===e.zone&&n.t>e.t&&n.points))continue
  const chain=e.lead?packages.findLast(n=>n.group===e.group).chain:e.chain
  if(e.lead)telemetry.main++
  const age=t-e.t
  if(e.lead&&!low&&age>=275&&age<350)telemetry.stamps++
  telemetry.particles+=root.PackFX.draw(g,im,{ms:age,cells:cells[e.zone],boxes:Array(e.count).fill(im['pkg'+e.zone]),boxW,reduced:low,lead:e.lead,chain,budget:max(0,30-telemetry.particles)})
 }
 for(let j=0;j<3;j++)telemetry.particles+=stock(g,im,m,t,low,j)
 // One result per column. A group of simultaneous dispatches supplies one
 // principal ticket and impact, while the score has already advanced per event.
 const groups=new Map(),seen=new Set()
 for(const e of m.events){
  if(!e.points||t-(e.packed?e.group:e.t)>=620)continue
  const key=e.packed?'p'+e.group:'l'+e.zone
  const item=groups.get(key)
  if(!item)groups.set(key,{...e})
  else{item.points+=e.points;item.chain=e.chain;if(e.packed)item.grouped=true;else item.t=e.t}
 }
 for(const e of [...groups.values()].reverse()){
  if(telemetry.tickets>=2||seen.has(e.zone)||m.drag?.target===e.zone||latest?.from&&latest.zone===e.zone)continue
  // A retiring score must not reappear after a new piece or refusal occupies this column.
  if(m.events.some(n=>n.zone===e.zone&&n.t>e.t&&(n.points||n.from)))continue
  const [x,y,w,h]=cells[e.zone][2],age=t-e.t
  if(root.TicketFX.draw(g,im,{...e,ms:age,x,y:y+1,w,h:min(h-2,e.packed?82:59),reduced:low}))telemetry.tickets++
  seen.add(e.zone)
 }
 if(latest?.from)rejection(g,im,m,t,latest,low)
 dragLayer(g,im,m,t,low)
 g.restore()
 return telemetry
}
const api={scenes,names,controls,snapshot,render,hit,grab,move,release,pick,belt,accept,resolve,held}
root.SortFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
