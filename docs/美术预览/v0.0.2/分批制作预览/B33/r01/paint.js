'use strict'
globalThis.paint33=function(g,s,assets,mode='A',trace=true){
 const {unit,pose,zoneAt,rule,slot,depth}=Motion
 const z=s.g,{w,h}=z,old=mode==='old'
 const ink='#3d271f',green='#10543f',wine='#922a25',gold='#ffde74',milk='#fff7dd',blue='#174f68'
 const img=(k,x,y,w,h)=>g.drawImage(assets[k],x,y,w,h)
 function local(fn){g.save();fn();g.restore()}
 function rect(x,y,w,h,r,color,line=0,dash=[]){
  local(()=>{g.beginPath();g.roundRect(x,y,w,h,r)
   if(line){g.strokeStyle=color;g.lineWidth=line;g.setLineDash(dash);g.stroke()}
   else{g.fillStyle=color;g.fill()}})
 }
 function text(v,x,y,n,col=ink,align='center'){
  g.font=n+'px Round';g.textAlign=align;g.textBaseline='alphabetic'
  const m=g.measureText('关')
  g.fillStyle=col;g.fillText(String(v),x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5)
 }
 function pill(v,x,y,bg=green,n=14){
  g.font=n+'px Round'
  const width=Math.ceil(g.measureText(v).width)+20
  x=Math.max(width/2+5,Math.min(w-width/2-5,x))
  rect(x-width/2,y-12,width,26,12,'#57290955')
  rect(x-width/2,y-14,width,26,12,bg)
  rect(x-width/2,y-14,width,26,12,milk,1.5)
  text(v,x,y-1,n,milk)
 }
 function pointer(p){
  if(!p)return
  rect(p.x-12,p.y-12,24,24,12,'#1b202c55')
  rect(p.x-11,p.y-11,22,22,11,'white',2.3)
  rect(p.x-3,p.y-3,6,6,3,'#fff8ce')
 }
 g.setTransform(g.canvas.width/w,0,0,g.canvas.height/h,0,0)
 img(s.bg,0,0,w,h)
 if(s.bg==='home'){
  const b=z.button,d=depth(s),cy=b.y+b.h/2
  if(old&&s.owner!==null){

   local(()=>{g.beginPath();g.roundRect(b.x-4,b.y-2,b.w+8,b.h+6,b.h/2);g.clip()
    g.translate(w/2,cy);g.scale(.96,.96);img('mid',-w/2,-b.h/2-6,w,b.h+12)})
  }else if(!old&&d){
   local(()=>{
    g.beginPath();g.roundRect(b.x-4,b.y-2,b.w+8,b.h+6,b.h/2);g.clip()
    if(s.low)img('reduced',0,b.y-6,w,b.h+12)
    else {g.translate(w/2,cy+2*d);g.scale(1,1-.055*d);img('mid',-w/2,-b.h/2-6,w,b.h+12)}
   })
  }
  if(['pending','disabled'].includes(s.key)){
   const disabled=s.key==='disabled',cw=b.w*.84,ch=b.h*.74
   rect((w-cw)/2,cy-ch/2-2,cw,ch,ch/2,disabled?'#857a6e':green)
   text(disabled?'暂不可用':'处理中…',w/2,cy-2,22,milk)
  }
  if(s.msg)pill(s.msg,w/2,b.y-19)
  if(trace)pointer(s.finger)
  return
 }
 if(s.key==='prop'){
  const b=s.buttonRect,d=depth(s),cx=b.x+b.w/2,cy=b.y+b.h/2
  if(d&&(!old||s.owner!==null))local(()=>{
   g.beginPath();g.roundRect(b.x,b.y,b.w,b.h,15);g.clip()
   if(!old&&s.low)rect(b.x+2,b.y+2,b.w-4,b.h-4,13,blue,3)
   else{
    g.translate(cx,cy+(old?0:2*d));g.scale(old?.96:1,old?.96:1-.045*d)
    img('board',-cx,-cy,w,h)
   }
  })
  if(trace)pointer(s.finger)
  if(s.msg)pill(s.msg,w/2,z.top+26)
  return
 }
 // 保留原始顶栏分区，只更新样本结算后的实际读数。
 if(s.score!==120){
  const x=Math.round((w-58)*.358)
  rect(13,z.nav+4,x-16,z.hud*.51,11,'#fff3d9')
  text(s.score,x-7,z.nav+z.hud/2-12,h===640?32:35,green,'right')
 }
 if(s.combo!==3){
  const x=(Math.round((w-58)*.358)+Math.round((w-58)*.583))/2,y=z.nav+z.hud/2-1
  rect(x-1,y-22,24,24,4,'#fff3db');text(s.combo,x+10,y-10,21)
  rect(x-22,y+17,44,4,2,'#cbac83')
  if(s.combo)rect(x-22,y+17,44*s.combo/12,4,2,green)
 }
 const a=s.active,lesson=s.bg==='lesson'
 if(lesson&&s.count===0){
  rect(6,z.ty-2,w-12,h-z.ty-z.bottom+2,15,milk)
  text('教学暂停  ·  拖到西区',w/2,z.ty+19,17,green)
  text('放偏可以重试，保留连击',w/2,z.ty+43,14,ink)
 }
 function highlight(i,label,color,cell){
  const c=z.cols[i],cx=c.x+c.w/2
  rect(c.x+1,z.y+1,c.w-2,z.bt-z.y,8,color+'20')
  rect(c.x+1,z.y+1,c.w-2,z.bt-z.y,8,color,3)
  rect(c.x+3,z.y+3,c.w-6,z.bt-z.y-4,6,milk,1.1)
  rect(c.x-1,z.top-21,c.w+2,19,6,color)
  text(label,cx,z.top-12,12,milk)
  if(cell){
   const n=s.items.filter(b=>b.state==='placed'&&b.zone===i).length
   const y=z.bt-(n+1)*z.row
   rect(c.x+4,y+2,c.w-8,z.row-7,5,'#ffdf674d')
   rect(c.x+4,y+2,c.w-8,z.row-7,5,'#63381d',4)
   rect(c.x+4,y+2,c.w-8,z.row-7,5,gold,2.4,[6,3])
  }
 }
 if(lesson&&!s.count)highlight(1,'拖到这里',green,true)
 if(a){
  const to=zoneAt(s,a.at),r=rule(s,a,to)
  if(!lesson&&!(a.regrab&&distanceForGuide(a)<3)&&(typeof to==='number'||to==='locked')){
   const neutral=mode==='B'&&typeof to==='number'&&a.name!=='heavy'
   highlight(to==='locked'?1:to,neutral?'松手投放':r.hint,neutral?blue:r.ok?green:wine,neutral||r.ok)
  }
  if(['scale','busy','bin'].includes(to)){
   const x=to==='bin'?w/2+4:10
   rect(x,z.end+7,(w-28)/2,z.ty-z.end-14,12,wine,3)
   pill(r.reason,x+(w-28)/4,z.end-21,wine,13)
  }
 }
 for(const b of s.items){
  if(b.state==='held'||b.state==='return'){
   local(()=>{g.globalAlpha=.28;img(b.name,b.x-z.box*.6,b.y-z.box*.6,z.box*1.2,z.box*1.2)})
   rect(b.x-z.box*.48,b.y-z.box*.40,z.box*.96,z.box*.8,6,'#fff8d4',1.5,[4,3])
  }
 }
 const stack={placed:0,belt:1,return:2,held:3}
 for(const b of [...s.items].sort((a,b)=>stack[a.state]-stack[b.state])){
  const q=pose(s,b,old),air=['held','return'].includes(b.state)
  const impact=s.items.find(item=>item.state==='placed'&&item!==b&&item.zone===b.zone&&item.start>b.start)
  if(impact&&!old&&!s.low&&b.state==='placed'){
   const t=unit((s.now-impact.start-102)/178)
   q.sy-=.039*Math.sin(2.5*Math.PI*t)*(1-t)**2
  }
  local(()=>{
   g.translate(q.x,q.y);g.rotate(q.rot);g.scale(1,q.sy)
   g.shadowColor='#47240d77';g.shadowBlur=air?10:3;g.shadowOffsetY=air?7:2
   img(b.name,-q.w*.60,-q.w*.60,q.w*1.20,q.w*1.20)
  })
  if(b.state==='placed'&&s.now-b.start<280&&!old){
   const t=unit((s.now-b.start-102)/178)
   if(t>0)local(()=>{
    g.globalAlpha=1-t
    rect(b.dest.x-q.w/2,b.dest.y+b.dest.w*.44-2,q.w,3,1,'#fff69a')
    if(!s.low)for(let side of [-1,1])rect(b.dest.x+side*q.w*(.48+t*.18),b.dest.y+q.w*(.26-t*.38),3,5,1,gold)
   })
  }
 }
 if(s.msg){
  const warn=s.msg.startsWith('放错')||s.msg.startsWith('不是')
  const msg=old&&warn?'放错了':s.msg
  const flying=s.items.find(it=>it.state==='return')
  const mx=flying?(flying.from.x>w/2?w*.245:w*.755):w/2
  pill(msg,mx,z.top+29,warn?wine:s.count&&s.msg.includes('上架')?green:blue,15)
 }
 if(trace&&a){
  if(!old&&distanceForGuide(a)>35){
   const q=pose(s,a)
   local(()=>{g.setLineDash([2,3]);g.strokeStyle='#fffce1';g.lineWidth=1.6;g.beginPath();g.moveTo(q.x,q.y+q.w*.42);g.lineTo(a.at.x,a.at.y);g.stroke()})
  }
  pointer(a.at)
 }
 function distanceForGuide(a){return Math.hypot(a.down.x-a.at.x,a.down.y-a.at.y)}
}
