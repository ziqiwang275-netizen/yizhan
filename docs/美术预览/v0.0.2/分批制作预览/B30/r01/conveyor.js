// B30 轨道，离线画板和浏览器共用。所有位置由累计位移决定。
function conveyor(g,W,y,h,travel,opts,drawPackages){
 g.save()
 g.translate(0,y)
 function path(x,Y,w,H,r){g.beginPath();g.roundRect(x,Y,w,H,r)}
 function rect(x,Y,w,H,r,c){path(x,Y,w,H,r);g.fillStyle=c;g.fill()}
 function grad(y,h,...colors){const c=g.createLinearGradient(0,y,0,y+h);colors.forEach((a,i)=>c.addColorStop(i/(colors.length-1),a));return c}
 function disk(x,Y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,Y,r,0,Math.PI*2);g.fill()}
 function stroke(points,w,c){
  g.beginPath();for(let [x,Y] of points)g.lineTo(x,Y)
  g.lineWidth=w;g.strokeStyle=c;g.lineJoin=g.lineCap='round';g.stroke()
 }
 const {stop,boost,critical}=opts
 const isRisk=critical,edge=W-6,step=h*.39
 g.shadowColor='#58290957';g.shadowBlur=5;g.shadowOffsetY=3
 rect(9,1,W-15,h*.94,h*.29,'#315b50')
 g.shadowColor='transparent'
 rect(9,-1,W-16,h*.87,h*.33,grad(0,h,'#ddf9c6','#94caaa','#358171'))
 rect(11,h*.083,W-22,h*.61,h*.23,'#31525a')
 g.save();path(13,h*.13,W-26,h*.52,h*.16);g.clip()
 rect(12,0,W-22,h,0,'#34415d')
 for(let i=0;i<W+step*2;i+=step){
  let x=i-travel%step
  g.beginPath();g.moveTo(x,h*.12);g.lineTo(x+step-1,h*.12);g.lineTo(x+step-6,h*.68);g.lineTo(x-5,h*.68);g.closePath()
  g.fillStyle=grad(h*.12,h*.58,'#5a718b','#93a9c4','#758cae','#5c7495');g.fill()
  stroke([[x+1,h*.15],[x-3,h*.61]],1,'#ffffff50')
 }
 for(let i=0;i<W+98;i+=83){
  let x=i+32-travel%83
  for(let a of [0,7])stroke([[x+a+5,.26*h],[x+a,.39*h],[x+a+5,.52*h]],3.2,'#fff7dc')
 }
 g.restore()
 rect(14,h*.617,W-37,h*.322,h*.12,grad(h*.62,h*.32,'#c9ecc2','#83c2a6','#5a9c86','#396b61'))
 rect(19,h*.635,W-48,1.8,1,'#ecffdd')
 for(let x=53;x<W-43;x+=36){
  let Y=h*.79,r=h*.105
  disk(x,Y,r+1,'#376e63');disk(x,Y,r,grad(Y-r,2*r,'#ffebbd','#c78144'))
  g.save();g.translate(x,Y);g.rotate(-travel/r)
  stroke([[-r*.47,0],[r*.47,0]],1.6,'#6d5537');g.restore()
 }
 // 左侧向下的落口，内凹深槽与斜纹包边
 let w=h*.75
 const lip=(inset,dy,col)=>{
  g.beginPath()
  const L=3+inset,R=w+9-inset
  g.moveTo(L,h*.11+dy);g.quadraticCurveTo(L,h*.05+dy,L+6,h*.05+dy)
  g.lineTo(R-6,h*.05+dy);g.quadraticCurveTo(R,h*.05+dy,R,h*.17+dy)
  g.lineTo(R-2,h*.55+dy);g.lineTo(R-7,h*.85+dy)
  g.quadraticCurveTo(R-9,h*.93+dy,R-12,h*.93+dy)
  g.lineTo(L+12,h*.93+dy);g.quadraticCurveTo(L+9,h*.93+dy,L+7,h*.85+dy)
  g.lineTo(L+2,h*.55+dy);g.closePath();g.fillStyle=col;g.fill()
 }
 lip(0,2,isRisk?'#812417':'#854019')
 lip(0,0,grad(0,h,isRisk?'#ffb895':'#fff4c4',isRisk?'#e84030':'#ffb45b','#c66332'))
 lip(4,-1,grad(0,h,'#73442c','#331e24','#523027'))
 rect(4,h*.27,4,h*.43,2,'#ffdda0')
 rect(w+4,h*.27,4,h*.43,2,'#f4a444')
 rect(w*.27,h*.82,w*.46+10,h*.11,3,isRisk?'#fc6d4d':'#ffb75f')
 let m=6+w*.5
 if(isRisk){
  rect(m-2,h*.21,4,h*.24,2,'#fff7cf');disk(m,h*.56,2.3,'#fff7cf')
 }else for(let dy of [.29,.44])stroke([[m-h*.14,h*dy],[m,h*(dy+.11)],[m+h*.14,h*dy]],2.6,'#ffde91')
 // 右侧拱门，深色洞口、奶油檐与薄荷侧壁
 const door=Math.min(h*.89,48),x=edge-door
 rect(x-2,-h*.105,door+6,h*.98,h*.22,'#286555')
 rect(x-2,-h*.21,door+6,h*.96,h*.36,grad(-h*.2,h,'#fff5d5','#a0daba','#60ae91','#437d68'))
 rect(x+3,h*.015,door-4,h*.71,h*.15,'#23564c')
 rect(x+6,h*.068,door-10,h*.58,h*.1,grad(0,h*.6,'#173632','#344754','#506a80'))
 rect(x+5,-h*.19,door-8,h*.17,h*.085,stop?'#cbe9ff':boost?'#ffbd4c':'#fff1c3')
 rect(x+door-6,h*.03,9,h*.75,4,grad(0,h,'#dcf4d1','#54a685'))
 disk(x+door-1,h*.63,2.6,'#236859')
 disk(x+door-1,h*.62,1.9,'#ffd582')
 if(stop){for(let i=0;i<2;i++)rect(x+door*.5-6+i*8,h*.18,4,h*.32,1.6,'#deffff')}
 else for(let i=0;i<(boost?3:2);i++){
  const X=x+door*.47+7*(i-(boost?1:.5))
  stroke([[X+3,h*.23],[X-2,h*.35],[X+3,h*.47]],2.8,boost?'#ffc75c':'#e7ffcf')
 }
 g.restore()
 drawPackages()
}
if(typeof module!=='undefined')module.exports=conveyor
