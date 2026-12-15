globalThis.StageRules={propBadgeInfo:function propBadgeInfo(
  kind                               ,
  leftInRun        ,
  breathStock        ,
  canFreeBreathToday         ,
)                {
  if (leftInRun <= 0) {
    return { text: '0', mode: 'empty', color: '#555C8A' };
  }
  if (kind === 'breath') {
    if (breathStock > 0) {
      return { text: `×${breathStock}`, mode: 'direct_stock', color: '#18C9D4' };
    }
    if (canFreeBreathToday) {
      return { text: '免', mode: 'direct_free', color: '#1FD6A8' };
    }
  }
  return { text: '📺', mode: 'ad', color: '#FF5C77' };
},slamBannerCurve:function slamBannerCurve(age        , duration = 1.05)                   {
  if (age < 0 || age >= duration || duration <= 0) {
    return { scale: 1, alpha: 0, sweep: 1, liftY: 0, done: true };
  }
  const t = age / duration;
  let scale = 1;
  let alpha = 1;
  let liftY = 0;

  if (t < 0.14) {
    const u = t / 0.14;
    const ease = u * u;
    scale = 1.92 - 1.0 * ease;
    alpha = Math.min(1, u * 1.8);
  } else if (t < 0.28) {
    const u = (t - 0.14) / 0.14;
    scale = 0.92 + Math.sin(u * Math.PI) * 0.15 + u * 0.08;
    alpha = 1;
  } else if (t < 0.74) {
    scale = 1.0;
    alpha = 1;
  } else {
    const u = (t - 0.74) / 0.26;
    scale = 1.0 + u * 0.12;
    alpha = Math.max(0, 1 - u * u);
    liftY = u * 36;
  }

  const sweep = t < 0.18 ? 0 : Math.min(1, (t - 0.18) / 0.42);
  return { scale, alpha, sweep, liftY, done: false };
}};
'use strict'
;(function(module){
// B05 · SPEC-17 / 18. Canvas 2D only. All coordinates are logical pixels.
;(function (root) {
 'use strict'
 const files={
   crewHull:'mobile/hull.png',crewRight:'mobile/right.png',crewLeft:'mobile/left.png',
   crewRim:'mobile/rim.png',crewBlade:'mobile/blade.png',crewPin:'mobile/pin.png',
   crewApron:'mobile/apron.png',crewPass:'mobile/pass.png'
 }
 function drone(g,im,{x,y,w,ms=0,grip=0,reduced=false}) {
   const hold=Math.max(0,Math.min(1,grip))
   const phase=reduced?0:Math.max(0,ms)*2*Math.PI/440
   g.save();g.translate(x,y);g.scale(w/600,w/600)
   // The sockets follow the body. Retracting a jaw pulls its tip inward around
   // a physical hinge. Box top is at +198 (0.33w), clear of the smile screen.
   for(const s of [-1,1]){
     g.save();g.translate(s*(86+36*(1-hold)),106)
     g.rotate(-s*.16*(1-hold))
     g.drawImage(s===1?im.crewRight:im.crewLeft,-90,-22,180,160)
     g.restore()
   }
   g.drawImage(im.crewHull,-232,-92,464,248)
   for(const s of [-1,1]){
     g.save();g.translate(s*172,-109)
     g.drawImage(im.crewRim,-128,-46,256,120)
     g.save()
     // Spin in the local plane BEFORE projecting it into an ellipse.
     g.scale(1,.316);g.rotate(s*(phase-.22))
     g.drawImage(im.crewBlade,-122,-44,244,88)
     g.restore()
     g.drawImage(im.crewPin,-36,-35,72,56)
     g.restore()
   }
   g.restore()
 }
 function tag(g,im,{x,y,w,ms=-1,reduced=false}) {
   // The suspended name plate settles once. No idle loop or number badge.
   const t=ms<0||ms>=260||reduced?0:ms/260
   const swing=Math.sin(t*2.5*Math.PI)*(1-t)*(1-t)
   g.save();g.translate(x,y);g.scale(w/384,w/384)
   g.drawImage(im.crewApron,-192,-192,384,384)
   g.translate(0,-53)
   g.rotate(-.305*swing)
   g.drawImage(im.crewPass,-142,-22,284,196)
   g.restore()
 }
 const api={files,drone,tag}
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.CrewFX=api
})(globalThis)

;
(function (root) {
'use strict'
const files={
 seal_ledge:'parts/ledge.png',seal_body:'parts/body.png',seal_flap:'parts/flap.png',seal_tape:'parts/tape.png',seal_label:'parts/label.png',
 seal_handle:'../../../B03/v0.0.1/actor/stamp_handle.png',seal_block:'../../../B03/v0.0.1/actor/stamp_block.png',
 seal_ink:'../../../B03/v0.0.1/actor/stamp_imprint.png',seal_shadow:'../../../B03/v0.0.1/actor/stamp_shadow.png'
}
const {min,max,PI,sin,cos}=Math
const unit=v=>min(1,max(0,v)),progress=(ms,a,b)=>unit((ms-a)/(b-a))
const ease=t=>t*t*(3-2*t),out=t=>1-(1-t)**3
const span=(ms,a,b)=>ease(progress(ms,a,b))
const mix=(a,b,t)=>a+(b-a)*t
const events=Object.freeze({land:0,collect:80,latch:180,tape:180,ram:275,impact:300,lift:340,eject:350,end:620,reducedImpact:32,reducedEnd:140})
function pose(ms,reduced=false,lead=true) {
 const t=reduced?ms<32?275:350:ms
 const strike=ms>=(reduced?32:300)
 const pressure=reduced?.04*(span(ms,10,32)-span(ms,32,90))
   :(lead?.1:.045)*(span(ms,275,300)-span(ms,340,386))
 const fade=reduced?1-span(ms,95,140):1-span(ms,457,620)
 const travel=progress(t,372,620)
 return {t,pressure,fade,strike,travel:travel*travel,stamp:lead&&!reduced&&ms>=238&&ms<405,
   tape:reduced?1:out(progress(t,180,265)),lift:1-span(t,275,300)+span(t,340,419),
   height:1-pressure+(!reduced?.032*sin(progress(t,384,469)*PI):0)}
}
function collect(g,im,cells,boxes,w,ms,base){
 if(ms>=176)return
 const n=min(boxes.length,cells.length)
 // A local wood overlay bends only the struck shelf, with stationary end caps.
 if(n>1&&ms>0&&ms<131){
   const [x,y,b,h]=cells[n-1],bend=sin(PI*progress(ms,0,131))
   const fall=bend*min(3.8,h*.055),top=y+h-h*.176
   g.save();g.globalAlpha*=min(1,bend*2.5)
   g.drawImage(im.seal_ledge,x,top+fall,b,h*.343)
   g.restore()
 }
 for(let i=0;i<n;i++){
   const [x,y,b,h]=cells[i],p=span(ms,80+(n-1-i)*3,161+i*14/max(1,n-1))
   const bounce=sin(PI*progress(ms,0,131))*(i===n-1?1:.30)
   const foot=mix(y+h,base-w*.44,p)+min(3.8,h*.055)*bounce
   const width=w*(1+.08*bounce)*(1-p*.55),height=w*.891*(1-.10*bounce)*(1-p*.72)
   const cx=x+b/2
   g.save();g.globalAlpha*=(1-span(p,.58,1))
   g.drawImage(im.seal_shadow,cx-width*.56,foot-height*.065,width*1.12,height*.12)
   g.drawImage(boxes[i],cx-width*.5,foot-height,width,height)
   g.restore()
 }
}
// Project the short and long axes of the lid separately about its fixed hinge.
function lid(g,im,side,ms){
 const left=side===1
 const p=span(ms,left?106:118,left?166:180)
 const angle=(1-p)*1.56
 g.save();g.translate(left?16:344,57);g.scale(side,1)
 g.transform(cos(angle),-sin(angle)*.91,-.13+.17*sin(angle),1,0,0)
 g.drawImage(im.seal_flap,0,-54,166,59);g.restore()
}
function tape(g,im,p,t){
 if(p<=0)return
 const end=110*p, curl=1-span(t,240,275)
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
 if(!shine||t<300||t>=460)return
 const x=mix(-210,210,(t-300)/160)
 const line=g.createLinearGradient(x-60,0,x+60,21)
 for(const [a,c]of [[0,'#fffae000'],[.5,'#ffffde'],[1,'#fffae000']])line.addColorStop(a,c)
 g.fillStyle=line;g.fill()
}
function carton(g,im,state,reduced,lead,strong){
 const {t,strike}=state
 g.drawImage(im.seal_body,-180,-321,360,321)
 g.save();g.translate(-180,-321)
 lid(g,im,1,t);lid(g,im,-1,t);tape(g,im,state.tape,t)
 const on=reduced?1:out(progress(t,126,202))
 if(on>0){
   g.save();g.translate(180,202);g.scale(on,on)
   g.fillStyle='#7d3e206b';g.beginPath();g.roundRect(-114,-78,236,178,24);g.fill()
   if(strong)goldRim(g,t,lead&&!reduced)
   g.drawImage(im.seal_label,-117,-86,234,181)
   if(strike){
     const size=(lead?(strong?173:160):134)*(reduced?1:1+.1*sin(PI*progress(t,300,430)))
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
 g.globalAlpha*=span(t,238,268)*(1-span(t,351,405))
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
function burst(g,state,w,columnWidth,budget,strong,chain){
 const age=state.t-300
 if(age<0||age>=320)return 0
 const count=min(Math.floor(budget),strong?14:8)
 let alive=0
 for(let i=0;i<count;i++){
   const p=age/(225+(i*37)%96)
   if(p>=1)continue
   const star=(strong||chain>=2)&&i<2
   const r=max(2.2,w*(star?(strong?.103:.086):.059))*(1-p**3)
   const dx=min(columnWidth*.5-r*1.4,w*(.4+((i*7)%9)*.028))
   const x=(i%2===0?-1:1)*mix((.29+.029*(i%5))*w,dx,out(p))
   const y=w*(-.24-(i%4)*.059-(1.78+(i*13)%7*.24)*p+2.24*p*p)
   g.save();g.globalAlpha*=1-span(p,.54,1)
   // A paper strip turns around its long axis under gravity. Stars keep their silhouette.
   g.translate(x,y);g.rotate((i%2?1:-1)*(.12+p*(star?1.15:4.3)+i))
   if(!star)g.scale(.38+.62*Math.abs(cos(i*1.7+p*PI*1.75)),1)
   particle(g,star?'star':'paper',0,0,r,0,sparks[star?0:i%4])
   g.restore();alive++
 }
 return alive
}
function draw(g,images,{ms,cells,boxes,reduced=false,lead=true,chain=1,strong=false,budget=36,boxW}){
 if(!cells?.length||!boxes?.length||ms<0||ms>=(reduced?140:620))return 0
 strong=strong||chain>=4
 const [x,y,b,h]=cells[0],top=cells[cells.length-1][1],foot=y+h,cx=x+b*.5
 const w=boxW||min(...cells.map(([, ,a,d])=>min(a*.844,d*(cells.length>=6?1.082:1.048))))
 const state=pose(ms,reduced,lead),{t,height,travel,fade}=state
 const full=min(w*1.085,b*.865)
 const base=foot-full*.16
 g.save();g.beginPath();g.rect(x,top,b,foot-top);g.clip()
 if(!reduced)collect(g,images,cells,boxes,w,ms,base)
 if(t<97){g.restore();return 0}
 const join=out(progress(t,97,164))
 const size=full*(.74+.26*join)*(1-travel*.12)
 // Amber light stays inside the cabinet. No full-screen flash, no camera impulse.
 if(lead&&!reduced&&ms>=300&&ms<=442){
   const r=full*.81,cy=base-full*.55
   const halo=g.createRadialGradient(cx,cy,r*.22,cx,cy,r)
   halo.addColorStop(0,strong?'#fff2a6':'#ffed9ac9')
   halo.addColorStop(.6,'#ffce5a88');halo.addColorStop(1,'#ffe77400')
   g.save();g.globalAlpha*=1-span(ms,300,442)
   g.fillStyle=halo;g.fillRect(cx-r,cy-r,r*2,r*2);g.restore()
 }
 const bottom=mix(foot,base,join)+travel*full*.93
 g.save();g.translate(cx,bottom)
 g.globalAlpha*=fade*span(t,97,138)
 g.drawImage(images.seal_shadow,-size*.54,-size*.06,size*1.08,size*.126)
 g.save();g.scale(size/360,size/360)
 g.save();g.scale(1+(1-height)*.37,height)
 carton(g,images,state,reduced,lead,strong);g.restore()
 ram(g,images,state,-45*height)
 g.restore();g.restore()
 let alive=0
 if(!reduced&&lead&&budget>0){
   g.translate(cx,base)
   alive=burst(g,state,full,b,budget,strong,chain)
 }
 g.restore()
 return alive
}
const api={files,events,pose,draw,particle}
root.PackFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

;
'use strict'
// Standalone B05 art. No timing, scoring or targeting decisions are made here.
;(function(root){
 const files={
  crVIP:'png/vip.png',crRim:'parts/rim.png',crBell:'parts/bell.png',crArrows:'parts/arrows.png',
  crVan:'parts/van.png',crService:'parts/service.png',crWheels:'parts/wheels.png',crSeal:'parts/seal.png'
 }
 const {sin,PI,min,max}=Math
 function put(g,img,x,y,w,h=w){g.drawImage(img,x-w*.5,y-h*.5,w,h)}
 function ease(v){const u=min(1,max(0,v));return u*u*(3-2*u)}
 function clip(g,x,y,w,h){g.beginPath();g.rect(x,y,w,h);g.clip()}
 function parcel(g,im,{x,y,w,h=w*.891,angle=0,ms=-1,reduced=false}){
  g.save();g.translate(x,y);g.rotate(angle)
  put(g,im.crVIP,0,0,w,h)
  if(ms>0&&ms<360&&!reduced){
   g.scale(w/360,h/321);g.translate(-180,-160.5);clip(g,0,0,360,321)
   const t=ms/360,k=sin(t*PI)
   g.globalAlpha*=k
   const glow=g.createRadialGradient(180,21,3,180,21,78)
   glow.addColorStop(0,'#fffdef');glow.addColorStop(1,'#fff19300')
   g.fillStyle=glow;g.fillRect(101,0,158,100)
   g.translate(180,24);g.scale(.47+.53*k,.47+.53*k)
   g.fillStyle='#fffef4';g.beginPath();g.moveTo(0,-24)
   g.quadraticCurveTo(6,-6,45,1);g.quadraticCurveTo(7,9,0,56)
   g.quadraticCurveTo(-7,8,-45,1);g.quadraticCurveTo(-6,-7,0,-24);g.fill()
  }
  g.restore();return 0
 }
 function bell(g,im,{x,y,w,ms=-1,reduced=false,locked=false}){
  g.save();g.translate(x,y);clip(g,-w/2,-w/2,w,w)
  const k=!reduced&&ms>=0&&ms<460?sin(ms/460*PI*3)*(1-ms/460):0
  g.save();g.translate(locked?-.088*w:0,locked?-.07*w:0);g.rotate(k*.24)
  put(g,im.crBell,0,0,w*(locked?.86:1));g.restore()
  if(locked)put(g,im.crArrows,w*.195,w*.212,w*.61,w*.51)
  g.restore();return 0
 }
 function van(g,im,{x,y,w,ms=0,reduced=false}){
  const v=ease((ms-3000)/400),k=reduced?0:v
  g.save();g.translate(x,y);g.scale(w/483,w/483);clip(g,-241.5,-193.2,483,386.4)
  // B02 tricycle faces the infeed. Only the wheel hubs turn as it restarts.
  g.scale(-.836,.836);g.translate(-241.5,-219)
  g.drawImage(im.crWheels,0,0)
  for(const [a,b,r] of [[94,352,23],[386,375,24]]){
   g.save();g.translate(a,b);g.scale(.76,1);g.rotate(k*PI*1.35)
   g.lineWidth=9;g.lineCap='round';g.strokeStyle='#8b664a'
   g.beginPath();g.moveTo(0,-r*.59);g.lineTo(0,-r);g.stroke();g.restore()
  }
  const stopped=ms>=0&&ms<3000
  const nod=reduced?0:stopped?sin(min(1,ms/180)*PI)*5:sin(k*PI*2)*4
  g.drawImage(im.crVan,0,nod)
  if(stopped)g.drawImage(im.crService,13,96+nod,155,155)
  g.restore();return 0
 }
 function seal(g,im,{rect,ms=-1,reduced=false,pressed=false}){
  const [x,y,w,h]=rect
  const intro=!reduced&&ms>=0?1-ease(ms/130):0
  g.save();clip(g,x,y,w,h)
  g.translate(x+w/2,y+h/2+(!reduced&&pressed?1.1:0))
  g.scale(1-.055*intro-(pressed&&!reduced?.016:0),1-.1*intro-(pressed&&!reduced?.056:0))
  put(g,im.crSeal,0,0,w,h)
  if(pressed){g.fillStyle='#6c300744';g.beginPath();g.roundRect(-w*.455,-h*.424,w*.91,h*.8,h*.18);g.fill()}
  const t='清仓',size=min(19,h*.55)
  g.fillStyle=g.strokeStyle='#35251f';g.lineJoin='round';g.lineWidth=size*.019
  g.font='700 '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
  g.textAlign='center';g.textBaseline='alphabetic'
  const m=g.measureText(t),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5-h*.045
  g.strokeText(t,0,base);g.fillText(t,0,base)
  g.restore();return 0
 }
 const api={files,parcel,bell,van,seal}
 root.CrownFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)


;
// FX-16. Independent, seekable desk actor. Time and event ages are milliseconds.
;(function(){
  'use strict'
  const files={}
  for(const key of ['shirt','tail','face','ear_l','ear_r','paw_l','paw_r','eye','muzzle'])files[key]='parts/'+key+'.png'
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
  const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t))
  const beat=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
  const period=10800
  function sample({t=0,ms=-1,look=.6,alarm=false,release=-1,again=false,dragging=false,reduced=false}={}){
    const time=(t%period+period)%period
    const tense=alarm?1:release<0||reduced?0:1-ease(release/200)
    const room=dragging?.38:1
    const free=room*(1-tense)*(reduced?0:1)
    const blink=Math.max(...[1010,4640,7960].map(s=>beat(time,s,s+60,s+99,s+186)))
    const twitch=beat(time,2160,2270,2300,2470)-.32*beat(time,2470,2540,2570,2740)
    const give=again?0:free
    const grip=beat(ms,115,210,240,314)
    const tap=beat(ms,247,300,340,454)
    const up=beat(ms,209,321,374,555)
    const tail=beat(ms,245,300,313,397)-.26*beat(ms,398,437,452,555)
    const stir=beat(ms,164,272,306,459)
    return {
      tense, gaze:clamp(look,-1,1)*(1-tense)-tense,
      blink:Math.max(blink*free,give*beat(ms,215,283,366,475)),
      twitch:twitch*free,ear:free*stir,
      dip:grip*give, joy:up*give,
      grip:reduced||again?0:grip*room*(1-tense),
      tap:again?0:reduced?.38*beat(ms,0,32,74,140):tap*room,
      wag:tail*free
    }
  }
  function pivot(g,x,y,rad){
    g.translate(x,y);g.rotate(rad);g.translate(-x,-y)
  }
  function eye(g,a,x,y,blink,k){
    g.save();g.translate(x,y);g.rotate(-.14)
    // Cross over from a narrowing eye to a single curved lid at the same pivot.
    const lid=ease((blink-.48)/.29)
    if(lid<1){
      g.save();g.globalAlpha*=1-lid;g.scale(k,(1-blink)*k);g.rotate(.14)
      g.drawImage(a.eye,-49,-45,98,90)
      g.restore()
    }
    if(lid>0){
      g.globalAlpha*=lid
      g.beginPath();g.moveTo(-30,8);g.quadraticCurveTo(0,-25,30,6)
      g.strokeStyle='#442618';g.lineWidth=14;g.lineCap='round';g.stroke()
    }
    g.restore()
  }
  function bead(g,x,y,opacity){
    g.save();g.globalAlpha*=opacity;g.translate(x,y);g.rotate(-.24)
    const grad=g.createRadialGradient(-13,2,3,1,12,44)
    grad.addColorStop(0,'#e2ffff');grad.addColorStop(.42,'#8ce6ff');grad.addColorStop(1,'#3c99cf')
    g.fillStyle=grad;g.strokeStyle='#347a99';g.lineWidth=4
    g.beginPath();g.moveTo(-6,-49)
    g.quadraticCurveTo(0,-57,6,-49)
    g.bezierCurveTo(15,-33,38,-9,38,13)
    g.bezierCurveTo(38,61,-38,61,-38,13)
    g.quadraticCurveTo(-38,-9,-6,-49)
    g.fill();g.stroke()
    g.fillStyle='#f6ffff';g.beginPath();g.ellipse(-14,5,6,11,.55,0,Math.PI*2);g.fill()
    g.restore()
  }
  function draw(g,a,opt){
    const {x,bottom,w,h}=opt
    const p=opt.pose24||sample(opt)
    const scale=Math.min(w/950,h/824)
    g.save()
    g.translate(x,bottom);g.scale(scale,scale);g.translate(-578,-833)
    g.save()
    g.beginPath();g.rect(118,454,988,354);g.clip()
    // Tail follows the shoulders but rotates about its hidden root.
    g.save()
    pivot(g,354,792,.52*p.wag-.11*p.tense)
    g.drawImage(a.tail,196,684,189,274.68)
    g.restore()
    const lift=29*p.tense+7*p.joy-12*p.dip+(p.breath||0)
    g.translate(0,808);g.scale(1,1+lift/282)
    g.drawImage(a.shirt,312,-282,680,282)
    g.restore()
    g.save()
    g.translate(552-30*p.tense+(p.turn||0),604+34*p.tense+15*p.dip-23*p.joy-(p.breath||0))
    g.scale(1.09,.95)
    g.rotate(-.14+.19*p.tense-.035*p.joy+.03*p.dip+(p.roll||0))
    g.translate(-640,-604)
    g.save();pivot(g,432,215,.23*p.tense-.065*p.ear)
    g.drawImage(a.ear_l,294,22,205,356);g.restore()
    g.save();pivot(g,818,190,-.14*p.tense+.125*p.twitch+.09*p.ear)
    g.drawImage(a.ear_r,702,21,235,285);g.restore()
    g.drawImage(a.face,294,22,699,629)
    if(p.tense>0){
      g.save();g.globalAlpha*=p.tense
      g.drawImage(a.muzzle,555,413,258,210);g.restore()
    }
    const dx=12*p.gaze,dy=-10-3*p.joy-5*p.tense+(p.gazeY||0)
    eye(g,a,540+dx,381+dy,p.blink,1)
    eye(g,a,786+dx,345+dy,p.blink,.942)
    if(p.tense>0)bead(g,861,242,p.tense)
    g.restore()
    // Keep both contacts planted during compression. Only the wrists anticipate.
    const squeeze=p.tap*.17+p.tense*.065
    for(const [side,px,py,rad,sx,sy,ox,oy] of [
      [-1,430,779,-.13,1.2,.81,-78,-74],[1,938,768,.09,1.25,.81,-81,-64]
    ]){
      g.save()
      g.translate(px-side*(19*p.tense+6*p.grip),py-20*p.grip+61*squeeze)
      g.scale(1+.55*squeeze,1-squeeze)
      g.rotate(rad-side*.06*p.tense)
      g.scale(sx,sy)
      g.drawImage(side<0?a.paw_l:a.paw_r,ox,oy,158,140)
      g.restore()
    }
    g.restore()
  }
  const api={draw,files,sample,period}
  if(typeof module!=='undefined'&&module.exports)module.exports=api
  globalThis.ShiftFX=api
}())

;
// B04 FX-13/14/15. Browser and Node edition of B03's HUD geometry.
// Shared static primitives below are adapted from B01's kit, without a Node dependency.
;(function(root){
'use strict'
const files={
  meterClock:'../../../B02/v0.0.1/tokens/png/clock.png',
  meterCup:'../../../B02/v0.0.1/tokens/png/cup.png',
  meterFlame:'../../../B02/v0.0.1/tokens/png/flame.png',
  meterRivet:'../../../B01/v0.0.1/foundation/png/rivet.png',
  meterPause:'../../../B01/v0.0.1/foundation/icons/png/pause.png',
  meterPauseCream:'../../../B01/v0.0.1/foundation/icons/png/pause_cream.png'
}
const ink='#35251F',cocoa='#694838',red='#a52924'
const clamp=n=>Math.max(0,Math.min(1,n))
const smooth=t=>{const u=clamp(t);return u*u*(3-2*u)}
const live=(ms,duration)=>ms>=0&&ms<duration
const pulse=(ms,duration,low)=>!low&&live(ms,duration)?Math.sin(ms*Math.PI/duration):0
function rect(g,x,y,w,h,radius,fill){g.beginPath();g.roundRect(x,y,w,h,Math.min(radius,w/2,h/2));g.fillStyle=fill;g.fill()}
function ellipse(g,x,y,rx,ry,col){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill()}
function fade(g,y,h,...colors){
 const f=g.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
 return f
}
const put=(g,a,x,y,w,h=w*a.height/a.width)=>g.drawImage(a,x,y,w,h)
const center=(g,a,x,y,w,h=w*a.height/a.width)=>put(g,a,x-w/2,y-h/2,w,h)
function shade(g,blur,dy,fn,color='#6d320d50',dx=0){
 const z=g.getTransform?g.getTransform().a:1
 g.save();g.shadowColor=color;g.shadowBlur=blur*z;g.shadowOffsetY=dy*z;g.shadowOffsetX=dx*z;fn();g.restore()
}
// The HUD reserves a fixed advance for digits, even while the clock pops.
function text(g,value,x,y,size,max,token='heading',color=ink){
  const s=String(value)
  const digits=token==='score'||token==='timer'||token==='multiplier'
  const weight=digits?800:700,stroke=digits ? .018 : token==='badge' ? .012 : .019
  g.save()
  g.fillStyle=color;g.strokeStyle=color;g.lineJoin='round';g.lineCap='round'
  g.textAlign='left';g.textBaseline='alphabetic'
  g.font=weight+' '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
  const cells=digits?[...s].map(ch=>[ch,/\d/.test(ch)?size*.617:g.measureText(ch).width]):[[s,g.measureText(s).width]]
  const width=cells.reduce((n,c)=>n+c[1],0)
  const m=g.measureText(digits?'8':s),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
  g.translate(x,y);g.scale(Math.min(1,max/Math.max(1,width)),1)
  let pos=-width*.5
  for(const [str,w] of cells){
    const left=pos+(w-g.measureText(str).width)/2
    g.lineWidth=stroke*size;g.strokeText(str,left,base);g.fillText(str,left,base);pos+=w
  }
  g.restore()
}
const material={
 paper:['#fffef7','#fffbef','#fff3db','#f4cd98','#d99659'],
 cream:['#fffffb','#fff8e9','#ffeac8','#eeba83','#ce8c50'],
 mint:['#e9ffde','#a3e6c4','#7fcfb1','#52ae94','#33816f'],
 jade:['#d4efc5','#7acdac','#63b598','#44876d','#265e51'],
 gold:['#fffbc5','#ffe182','#ffd167','#f5a03f','#d58436'],
}
// Clay face with a compressed lower lip, a soft light band and a darker return.
function block(g,x,y,w,h,rad,materialName,depth){
 const [shine,light,face,edge,heel]=material[materialName],bh=h-depth
 rad=Math.min(rad,bh/2)
 rect(g,x,y+depth*.52,w,h-depth*.52,rad,heel)
 rect(g,x,y+depth*.36,w,h-depth*.5,rad,fade(g,y,h,shine,edge,heel,edge))
 rect(g,x,y,w,bh,rad,fade(g,y,bh,shine,light,face,edge))
 const b=Math.min(rad*.18,h*.046),ix=x+b,iy=y+b
 rect(g,ix,iy,w-2*b,bh-2*b,rad-b,fade(g,iy,bh,light,face))

 // volume on the rim
 const glaze=g.createLinearGradient(0,y,0,y+bh)
 glaze.addColorStop(0,'#fffef2b3');glaze.addColorStop(.15,'#fffce828')
 glaze.addColorStop(.48,'#ffffff00');glaze.addColorStop(.83,'#af641000');glaze.addColorStop(1,'#8f420e30')
 rect(g,x,y,w,bh,rad,glaze)
}
// Two gold seams draw once on the lip of the active counter. The badge and
// numerical time are never hidden during a transition or kept alive after it.
function goldRails(g,x,y,w,h,p) {
  if(p<=0)return
  g.save()
  g.globalAlpha*=p
  for(const [offset,col,weight] of [[-1,'#8e4b12',1.3],[.65,'#fff5a5',1.5]]) {
    g.strokeStyle=col;g.lineWidth=weight
    g.beginPath()
    g.roundRect(x+offset,y+offset,w-2*offset,h-2*offset,(h-2*offset)/2)
    g.stroke()
  }
  g.restore()
}
// Only the two halves of the numbered card move. The wall, timer and adjacent
// badges stay put; the fold comes to rest in 360 ms.
function flip(g,icons,x,y,w,h,title,wave,age,reduced){
  const painted=(label)=>nameplate(g,icons,x,y,w,h,label)
  if(reduced||wave<=1||!live(age,360)){painted(title);return}
  const old='第 '+(wave-1)+' 波',m=y+h/2
  function half(top,caption,scale=1,opacity=0){
    g.save()
    g.beginPath();g.rect(x-w/2-1,top?y-2:m,w+2,h/2+2);g.clip()
    g.translate(x,m);g.scale(1,scale);g.translate(-x,-m)
    painted(caption)
    if(opacity>0){
      g.globalAlpha*=opacity
      rect(g,x-w/2,y,w,h,h*.44,'#194f3a')
    }
    g.restore()
  }
  half(true,title);half(false,old)
  const p=Math.cos(Math.PI*age/360)
  if(Math.abs(p)>.003)half(p>0,p>0?old:title,Math.abs(p),.42*(1-Math.abs(p)))
  g.save();g.globalAlpha*=1-Math.abs(p)
  rect(g,x-w/2+3,m-.7,w-6,1.4,.7,'#356b55')
  g.restore()
}
function meter(g, x, y, width, charge, active) {
  rect(g,x,y,width,4.8,2.4,fade(g,y,4.8,'#976242','#dcb78f','#e7c79e'))
  if (charge > 0) {
    const n = Math.min(1,charge)*(width-1.6)
    rect(g,x+.8,y+.5,n,3.7,2,active ? '#98400a' : '#165640')
    rect(g,x+.8,y+.6,n,2.4,1.3,active ? '#f6b32d' : '#40b592')
  }
}
function comboPlate(g,icons,fx, x, y, w, h, n, fraction, flowLeft, danger) {
  const flow = flowLeft>0, tight = flow && danger
  const z = tight ? Math.min(24,h*.41) : Math.min(30,h*.48)
  const flameW = n === 0 || n >= 100 ? 0 : Math.min(w*.312,z*.98)
  const size = n>=100 ? 14 : n>=10 ? 15 : 16
  const left = x + flameW*.23
  const plateWidth = w - flameW*.23
  const cy = y-(tight ? h*.153 : z*.16)
  // At zero the label and empty track sit directly in the main plate.
  // A prop can grant flow even before the first successful placement.
  if (n || flow) {
    shade(g,1.3,1,()=>block(g,left,cy-z/2,plateWidth,z,z/2,'gold',2.0))
    rect(g,left,cy-z/2,plateWidth,z-2,z/2,'#eeaa2e24')
  }
  const entering=live(fx.flowAge,170)
  const leaving=!flow && live(fx.flowEndAge,160)
  if(flow||leaving) {
    const k=flow ? (entering?smooth(fx.flowAge/170):1) : 1-smooth(fx.flowEndAge/160)
    goldRails(g,left,cy-z/2,plateWidth,z,fx.reduced?(flow?1:0):k)
  }
  if (flameW) shade(g,1,1,()=>center(g,icons.meterFlame,x+flameW/2,cy-1,flameW))
  text(g,n ? n+' 连击' : '连击',x+(w+flameW)/2-(flameW ? 1.7 : 0),cy-.7,
    n ? size : 14,w-flameW-7,'heading',n?ink:cocoa)
  if (tight) {
    // The warning occupies the right tag. Keep both boost values together
    // inside the combo column without moving the clock or pause button.
    const baseline=y+h*.235
    meter(g,x+3.5,baseline-2.3,w-51,fraction,true)
    text(g,'×2  '+Math.ceil(flowLeft)+'s',x+w-22,baseline,13.5,41,'multiplier','#693009')
  } else meter(g,x+3.5,cy+z/2+2,w-7,fraction,flow)
}
function slots(g,fx,cx,y,width,h,used,limit,risk) {
  const danger = risk && used>=limit-1
  const labelText = danger ? (used>=limit?'爆仓':'警报') : !risk && used>limit ? '溢出 '+used : '溢出'
  text(g,labelText,cx,y-h*.14,danger?16:14,width-5,'heading',danger?red:ink)
  const gap = limit>3?2.5:4.2
  const side = Math.min(h*.235,13,(width-9-(limit-1)*gap)/limit)
  for(let i=0;i<limit;i++) {
    const r = side*.5, x = cx+(i-(limit-1)/2)*(side+gap), cy = y+h*.165
    const filled = i<used
    g.save()
    if(risk&&i===Math.min(used,limit)-1){
      const p=pulse(fx.leakAge,180,fx.reduced),z=1+p*.16
      g.translate(x,cy);g.scale(z,z);g.translate(-x,-cy)
    }
    ellipse(g,x,cy,r,r,filled&&risk ? '#932c1d' : '#64391e')
    if (!filled) {
      ellipse(g,x,cy,r-1.6,r-1.6,fade(g,cy-r,side,'#c17e4e','#ffe6c7','#ffefd7'))
    } else {
      ellipse(g,x,cy,r-.65,r-.65,risk ?
        fade(g,cy-r,side,'#ffa184','#cd342d','#9d1f22') : '#a96c43')
      rect(g,x-.8,cy-r*.68,1.6,r*.8,.8,'#ffffff')
      ellipse(g,x,cy+r*.49,.85,.85,'#ffffff')
    }
    g.restore()
  }
}
function clock(g,icons,fx,x,y,w,h,seconds,daily) {
  const count=Math.max(0,daily?Math.floor(seconds):Math.ceil(seconds))
  if (daily) {
    const mmss=String(Math.floor(count/60)).padStart(2,'0')+':'+String(count%60).padStart(2,'0')
    text(g,'已用时',x+w/2,y-h*.15,12,w-4,'badge',cocoa)
    text(g,mmss,x+w/2,y+h*.14,17,w-3,'timer')
    return
  }
  const urgent = count<=10
  if (urgent) {
    const rh=Math.min(34,h*.66)
    shade(g,1.2,1.2,()=>rect(g,x+2,y-rh/2,w-4,rh,rh/2,red))
  }
  const icon = Math.min(h*.43,w*.325)
  const start=x+(urgent?6:5)
  center(g,icons.meterClock,start+icon/2,y-1,icon)
  const available=w-2*(start-x)-icon-1
  const zoom=urgent?1+.135*pulse(fx.clockAge,140,fx.reduced):1
  text(g,count+'s',start+icon+1+available/2,y,19*zoom,available,'timer',urgent?'#ffffff':ink)
}
function pauseButton(g,icons,x,y,h,control,reduced){
  const press=control?.press||0,depth=reduced?0:press
  g.save()
  y+=1.65*depth
  const edge=Math.min(37,h*.65)*(1-.025*depth)
  shade(g,2.2,1.4,()=>block(g,x-edge/2,y-edge/2,edge,edge,edge*.39,'jade',3.2))
  if(control?.paused){
    // Recess and broad highlight like the play glyph on the primary home button.
    const d=edge*.222
    g.lineJoin='round';g.lineWidth=2.6
    for(const [dy,color] of [[.45,'#255445'],[-1.25,'#fff6df']]){
      g.beginPath();g.moveTo(x-.59*d,y+dy-d);g.lineTo(x+1.07*d,y+dy)
      g.lineTo(x-.59*d,y+dy+d);g.closePath()
      g.fillStyle=g.strokeStyle=color;g.fill();g.stroke()
    }
  }else{
    center(g,icons.meterPause,x,y-.9,edge*.68)
    shade(g,.9,.9,()=>center(g,icons.meterPauseCream,x,y-1.5,edge*.62),'#24362694')
  }
  if(reduced&&press){
    g.beginPath();g.roundRect(x-edge*.455,y-edge*.455,edge*.91,edge*.88,edge*.33)
    g.lineWidth=2;g.strokeStyle='#165245';g.stroke()
  }
  g.restore()
}
function tag(g, x, y, w, h, name, bg, color=ink, size=13) {
  const draw = () => {
    if (bg==='warning') rect(g,x-w/2,y,w,h,h*.46,red)
    else block(g,x-w/2,y,w,h,h*.46,bg,Math.min(2.5,h*.10))
  }
  shade(g,1.4,1,draw,'#6d320d43')
  text(g,name,x,y+h*.48,size,w-10,'heading',color)
}
function nameplate(g,icons,cx,y,w,h,caption) {
  shade(g,1.6,1.2,()=>block(g,cx-w/2,y,w,h,h*.44,'mint',2.8))
  const pin=Math.min(7,h*.24)
  for(const dir of [-1,1]) center(g,icons.meterRivet,cx+dir*(w/2-10),y+h*.45,pin)
  text(g,caption,cx,y+h*.46,h>=27?17:16,w-30)
}

// Identical interval allocation in every mode keeps important values stationary.
function draw(g, icons, opts) {
  const {width:w,y=0,h=94,mode='challenge',level=2,score=0,goal=0,
    combo=0,seconds=0,overflow=0,limit=3,packed=0,flowLeft=0,chain=0,
    tier='悠闲',wave=Math.floor(seconds/30)+1, reduced=false,
    flowAge=-1,flowEndAge=-1,warningAge=-1,clearAge=-1,clockAge=-1,waveAge=-1,leakAge=-1} = opts
  const daily=mode==='daily',relax=mode==='relax'
  const risk=!relax && (daily || level!==1)
  const danger=risk && overflow>=limit-1
  const flow=flowLeft>0
  const charge=clamp(flow?flowLeft/7:opts.charge??((combo%12)/12))
  const fx={reduced,flowAge,flowEndAge,clockAge,leakAge}
  const urgent=!daily&&!relax&&Math.ceil(seconds)<=10
  const H=Math.max(48,Math.round(h*.61))
  const zone=[Math.round(w*.246),Math.round(w*.478),Math.round(w*.65),w-54]
  const [a,b,c,d]=zone
  const buttonX=w-29
  const cy=H*.47
  const pause=[buttonX-24,y+Math.round(H/2)-24,48,48]
  g.save()
  g.beginPath()
  g.rect(0,y,w,h)
  g.clip()
  g.translate(0,y)
  shade(g,2.2,2,()=>block(g,4,0,w-8,H,H*.46,'cream',H*.074))
  for(const x of (relax?[a,b,d]:zone)){
    rect(g,x-.65,H*.18,1.3,H*.57,1,'#c8844988')
  }
  const sx=(a+9)/2
  const readout=relax?'轻松分拣':daily?'每日无尽':'目标 '+goal
  const font=String(score).length>=6?19:String(score).length>=5?21:Math.min(25,H*.425)
  text(g,score,sx,cy-H*.12,font,a-15,'score')
  text(g,readout,sx,cy+H*.22,H<52?12:13,a-15,'heading')
  comboPlate(g,icons,fx,a+5,cy,b-a-10,H,combo,charge,flowLeft,danger)
  if (relax) {
    const mid=(b+d)/2
    center(g,icons.meterCup,mid-38,cy,Math.min(31,H*.59))
    text(g,'不会失败',mid+15,cy-H*.12,16,d-b-48)
    text(g,'不计时',mid+15,cy+H*.19,12,d-b-48,'badge',cocoa)
  } else {
    slots(g,fx,(b+c)/2,cy,c-b,H,overflow,limit,risk)
    clock(g,icons,fx,c,cy,d-c,H,seconds,daily)
  }
  pauseButton(g,icons,buttonX,cy,H,opts.playback,reduced)

  const title=opts.stageTitle?opts.stageTitle:daily?'第 '+wave+' 波':relax?'解压 · '+tier:'第 '+level+' 关'
  const bigW=Math.round(w*(relax ? .34 : .28)),lineH=h-H-5
  const top=H+3, midY=top+lineH/2
  flip(g,icons,w/2,top,bigW,lineH,title,wave,daily?waveAge:-1,reduced)
  const smallH=Math.min(26,lineH-1)
  const rowY=midY-smallH/2
  const sideW=(w-bigW)/2-14
  const tally=chain>=2?'已打包'+packed+' · '+chain+'连包':'已打包 '+packed
  const leftW=Math.min(sideW,chain>=2?132:Math.max(78,65+String(packed).length*7))
  tag(g,8+leftW/2,rowY,leftW,smallH,tally,'paper',cocoa,chain>=2?14:13)
  if(danger) {
    const msg=overflow>=limit?'已爆仓':'再漏 1 件就爆仓'
    const x=w-8-sideW/2,cy=rowY+smallH/2
    const p=live(warningAge,160)&&!reduced?smooth(warningAge/160):1
    g.save()
    g.translate(x,cy);g.scale(.93+.07*p,.89+.11*p)
    tag(g,0,-smallH/2,sideW,smallH,msg,'warning','#fff',w<390?15:16)
    g.restore()
  } else if(flow) {
    const badgeW=Math.min(sideW,104)
    const z=1+.04*pulse(flowAge,170,reduced)
    g.save()
    g.translate(w-8-badgeW/2,rowY+smallH/2);g.scale(z,z)
    tag(g,0,-smallH/2,badgeW,smallH,'狂热 ×2  '+Math.ceil(flowLeft)+'s','gold',ink,13)
    g.restore()
  }
  if(!danger&&risk&&!reduced&&live(clearAge,180)){
    // Withdraw the red warning without leaving stale danger text over the boost counter.
    const p=1-smooth(clearAge/180)
    g.save();g.globalAlpha*=p
    if(!flow)rect(g,w-8-sideW*p,rowY+smallH*.44,sideW*p,3,1.5,red)
    rect(g,(b+c)/2-(c-b)*.33*p,H*.85,(c-b)*.66*p,2,1,red)
    g.restore()
  }
  g.restore()
  return {pause,danger,flow,urgent,wave:daily?wave:null,charge}
}
const api={files,draw}
root.MeterFX=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)


;
'use strict'
;(function(root){
const files={
 beltTread:'../../../B03/v0.0.1/belt/tread.png',
 beltWheel:'../../../B03/v0.0.1/belt/wheel.png',
 beltArrow:'../../../B03/v0.0.1/belt/arrow.png'
}
const {PI,sin,min,max}=Math
const mod=(x,p)=>(x%p+p)%p
const ease=x=>{const a=max(0,min(x,1));return a*a*(3-2*a)}
function fill(g,x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function circle(g,x,y,r,c){g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=c;g.fill()}
function vertical(g,y,h,a,b){
 const c=g.createLinearGradient(0,y,0,y+h)
 c.addColorStop(0,a);c.addColorStop(1,b);return c
}
function lanePose(o,l,travel){
 const h=l.beltH,y=l.foot-h*.44,r=h*.286
 // Track caps are 207 px on a 292 px high source strip. Match their hub centres.
 const left=4*o.s+h*.73*85/207,cy=y+h*211/292
 const pitch=h*.46
 return {h,y,left,right:o.W-left,cy,r,pitch,offset:mod(travel,pitch),angle:-mod(travel/r,2*PI)}
}
function tread(g,im,o,p){
 const {h,y,pitch,offset}=p
 const a=4*o.s,b=o.W-a
 const top=y+h*.15,bottom=y+h*.48
 // The upper run vanishes under the fixed end caps; leave both housings still.
 g.save();g.beginPath();g.moveTo(a+h*.388,top);g.lineTo(b-h*.388,top)
 g.quadraticCurveTo(b-h*.187,top,b-h*.12,bottom-h*.042)
 g.lineTo(b-h*.142,bottom-h*.042)
 g.quadraticCurveTo(b-h*.34,bottom-h*.112,b-h*.515,bottom)
 g.lineTo(a+h*.515,bottom)
 g.quadraticCurveTo(a+h*.34,bottom-h*.112,a+h*.127,bottom-h*.042)
 g.quadraticCurveTo(a+h*.234,top,a+h*.388,top);g.closePath();g.clip()
 // Sample centre-to-centre across two complete ribs. The tiled join is inside
 // the surface of a roller, away from the darker valleys. Match 1 physical px.
 const sx=im.beltTread.width/204,pad=min(.65,1/(g.getTransform().a||1))
 for(let x=a-offset;x<b;x+=pitch){
   g.drawImage(im.beltTread,36*sx,0,(133+133*pad/pitch)*sx,im.beltTread.height,x,top,pitch+pad,bottom-top)
 }
 const shade=g.createLinearGradient(a,0,b,0)
 shade.addColorStop(0,'#3e3d6186');shade.addColorStop(.08,'#3e3d6100')
 shade.addColorStop(.92,'#3e3d6100');shade.addColorStop(1,'#3e3d6186')
 g.fillStyle=shade;g.fillRect(a,top,b-a,bottom-top)
 g.restore()
}
function hub(g,im,x,p){
 const {h,cy,angle}=p,r=h*.155
 g.save();g.translate(x,cy)
 // Rotate the keyed axle inside the fixed green bearing. Keep the clay
 // highlight on the same upper-left side as the cabinet and goods.
 g.drawImage(im.beltWheel,-h*.288,-h*.308,h*.576,h*.592)
 g.rotate(angle)
 fill(g,-r*.19,-r*.93,r*.38,r*.61,r*.16,'#996033')
 fill(g,-r*.105,-r*.81,r*.21,r*.35,r*.09,'#c68542')
 circle(g,0,0,r*.21,'#a36531')
 circle(g,0,-.02*r,r*.13,'#ffecad')
 g.restore()
}
function entry(g,im,o,p,{boost,boostAge,stopped,reduced,travel}){
 const {h,y}=p,cy=y+h*.704,cx=o.W-4*o.s-h*1.095
 const phase=mod(travel,h*.99)/(h*.99)
 if(stopped){
   // The pause marker hides the direction motif, never the packages.
   const x=o.W*.426,w=h*.64,d=h*.367
   fill(g,x-w/2,cy-d/2,w,d,d*.46,'#205469')
   for(const side of [-1,1])fill(g,x+h*(side*.078-.038),cy-h*.119,h*.076,h*.238,h*.021,'#fff9dc')
   return
 }
 if(!boost)return
 const enter=reduced||boostAge<0?1:ease(boostAge/370)
 const dx=reduced?0:h*.15*(1-enter)
 g.save();g.globalAlpha*=enter;g.translate(cx+dx,cy)
 const w=h*.66,d=h*.35
 fill(g,-w/2,-d/2,w,d,d/2,vertical(g,-d/2,d,'#bc691e','#97441c'))
 fill(g,-w*.455,-d*.36,w*.91,d*.72,d*.36,'#cf6516')
 if(!reduced){
   const sx=w*(.67-phase*1.34)
   const glint=g.createLinearGradient(sx-w*.25,0,sx+w*.25,0)
   glint.addColorStop(0,'#ffd65500');glint.addColorStop(.5,'#ffd655a6');glint.addColorStop(1,'#ffd65500')
   fill(g,-w*.455,-d*.36,w*.91,d*.72,d*.36,glint)
 }
 const a=h*.398
 g.drawImage(im.beltArrow,-a/2,-a*.39,a,a*.78)
 g.restore()
}
function exit(g,o,p,state,index){
 const {alarm,warningAge,clearAge,leakAge,leakLane,reduced}=state
 const danger=alarm?(reduced||warningAge<0?1:ease(warningAge/160))
   :clearAge<0||reduced?0:1-ease(clearAge/180)
 const loss=(leakLane==null||leakLane===index)&&leakAge>=0&&leakAge<360
 if(!loss&&!danger)return
 const {h,y}=p,x=4*o.s+h*.912,cy=y+h*.694
 const pop=loss&&!reduced?sin(PI*min(1,leakAge/180)):0
 const opacity=loss?(reduced?1:1-ease((leakAge-180)/180)):0
 g.save();g.globalAlpha*=max(opacity,danger);g.translate(x,cy)
 g.scale(1+.063*pop,1+.09*pop)
 const w=h*.641,d=h*.359
 fill(g,-w/2-.8,-d/2-.8,w+1.6,d+1.6,d*.42,'#ffedc2')
 fill(g,-w/2,-d/2,w,d,d*.39,vertical(g,-d/2,d,'#e54228','#a1211a'))
 for(const side of [-1,1]){
   g.save();g.translate(h*.18*side,0);g.rotate(.35)
   fill(g,-.034*h,-h*.093,.068*h,.186*h,.022*h,'#ffbd68')
   g.restore()
 }
 fill(g,-h*.033,-h*.117,h*.066,h*.144,h*.031,'#fffaf1')
 circle(g,0,h*.088,h*.037,'#fffaf1')
 if(loss){
   g.globalAlpha*=opacity
   g.beginPath();g.arc(-.606*h,h*.024,h*.222,.6,5.5)
   g.strokeStyle='#ff6845';g.lineWidth=h*.062;g.stroke()
 }
 g.restore()
}
function draw(g,im,state){
 const {o,travel=0}=state
 const opts={boostAge:-1,warningAge:-1,clearAge:-1,leakAge:-1,...state,travel}
 g.save()
 for(const [i,l] of o.lanes.entries()){
   const p=lanePose(o,l,travel)
   tread(g,im,o,p)
   hub(g,im,p.left,p);hub(g,im,p.right,p)
   entry(g,im,o,p,opts);exit(g,o,p,opts,i)
 }
 g.restore()
}
const api={files,draw,lanePose}
root.BeltFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

;
// FX assets only. The caller owns hit testing, reinforcement and scoring.
;(function(root){
'use strict'
const files={
 fragZone0:'../../../B03/v0.0.1/packages/region_0.png',
 fragZone1:'../../../B03/v0.0.1/packages/region_1.png',
 fragZone2:'../../../B03/v0.0.1/packages/region_2.png',
 fragGuard:'parts/corners.png',fragCup:'parts/cup.png',
 fragSleeve:'parts/sleeve_ready.png',fragBubble:'parts/bubble.png'
}
const {min,max,sin,PI}=Math
const ramp=(v,a,b)=>max(0,min(1,(v-a)/(b-a)))
const pulse=(ms,a,b)=>sin(PI*ramp(ms,a,b))
const cells=[
 [124,305,13],[180,305,14],[232,305,13],
 [32,253,23],[327,253,23],[31,196,25],[328,196,25],
 [31,140,23],[328,140,23],
 [49,71,24],[114,71,24],[180,71,25],
 [83,23,15],[148,23,15],[213,23,15]
]
// One continuous wrap rising from the bottom. The face of the film has
// a pre-cut transparent waybill window. All edge effects honour it too.
function wrap(g,im,p,reduced){
 if(p<=0)return
 g.save()
 const moving=p<1&&!reduced
 const y=355-365*p,slope=.081
 if(moving){
   g.beginPath();g.moveTo(0,y);g.lineTo(360,y-360*slope)
   g.lineTo(360,321);g.lineTo(0,321);g.closePath();g.clip()
 }
 if(reduced)g.globalAlpha*=p
 g.drawImage(im.fragSleeve,0,0,360,321)
 // Only bubbles crossing the fold move. The resting studs are baked once
 // into the transparent film to avoid one draw per bubble per cabinet slot.
 if(moving)for(const [x,b,r] of cells){
   const t=ramp(b+x*slope-y,-3,32)
   if(t===0||t===1)continue
   const k=r*(1+.13*pulse(t,0,1))
   g.drawImage(im.fragBubble,x-k,b-k,k*2,k*2)
 }
 if(moving){
   // Soft folded lip immediately behind the leading edge.
   g.beginPath();g.roundRect(1,6,358,313,56);g.roundRect(58,101,244,195,33)
   g.clip('evenodd')
   const light=g.createLinearGradient(0,y,2,y+20)
   light.addColorStop(0,'#124e75a0');light.addColorStop(.16,'#e6feff')
   light.addColorStop(.45,'#bcf4ffba');light.addColorStop(1,'#c1faff00')
   g.beginPath();g.moveTo(0,y);g.lineTo(360,y-360*slope)
   g.lineTo(360,y-360*slope+20);g.lineTo(0,y+20);g.closePath()
   g.fillStyle=light;g.fill()
 }
 g.restore()
}
function glint(g,x,y,r){
 g.save();g.translate(x,y)
 g.beginPath();g.moveTo(0,-r)
 // Avoid rotating a live path. Canvas implementations disagree on when to apply it.
 const u=.18*r,v=.16*r,k=.84*r
 g.quadraticCurveTo(u,-v,k,0);g.quadraticCurveTo(u,v,0,r)
 g.quadraticCurveTo(-u,v,-k,0);g.quadraticCurveTo(-u,-v,0,-r)
 g.closePath();g.lineWidth=3.5;g.strokeStyle='#d4902b';g.lineJoin='round';g.stroke()
 g.fillStyle='#fff5a6';g.fill();g.restore()
}
function draw(g,im,{x,y,w,h=w*.891,zone=0,progress=0,done=false,age=-1,reduced=false,angle=0}){
 const p=done?1:ramp(progress,0,1)
 const active=done&&age>=0&&!reduced&&age<180
 const settle=active?.055*pulse(age,0,94):0
 const parcel=im['fragZone'+zone]
 let live=0
 g.save();g.translate(x,y);g.rotate(angle)
 g.scale(w/360,h/321);g.translate(-180,-160.5)
 // Fold compression about the contact line. Never change the assigned footprint.
 g.translate(0,321*settle);g.scale(1,1-settle)
 g.drawImage(parcel,0,0,360,321)
 g.drawImage(im.fragGuard,0,0,360,321)
 wrap(g,im,p,reduced)
 g.drawImage(im.fragCup,238,0,119,109)
 if(active){
   for(const [cx,cy,a,r] of [[75,78,0,26],[206,46,27,20]]){
     if(age<=a||age>=a+150)continue
     const u=(age-a)/150
     glint(g,cx+12*u,cy-21*u,r*pulse(u,0,1));live++
   }
 }
 g.restore()
 return live
}
const api={files,draw}
if(typeof module==='object'&&module.exports){
 // Export the shared mould data for the offline PNG builder, not the web preview.
 Object.defineProperty(api,'studs',{value:cells})
}
root.FragileFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

;
'use strict'
// Centre anchor. The owner selects the real footprint and timing for each state.
;(function(root){
 const files={
   bigShell:'parts/shell.png',bigClasp:'parts/clasp.png',
   bigFace0:'parts/face_0.png',bigFace1:'parts/face_1.png',bigFace2:'parts/face_2.png'
 }
 function draw(g,im,{x,y,w,h=.891*w,zone=0,angle=0,shrunk=false,reduced=false}){
   // No autonomous wobble or motion, including in reduced mode. Only the middle
   // panel extends. The tape, strap bends, label and buckle keep their proportions.
   const H=h*360/w
   const body=im.bigShell
   g.save()
   g.translate(x,y);g.rotate(angle);g.scale(w/360,w/360);g.translate(-180,-H/2)
   if(Math.abs(H-321)<.3)g.drawImage(body,0,0,360,H)
   else {
     // Overlap solid paper, away from the corner silhouettes, to avoid seams
     // between independently sampled regions even at 1x on a 36-px-wide box.
     const span=H-215,tiles=Math.max(1,Math.round(span/94)),step=span/tiles
     for(let i=0;i<tiles;i++){
       g.drawImage(body,0,146,360,76,0,122+i*step,360,step+12)
     }
     g.drawImage(body,0,0,360,134,0,0,360,134)
     g.drawImage(body,0,228,360,93,0,H-93,360,93)
   }
   g.drawImage(im['bigFace'+zone],57,H/2-61.5,246,201)
   if(shrunk)g.drawImage(im.bigClasp,34,8,292,96)
   g.restore()
   return 0
 }
 const api={files,draw}
 root.LargeFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

;
// Artwork only. The caller owns the moving parcel, tap handling and scan timer.
;(function(root){
'use strict'
const files={
  scanZone0:'../../../B03/v0.0.1/packages/region_0.png',
  scanZone1:'../../../B03/v0.0.1/packages/region_1.png',
  scanZone2:'../../../B03/v0.0.1/packages/region_2.png',
  scanZone3:'png/region_3.png',
  scanBase:'parts/neutral.png',
  scanCover:'parts/sticker.png',
  scanFinder:'parts/finder.png',
  scanMark:'parts/question.png',
  scanBeam:'parts/beam.png',
  scanRoll:'parts/curl.png'
}
const clamp=n=>Math.max(0,Math.min(1,n))
const ease=n=>(n=clamp(n),n*n*(3-2*n))
function lift(ms){
  const k=ease((ms-432)/168)
  return {y:302-227*k,tilt:-.078*Math.sin(Math.PI*k)}
}
function cover(g,im,ms,reduced){
  // The face behind the sticker is blank. Never read a destination texture here,
  // even while a partially peeled sticker reveals the backing paper.
  g.drawImage(im.scanBase,0,0,360,321)
  const lifting=ms>432&&!reduced
  const {y,tilt}=lift(ms)
  g.save()
  if(lifting){
    g.beginPath()
    g.moveTo(0,0);g.lineTo(360,0)
    g.lineTo(360,y+180*tilt);g.lineTo(0,y-180*tilt)
    g.closePath();g.clip()
  }
  g.drawImage(im.scanCover,0,0,360,321)
  g.drawImage(im.scanFinder,0,0,360,321)
  g.drawImage(im.scanMark,0,0,360,321)
  if(ms>=0){
    const cy=reduced?226:120+151*clamp(ms/432)
    g.drawImage(im.scanBeam,62,cy-24,236,48)
  }
  g.restore()
  if(lifting){
    g.save()
    g.globalAlpha*=ease((ms-432)/42)
    g.translate(180,y)
    g.rotate(Math.atan(tilt))
    g.drawImage(im.scanRoll,-139,-21,278,42)
    g.restore()
  }
}
function finish(g,im,ms){
  // At the exact reveal frame the entire face, including its tint, is already
  // clear. Only the roll above the label remains, then retracts onto the tape.
  const k=clamp((ms-600)/152),u=1-(1-k)**3
  g.save()
  g.globalAlpha*=1-ease((k-.33)/.67)
  g.translate(180+71*u,75-41*u)
  g.rotate(-.19*u)
  g.scale(1-.82*u,1-.44*u)
  g.drawImage(im.scanRoll,-139,-21,278,42)
  g.restore()
}
function draw(g,im,{x,y,w,h=w*.891,zone=0,angle=0,ms=-1,auto=false,reduced=false}){
  const visible=auto||ms>=600
  g.save()
  g.translate(x,y)
  g.rotate(angle)
  if(visible)g.drawImage(im['scanZone'+zone],-w*.5,-h*.5,w,h)
  if(!visible||(!auto&&!reduced&&ms<752)){
    g.scale(w/360,h/321)
    g.translate(-180,-160.5)
    if(!visible)cover(g,im,ms,reduced)
    else finish(g,im,ms)
  }
  g.restore()
}
const api={files,draw}
if(typeof module==='object'&&module.exports)module.exports=api
root.ScanFX=api
})(globalThis)

;
'use strict'
// Pure illustration layer. The caller owns time, pause, hit tests and timeout costs.
;(function(root){
 const files={rushLeft:'parts/wing_l.png',rushRight:'parts/wing_r.png',rushBolt:'parts/bolt.png'}
 const {min,max,PI,cos,sin}=Math
 const clamp=(n,a,b)=>max(a,min(b,n))
 function plate(g,x,y,w,h,r,color){
   g.fillStyle=color
   g.beginPath()
   g.roundRect(x,y,w,h,r)
   g.fill()
 }
 function deadline(g,o,x,y,w,h,angle,ratio,critical,seconds,dragging){
   // B04 shoulder clock, now parked above the lid on the packed single lane.
   // The complete plate, including its lower lip, stays clear of the callouts.
   // A short single belt has only 24.8 logical pixels above the lid.
   const s=o.s,size=16,width=seconds<10?32:38,height=22.25
   const [,head,,headH]=o.layout.heads[0]
   const halfX=.5*(w*Math.abs(cos(angle))+h*Math.abs(sin(angle)))
   const halfY=.5*(h*Math.abs(cos(angle))+w*Math.abs(sin(angle)))
   let top=y-halfY-height-1.4*s, left=x-width/2
   const overHeader=top<head+headH+1&&top+height>head-1
   if(top<o.work+1 || overHeader){
     // At the top limit turn the timer inwards, away from the screen edge.
     const dir=x+halfX+width+4>o.W?-1:1
     left=dir>0?x+halfX+1.5:x-halfX-width-1.5
     if(overHeader)top=y>=head+headH?head+headH+1.4:head-height-1.4
     else top=o.work+1
   }
   left=clamp(left,1,o.W-width-1)
   top=clamp(top,o.work+1,o.shelfEnd-height)
   const face=height-1.25
   const color=g.createLinearGradient(0,top,0,top+face)
   color.addColorStop(0,critical?'#c03b2d':'#a6530b')
   color.addColorStop(1,critical?'#94221c':'#7a370d')
   plate(g,left,top+1.25,width,face,face*.34,critical?'#74221a':'#713a11')
   plate(g,left,top,width,face,face*.34,color)
   plate(g,left+3,top+.4,width-6,1.25,.6,critical?'#ff9980':'#ffca77')
   const value=seconds+'s'
   g.fillStyle='#fff'
   g.textAlign='center'
   g.textBaseline='alphabetic'
   g.font='bold '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
   const m=g.measureText(value)
   g.fillText(value,left+width*.5,top+face*.5-1.6+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,width-5)
   const a=left+4,length=width-8,base=top+face-3.8
   plate(g,a,base,length,2.8,1.4,'#471912')
   plate(g,a,base,max(1.3,length*ratio),2.8,1.4,'#ffea83')
   if(critical)for(const k of [.35,.66])plate(g,a+length*k-.65,base-.65,1.3,4,.6,'#fff5d3')
   return [left,top,width,height]
 }
 function expiredClock(g,o,x,y,w,age,reduced){
   const u=age/(reduced?130:180)
   if(u>=1)return
   // One interrupted dial, with no reward sparkles or surviving box silhouette.
   const radius=min(16*o.s,w*.362)
   g.translate(x,y)
   g.scale(radius,radius)
   g.globalAlpha*=reduced?1-u:1-u*u
   g.lineJoin='round'
   g.lineCap='round'
   const r=reduced?.84:.62+.38*(1-(1-u)**2)
   for(const [size,paint] of [[.32,'#fff1ca'],[.18,'#a52924']]){
     g.lineWidth=size
     g.strokeStyle=paint
     g.beginPath()
     for(const a of [0,PI]){
       const v=.18+(reduced?.15:u*.48)
       g.moveTo(cos(a+v)*r,sin(a+v)*r)
       g.arc(0,0,r,a+v,a+PI-v)
     }
     g.moveTo(0,-.3);g.lineTo(0,0);g.lineTo(.25,.14)
     g.stroke()
   }
 }
 function draw(g,im,{o,x,y,w,h=w*.891,angle=0,pic,left,total,expired=-1,stopped=false,reduced=false,dragging=false}){
   if(expired>=0||left<=0){
     if(expired>=0){g.save();expiredClock(g,o,x,y,w,expired,reduced);g.restore()}
     return {badge:null,critical:false,seconds:0}
   }
   // No local clock: stopped and moving frames with the same inputs are identical.
   const seconds=Math.ceil(left),ratio=clamp(left/total,0,1)
   const critical=left<total*.35
   const tilt=reduced?0:angle
   g.save()
   g.save()
   if(tilt){g.translate(x,y);g.rotate(tilt);g.translate(-x,-y)}
   g.drawImage(pic,x-w/2,y-h/2,w,h)
   g.translate(x-w/2,y-h/2)
   g.scale(w/360,h/321)
   g.drawImage(im.rushLeft,5,2,120,80)
   g.drawImage(im.rushRight,126,2,120,80)
   g.drawImage(im.rushBolt,254,-1,98,88)
   g.restore()
   const badge=deadline(g,o,x,y,w,h,tilt,ratio,critical,seconds,dragging)
   g.restore()
   return {badge,critical,seconds}
 }
 const api={files,draw}
 if(typeof module==='object'&&module.exports)module.exports=api
 root.UrgentFX=api
})(globalThis)

;
'use strict'
// B05 art only. The owner decides which item occupies the pan and when it flies out.
;(function(root){
 const files={
   weighHeavy:'png/heavy.png',weighDeck:'parts/deck.png',weighPan:'parts/pan.png',
   weighDial:'parts/dial.png',weighHand:'parts/hand.png',
   weighLock:'../../../B01/v0.0.1/foundation/icons/png/lock.png',
   weighCross:'../../../B01/v0.0.1/foundation/icons/png/error.png'
 }
 const {min,max,PI}=Math,clamp=v=>max(0,min(1,v))
 function ease(v){const t=clamp(v);return t*t*(3-2*t)}
 function put(g,p,x,y,w,h){g.drawImage(p,x-w/2,y-h/2,w,h)}
 function round(g,x,y,w,h,r,c){
   g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function text(g,value,x,y,size,limit,c='#35251f'){
   g.save();g.font='700 '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
   g.fillStyle=g.strokeStyle=c;g.lineJoin='round';g.lineWidth=.019*size
   g.textAlign='center';g.textBaseline='alphabetic'
   const m=g.measureText(value),b=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
   g.strokeText(value,x,b,limit);g.fillText(value,x,b,limit);g.restore()
 }
 function anchor([x,y,w,h]){
   const size=.23*w
   return {x:x+w*.201,y:y+h*.69-size*.4455,w:size,h:size*.891}
 }
 function parcel(g,im,{x,y,w,h=.891*w,angle=0,reduced=false}){
   g.save();g.translate(x,y);g.rotate(angle);put(g,im.weighHeavy,0,0,w,h);g.restore()
   return 0
 }
 function draw(g,im,{rect,ms=-1,locked=false,label='西区',pic,reduced=false,hover=false,error=''}){
   const [x,y,w,h]=rect,a=anchor(rect)
   const waiting=ms>=800&&locked,weighing=ms>=0&&ms<800,occupied=weighing||waiting
   const release=ms>=800&&!locked
   const sink=occupied?(reduced?1:ease(ms/85)+.13*(ease(ms/85)-ease((ms-85)/80))):
     release&&!reduced?1-ease((ms-800)/110)-.12*(ease((ms-800)/110)-ease((ms-910)/85)):0
   const progress=weighing?ms/800:waiting?1:release&&!reduced?1-ease((ms-800)/175):0
   g.save()
   g.beginPath();g.rect(x,y,w,h);g.clip()
   g.translate(x,y);g.scale(w/150,h/50)
   g.drawImage(im.weighDeck,0,0,150,50)
   const foot=31+3.5*sink,cx=30.15,aspect=w/(3*h)
   put(g,im.weighPan,cx,foot+1,53,17)
   if(occupied){
     const size=a.w*150/w,ph=a.h*50/h*(1-.06*max(0,1-sink))
     g.beginPath();g.ellipse(cx,foot,size*.57,2.5,0,0,2*PI);g.fillStyle='#48322786';g.fill()
     // Unrevealed items never request a region texture or a destination name.
     put(g,waiting&&pic?pic:im.weighHeavy,cx,foot-ph/2,size,ph)
   }
   if(error){
     const cy=waiting?14:occupied?20:23
     put(g,im.weighCross,66,cy,16,16*aspect)
     text(g,error,109,cy,13.4,65,'#932b26')
     if(waiting){
       put(g,im.weighLock,67,29,13,13*aspect)
       text(g,'等'+label+'解锁',108,29,12,64,'#214452')
     }
   }else if(waiting){
     put(g,im.weighLock,67.5,21,19,19*aspect)
     text(g,'等'+label+'解锁',109,21,13.5,63,'#214452')
   }else{
     const cy=weighing?20:22,sz=weighing?31:35
     put(g,im.weighDial,75,cy,sz,sz*aspect)
     g.save();g.translate(75,cy+sz*.112*aspect);g.scale(1,aspect)
     g.rotate((progress*2-1)*1.13)
     g.drawImage(im.weighHand,-sz*.109,-sz*.401,sz*.218,sz*.515);g.restore()
     text(g,weighing?'称重中':'磅秤',117.5,cy+.2,weighing?14.9:17.7,46)
   }
   if(occupied){
     round(g,58,36,82,6,3,'#345664')
     if(progress>0)round(g,59,37,80*progress,4,min(2,40*progress),'#ffdc72')
   }
   if(hover&&!error&&!occupied){
     g.beginPath();g.roundRect(2.3,2.3,145.4,44.6,12)
     g.lineWidth=3.3;g.strokeStyle='#874315';g.stroke()
     g.lineWidth=2;g.setLineDash([6,4]);g.strokeStyle='#fff5a0';g.stroke()
   }
   g.restore();return 0
 }
 const api={files,parcel,draw,anchor}
 root.WeighFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

;
// Independent artwork. All rectangles are the fixed logical B03 station bounds.
;(function(root){
'use strict'
const files={
  rtnMail:'png/mail.png',
  rtnBed:'parts/bin.png',
  rtnLid:'parts/lid.png',
  rtnFace:'parts/front.png',
  rtnArrow:'parts/turn.png',
  rtnError:'../../../B01/v0.0.1/foundation/icons/png/error.png',
  rtnCheck:'../../../B01/v0.0.1/foundation/icons/png/check.png'
}
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
function anchor([x,y,w,h]){
  const width=.51*h
  return {x:x+w*.5,y:y+h*.25,w:width,h:width*.891}
}
function parcel(g,im,{x,y,w,h=w*.891,angle=0}){
  g.save()
  g.translate(x,y)
  g.rotate(angle)
  g.drawImage(im.rtnMail,-w/2,-h/2,w,h)
  g.restore()
}
// B01 heading and tabular number tokens, as used by the B03 HUD.
function label(g,word,x,y,size,maxWidth,ink,digits=false){
  g.save()
  g.fillStyle=g.strokeStyle=ink
  g.lineJoin=g.lineCap='round'
  g.lineWidth=size*(digits?.009:.019)
  g.font=(digits?'800 ':'700 ')+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
  g.textAlign='left'
  g.textBaseline='alphabetic'
  const run=digits?[...word]:[word]
  const widths=run.map(c=>digits&&/[0-9]/.test(c)?size*.617:g.measureText(c).width)
  const width=widths.reduce((a,b)=>a+b,0)
  const m=g.measureText(digits?'8':word)
  g.translate(x,y)
  g.scale(Math.min(1,maxWidth/Math.max(1,width)),1)
  let pos=-width/2
  const base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
  for(let i=0;i<run.length;i++){
    const dx=pos+(widths[i]-g.measureText(run[i]).width)*.5
    g.strokeText(run[i],dx,base)
    g.fillText(run[i],dx,base)
    pos+=widths[i]
  }
  g.restore()
}
function lip(g,im,q){
  // A hinge has two visible faces and a finite edge at the half-open pose.
  const axis=13.4,a=-1.12+2.24*q,projection=Math.sin(a)
  const height=Math.max(2.8,Math.abs(projection)*(projection<0?14.3:10.8))
  const y=projection<0?axis-height:axis-1.8*q
  g.drawImage(im.rtnLid,7,y,136,height)
  if(Math.abs(projection)>.16){
    const w=20.5,h=height*.9
    g.drawImage(im.rtnArrow,107,y+height*.05,w,h)
  }
}
function draw(g,im,{rect,ms=-1,count=0,reduced=false,hover=false,error=''}){
  const [x,y,w,h]=rect
  const accepted=!error&&ms>=0&&ms<420
  const live=accepted&&!reduced
  const q=live?ease((ms-96)/108)*(1-ease((ms-238)/164)):0
  const press=live?ease((ms-166)/52)*(1-ease((ms-218)/95)):0
  const tick=accepted&&(reduced||ms>=140)
  g.save()
  g.translate(x,y)
  g.scale(w/150,h/50)
  g.beginPath();g.rect(0,0,150,50);g.clip()
  // Push from the top, keeping the lower edge and input rectangle still.
  g.translate(0,press*2)
  g.scale(1,1-press*.04)
  g.drawImage(im.rtnBed,0,0,150,50)
  if(q<.5)lip(g,im,q)
  if(live&&ms<135){
    const u=clamp(ms/135)
    const entry=anchor(rect)
    const width=entry.w*(1-.12*u)
    g.save()
    g.scale(150/w,50/h)
    // Stop behind the opaque front, above the basket's translucent lower lip.
    parcel(g,im,{x:entry.x-x,y:entry.y-y+h*Math.min(.44,.61*u*u),w:width,angle:-.075*Math.sin(u*Math.PI)})
    g.restore()
  }
  if(q>=.5)lip(g,im,q)
  g.drawImage(im.rtnFace,0,0,150,50)
  if(hover&&!error&&!accepted){
    g.beginPath();g.roundRect(5.5,13,139,12.6,5.4)
    g.lineWidth=1.9
    g.strokeStyle='#fff0a1';g.stroke()
  }
  if(error||tick){
    const stamp=error&&!reduced&&ms>=0&&ms<185
    const size=stamp?17+5*ease(ms/64)-2*ease((ms-64)/121):20
    g.drawImage(error?im.rtnError:im.rtnCheck,19-size/2,35-size/2,size,size)
  }
  label(g,error?'只收退货':'异常箱',error?62:54,35.1,error?15.4:16.4,64,error?'#982b27':'#35251f')
  const n=String(count)
  label(g,n.length>2?n:n+'件',122,35.1,16,37,'#35251f',true)
  g.restore()
}
const api={files,parcel,draw,anchor}
root.ReturnFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

;
'use strict'
// All scale values are in the caller's units. The name is always live text.
;(function(root){
 const {min,max}=Math
 function fit([x,y,w,h]){
  const size=min(w*.332,h*.78,w-31),gap=min(w*.024,h*.061)
  const type=max(14,min(h*.583,w*.257,(w-size-gap)/2.23))
  const left=x+(w-size-gap-type*2)/2
  const cy=y+h*.459
  return {icon:[left,cy-size/2,size,size],text:[left+size+gap,cy,type*2,type]}
 }
 function draw(g,im,rect,i,label,layer='all'){
  const [x,y,w,h]=rect,a=fit(rect)
  if(layer==='all'||layer==='base')g.drawImage(im['plaque'+i],x,y,w,h)
  if(layer==='all'||layer==='symbol')g.drawImage(im['symbol'+i],...a.icon)
  if(layer==='all'||layer==='name'){
   const [tx,ty,tw,size]=a.text
   g.save();g.font='bold '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
   g.textBaseline='alphabetic';g.textAlign='center'
   const m=g.measureText(label),base=ty+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
   g.fillStyle='#fff9cf8c';g.fillText(label,tx+tw/2,base+size*.068,tw)
   g.fillStyle='#35251f';g.fillText(label,tx+tw/2,base,tw)
   g.restore()
  }
  return a
 }
 const api={draw,fit,files:{}}
 root.FreshSign=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

;
// Shared gesture and contact model for the B11 offline artwork only.
;(function(root){
 'use strict'
 const down=70,up=110
 const clamp=x=>Math.min(1,Math.max(0,x))
 const sink=x=>1-(1-clamp(x))**3
 // Keep the weight for the first third of the rise. No elastic overshoot.
 const rise=x=>{const k=clamp(x);return (1-k)**2*(1+1.4*k)}
 function sample(a,t,low){
  if(!a)return 0
  if(low)return Number(a.end==null || (a.ok&&t<a.start+down))
  const press=ms=>a.from+(1-a.from)*sink((ms-a.start)/down)
  if(a.end==null)return press(t)
  const release=a.ok?Math.max(a.end,a.start+down):a.end
  return t<release?press(t):press(release)*rise((t-release)/up)
 }
 function create(model){
  const states=new Map()
  let held=null,confirmed=0,cancelled=0,last=null
  const target=id=>model.targets().find(b=>b.id===id)
  const enabled=b=>!!b&&!b.disabled&&!b.busy
  function begin(token,id,t,low){
   const b=target(id)
   if(held||!enabled(b))return false
   const from=sample(states.get(id),t,low)
   held={token,id,rect:b.rect.slice()}
   states.set(id,{from,start:t,end:null,ok:false})
   last={kind:'down',label:b.label,id,at:t}
   return true
  }
  function valid(){
   if(!held)return false
   const b=target(held.id)
   return enabled(b)&&held.rect.every((x,i)=>x===b.rect[i])
  }
  function end(token,t,low,accept){
   if(!held||held.token!==token)return false
   const {id}=held,a=states.get(id),ok=accept&&valid()
   held=null
   a.end=t;a.ok=ok
   last={...last,kind:ok?'ok':'cancel',at:t}
   if(ok){
    confirmed++
    model.confirm(id,t,low)
    // A replaced surface never inherits the old button's recovery.
    const visible=new Set(model.targets().map(b=>b.id))
    for(const key of states.keys())if(!visible.has(key))states.delete(key)
   }else cancelled++
   return ok
  }
  function cancel(t,low,clear=false){
   if(held)end(held.token,t,low,false)
   if(clear)states.clear()
  }
  function frame(t,low){
   const depths=new Map()
   for(const [id,a]of states){
    const p=sample(a,t,low)
    if(p>0)depths.set(id,p)
    if(a.end!=null&&p===0&&(!a.ok||t>=a.start+down))states.delete(id)
   }
   return depths
  }
  return {begin,end,cancel,frame,valid,get held(){return held},get last(){return last},
   get confirmed(){return confirmed},get cancelled(){return cancelled}}
 }
 root.B11Contact={down,up,create}
})(globalThis)

;
'use strict'
;((root)=>{
 const clamp=x=>Math.max(0,Math.min(1,x))
 function box(g,x,y,w,h,r,colors){
  g.fillStyle=colors[0]
  if(colors.length>1){
   const c=g.createLinearGradient(0,y,0,y+h)
   colors.forEach((v,i)=>c.addColorStop(i/(colors.length-1),v))
   g.fillStyle=c
  }
  g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function label(g,str,x,y,size,ink,limit,stroke){
  g.save()
  g.font='900 '+size+'px "Microsoft YaHei","Noto Sans SC","PingFang SC",sans-serif'
  g.textAlign='center';g.textBaseline='alphabetic'
  const t=g.measureText(str),cy=y+(t.actualBoundingBoxAscent-t.actualBoundingBoxDescent)/2
  if(stroke){g.strokeStyle=stroke;g.lineJoin='round';g.lineWidth=size*.12;g.strokeText(str,x,cy+1,limit)}
  g.fillStyle=ink;g.fillText(str,x,cy,limit);g.restore()
 }
 function plaque(g,x,y,w,h,colors){
  box(g,x,y+3,w,h,12,['#7a421f'])
  box(g,x,y,w,h,12,['#fff3bd','#ffe4a0','#dd8e3a'])
  box(g,x+2,y+2,w-4,h-5,10,colors)
  box(g,x+12,y+3,w-24,1.4,1,['#ffffff4d'])
 }
 function banner(v,ms,opt){
  const {r,e:{o}}=v
  if(!r.intro||ms>=1550||opt.hideTip||opt.held||opt.modal||opt.alarm||opt.trial)return null
  const free=r.stock.findIndex(a=>!a.length),cells=o.layout.cells
  const left=cells[free][0][0],last=cells.at(-1)[0],right=last[0]+last[2]
  const top=cells[free].at(-1)[1],bottom=cells[free][0][1]+cells[free][0][3]
  const w=Math.min(right-left-14,246*o.s),h=Math.min(94*o.s,(bottom-top)*.54)
  const q=StageRules.slamBannerCurve(ms/1000,1.55)
  // Preserve the authored beat, but constrain the overshoot to the vacant columns.
  const k=opt.low?1:Math.min(1.045,1+(q.scale-1)*.42)
  return {x:(left+right-w*k)/2,y:(top+bottom-h*k)/2-(opt.low?0:q.liftY*.3),w:w*k,h:h*k,
   alpha:opt.low?clamp((1550-ms)/180):q.alpha,sweep:opt.low?1:q.sweep}
 }
 function paintBanner(g,v,p){
  const {r,im}=v,{x,y,w,h,alpha,sweep}=p
  const rush=r.type==='rush',end=r.level===99,cx=w/2
  const tones=rush?['#288b87','#116357','#114b49']:end?['#bc493f','#9b2835','#702133']:['#955066','#70304a','#512338']
  const sub=rush?'每 6 连击 · 金色万能件':end?'双列开场 · 三波爆单':'第 '+r.chapter+' 章 · 三波爆单'
  g.save();g.globalAlpha*=alpha;g.translate(x,y)
  box(g,2,6,w-4,h,12,['#582c1b4d'])
  plaque(g,0,0,w,h,tones)
  const sz=h*.48
  g.drawImage(rush?im.rushBolt:im.crVIP,cx-sz/2,-sz*.55,sz,sz*.92)
  for(const s of [-1,1]){
   const a=cx+s*sz*.8,b=h*.12
   g.fillStyle='#ffe597';g.beginPath();g.moveTo(a,b-5);g.lineTo(a+4,b);g.lineTo(a,b+5);g.lineTo(a-4,b);g.fill()
   box(g,cx+s*(cx-10)-2.4,h/2-3,4.8,5,2.4,['#fff5c2','#d99145'])
  }
  label(g,r.intro.headline,cx,h*.39,Math.min(27,h*.294),rush?'#d4fff2':'#ffe692',w-26,'#47202b')
  label(g,sub,cx,h*.737,Math.min(17,h*.19),'#fff5dc',w-18)
  if(sweep>0&&sweep<1)box(g,8+(w-48)*sweep,h-4,32,2.5,1.2,['#fff7be'])
  g.restore()
 }
 function cue(r,t){
  const c=r.study
  if(!c||c.kind==='repeat')return null
  const age=t-600
  if(c.kind==='vip')return {age,combo:r.step-(age<0?1:0),p:t/1000/r.travel,arrival:t-c.when,
   title:age<0?'差 1 连击':t<c.when?'万能件待发':'万能件到站'}
  const n=Math.min(39,Math.floor(t/100)),p=c.curve[n]+(c.curve[n+1]-c.curve[n])*(t/100-n)
  const start=c.pauses.find(s=>t>=s&&t<s+3000),stopped=start!=null
  return {age,p,stopped,title:stopped?'停带 '+Math.ceil((start+3000-t)/1000)+'s':age<0?'':c.urge?c.urge+'催件 10s':'爆单 '+c.number+'/'+c.total}
 }
 function strip(g,o,str,colors){
  const {W,hud}=o,H=Math.max(48,Math.round(hud.h*.61)),h=Math.min(26,hud.h-H-6),y=hud.y+H+3,w=W*.36-14
  const x=W-8-w
  plaque(g,x,y,w,h,colors)
  label(g,str,x+w/2,y+h/2-1,Math.min(15,h*.61),'#fffbe8',w-11)
 }
 function drawCue(g,v,c,low,blocked){
  const {r,e:{o},im,m}=v,[start,end]=m.beltX,l=o.lanes[0],w=Math.min(o.W*.116,l.boxW),h=w*.891,y=l.foot-h/2
  const vip=r.study.kind==='vip'
  if(!blocked&&c.title)strip(g,o,c.title,vip?['#a56627','#754015']:c.stopped?['#356e8a','#164767']:['#ac4e31','#773224'])
  if(vip){
   if(c.arrival>=0)CrownFX.parcel(g,im,{x:o.W*(start-(start-end)*c.arrival/1000/r.travel),y,w,h,ms:c.arrival,reduced:low})
   return
  }
  const key=r.topic==='region'?'region':r.topic+'_parcel'
  const x=o.W*(start-(start-end)*(.09+c.p))
  if(x>0)g.drawImage(im[key+r.stock[0][0]],x-w/2,y-h/2,w,h)
  if(c.age<0||blocked||c.stopped)return
  // Keep the peak marker away from the parcel lane and the overflow warning.
  const dx=low?0:Math.min(1,c.age/400)*9
  const top=o.layout.heads[0][1],a=o.W-38-dx
  g.save();g.globalAlpha=low?1:1-.38*clamp((c.age-400)/250)
  for(let i=0;i<2;i++){
   g.beginPath();g.moveTo(a+10*i+5,top-11);g.lineTo(a+10*i,top-7);g.lineTo(a+10*i+5,top-3)
   g.lineJoin=g.lineCap='round';g.lineWidth=5;g.strokeStyle='#86431d';g.stroke()
   g.lineWidth=3;g.strokeStyle='#ffe881';g.stroke()
  }
  g.restore()
 }
 root.StageArt={banner,paintBanner,cue,drawCue,strip,box,label,plaque}
})(globalThis)

;
'use strict'
// Transient art fixtures only. No profiles, purchases, ads or network calls.
;((root)=>{
 const {box,label,plaque}=StageArt
 const inRect=([x,y,w,h],a,b)=>a>=x&&a<x+w&&b>=y&&b<y+h
 const names={breath:'喘息',clear:'清仓',helper:'帮手'}
 const clamp=x=>Math.max(0,Math.min(x,1))
 function make(v,preset='stock'){
  return {stock:preset==='stock'?1:preset==='many'?125:0,free:['stock','free','many'].includes(preset),
   left:Object.fromEntries(v.e.dock.map(d=>[d.id,preset==='spent'?0:d.amount])),
   ads:2,cleared:[],score:0,coins:50,clock:0,move:0,stall:0,flow:0,helper:0,press:null,down:-1e5,release:-1e5,
   last:-1e5,modal:null,pick:false,notice:'',pack:null,empty:preset==='empty'}
 }
 const info=(a,k)=>StageRules.propBadgeInfo(k,a.left[k],a.stock,a.free)
 const available=(a,v,i)=>!a.empty&&v.r.stock[i]?.length>0&&!a.cleared.includes(i)
 function controls(v,a){
  const {W,H,layout}=v.e.o,x=W/2-144,y=H/2-80
  if(a.modal){
   const buttons=[['cancel',[x+10,y+96,73,50]],['ad',[x+178,y+96,100,50]]]
   if(a.modal==='breath')buttons.push(['praise',[x+91,y+96,79,50]])
   return buttons
  }
  if(a.pick)return layout.targets.map((rect,i)=>['zone'+i,rect])
  return v.e.dock.map(d=>[d.id,d.rect])
 }
 function hit(v,a,x,y){
  return controls(v,a).find(b=>inRect(b[1],x,y))?.[0]||(a.pick?'outside':null)
 }
 function activate(v,a,k){
  const note=s=>{a.notice=s;a.last=a.clock}
  if(a.pick){
   a.pick=false
   const i=Number(k.slice(4))
   if(!k.startsWith('zone')||!available(a,v,i))return note('未发货 · 未消耗')
   a.ads--;a.left.clear--;a.cleared.push(i);a.score+=v.r.gains[i]
   a.pack={zone:i,time:a.clock}
   return note(v.r.labels[i]+'发货 +'+v.r.gains[i])
  }
  let method
  if(a.modal){
   if(k==='cancel'){a.modal=null;return note('已取消 · 未消耗')}
   if(k!=='ad'&&k!=='praise')return
   method=k;k=a.modal;a.modal=null
   if(method==='ad'&&!a.ads)return note('模拟额度已用完')
   if(method==='praise'&&a.coins<50)return note('好评不足')
   if(k==='clear'){a.pick=true;return note('选一列 · 点空处取消')}
   if(method==='ad')a.ads--
   else a.coins-=50
  }else{
   if(!names[k])return
   method=info(a,k).mode
   if(method==='empty')return note('本局'+names[k]+'已用完')
   if(k==='clear'&&!v.r.stock.some((_,i)=>available(a,v,i)))return note('没有可发货的货架')
   if(method==='ad'){a.modal=k;return}
   if(method==='direct_stock')a.stock--
   if(method==='direct_free')a.free=false
  }
  a.left[k]--
  if(k==='breath'){
   a.stall=Math.max(10000,a.stall);a.flow=Math.max(6000,a.flow)
   note((method==='direct_stock'?'库存':method==='direct_free'?'免费':'模拟')+'喘息 · 停带 10 秒')
  }else{
   a.helper+=5;note('帮手就位 · '+a.helper+' 件')
  }
 }
 function tick(a,dt){
  a.clock+=dt
  if(!a.modal){
   a.elapsed=(a.elapsed||0)+dt
   a.move+=Math.max(0,dt-a.stall)
   a.stall=Math.max(0,a.stall-dt);a.flow=Math.max(0,a.flow-dt)
  }
 }
 function noticeRect(v){
  const {layout:L,sy,shelfEnd}=v.e.o
  const first=v.r.stock.findIndex(col=>!col.length)
  const left=L.cells[first][0][0],last=L.cells.at(-1)[0],right=last[0]+last[2]
  const w=Math.min(202,right-left-8)
  return [(left+right-w)/2,sy+(shelfEnd-sy)*.57-19,w,38]
 }
 function gesture(v,a){
  return B11Contact.create({
   targets:()=>controls(v,a).map(([id,rect])=>({id,rect,label:id})).concat(a.pick?[{id:'outside',rect:[0,0,v.e.o.W,v.e.o.H]}]:[]),
   confirm:id=>activate(v,a,id)
  })
 }
 function badge(g,v,a,d,low){
  const b=info(a,d.id),[x,y,w,h]=d.rect
  const cy=y+h*.188,rad=Math.min(15,Math.max(12,h*.20)),cx=x+w-rad
  const age=a.clock-a.release
  const depth=a.depths?.get(d.id)??0
  const tap=a.depths?depth>0:a.press===d.id||a.pressed===d.id&&age<160
  if(b.mode==='empty')box(g,x,y,w,h,13,['#55606b75'])
  if(tap){
   g.lineWidth=3;g.strokeStyle='#fff9be';g.beginPath();g.roundRect(x+1,y+1,w-2,h-2,12);g.stroke()
   if(a.press===d.id||depth>.25)box(g,x,y,w,h,13,['#57321526'])
  }
  const scale=low||!tap?1:a.depths?1-.08*depth:a.press===d.id?.9:1+.1*Math.sin(Math.PI*age/160)
  g.save();g.translate(cx,cy);g.scale(scale,scale)
  const width=Math.max(rad*2,Math.min(42,b.text.length*7.2+8))
  const tones={direct_free:['#238665','#0b5e4a'],direct_stock:['#18748c','#114966'],ad:['#bd5249','#8d302e'],empty:['#626874','#424656']}
  const left=rad-width
  box(g,left,-rad+2,width,rad*2,rad,['#784525'])
  box(g,left,-rad,width,rad*2,rad,['#fff8d5','#efbf7d'])
  box(g,left+1.5,1.5-rad,width-3,2*rad-3,rad-1.5,tones[b.mode])
  const mid=rad-width/2
  if(b.mode==='ad'){
   box(g,mid-7,-5.8,14,11.6,3,['#fff5d8'])
   g.beginPath();g.moveTo(mid-1.8,-3.5);g.lineTo(mid+3.4,0);g.lineTo(mid-1.8,3.5);g.closePath()
   g.fillStyle='#913a2d';g.fill()
  }else label(g,b.text,mid,0,Math.min(rad+2,15),'#fffbea',width-4)
  g.restore()
  return b.mode
 }
 function paint(g,v,a,low){
  const {W,H,layout:L}=v.e.o
  g.save()
  const modes=v.e.dock.map(d=>badge(g,v,a,d,low))
  if(a.pack){
   const z=a.pack.zone,ms=a.clock-a.pack.time
   const prefix=v.r.topic==='region'?'region':v.r.topic+'_parcel'
   PackFX.draw(g,v.im,{ms,cells:L.cells[z],boxes:v.r.stock[z].map(n=>v.im[prefix+n]),reduced:low,boxW:L.boxW,budget:12})
  }
  if(a.pick){
   for(const [i,col]of L.cells.entries())if(available(a,v,i)){
    const [x,y,w,h]=col[0],top=col.at(-1)[1]
    g.lineWidth=3;g.strokeStyle='#fff397';g.beginPath();g.roundRect(x-1,top,w+2,y+h-top,6);g.stroke()
    label(g,'发货',x+w/2,top+13,14,'#fffcd5',w-2,'#673913')
   }
  }
  if(a.modal){
   const x=W/2-144,y=H/2-80
   box(g,0,0,W,H,0,['#102b2c91'])
   plaque(g,x,y,288,160,['#fffbe4','#ffe1a5'])
   label(g,names[a.modal]+' · 获取方式',W/2,y+29,20,'#53301d',260)
   label(g,a.modal==='clear'?'选中有货的列后才扣额度':a.modal==='helper'?'一次增加 5 件自动处理额度':'停带 10 秒 · 双倍得分 6 秒',W/2,y+58,15,'#513120',260)
   label(g,'仅作演示 · 模拟广告剩余 '+a.ads+' 次',W/2,y+80,13,'#765037',260)
   for(const [k,[l,t,w,h]]of controls(v,a)){
    const dark=k==='cancel'
    const depth=a.depths?.get(k)||0,top=t+(low?0:1.7*depth)
    box(g,l,t+3,w,h,10,[dark?'#a66a37':'#153f38'])
    box(g,l,top,w,h,10,dark?['#ffefcb','#e8b573']:['#1b7765','#12564c'])
    if(depth){g.strokeStyle=dark?'#733d18':'#ffeb9d';g.lineWidth=2;g.beginPath();g.roundRect(l+2,top+2,w-4,h-4,8);g.stroke()}
    label(g,k==='cancel'?'取消':k==='ad'?'模拟广告':'50 好评',l+w/2,top+h/2,16,dark?'#593620':'#fffbe5',w-6)
   }
  }
  g.restore()
  return modes
 }
 root.PropArt={make,info,controls,hit,activate,tick,paint,available,noticeRect,gesture}
})(globalThis)

})()
