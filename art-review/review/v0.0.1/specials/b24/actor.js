'use strict'
;((root)=>{
 // Time is local to this take. One clock drives the inset and the phone.
 const takes={
  idle:['呼吸眨眼',10800,1870],hug:['接住纸箱',2400,950],
  look:['注视来件',2000,570],send:['发货按爪',1400,315],
  chain:['连发摇尾',1680,525],alarm:['高峰提醒',2100,840],
  win:['举起回执',2200,540],loss:['扶箱正帽',2420,960],rest:['收工伸展',2400,830]
 }
 const unit=v=>Math.min(1,Math.max(0,v)),ease=v=>.5-.5*Math.cos(Math.PI*unit(v))
 const beat=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))
 function lobby(kind,t,low){
  const p=AchaiIdle.sample(t/1000,low)
  if(low)return p
  if(kind==='hug'){
   // Anticipate the weight, load both paws, release after the carton lands.
   p.look=beat(t,60,237,1360,1650)
   p.headDip=beat(t,166,530,1180,1570)
   p.grip=beat(t,305,520,1370,1610)
   p.tilt=beat(t,490,840,1020,1330)
   p.settle=beat(t,1280,1340,1350,1500)
   p.blink=beat(t,1220,1290,1365,1470)
   p.tail=beat(t,1320,1480,1500,1720)-.32*beat(t,1720,1820,1840,2000)
   p.flick=.7*beat(t,710,820,850,1010)
  }else{
   p.tail+=.35*beat(t,2270,2770,2890,3350)-.14*beat(t,3350,3520,3570,3920)
   p.flick+=.7*beat(t,9010,9120,9170,9340)
  }
  return p
 }
 function counter(kind,t,low=false,look=.82){
  const send=kind==='send'||kind==='chain',rush=kind==='alarm'
  const p=ShiftFX.sample({t:0,look:0,ms:send?t:-1,reduced:low})
  const tense=rush?(low?1:beat(t,56,260,1360,1560)):0
  const focus=kind==='look'?(low?1:beat(t,20,110,1250,1500)):0
  const follow=low?0:beat(t,96,294,1285,1615)*focus
  const direction=Math.max(-1,Math.min(1,look))
  p.tense=tense
  p.gaze=direction*focus-tense
  p.gazeY=-9*focus
  p.turn=17*follow*direction
  p.roll=.074*follow*direction
  p.breath=low?0:9*beat(t,0,takes[kind][1]*.42,takes[kind][1]*.51,takes[kind][1])*(1-tense)
  if(!low){
   // A parcel lands during the warning. Only the planted wrists may respond.
   if(rush)p.tap=ShiftFX.sample({t:0,ms:t-530,alarm:true}).tap
   p.twitch+=beat(t,180,284,300,472)*focus-.43*beat(t,130,314,410,630)*tense
   if(!send)p.blink=beat(t,1680,1744,1790,1902)
   if(kind==='chain'){
    // Secondary beats are ears and tail only. Never stamp a second time.
    p.wag+=.94*beat(t,469,592,622,800)-.4*beat(t,800,894,926,1050)+.23*beat(t,1050,1150,1190,1380)
    p.ear+=.72*beat(t,462,562,617,840)
   }
  }
  return p
 }
 // Piecewise time remap keeps the paw, brim and slip on their original hinges.
 const knots={
  win:[[0,0],[200,140],[460,416],[635,460],[965,820],[1580,1500]],
  loss:[[0,0],[480,421],[620,450],[900,730],[1130,881],[1530,1210],[1830,1500]],
  rest:[[0,0],[310,245],[680,522],[1090,826],[1710,1380],[1910,1500]]
 }
 function resultTime(k,t,low){
  if(low)return 1500
  const a=knots[k]
  for(let i=1;i<a.length;i++){
   const [x,y]=a[i-1],[end,z]=a[i]
   if(t<=end)return y+(z-y)*unit((t-x)/(end-x))
  }
  return 1500
 }
 const path='../../../../B07/v0.0.1/results/actor/'
 async function load(read){
  const im={},home={}
  await Promise.all([
   ...Object.entries(B16HomeData.actors).map(async([k,f])=>home[k]=await read('../b11/phase1/'+f)),
   ...Object.entries(ShiftFX.files).map(async([k,f])=>im[k]=await read('../../../../B04/v0.0.1/actor/'+f)),
   ...['head','cap','parcel','dispatch'].map(async k=>im[k]=await read(path+(k==='dispatch'?'slip':k)+'.png'))
  ])
  return {im,home}
 }
 function draw(g,rig,k,t,low,look){
  const bg=g.createLinearGradient(0,0,0,230)
  bg.addColorStop(0,'#9ed7c8');bg.addColorStop(.82,'#f7ecc9');bg.addColorStop(1,'#edbd7e')
  g.fillStyle=bg;g.fillRect(0,0,320,230)
  for(const [x,y,r] of [[39,61,19],[75,34,6],[289,99,36],[270,37,12],[15,132,26]]){
   g.fillStyle='#fffde53d';g.beginPath();g.arc(x,y,r,0,7);g.fill()
  }
  g.fillStyle='#f7c990';g.fillRect(0,198,320,32)
  g.fillStyle='#ffdfaf';g.fillRect(0,199,320,3)
  g.fillStyle='#a054324a';g.beginPath();g.ellipse(160,210,91,6,0,0,7);g.fill()
  if(knots[k])AchaiResult.draw(g,rig.im,k,resultTime(k,t,low),30,1,260,low)
  else if(k==='idle'||k==='hug')AchaiIdle.draw(g,rig.home,40,6,240,0,low,lobby(k,t,low))
  else ShiftFX.draw(g,rig.im,{x:160,bottom:212,w:216,h:197,pose24:counter(k,t,low,look)})
 }
 root.Actor24={load,takes,counter,lobby,resultTime,draw}
})(globalThis)
