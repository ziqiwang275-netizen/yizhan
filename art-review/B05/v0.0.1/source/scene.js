'use strict'
// The trace owns the shelf, score and clocks. Only poses between input events are staged.
;(function(root){
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,p)=>a+(b-a)*p
 const read=(q,t)=>q.frames[min(q.frames.length-1,max(0,Math.floor(t/10)))]
 const px=(o,p)=>o.W*(1010-940*p)/1080
 const hit=([x,y,w,h],X,Y)=>X>=x&&X<x+w&&Y>=y&&Y<y+h
 function pick(o,s,x,y){
  const l=o.lanes[0],r=o.W*94/1080
  return s.boxes.filter(b=>Math.hypot(px(o,b.p)-x,l.cy-y)<=r)
   .sort((a,b)=>Math.abs(px(o,a.p)-x)-Math.abs(px(o,b.p)-x))[0]
 }
 const center=(g,p,x,y,w,h)=>g.drawImage(p,x-w*.5,y-h*.5,w,h)
 function shape(g,x,y,w,h,r,fill,edge,line=1){
  g.beginPath();g.roundRect(x,y,w,h,r)
  if(fill){g.fillStyle=fill;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=line;g.stroke()}
 }
 function type(g,word,x,y,size,color,width){
  g.font='bold '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
  g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
  g.fillText(word,x,y,width)
 }
 function parcel(g,im,b,pos,reduced,progress=0,age=-1){
  const {x,y,w,h,angle=0}=pos
  if(b.kind==='fragile')return root.FragileFX.draw(g,im,{...pos,zone:b.col,progress,done:b.wrapped,age,reduced})
  else{g.save();g.translate(x,y);g.rotate(angle);center(g,im['pkg'+b.col],0,0,w,h);g.restore()}
 }
 function bed(g,im,x,y,w){
  center(g,im.contact,x,y,w*1.09,w*.118)
 }
 function spot(g,o,z,box){
  const [x,y,w,h]=o.layout.targets[z]
  g.save();g.beginPath();g.rect(0,o.work,o.W,o.shelfEnd-o.work)
  g.roundRect(x+1,y+1,w-2,h-2,11)
  if(box)g.roundRect(box.x-box.w*.5-2,box.y-box.h*.5-4,box.w+4,box.h+8,9)
  g.fillStyle='#2f283f66';g.fill('evenodd');g.restore()
 }
 function latch(g,im,o,z,locked,progress,press,reduced){
  const [x,y,w,h]=o.layout.heads[z],s=o.s
  const down=reduced?0:press
  const d=min(h*.73,21*s),cx=x+w*.134,cy=y+h*.47+down*1.7*s
  const color=locked?'#bceafe':'#21725a'
  g.save();g.translate(cx,cy)
  shape(g,-d/2,2*s*(1-down)-d/2,d,d,d*.37,'#613d2e')
  shape(g,-d/2,-d/2,d,d,d*.37,color,locked?'#357094':'#cdffd0',1.2*s)
  center(g,locked?im.lock:im.check_cream,0,0,d*.84,d*.84)
  g.restore()
  if(locked){
   const cells=o.layout.cells[z],[a,b,c]=cells.at(-1),height=cells[0][1]+cells[0][3]-b
   shape(g,a-2,b-2,c+4,height+4,6,null,'#13517c',3*s)
   shape(g,a-2,b-2,c+4,height+4,6,null,'#b7ebff',1.55*s)
   if(reduced&&press>0){
    g.save();g.globalAlpha*=min(1,press*3)
    shape(g,a+1,b+1,c-2,height-2,5,null,'#103849',3*s)
    g.restore()
   }
   if(progress>0){
    shape(g,a+c-2,b-2,5*s,height+4,3,'#205a78')
    shape(g,a+c-1,b+height+1-progress*(height+2),3*s,progress*(height+2),1.5,'#efffb9')
   }
  }
 }
 function wrongTag(g,im,o,{zone,age}){
  if(age>=1120)return
  const [x,y,w,h]=o.layout.cells[zone][2],s=o.s
  const width=min(w-3,96*s),cx=x+w/2,cy=y+h/2
  g.save();g.globalAlpha*=1-ease((age-948)/172)
  shape(g,cx-width/2,cy-15*s,width,30*s,10*s,'#a12f26','#fff5d5',1.6*s)
  shape(g,cx-width/2+4*s,cy-10*s,20*s,20*s,10*s,'#fff8e6')
  center(g,im.error,cx-width/2+14*s,cy,16*s,16*s)
  type(g,'请放东区',cx+11*s,cy,15*s,'#fff',width-29*s)
  g.restore()
 }
 function note(g,o,text,ok,progress,auto){
  const s=o.s,cx=o.W*.472,y=o.shelfEnd+o.deskH*.48,w=141*s,h=min(o.deskH-12,(auto?43:35)*s)
  const x=cx-w/2,top=y-h/2
  shape(g,x,top+2*s,w,h,11*s,'#95593093')
  shape(g,x,top,w,h,11*s,ok?'#206553':'#23587c','#fff2c8',1.9*s)
  type(g,text,cx,y+(auto?-7.5:0)*s,16*s,'#fffce3',w-10*s)
  if(auto)type(g,auto,cx,y+9.5*s,13*s,'#e0f6ff',w-12*s)
  if(progress>0&&progress<1)shape(g,x+9*s,top+h-5*s,(w-18*s)*progress,2.5*s,1,'#b9f3ff')
 }
 function landing(g,cx,base,w,h,ms,fast,reduced){
  if(reduced||!fast||ms<0||ms>=160)return
  const u=ms/160
  g.save();g.globalAlpha*=1-ease((u-.45)/.55)
  g.translate(cx-w*.48,base-h*.56)
  g.beginPath();g.moveTo(-2,10);g.quadraticCurveTo(-7,1,-2,-h*.27)
  g.lineWidth=2;g.strokeStyle='#fff5a0';g.stroke()
  g.translate(-2,-h*.27-3*u);g.scale(1-.38*u,1-.38*u)
  g.beginPath()
  for(let n=0;n<8;n++){
   const a=n*PI/4,r=n%2?2:5
   g.lineTo(Math.cos(a)*r,sin(a)*r)
  }
  g.closePath();g.fillStyle='#fffad6';g.strokeStyle='#c1791d';g.lineWidth=1;g.stroke();g.fill();g.restore()
 }
 function position(o,b){
  const l=o.lanes[0]
  return {x:px(o,b.p),y:l.cy,w:l.boxW,h:l.boxW*.891}
 }
 function motion(o,b,q,t,reduced){
  const end=q.events.find(e=>e.id===b.id&&['land','reject'].includes(e.kind))
  const start=q.events.find(e=>e.id===b.id&&e.kind==='grab')
  if(!start||t<start.t||t>=end.t+(end.kind==='reject'?190:0))return
  const from=position(o,b),[x,y,w,h]=o.layout.cells[q.zone][end.row??2]
  const maxW=o.layout.boxW,rev=t>=end.t
  if(reduced&&rev)return {...from,alpha:clamp((t-end.t)/125)}
  const u=rev?1-ease((t-end.t)/190):ease((t-start.t-55)/(end.t-start.t-95))
  const v=rev?u:ease((t-start.t-40)/120)
  const width=mix(from.w,maxW,v),height=width*.891*(reduced?1:1-.044*sin(PI*clamp((t-start.t)/60)))
  return {x:mix(from.x,x+w*.5,u),y:mix(from.y,y+h-height*.5-1,u)-(reduced?0:(v-u)*25*o.s),
   w:width,h:height,angle:reduced?0:(rev?1:-1)*sin(PI*u)*PI/45}
 }
 function render(g,im,o,q,t,reduced=false,live={},playback){
  const s=read(q,t),{W,H,layout:L}=o,z=q.zone,plate=im['base'+o.id]
  const {SlotFX,MeterFX,BeltFX,PackFX,TicketFX,TeachFX,ShiftFX}=root
  const event=kind=>q.events.find(e=>e.kind===kind)
  const land=event('land'),unlock=event('unlock'),pack=event('pack'),wrap=event('wrap'),reject=event('reject')
  const age=t-unlock.t,elapsed=t-land.t
  const down=wrap?t-wrap.t:Infinity
  const pressed=live.press??(ease((down+70)/70)*(1-ease(down/110)))
  const stats={particles:0,stamp:false,progress:0,held:null,guide:s.tutorial}
  const extra=live.refill,transition=!!(extra||live.yielded||live.drag?.id===4)
  const complete=age>=0
  const progress=complete?1:s.locked?max(s.wrapping?clamp(1-s.left/400):0,clamp(1-s.autoLeft/400)):0
  stats.progress=progress
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(plate,0,0,W,H)
  const hud=MeterFX.draw(g,im,{...o.hud,...s,reduced,playback,flowAge:s.flowLeft>0?elapsed:-1,
   score:s.score+(extra?.points||0),combo:(live.broken?0:s.combo)+(extra?1:0)})
  stats.pause=hud.pause
  BeltFX.draw(g,im,{o,reduced,travel:(q.frames[0].seconds-s.seconds)*W*940/1080/o.lanes[0].seconds,stopped:!!s.tutorial})
  let guideBox,held
  const order=live.offset?s.boxes.filter(b=>b.id!==4).concat(s.boxes.filter(b=>b.id===4)):s.boxes
  for(const b of order){
   if(extra&&b.id===4)continue
   const p=position(o,b.id===4&&live.offset?{...b,p:max(0,b.p-live.offset)}:b)
   if(b.id===q.pkg)guideBox=p
   const pos=live.drag?.id===b.id?live.drag:motion(o,b,q,t,reduced)
   if(pos){held={b,pos};stats.held=b.id;continue}
   bed(g,im,p.x,o.lanes[0].foot,p.w);parcel(g,im,b,p,reduced)
  }
  if(!s.tutorial){
   g.drawImage(im['desk'+o.id],0,o.shelfEnd,W,o.deskH)
   ShiftFX.draw(g,im,{...o.actor,t,ms:pack?age:-1,reduced,look:z-1,dragging:!!held})
   if(s.locked){
    const refused=reject&&t>=reject.t&&t<wrap.t
    const word=s.wrapping?(s.flowLeft>0?'狂热加固中':'加固中'):refused?'先加固，再放件':
     '点'+o.rack.labels[z]+'加固'
    const auto=!s.wrapping&&!refused?'自动加固 '+(Math.ceil(s.autoLeft/100)/10).toFixed(1)+' 秒':''
    note(g,o,word,false,progress,auto)
   }else if(complete&&!transition&&age<=1000)note(g,o,unlock.source==='auto'?'自动加固完成':pack?'已加固，发货！':'已加固，继续放件',true,0)
  }
  for(let k=0;k<L.cells.length;k++){
   const items=k===z&&extra?[{id:4,kind:'normal'}]:s.zones[k]
   for(let i=0;i<items.length;i++){
    const b=items[i],[x,y,w,h]=L.cells[k][i],focus=b.id===q.pkg
    const width=L.boxW,cx=x+w*.5,base=y+h-1
    const ms=extra&&b.id===4?extra.age:elapsed
    const fall=ms<0?0:ms<=70?ease(ms/70):ms<=150?1-1.4*ease((ms-70)/80):-.4*(1-ease((ms-150)/130))
    const squash=reduced?0:.1*fall*(focus||extra&&b.id===4?1:k===z?.3:0)+(focus?.038*pressed:0)
    const height=width*.891*(1-squash)
    const p={x:cx,y:base-height*.5,w:width*(1+squash*.8),h:height}
    bed(g,im,cx,base,width)
    stats.particles+=parcel(g,im,{...b,col:k},p,reduced,focus?progress:0,age)||0
    if(focus||extra&&b.id===4)landing(g,cx,base,width,height,ms,focus?land.fast:extra.points===13,reduced)
    if(focus)guideBox=p
   }
  }
  const cells=L.cells[z],row=cells[land.row]
  if(pack&&complete&&!transition){
   const boxes=read(q,pack.t-10).zones[z].map(b=>im[(b.kind==='fragile'?'wrapped':'pkg')+z])
   stats.particles=PackFX.draw(g,im,{cells,boxes,ms:age,reduced,boxW:L.boxW})
   stats.stamp=PackFX.pose(age,reduced,true).stamp
   const [x,y,w]=cells.at(-1)
   TicketFX.draw(g,im,{ms:age,x,y,w,h:65*o.s,points:pack.points,chain:pack.pack.chain,multiplier:pack.pack.multipliers.chain,packed:true,reduced})
  }
  if(extra){
   const [x,y,w,h]=cells[1]
   TicketFX.draw(g,im,{x,y,w,h,ms:extra.age,points:extra.points,reduced})
  }
  if(s.tutorial)spot(g,o,z,held?null:guideBox&&s.tutorial==='drag'?guideBox:null)
  if(s.locked||complete&&age<580&&!transition)latch(g,im,o,z,s.locked,progress,pressed,reduced)
  if(live.wrong)wrongTag(g,im,o,live.wrong)
  if(s.tutorial==='drag'||held&&!s.locked&&!live.drag)SlotFX.rim(g,row)
  if(transition&&live.drag?.target>=0)SlotFX.rim(g,L.cells[live.drag.target][0],reduced?1:.55+.45*ease(live.drag.entered/70))
  if(held){
   const {b,pos}=held
   g.save();g.globalAlpha*=pos.alpha??1
   center(g,im.hover,pos.x,pos.y+pos.h*.45,pos.w*1.2,pos.h*.3)
   parcel(g,im,b,pos,reduced);g.restore()
   SlotFX.foreground(g,plate,o,pos.y,pos.h*.56)
   const [,lip,,height]=L.heads[0]
   if(s.tutorial&&pos.y+pos.h*.56>lip&&pos.y-pos.h*.56<lip+height){
    // The lip that covers an in-flight parcel belongs to the dimmed background.
    g.save();g.beginPath()
    for(const [x,y,w,h]of L.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
    g.clip();spot(g,o,z,null);g.restore()
   }
   if(s.locked)latch(g,im,o,z,true,progress,pressed,reduced)
  }
  if(elapsed>=0&&elapsed<650){
   const [x,y,w,h]=row
   TicketFX.draw(g,im,{ms:elapsed,x:x+w*.723,y:y+4,w:w*.298,h:h*.78,points:land.points,reduced})
  }
  if(s.tutorial)TeachFX.draw(g,im,{o,step:s.tutorial==='drag'?'drag':'tap',t:live.guideTime??(elapsed<0?t:elapsed),
    zone:z,box:guideBox,dragging:!!held||pressed>0,reduced,retry:!!live.retry})
  g.restore()
  return {s,stats}
 }
 const api={read,px,hit,pick,position,render}
 root.WrapFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
