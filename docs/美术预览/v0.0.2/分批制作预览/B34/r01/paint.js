'use strict'
globalThis.Paint=(()=>{
// 从 B04 封箱稿沿用箱盖铰链、胶带、印章及星屑画法，时间取当前 packPose。
const {min,max,PI,sin,cos}=Math
const unit=v=>min(1,max(0,v)),progress=(ms,a,b)=>unit((ms-a)/(b-a))
const ease=t=>t*t*(3-2*t),out=t=>1-(1-t)**3
const span=(ms,a,b)=>ease(progress(ms,a,b))
const mix=(a,b,t)=>a+(b-a)*t
function lid(g,im,side,ms){
 const left=side===1
 const p=ms
 const angle=(1-p)*1.56
 g.save();g.translate(left?16:344,57);g.scale(side,1)
 g.transform(cos(angle),-sin(angle)*.91,-.13+.17*sin(angle),1,0,0)
 g.drawImage(im.seal_flap,0,-54,166,59);g.restore()
}
function tape(g,im,p,t){
 if(p<=0)return
 const end=110*p, curl=1-span(t,125,145)
 g.save();g.beginPath();g.rect(122,-2,116,end+2);g.clip()
 // The tape is slightly proud of the matte lid. Its right edge receives less light.
 g.fillStyle='#84432052';g.beginPath();g.roundRect(139,5,92,108,13);g.fill()
 g.drawImage(im.seal_tape,134.5,0,91,110)
 const lip=g.createLinearGradient(135,0,225,0)
 lip.addColorStop(0,'#fff9daaa');lip.addColorStop(.31,'#fff9da16');lip.addColorStop(.83,'#f5a14c00');lip.addColorStop(1,'#a9511f55')
 g.fillStyle=lip;g.beginPath();g.roundRect(136,3,88,102,10);g.fill()
 g.restore()
 if(curl>0){
   g.save();g.translate(180,end);g.rotate(curl*-.10)
   const shadow=g.createLinearGradient(0,0,0,20*curl)
   shadow.addColorStop(0,'#83401b88');shadow.addColorStop(1,'#83401b00')
   g.fillStyle=shadow;g.beginPath();g.roundRect(-41,-4,91,23*curl+4,7);g.fill()
   const grad=g.createLinearGradient(0,-29*curl,0,3)
   grad.addColorStop(0,'#ffda66');grad.addColorStop(.38,'#fff5b3');grad.addColorStop(1,'#df8f2c')
   g.fillStyle=grad;g.beginPath();g.roundRect(-46,-26*curl,92,27*curl,9);g.fill()
   g.restore()
 }
}
// Bevel the paper, then sweep the exposed rim once. Never illuminate the ink.
function goldRim(g,t,shine){
 const rim=g.createLinearGradient(-104,-98,72,99)
 for(const [stop,c]of [[0,'#fff2a6'],[.4,'#ffda54'],[.82,'#efac2f'],[1,'#b97022']])rim.addColorStop(stop,c)
 g.fillStyle=rim;g.beginPath();g.roundRect(-128,-97,256,201,31);g.fill()
 if(!shine||t<200||t>=360)return
 const x=mix(-210,210,(t-200)/160)
 const line=g.createLinearGradient(x-60,0,x+60,21)
 for(const [a,c]of [[0,'#fffae000'],[.5,'#ffffde'],[1,'#fffae000']])line.addColorStop(a,c)
 g.fillStyle=line;g.fill()
}
function carton(g,im,state,reduced,lead,strong){
 const {t,strike}=state
 g.drawImage(im.seal_body,-180,-321,360,321)
 g.save();g.translate(-180,-321)
 lid(g,im,1,state.close);lid(g,im,-1,state.close);tape(g,im,state.tape,t)
 const on=reduced?1:out(progress(t,34,99))
 if(on>0){
   g.save();g.translate(180,202);g.scale(on,on)
   g.fillStyle='#7d3e206b';g.beginPath();g.roundRect(-114,-78,236,178,24);g.fill()
   if(strong)goldRim(g,t,lead&&!reduced)
   g.drawImage(im.seal_label,-117,-86,234,181)
   if(strike){
     const size=(lead?(strong?173:160):134)*(reduced?1:1+.1*sin(PI*progress(t,200,330)))
     g.drawImage(im.seal_ink,-size*.5,-size*.43,size,size*260/300)
   }
   g.restore()
 }
 g.restore()
}
function ram(g,im,state,bottom){
 const {lift,t}=state
 if(!state.stamp)return
 g.save();g.translate(0,bottom)
 g.globalAlpha*=state.stampAlpha
 g.drawImage(im.seal_shadow,-103,-16,206,39)
 g.translate(0,-lift*255)
 const squash=.05*(1-lift)
 g.scale((1+squash)*.69,(1-squash)*.69)
 g.drawImage(im.seal_block,-147,-208,294,212)
 g.drawImage(im.seal_handle,-85,-420,184,234)
 g.restore()
}
const sparks=['#ffdb54','#fff6d2','#8df1c2','#ff9566']
function particle(g,type,x,y,r,angle,color=sparks[0]){
 g.save();g.translate(x,y);g.rotate(angle)
 g.lineCap='round';g.lineWidth=r*.24
 g.fillStyle=color;g.beginPath()
 if(type==='star'){
   for(let i=0;i<10;i++){
     const a=(i/5-.5)*PI,l=r*(i%2?.57:1)
     g.lineTo(cos(a)*l,sin(a)*l)
   }
   g.closePath();g.lineJoin='round';g.strokeStyle='#db7e26';g.stroke();g.fill()
   g.beginPath();g.arc(-r*.18,-r*.3,.16*r,0,PI*2);g.fillStyle='#fff8d4';g.fill()
 }else if(type==='bubble'){
   g.arc(0,0,r*.86,0,PI*2);g.strokeStyle=color;g.stroke()
   g.beginPath();g.arc(0,0,r*.54,3.7,4.3);g.strokeStyle='#ffffff';g.stroke()
 }else if(type==='arc'){
   g.arc(0,0,r,-1.22,.84);g.strokeStyle=color;g.stroke()
 }else{
   g.roundRect(-r*.46,-r,r*.92,2*r,.31*r);g.fill()
   g.fillStyle='#fff9';g.fillRect(-.31*r,-.65*r,r*.18,r*.75)
 }
 g.restore()
}
const cream='#fff5d9',brown='#42291d',pine='#105441',blue='#174f68'
function rect(g,x,y,w,h,r,c,line=0){
 g.beginPath();g.roundRect(x,y,w,h,r)
 if(line){g.strokeStyle=c;g.lineWidth=line;g.stroke()}else{g.fillStyle=c;g.fill()}
}
function text(g,v,x,y,size,c,w){
 g.fillStyle=c;g.font=size+'px Round, "Heiti TC", sans-serif';g.textAlign='center';g.textBaseline='middle'
 g.fillText(String(v),x,y,w)
}
function seal(g,im,box,x,y,w,low){
 const {t,lead,strong,pose:p}=box
 g.save();g.translate(x,y)
 if(low){
  if(t<200||t>405){g.restore();return}
  g.scale(w/360,w/360)
  carton(g,im,{t,close:1,tape:1,strike:true},true,lead,strong)
 }else{
  g.globalAlpha*=p.alpha
  g.drawImage(im.seal_shadow,-w*.6,-w*.08,w*1.2,w*.18)
  g.translate(0,-p.depart*w*1.4)
  const k=w*(1-p.depart*.37)/360
  g.scale(k,k)
  const state={...p,t,strike:p.marked,stamp:lead&&p.stampAlpha>0,lift:1-p.seal}
  g.save();g.scale(p.sx,p.sy);carton(g,im,state,false,lead,strong);g.restore()
  ram(g,im,state,-113*p.sy)
 }
 g.restore()
}
function ticket(g,im,b,x,y,w,low){
 const small=b.span===1
 g.save();g.translate(x,y+(low?0:5*(1-span(b.age,0,100))-4*span(b.age,370,550)))
 g.globalAlpha*=1-span(b.age,small?370:465,small?480:580)
 if(small){
  rect(g,-w/2,0,w,23,9,'#6d3b21');text(g,'+'+b.points,0,11,16,cream,w-3)
 }else{
  const h=b.all?68:49,edge=b.vip||b.chain>1?'#ffca48':'#eab370'
  rect(g,-w/2,3,w,h,11,'#632c18a8');rect(g,-w/2,0,w,h,11,edge)
  rect(g,-w/2+2,2,w-4,h-4,9,cream)
  rect(g,-w/2+3,3,w-6,19,7,pine)
  text(g,b.chain>1?b.chain+' 连包':b.vip?'VIP 发货':'已发货',b.vip?9:0,12,15,'#fff7da',w-(b.vip?34:10))
  if(b.vip)g.drawImage(im.crown,66,0,228,122,-w/2+6,5,25,14)
  text(g,'+'+b.points,0,35,26,brown,w-7)
  if(b.all){
   rect(g,-w/2+5,48,w-10,16,6,'#982f25');text(g,'危急 ×2',0,56,14,cream,w-14)
  }
 }
 g.restore()
}
function render(g,im,id,s){
 const {a,ms,counts,low}=s,L=B34.geometry[id],{w,h,nav,hud,bt,top,row,cols}=L
 const mid=i=>cols[i].x+cols[i].w/2,cw=cols[0].w,size=min(cw*.97,row*1.22)
 const draw=(i,x,y,d)=>g.drawImage(im[a.theme+i],x-d*.6,y-d*.6,d*1.2,d*1.2)
 g.save()
 g.drawImage(im[id+(a.recovered&&ms>=a.recovered?'56n':a.base)],0,0,w,h)
 const sc=Math.round((w-58)*.358),co=Math.round((w-58)*.583),cy=nav+hud/2
 rect(g,10,nav+4,sc-14,hud-10,9,cream)
 text(g,s.score,sc/2+3,cy-11,h<700?29:33,pine,sc-21)
 text(g,'目标 '+a.target,sc/2+3,cy+hud*.22,15,brown,sc-16)
 rect(g,sc+3,nav+4,co-sc-6,hud-10,6,cream)
 text(g,s.combo+' 连击',(sc+co)/2,cy-10,17,brown,co-sc-10)
 if(s.chain>=2)rect(g,sc+4,cy+1,co-sc-8,20,7,pine)
 text(g,s.chain>=2?s.chain+' 连包':s.packs+' 发货',(sc+co)/2,cy+11,15,s.chain>=2?cream:pine,co-sc-10)
 for(const [i,y] of L.lanes.entries()){
  if(a.level===99)continue
  for(let j=0;j<3;j++){
   const x=w*(i?.21:.25)+w*.26*j+(i?1:-1)*(low?0:ms*.012)
   draw([5,3,0,4,1,2][i*3+j],x,y,L.box*.92)
   if(!i&&!j&&a.id==='rush'){
    rect(g,x-17,y-L.box*.52,34,15,7,'#9e2d26')
    text(g,'急 1s',x,y-L.box*.52+7,12,cream,32)
   }
  }
 }
 for(let i=0;i<6;i++){
  const n=counts[i],x=mid(i),active=s.aim===i,box=s.boxes.find(b=>b.zone===i)
  const c=active?blue:box?pine:n===5&&!a.critical?'#ffda73':cream
  rect(g,x-cw/2,top-20,cw,17,5,c)
  text(g,active?'松手投放':box?'已打包':'差 '+(6-n)+' 格',x,top-12,13,active||box?cream:brown,cw-3)
  for(let j=0;j<n;j++)draw(i,x,bt-(j+.53)*row,size)
  if(box&&box.t<68&&!low){
   const p=span(box.t,0,68)
   g.save();g.globalAlpha=1-p
   for(let j=0;j<6;j++)draw(i,x,mix(bt-(j+.53)*row,bt-row*.83,p),size*(1-p*.5))
   g.restore()
  }
 }
 // 展示让货架满格的最后一件，松手后再开始收拢。
 const incoming=a.events.find(e=>e.t>ms)
 if(incoming&&incoming.t-ms<=240&&!low&&incoming.pack&&counts[incoming.zone]===5){
  const x=mid(incoming.zone),y=top+row*.49-6*span(incoming.t-ms,0,160)
  draw(incoming.zone,x,y,size)
  if(incoming.kind==='vip')g.drawImage(im.crown,66,0,228,122,x-15,y-size*.55,30,16)
 }
 const foot=bt-row*.28,bw=min(cw*.83,row*1.32)
 for(const v of s.particles){
  const {zone,p,i,count}=v,a0=(i/count*2-.9)*PI
  const x=mid(zone),y=v.row?bt-row*(v.row-.4):foot-bw*.6
  const dx=(v.row?.33:.45)*cw*sin(a0)*(.8+.19*out(p)),dy=-row*(.6+cos(a0)*.68)*(.75+out(p))+row*.8*p*p
  g.save();g.globalAlpha=1-p*p
  particle(g,i%3===0?'star':'fleck',x+dx,y+dy,(i%3===0?5:3)*(1-.56*p),a0+p*4,sparks[i%4]);g.restore()
 }
 for(const b of s.boxes)if(low||b.t>=24){
  g.save();if(!low)g.globalAlpha=span(b.t,24,61)
  seal(g,im,b,mid(b.zone),foot,bw,low);g.restore()
 }
 for(const b of s.tickets){
  const first=cols[b.z],last=cols[b.z+b.span-1],width=last.x+last.w-first.x
  ticket(g,im,b,first.x+width/2,top+7,width-3,low)
 }
 if(s.lesson){
  const x=mid(4),y=bt-row*(counts[4]+.5)
  rect(g,x-cw/2+2,y-row/2+1,cw-4,row-2,6,'#ffdd65',3)
  text(g,'▼',x,y-17,22,'#ffea84',cw)
 }
 if(s.aim>=0){
  const x=mid(s.aim),y=bt-row
  rect(g,x-cw/2+1,top,cw-2,bt-top,5,blue,3)
  rect(g,x-cw/2+3,y+2,cw-6,row-4,4,brown,4)
  g.setLineDash([5,3]);rect(g,x-cw/2+3,y+2,cw-6,row-4,4,'#ffdf6b',2.6);g.setLineDash([])
  const touch=top+row*3.5
  draw(0,x,touch-40,cw*.92)
  g.beginPath();g.arc(x,touch,9,0,PI*2);g.strokeStyle='white';g.lineWidth=2;g.stroke()
 }
 g.restore()
}
return {render,seal,particle,ticket,rect,text}
})()
