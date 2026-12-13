'use strict'
const DispatchEngines={}
;(function(globalThis,DATA,module){
(function(){
'use strict'
// Shared by both animated previews. All hit tests still use the fingertip.
;(function(root){
 const {min,max}=Math
 function lift(o,touchY,free,half,topSlot,settle=1){
  const [,head]=o.layout.heads[0], [,top,,h]=o.layout.cells[0].at(-1)
  const ceiling=head-half-1, floor=top+half+1
  // Pass behind the lip while crossing it. At rest on the header the parcel
  // is above the name. For a final slot, centre the face inside its outline.
  const travel=topSlot?h*.5:h*.6
  const t=min(1,max(0,(touchY-top)/travel)),u=t*t*(3-2*t)
  // A finger parked on the seam must never leave the face hidden. Follow
  // continuously during travel, then settle to the nearer side on release of motion.
  const k=u+(Number(t>=.5)-u)*settle
  const above=min(free,ceiling),below=max(free,topSlot?top+h*.5:floor)
  const y=above+(below-above)*k
  return max(o.work+half,min(o.shelfEnd-half,y))
 }
 function foreground(g,plate,o,cy,half){
  const [,top,,h]=o.layout.heads[0]
  if(cy+half<=top||cy-half>=top+h)return
  g.save();g.beginPath()
  for(const [x,y,w,h] of o.layout.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
  g.clip();plate(true);g.restore()
 }
 // Warm recessed thread and matching contrast edge. Both follow one path,
 // with no off-cell glow and no red/green cue before the actual result.
 function rim(g,cell,alpha=1){
  const [x,y,w,h]=cell
  const d=min(2.6,h*.057),pad=d*.92,step=min(7.2,h*.126)
  g.save();g.globalAlpha*=alpha
  g.lineCap='round';g.lineJoin='round'
  g.beginPath();g.roundRect(x+pad,y+pad,w-pad*2,h-pad*2,min(8,h*.145))
  g.lineWidth=d+1.65;g.strokeStyle='#874315';g.stroke()
  g.lineWidth=d;g.setLineDash([step,step*.83]);g.strokeStyle='#fff5a0';g.stroke()
  g.restore()
 }
 const api={files:{},rim,lift,foreground}
 root.SlotFX=api
 if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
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

})();
(function(){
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

  const title=daily?'第 '+wave+' 波':relax?'解压 · '+tier:'第 '+level+' 关'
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


})();
(function(){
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

})();
(function(){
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
    const p=sample(opt)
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
    const lift=29*p.tense+7*p.joy-12*p.dip
    g.translate(0,808);g.scale(1,1+lift/282)
    g.drawImage(a.shirt,312,-282,680,282)
    g.restore()
    g.save()
    g.translate(552-30*p.tense,604+34*p.tense+15*p.dip-23*p.joy)
    g.scale(1.09,.95)
    g.rotate(-.14+.19*p.tense-.035*p.joy+.03*p.dip)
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
    const dx=12*p.gaze,dy=-10-3*p.joy-5*p.tense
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

})();
(function(){
// FX-10 to FX-12. Draw in phone logical pixels. Nothing in this file changes a score.
;(function (root) {
  'use strict'
  const files = { ticketImprint:'../../../B03/v0.0.1/actor/stamp_imprint.png' }
  const ink='#35251F', green='#12624F', loss='#A52924'
  const clamp=n=>Math.min(1,Math.max(0,n))
  const out=t=>1-(1-clamp(t))**3
  const smooth=t=>clamp(t)**2*(3-2*clamp(t))
  function grad(g,y,h,...colors) {
    const f=g.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
    return f
  }
  function rect(g,x,y,w,h,r,c) {
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(w/2,h/2,r));g.fill()
  }
  function dot(g,x,y,r,c) {
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  // Keep numeric strings intact. Constrain their width only on the narrowest shelf.
  function type(g,t,x,y,size,max,c=ink,rim=0) {
    g.save()
    g.font='800 '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
    g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round'
    const m=g.measureText(t),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
    g.translate(x,y);g.scale(Math.min(1,max/Math.max(m.width,1)),1)
    if(rim) {
      g.strokeStyle='#63340d72';g.lineWidth=rim+.75;g.strokeText(t,0,base+1)
      g.strokeStyle='#fffcf4';g.lineWidth=rim;g.strokeText(t,0,base)
    }
    g.strokeStyle=c;g.fillStyle=c;g.lineWidth=size*.028
    g.strokeText(t,0,base);g.fillText(t,0,base)
    g.restore()
  }
  function clip(g,x,y,w,h) {
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+w/2,y+h/2)
  }
  function crown(g,x,y) {
    g.save();g.translate(x,y);g.rotate(.175)
    g.lineJoin='round';g.lineWidth=1.4;g.strokeStyle='#784221'
    g.beginPath();g.moveTo(-7,5);g.lineTo(-10,-5);g.lineTo(-4,-2)
    g.lineTo(0,-8);g.lineTo(4,-2);g.lineTo(10,-5);g.lineTo(7,5);g.closePath()
    g.fillStyle=grad(g,-7,14,'#fff1a5','#ffcc36','#e5871f')
    g.stroke();g.fill()
    for(const j of [-1,0,1])dot(g,10*j,j?-5:-8,1.54,'#fbd351')
    rect(g,-7.7,3,15.4,3.1,1.5,'#794325')
    rect(g,-7.2,3.2,14.4,2,1,'#ffe581')
    dot(g,0,.25,2.1,'#f47758');dot(g,-.6,-.35,.76,'#fffadd')
    g.restore()
  }
  // A rolled lip and half-round nicks on both edges of the perforation.
  function paper(g,w,h,t,offset) {
    const x=-w/2+offset,y=-h/2+offset,r=5-offset,R=2.65+offset*.3
    g.beginPath();g.moveTo(x+r,y);g.lineTo(-x-r,y);g.quadraticCurveTo(-x,y,-x,y+r)
    g.lineTo(-x,t-R);g.arc(-x,t,R,-Math.PI/2,-Math.PI*1.5,true)
    g.lineTo(-x,-y-r);g.quadraticCurveTo(-x,-y,-x-r,-y)
    g.lineTo(x+r,-y);g.quadraticCurveTo(x,-y,x,-y-r)
    g.lineTo(x,t+R);g.arc(x,t,R,Math.PI/2,-Math.PI/2,true)
    g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()
  }
  // The unprinted row signals how many marks will arrive on contact.
  function stamps(g,im,x,y,count,hit,header) {
    const d=count===1 ? 17 : count===2 ? 12 : 9
    const width=count===1 ? 21 : count===2 ? 27 : 29
    const height=Math.min(header-4,count<=3&&count>1?16:20)
    rect(g,x-width/2,y-height/2,width,height,height*.4,grad(g,y-height/2,height,'#653e26','#996137'))
    rect(g,x-width/2+.7,y-height/2+1.3,width-1.4,height-2,height*.4,grad(g,y-height/2,height,'#1c554a','#247161'))
    g.save()
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    for(let i=0;i<count;i++) {
      const n=count<=2?count:i<3?3:count-3
      const cx=x+(i%3-(n-1)/2)*d,cy=y+(count<=3?0:i<3?-4.1:4.1)
      if(!hit) {
        dot(g,cx,cy,count===1 ? 3.5:1.8,'#163f35')
        dot(g,cx,cy,count===1 ? 2.4:1,'#f7d56b')
        continue
      }
      g.save();g.translate(cx,cy+.4);g.rotate(i%2 ? .1 : -.1)
      g.drawImage(im,-d/2,-d*.44,d,d*.88)
      g.restore()
    }
    g.restore()
  }
  function pack(g,im,data,a) {
    const {ms,w,h,points,vip,urgent,chain,multiplier,reduced,grouped}=data
    const strong=chain>=4||vip
    const common=grouped&&urgent, separate=urgent&&!grouped
    const W=Math.min(w-8,114),H=Math.min(h-(urgent?5.5:8),separate?59:common?48:44)
    const header=H-(separate?33:common?22:17.5),mid=-H/2+header
    const rise=reduced?0:(.5-a.rise)*Math.min(29,h-H-5)
    const lift=reduced?1:.94+.06*a.enter
    g.translate(0,rise-.7);g.scale(lift,lift)
    g.save();g.translate(0,2);paper(g,W,H,mid,0);g.fillStyle='#68381983';g.fill();g.restore()
    paper(g,W,H,mid,0)
    g.fillStyle=strong?grad(g,-H/2,H,'#fff4a6','#ffcf32','#d39627'):'#c48248';g.fill()
    g.save()
    paper(g,W,H,mid,strong?2:1);g.clip()
    rect(g,-W/2,-H/2,W,H,0,grad(g,-H/2,header,'#fffcf4','#fff3dd','#ffdfa6'))
    rect(g,-W/2,mid,W,H/2-mid,0,strong?grad(g,mid,17,'#ffe99d','#f7d56b'):'#fef4da')
    if(separate)rect(g,-W/2,mid+16,W,17,0,loss)
    g.strokeStyle='#be7e40';g.lineWidth=1;g.setLineDash([2,3])
    g.beginPath();g.moveTo(-W/2+4,mid);g.lineTo(W/2-4,mid);g.stroke();g.restore()
    const dy=(mid-H/2)/2
    const p=Math.max(1,Math.min(5,chain||1))
    const imprint=im.ticketImprint
    const stub=imprint&&W>=82 ? (p===1 ? 27 : p===2 ? 33 : 35) : 4
    const room=W-stub-(vip?12:4)
    // Stamps appear on the contact frame, not on a speculative placement.
    if(stub!==4)stamps(g,imprint,(-W+stub+3)/2,dy,p,ms>=(reduced?32:300),header)
    const zoom=1+.12*a.press
    type(g,points,(-W+2*stub+room)/2,dy,Math.min(header-3,21)*zoom,room-3,green)
    const baseline=mid+(urgent?7.9:8.35)
    // A grouped score includes different multipliers. Never label the sum
    // with the last parcel's factor. Only show a shared danger bonus.
    if(common){
      const half=W*.5,tag=Math.min(54,W*.53)
      const center=half-tag*.5-3
      rect(g,half-tag-3,mid+2,tag,17.5,5,'#79261e')
      rect(g,half-tag-3,mid+2,tag,16,5,grad(g,mid+2,16,'#bb442a','#a52924'))
      type(g,chain+' 连包',-tag*.5+1,mid+10.5,14,W-tag-7)
      type(g,'危急×2',center,mid+10.1,12,tag-4,'#fff')
    }else if(grouped){
      type(g,chain+' 连包',0,baseline,14,W-10)
    }else if(chain>=2) {
      const show=Number.isFinite(multiplier)&&multiplier>1
      type(g,chain+' 连包',show?-W*.175:0,baseline,14,show?W*.53:W-10)
      if(show){
        rect(g,W*.098,mid+2.6,1,11,0,'#c48449')
        type(g,'×'+multiplier,W*.282,baseline,12,W*.318)
      }
    } else type(g,'已发货',0,baseline,12.4,W-8)
    if(separate)type(g,'打包 ×2',0,mid+23.45,12,W-8,'#fff')
    if(vip){
      g.save();g.translate(W*.5-5.2,-H*.5+5.6);g.scale(.73,.73)
      crown(g,0,0);g.restore()
    }
  }
  function motion(ms,packed,reduced) {
    const end=packed?620:490,delay=packed&&!reduced?112:0
    if(ms<delay||ms>=end)return null
    const enter=out((ms-delay)/(reduced?110:93))
    return {
      alpha:enter*(1-smooth((ms-end+104)/104)),enter,
      rise:reduced ? .5:out((ms-delay)/(end-delay+65)),
      press:reduced?0:ms<300?smooth((ms-265)/35):1-smooth((ms-300)/92)
    }
  }
  function draw(g,images,{ms,x,y,w,h,points,packed=false,chain=1,multiplier,vip=false,urgent=false,grouped=false,reduced=false}) {
    const a=motion(ms,packed,reduced)
    if(!a||a.alpha<=0||!Number.isFinite(points)||points===0||w<=0||h<=0)return false
    clip(g,x,y,w,h);g.globalAlpha*=a.alpha
    const digits=(points>0?'+':'−')+Math.abs(points)
    if(packed&&points>0&&w>=78&&h>=(urgent?58:51)) {
      pack(g,images||{},{ms,x,y,w,h,points:digits,chain,multiplier,vip,urgent,grouped,reduced},a)
    } else {
      const size=Math.min(20,h*.425)
      const dy=(.5-a.rise)*Math.min(32,h-size*.85-2)
      type(g,digits,0,dy,size,w-5,points>0?green:loss,3.3)
    }
    g.restore()
    return true
  }
  function isMilestone(combo) {
    return [10,20,30,50,75,100].includes(combo)||(combo>100&&combo%50===0)
  }
  // Overlay the existing combo readout only during an event. On a break the caller
  // supplies the old number here and keeps the underlying HUD at its new value.
  function milestone(g,images,{ms,x,y,w,h,combo,reduced=false,broken=false}) {
    if(ms<0||ms>=(broken?145:280)||!(broken||isMilestone(combo))||combo<=0)return false
    clip(g,x,y,w,h)
    const t=broken?smooth(ms/145):0
    const pulse=reduced||broken?0:ms<82?out(ms/82):1-smooth((ms-82)/198)
    const d=Math.min(30,h-1),r=d/(2*1.2),cx=-w*.5+d*.5+.5
    g.globalAlpha*=1-t
    if(!reduced&&broken)g.scale(1-.2*t,1-.2*t)
    rect(g,cx,-r+1.5,w*.5-cx-1,2*r-3,r,grad(g,-r,2*r,'#ffefa6','#f7d56b','#e3a43b'))
    type(g,'连击',d*.25+4,0,Math.min(14,r*1.18),w-d-8)
    g.translate(cx,0);g.scale(1+.2*pulse,1+.2*pulse)
    dot(g,0,0,r,'#a96323');dot(g,0,-.5,r-.7,grad(g,-r,2*r,'#fffaca','#ffdc6b','#fbbc42'))
    type(g,String(combo),0,-.5,Math.min(16,1.36*r),2*r-3)
    g.restore()
    return true
  }
  const api={draw,files,isMilestone,milestone,motion}
  root.TicketFX=api
  if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)


})();
(function(){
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

})();
(function(){
// Non-interactive artwork. The caller owns the clock, freeze state and hit areas.
;(function (root) {
'use strict'
const files = {
  teachHand: '../../../B03/v0.0.1/props/hand.png',
  teachFrame: '../../../B01/v0.0.1/foundation/png/frame.png',
  teachPaper: '../../../B01/v0.0.1/foundation/png/paper.png',
  teachCheck: '../../../B01/v0.0.1/foundation/icons/png/check.png'
}
const clamp = t => Math.min(1, Math.max(0, t))
const ease = t => (t = clamp(t), t*t*(3-2*t))
const cocoa = '#3b271b'

// The review viewer may pack smaller copies. Keep B01's original relative cuts.
function slice(g, img, x, y, w, h, edge, frame) {
  const W = img.width, H = img.height
  const [qx, qt, qb] = frame ? [86/606, 83/420, 103/420] : [66/540, 62/390, 76/390]
  const u = [0, Math.round(W*qx), Math.round(W*(1-qx)), W]
  const v = [0, Math.round(H*qt), Math.round(H*(1-qb)), H]
  const transform = g.getTransform()
  const snap = (n, scale, shift) => (Math.round(n*scale+shift)-shift)/scale
  const a = [x, x+edge, x+w-edge, x+w].map(n => snap(n, transform.a, transform.e))
  const b = [y, y+edge*qt/qx*H/W, y+h-edge*qb/qx*H/W, y+h].map(n => snap(n, transform.d, transform.f))
  for(let j=0; j<3; j++) for(let i=0; i<3; i++) {
    g.drawImage(img,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],a[i],b[j],a[i+1]-a[i],b[j+1]-b[j])
  }
}
function rounded(g,x,y,w,h,r,paint) {
  g.fillStyle=paint
  g.beginPath()
  g.roundRect(x,y,w,h,r)
  g.fill()
}
function ink(g,str,x,y,px,color,limit) {
  g.fillStyle=color
  g.textAlign='center'
  g.textBaseline='alphabetic'
  g.font='bold '+px+'px "PingFang SC","Microsoft YaHei",sans-serif'
  const m=g.measureText(str)
  const offset = Number.isFinite(m.actualBoundingBoxAscent) ?
    (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5 : px*.35
  g.fillText(str,x,y+offset,limit)
}
function spool(g,im,x,y,n,state) {
  const active=state==='now', done=state==='done'
  rounded(g,x-12.5,y-12,25,26,12.5,active?'#a6612c':done?'#3c8163':'#c0a27d')
  const face=g.createLinearGradient(x-4,y-12,x+4,y+11)
  face.addColorStop(0, active?'#fff4aa':done?'#e5fff1':'#e8d7bf')
  face.addColorStop(.48, active?'#ffda69':done?'#99e9b6':'#fbf0da')
  face.addColorStop(1,active?'#ffb53d':done?'#75c796':'#fff6e4')
  rounded(g,x-12.25,y-12.6,24.5,24.5,12.25,face)
  if(done) g.drawImage(im.teachCheck,x-10,y-10,20,20)
  else ink(g,String(n),x,y-.55,16,active?cocoa:'#705740',15)
}
function card(g,im,o,tap,retry,zone) {
  const s=o.s, h=Math.min(60,(o.tray-o.shelfEnd)/s-8)
  const region = o.rack.labels[zone]
  const message=tap ? (retry?'再点'+region+'任意一格':'点'+region+'货架，缠好气泡纸')
                    : (retry?'再试试，拖到'+region:'把易碎件拖到'+region)
  g.save()
  g.translate(o.W*.5,(o.tray+o.shelfEnd)*.5)
  g.scale(s,s)
  const y=-h*.5
  rounded(g,-167,y+3,334,h-1,15,'rgba(113,56,18,.32)')
  slice(g,im.teachFrame,-170,y,340,h,17,true)
  slice(g,im.teachPaper,-165,y+4.5,330,h-10.5,13,false)
  rounded(g,-143,-3,31,5,2.5,tap?'#4b9873':'#d6b98d')
  spool(g,im,-148,-1,1,tap?'done':'now')
  spool(g,im,-117,-1,2,tap?'now':'next')
  ink(g,message,-3,-1,18,cocoa,190)
  // A small printed status tab with no independent hit area.
  rounded(g,99,-13,59,25,9,'#c2a67c')
  rounded(g,99,-14,59,24.5,9,'#175e51')
  rounded(g,106,-7.5,3.1,11.5,1.45,'#fff7da')
  rounded(g,111.5,-7.5,3.1,11.5,1.45,'#fff7da')
  ink(g,'时停',135,-1.7,15,'#fff7da',33)
  g.restore()
}
function hand(g,img,x,y,h,angle,flip) {
  const w=img.width*h/img.height
  g.save()
  g.translate(x,y)
  if (flip) g.scale(-1,1)
  g.rotate(angle)
  const dpi=Math.abs(g.getTransform().a)+Math.abs(g.getTransform().b)
  g.shadowColor='rgba(66,31,10,.58)'
  g.shadowOffsetY=.95*dpi
  g.shadowBlur=.55*dpi
  // Pivot at the tip of the index finger. Keep the cuff outside the label.
  g.drawImage(img,-w*.343,-h*.017,w,h)
  g.restore()
}
function drag(g,im,o,zone,box,t,reduced) {
  const {s,layout}=o
  const [x,y,w,h]=layout.cells[zone].at(-1)
  const right=zone===0 || (zone===1 && box.x>x+w*.5)
  const side=right?1:-1
  const a=layout.heads[zone], b=layout.heads[zone+side]
  const gate=right?(a[0]+a[2]+b[0])*.5:(a[0]+b[0]+b[2])*.5
  const fromX=box.x+box.w*.11*side
  const fromY=box.y+box.h*.5+4*s
  const endX=x+w*.5+side*(w*.5-5.5*s), endY=y+h*.5
  const bendY=a[1]-7*s
  const lane=o.lanes[0]
  const badgeBottom=lane.foot+lane.beltH*(.264+.367*.5)
  // The straight section runs between two destination signs, never across text.
  const path = () => {
    g.beginPath()
    g.moveTo(fromX,fromY)
    g.bezierCurveTo(fromX+(gate-fromX)*.2,fromY+24*s,gate,Math.max(bendY-14*s,badgeBottom+8*s),gate,bendY)
    g.lineTo(gate,a[1]+a[3]+2*s)
    g.quadraticCurveTo(gate,endY,endX+5*side*s,endY)
  }
  g.lineJoin='round'
  g.lineCap='round'
  g.setLineDash([5*s,7*s])
  for (const [size,paint] of [[5,'#79482a'],[3,'#fff3a8']]) {
    path()
    g.strokeStyle=paint
    g.lineWidth=size*s
    g.stroke()
  }
  g.setLineDash([])
  g.beginPath()
  g.moveTo(endX,endY)
  g.lineTo(endX+10*side*s,endY-9*s)
  g.lineTo(endX+12*side*s,endY+5*s)
  g.closePath()
  g.lineWidth=2*s
  g.strokeStyle='#79482a'
  g.stroke()
  g.fillStyle='#ffed7a'
  g.fill()
  // A brief sweep along the beginning of the arc. Fade before resetting.
  const cycle=t%1800
  const p=reduced?0:ease((cycle-200)/730)
  const v=1-(reduced?0:ease((cycle-900)/210)*(1-ease((cycle-1420)/210)))
  const dist=Math.min(Math.abs(gate-fromX)*.46,68*s)
  const dx=(p>=1 && cycle>=1265)?0:p
  g.globalAlpha*=v
  const height=Math.min(41*s,(a[1]-fromY)*1.04)
  // Mask the faint outer shadow to the empty band below the belt.
  const floor=box.y+box.h*.5+1
  g.beginPath()
  g.rect(0,floor,o.W,Math.max(0,a[1]-1-floor))
  g.clip()
  hand(g,im.teachHand,fromX-side*dx*dist,fromY+5*s+6*s*dx,height,-1.14,side<0)
}
function tap(g,im,o,zone,box,t,reduced) {
  const {s}=o
  const [x,y,w,h]=o.layout.cells[zone].at(-1)
  const flip=zone===2
  const margin=(w-(box?.w??o.layout.boxW))*.5
  const inset=Math.max(4*s,margin-18*s)
  const tipX=x+(flip?w-inset:inset), tipY=y+h*.49
  const radius=Math.min(15*s,margin-inset-3*s)
  const cycle=t%1450
  const press=reduced?1:ease((cycle-140)/110)*(1-ease((cycle-320)/170))
  const wave=reduced?.55:clamp((cycle-240)/550)
  g.save()
  g.globalAlpha*=1-ease((wave-.65)/.35)
  if(reduced || wave>0) {
    g.beginPath()
    g.arc(tipX,tipY,5*s+(radius-5*s)*wave,0,2*Math.PI)
    g.strokeStyle='#17695f'
    g.lineWidth=5*s
    g.stroke()
    g.strokeStyle='#edfff7'
    g.lineWidth=2.8*s
    g.stroke()
  }
  g.restore()
  // Keep all of the sealed face, including the cup mark, free of the hand.
  const edge=x+(flip?w-margin+1:margin-1)
  g.beginPath()
  g.rect(flip?edge:0,y,flip?o.W-edge:edge,h*2)
  g.clip()
  hand(g,im.teachHand,tipX,tipY-(1-press)*5*s,(42-4*press)*s,.3,flip)
}
function draw(g,im,{o,step,t=0,zone=0,box,dragging=false,reduced=false,retry=false}) {
  if (step!=='drag' && step!=='tap') return
  g.save()
  card(g,im,o,step==='tap',retry,zone)
  if (!dragging) {
    if (step==='tap') tap(g,im,o,zone,box,t,reduced)
    else if (box) drag(g,im,o,zone,box,t,reduced)
  }
  g.restore()
}
const api={files,draw}
if (typeof module!=='undefined' && module.exports) module.exports=api
root.TeachFX=api
})(globalThis)

})();
(function(){
// Canvas renderer. Only the art moves. The input bounds are immutable logical pixels.
;(function(){
  const timings={down:70,up:110,pending:1080,select:98}
  const unit=x=>Math.min(1,Math.max(0,x))
  const ease=t=>1-Math.pow(1-unit(t),3)
  function value(anim,now){
    // A confirmed tap may finish before the first display frame. Only the
    // illustration finishes its downward travel. The selection is already live.
    if(anim.release!=null){
      if(now<anim.release)return anim.from+(1-anim.from)*ease((now-anim.t)/timings.down)
      return 1-ease((now-anim.release)/timings.up)
    }
    if(anim.to===anim.from)return anim.to
    const k=ease((now-anim.t)/(anim.to?timings.down:timings.up))
    return anim.from+(anim.to-anim.from)*k
  }
  function retarget(anim,pressed,now,confirmed=false){
    if(!pressed&&confirmed&&anim.to===1&&now<anim.t+timings.down){
      return {t:anim.t,from:anim.from,to:0,release:anim.t+timings.down}
    }
    return {t:now,from:value(anim,now),to:pressed?1:0}
  }
  function running(anim,now){
    if(anim.release!=null)return now<anim.release+timings.up
    return anim.from!==anim.to&&now<anim.t+(anim.to?timings.down:timings.up)
  }
  function selection(anim,t){
    return anim.from+(anim.to-anim.from)*ease((t-anim.t)/timings.select)
  }
  function draw(g,im,s,o={}){
    const {W,H,top,items,caption}=s
    const {selected=0,lock='ready',time=0,push=[],marks=[],low=false,hits=false}=o
    g.drawImage(im.shop,0,0,W,H)
    g.save();g.translate(0,-top)
    for(const [i,{x,y,w,h}] of items.entries()){
      const p=push[i]||0
      const primary=i===3,active=i===selected
      const mark=low||marks[i]==null?(active?1:0):marks[i]
      const moving=low?0:p
      const offset=1.7*W/360*moving
      g.save()
      g.translate(x+w/2,y+h/2+offset)
      g.scale(1-.012*moving,1-.025*moving)
      const show=(pic,alpha=1,dx=0,dy=0)=>{
        if(alpha<=0)return
        g.globalAlpha=alpha
        const a=primary?w+2*(W-w)/2:w+12
        const b=primary?s.start.h:h+12
        g.drawImage(pic,-a/2+dx,(primary?s.start.y-y-h/2:-b/2)+dy,a,b)
        g.globalAlpha=1
      }
      if(lock!=='ready')show(im[lock+(primary?'Big':'Small'+i)])
      else if(primary)show(im.start)
      else{
        // Blend only the material. Move one text layer aside for the check.
        if(mark<1){
          if(moving<1)show(im.mint)
          show(im.mintDown,moving)
        }
        show(im.gold,mark)
        const shift=15.5*(W/360)*.68*Math.min(1,mark*1.6)
        show(im['word'+i],1,shift,.027*h*moving*(1-mark))
        show(im['tick'+i],Math.max(0,(mark-.42)/.58))
      }
      if(low&&p>0){
        g.beginPath();g.roundRect(-w*.474,-h*.441,w*.948,h*.86,h*.45)
        g.lineWidth=2.5;g.strokeStyle='#1c5047';g.stroke()
      }
      if(lock==='pending'&&primary){
        for(let n=0;n<3;n++){
          g.fillStyle='#44281b';g.beginPath()
          g.globalAlpha=low?1:.38+.62*unit(1-Math.abs(((time/920+1-n*.16)%1)-.45)*3)
          g.arc((56+9*n)*W/360,-1,2.8*W/360,0,Math.PI*2);g.fill()
        }
      }
      g.restore()
      if(hits){
        g.save();g.fillStyle='#135eb615';g.fillRect(x,y,w,h)
        g.lineWidth=1.6;g.strokeStyle='#115c9a';g.setLineDash([5,3]);g.strokeRect(x,y,w,h)
        g.restore()
      }
    }
    g.drawImage(im['caption'+selected],0,caption-11,W,22)
    g.restore()
  }
  const api={draw,timings,retarget,value,running,selection}
  if(typeof module==='object')module.exports=api
  globalThis.ButtonFX=api
}())

})();
(function(){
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
  plate(false);im.mark('meter')
  const hud=MeterFX.draw(g,im,{...o.hud,...s,reduced,playback,flowAge:s.flowLeft>0?elapsed:-1,
   score:s.score+(extra?.points||0),combo:(live.broken?0:s.combo)+(extra?1:0)})
  stats.pause=hud.pause
im.mark("motion");  BeltFX.draw(g,im,{o,reduced,travel:(q.frames[0].seconds-s.seconds)*W*940/1080/o.lanes[0].seconds,stopped:!!s.tutorial})
im.mark("arrivals");  let guideBox,held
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
   im.desk()
im.mark("actor");   ShiftFX.draw(g,im,{...o.actor,t,ms:pack?age:-1,reduced,look:z-1,dragging:!!held})
im.mark("notice");   if(s.locked){
    const refused=reject&&t>=reject.t&&t<wrap.t
    const word=s.wrapping?(s.flowLeft>0?'狂热加固中':'加固中'):refused?'先加固，再放件':
     '点'+o.rack.labels[z]+'加固'
    const auto=!s.wrapping&&!refused?'自动加固 '+(Math.ceil(s.autoLeft/100)/10).toFixed(1)+' 秒':''
    note(g,o,word,false,progress,auto)
   }else if(complete&&!transition&&age<=1000)note(g,o,unlock.source==='auto'?'自动加固完成':pack?'已加固，发货！':'已加固，继续放件',true,0)
  }
im.mark("stock");  for(let k=0;k<L.cells.length;k++){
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
im.mark("receipt");  const cells=L.cells[z],row=cells[land.row]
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
im.mark("guide");  if(s.tutorial)spot(g,o,z,held?null:guideBox&&s.tutorial==='drag'?guideBox:null)
im.mark("lock");  if(s.locked||complete&&age<580&&!transition)latch(g,im,o,z,s.locked,progress,pressed,reduced)
  if(live.wrong)wrongTag(g,im,o,live.wrong)
im.mark("guide");  if(s.tutorial==='drag'||held&&!s.locked&&!live.drag)SlotFX.rim(g,row)
  if(transition&&live.drag?.target>=0)SlotFX.rim(g,L.cells[live.drag.target][0],reduced?1:.55+.45*ease(live.drag.entered/70))
im.mark("held");  if(held){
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
im.mark("receipt");  if(elapsed>=0&&elapsed<650){
   const [x,y,w,h]=row
   TicketFX.draw(g,im,{ms:elapsed,x:x+w*.723,y:y+4,w:w*.298,h:h*.78,points:land.points,reduced})
  }
im.mark("guide");  if(s.tutorial)TeachFX.draw(g,im,{o,step:s.tutorial==='drag'?'drag':'tap',t:live.guideTime??(elapsed<0?t:elapsed),
    zone:z,box:guideBox,dragging:!!held||pressed>0,reduced,retry:!!live.retry})
  g.restore()
  return {s,stats}
 }
 const api={read,px,hit,pick,position,render}
 root.WrapFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
DispatchEngines.wrap=globalThis.WrapFX
})({},DispatchGallery.data.wrap)
;(function(globalThis,DATA,module){
(function(){
'use strict'
// Shared by both animated previews. All hit tests still use the fingertip.
;(function(root){
 const {min,max}=Math
 function lift(o,touchY,free,half,topSlot,settle=1){
  const [,head]=o.layout.heads[0], [,top,,h]=o.layout.cells[0].at(-1)
  const ceiling=head-half-1, floor=top+half+1
  // Pass behind the lip while crossing it. At rest on the header the parcel
  // is above the name. For a final slot, centre the face inside its outline.
  const travel=topSlot?h*.5:h*.6
  const t=min(1,max(0,(touchY-top)/travel)),u=t*t*(3-2*t)
  // A finger parked on the seam must never leave the face hidden. Follow
  // continuously during travel, then settle to the nearer side on release of motion.
  const k=u+(Number(t>=.5)-u)*settle
  const above=min(free,ceiling),below=max(free,topSlot?top+h*.5:floor)
  const y=above+(below-above)*k
  return max(o.work+half,min(o.shelfEnd-half,y))
 }
 function foreground(g,plate,o,cy,half){
  const [,top,,h]=o.layout.heads[0]
  if(cy+half<=top||cy-half>=top+h)return
  g.save();g.beginPath()
  for(const [x,y,w,h] of o.layout.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
  g.clip();plate(true);g.restore()
 }
 // Warm recessed thread and matching contrast edge. Both follow one path,
 // with no off-cell glow and no red/green cue before the actual result.
 function rim(g,cell,alpha=1){
  const [x,y,w,h]=cell
  const d=min(2.6,h*.057),pad=d*.92,step=min(7.2,h*.126)
  g.save();g.globalAlpha*=alpha
  g.lineCap='round';g.lineJoin='round'
  g.beginPath();g.roundRect(x+pad,y+pad,w-pad*2,h-pad*2,min(8,h*.145))
  g.lineWidth=d+1.65;g.strokeStyle='#874315';g.stroke()
  g.lineWidth=d;g.setLineDash([step,step*.83]);g.strokeStyle='#fff5a0';g.stroke()
  g.restore()
 }
 const api={files:{},rim,lift,foreground}
 root.SlotFX=api
 if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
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

})();
(function(){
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

  const title=daily?'第 '+wave+' 波':relax?'解压 · '+tier:'第 '+level+' 关'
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


})();
(function(){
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

})();
(function(){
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
    const p=sample(opt)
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
    const lift=29*p.tense+7*p.joy-12*p.dip
    g.translate(0,808);g.scale(1,1+lift/282)
    g.drawImage(a.shirt,312,-282,680,282)
    g.restore()
    g.save()
    g.translate(552-30*p.tense,604+34*p.tense+15*p.dip-23*p.joy)
    g.scale(1.09,.95)
    g.rotate(-.14+.19*p.tense-.035*p.joy+.03*p.dip)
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
    const dx=12*p.gaze,dy=-10-3*p.joy-5*p.tense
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

})();
(function(){
// FX-10 to FX-12. Draw in phone logical pixels. Nothing in this file changes a score.
;(function (root) {
  'use strict'
  const files = { ticketImprint:'../../../B03/v0.0.1/actor/stamp_imprint.png' }
  const ink='#35251F', green='#12624F', loss='#A52924'
  const clamp=n=>Math.min(1,Math.max(0,n))
  const out=t=>1-(1-clamp(t))**3
  const smooth=t=>clamp(t)**2*(3-2*clamp(t))
  function grad(g,y,h,...colors) {
    const f=g.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
    return f
  }
  function rect(g,x,y,w,h,r,c) {
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(w/2,h/2,r));g.fill()
  }
  function dot(g,x,y,r,c) {
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  // Keep numeric strings intact. Constrain their width only on the narrowest shelf.
  function type(g,t,x,y,size,max,c=ink,rim=0) {
    g.save()
    g.font='800 '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
    g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round'
    const m=g.measureText(t),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
    g.translate(x,y);g.scale(Math.min(1,max/Math.max(m.width,1)),1)
    if(rim) {
      g.strokeStyle='#63340d72';g.lineWidth=rim+.75;g.strokeText(t,0,base+1)
      g.strokeStyle='#fffcf4';g.lineWidth=rim;g.strokeText(t,0,base)
    }
    g.strokeStyle=c;g.fillStyle=c;g.lineWidth=size*.028
    g.strokeText(t,0,base);g.fillText(t,0,base)
    g.restore()
  }
  function clip(g,x,y,w,h) {
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+w/2,y+h/2)
  }
  function crown(g,x,y) {
    g.save();g.translate(x,y);g.rotate(.175)
    g.lineJoin='round';g.lineWidth=1.4;g.strokeStyle='#784221'
    g.beginPath();g.moveTo(-7,5);g.lineTo(-10,-5);g.lineTo(-4,-2)
    g.lineTo(0,-8);g.lineTo(4,-2);g.lineTo(10,-5);g.lineTo(7,5);g.closePath()
    g.fillStyle=grad(g,-7,14,'#fff1a5','#ffcc36','#e5871f')
    g.stroke();g.fill()
    for(const j of [-1,0,1])dot(g,10*j,j?-5:-8,1.54,'#fbd351')
    rect(g,-7.7,3,15.4,3.1,1.5,'#794325')
    rect(g,-7.2,3.2,14.4,2,1,'#ffe581')
    dot(g,0,.25,2.1,'#f47758');dot(g,-.6,-.35,.76,'#fffadd')
    g.restore()
  }
  // A rolled lip and half-round nicks on both edges of the perforation.
  function paper(g,w,h,t,offset) {
    const x=-w/2+offset,y=-h/2+offset,r=5-offset,R=2.65+offset*.3
    g.beginPath();g.moveTo(x+r,y);g.lineTo(-x-r,y);g.quadraticCurveTo(-x,y,-x,y+r)
    g.lineTo(-x,t-R);g.arc(-x,t,R,-Math.PI/2,-Math.PI*1.5,true)
    g.lineTo(-x,-y-r);g.quadraticCurveTo(-x,-y,-x-r,-y)
    g.lineTo(x+r,-y);g.quadraticCurveTo(x,-y,x,-y-r)
    g.lineTo(x,t+R);g.arc(x,t,R,Math.PI/2,-Math.PI/2,true)
    g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()
  }
  // The unprinted row signals how many marks will arrive on contact.
  function stamps(g,im,x,y,count,hit,header) {
    const d=count===1 ? 17 : count===2 ? 12 : 9
    const width=count===1 ? 21 : count===2 ? 27 : 29
    const height=Math.min(header-4,count<=3&&count>1?16:20)
    rect(g,x-width/2,y-height/2,width,height,height*.4,grad(g,y-height/2,height,'#653e26','#996137'))
    rect(g,x-width/2+.7,y-height/2+1.3,width-1.4,height-2,height*.4,grad(g,y-height/2,height,'#1c554a','#247161'))
    g.save()
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    for(let i=0;i<count;i++) {
      const n=count<=2?count:i<3?3:count-3
      const cx=x+(i%3-(n-1)/2)*d,cy=y+(count<=3?0:i<3?-4.1:4.1)
      if(!hit) {
        dot(g,cx,cy,count===1 ? 3.5:1.8,'#163f35')
        dot(g,cx,cy,count===1 ? 2.4:1,'#f7d56b')
        continue
      }
      g.save();g.translate(cx,cy+.4);g.rotate(i%2 ? .1 : -.1)
      g.drawImage(im,-d/2,-d*.44,d,d*.88)
      g.restore()
    }
    g.restore()
  }
  function pack(g,im,data,a) {
    const {ms,w,h,points,vip,urgent,chain,multiplier,reduced,grouped}=data
    const strong=chain>=4||vip
    const common=grouped&&urgent, separate=urgent&&!grouped
    const W=Math.min(w-8,114),H=Math.min(h-(urgent?5.5:8),separate?59:common?48:44)
    const header=H-(separate?33:common?22:17.5),mid=-H/2+header
    const rise=reduced?0:(.5-a.rise)*Math.min(29,h-H-5)
    const lift=reduced?1:.94+.06*a.enter
    g.translate(0,rise-.7);g.scale(lift,lift)
    g.save();g.translate(0,2);paper(g,W,H,mid,0);g.fillStyle='#68381983';g.fill();g.restore()
    paper(g,W,H,mid,0)
    g.fillStyle=strong?grad(g,-H/2,H,'#fff4a6','#ffcf32','#d39627'):'#c48248';g.fill()
    g.save()
    paper(g,W,H,mid,strong?2:1);g.clip()
    rect(g,-W/2,-H/2,W,H,0,grad(g,-H/2,header,'#fffcf4','#fff3dd','#ffdfa6'))
    rect(g,-W/2,mid,W,H/2-mid,0,strong?grad(g,mid,17,'#ffe99d','#f7d56b'):'#fef4da')
    if(separate)rect(g,-W/2,mid+16,W,17,0,loss)
    g.strokeStyle='#be7e40';g.lineWidth=1;g.setLineDash([2,3])
    g.beginPath();g.moveTo(-W/2+4,mid);g.lineTo(W/2-4,mid);g.stroke();g.restore()
    const dy=(mid-H/2)/2
    const p=Math.max(1,Math.min(5,chain||1))
    const imprint=im.ticketImprint
    const stub=imprint&&W>=82 ? (p===1 ? 27 : p===2 ? 33 : 35) : 4
    const room=W-stub-(vip?12:4)
    // Stamps appear on the contact frame, not on a speculative placement.
    if(stub!==4)stamps(g,imprint,(-W+stub+3)/2,dy,p,ms>=(reduced?32:300),header)
    const zoom=1+.12*a.press
    type(g,points,(-W+2*stub+room)/2,dy,Math.min(header-3,21)*zoom,room-3,green)
    const baseline=mid+(urgent?7.9:8.35)
    // A grouped score includes different multipliers. Never label the sum
    // with the last parcel's factor. Only show a shared danger bonus.
    if(common){
      const half=W*.5,tag=Math.min(54,W*.53)
      const center=half-tag*.5-3
      rect(g,half-tag-3,mid+2,tag,17.5,5,'#79261e')
      rect(g,half-tag-3,mid+2,tag,16,5,grad(g,mid+2,16,'#bb442a','#a52924'))
      type(g,chain+' 连包',-tag*.5+1,mid+10.5,14,W-tag-7)
      type(g,'危急×2',center,mid+10.1,12,tag-4,'#fff')
    }else if(grouped){
      type(g,chain+' 连包',0,baseline,14,W-10)
    }else if(chain>=2) {
      const show=Number.isFinite(multiplier)&&multiplier>1
      type(g,chain+' 连包',show?-W*.175:0,baseline,14,show?W*.53:W-10)
      if(show){
        rect(g,W*.098,mid+2.6,1,11,0,'#c48449')
        type(g,'×'+multiplier,W*.282,baseline,12,W*.318)
      }
    } else type(g,'已发货',0,baseline,12.4,W-8)
    if(separate)type(g,'打包 ×2',0,mid+23.45,12,W-8,'#fff')
    if(vip){
      g.save();g.translate(W*.5-5.2,-H*.5+5.6);g.scale(.73,.73)
      crown(g,0,0);g.restore()
    }
  }
  function motion(ms,packed,reduced) {
    const end=packed?620:490,delay=packed&&!reduced?112:0
    if(ms<delay||ms>=end)return null
    const enter=out((ms-delay)/(reduced?110:93))
    return {
      alpha:enter*(1-smooth((ms-end+104)/104)),enter,
      rise:reduced ? .5:out((ms-delay)/(end-delay+65)),
      press:reduced?0:ms<300?smooth((ms-265)/35):1-smooth((ms-300)/92)
    }
  }
  function draw(g,images,{ms,x,y,w,h,points,packed=false,chain=1,multiplier,vip=false,urgent=false,grouped=false,reduced=false}) {
    const a=motion(ms,packed,reduced)
    if(!a||a.alpha<=0||!Number.isFinite(points)||points===0||w<=0||h<=0)return false
    clip(g,x,y,w,h);g.globalAlpha*=a.alpha
    const digits=(points>0?'+':'−')+Math.abs(points)
    if(packed&&points>0&&w>=78&&h>=(urgent?58:51)) {
      pack(g,images||{},{ms,x,y,w,h,points:digits,chain,multiplier,vip,urgent,grouped,reduced},a)
    } else {
      const size=Math.min(20,h*.425)
      const dy=(.5-a.rise)*Math.min(32,h-size*.85-2)
      type(g,digits,0,dy,size,w-5,points>0?green:loss,3.3)
    }
    g.restore()
    return true
  }
  function isMilestone(combo) {
    return [10,20,30,50,75,100].includes(combo)||(combo>100&&combo%50===0)
  }
  // Overlay the existing combo readout only during an event. On a break the caller
  // supplies the old number here and keeps the underlying HUD at its new value.
  function milestone(g,images,{ms,x,y,w,h,combo,reduced=false,broken=false}) {
    if(ms<0||ms>=(broken?145:280)||!(broken||isMilestone(combo))||combo<=0)return false
    clip(g,x,y,w,h)
    const t=broken?smooth(ms/145):0
    const pulse=reduced||broken?0:ms<82?out(ms/82):1-smooth((ms-82)/198)
    const d=Math.min(30,h-1),r=d/(2*1.2),cx=-w*.5+d*.5+.5
    g.globalAlpha*=1-t
    if(!reduced&&broken)g.scale(1-.2*t,1-.2*t)
    rect(g,cx,-r+1.5,w*.5-cx-1,2*r-3,r,grad(g,-r,2*r,'#ffefa6','#f7d56b','#e3a43b'))
    type(g,'连击',d*.25+4,0,Math.min(14,r*1.18),w-d-8)
    g.translate(cx,0);g.scale(1+.2*pulse,1+.2*pulse)
    dot(g,0,0,r,'#a96323');dot(g,0,-.5,r-.7,grad(g,-r,2*r,'#fffaca','#ffdc6b','#fbbc42'))
    type(g,String(combo),0,-.5,Math.min(16,1.36*r),2*r-3)
    g.restore()
    return true
  }
  const api={draw,files,isMilestone,milestone,motion}
  root.TicketFX=api
  if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)


})();
(function(){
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

})();
(function(){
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

})();
(function(){
// Non-interactive artwork. The caller owns the clock, freeze state and hit areas.
;(function (root) {
'use strict'
const files = {
  markHand: '../../../B03/v0.0.1/props/hand.png',
  markFrame: '../../../B01/v0.0.1/foundation/png/frame.png',
  markPaper: '../../../B01/v0.0.1/foundation/png/paper.png',
  markCheck: '../../../B01/v0.0.1/foundation/icons/png/check.png'
}
const clamp = t => Math.min(1, Math.max(0, t))
const ease = t => (t = clamp(t), t*t*(3-2*t))
const cocoa = '#3b271b'

// The review viewer may pack smaller copies. Keep B01's original relative cuts.
function slice(g, img, x, y, w, h, edge, frame) {
  const W = img.width, H = img.height
  const [qx, qt, qb] = frame ? [86/606, 83/420, 103/420] : [66/540, 62/390, 76/390]
  const u = [0, Math.round(W*qx), Math.round(W*(1-qx)), W]
  const v = [0, Math.round(H*qt), Math.round(H*(1-qb)), H]
  const transform = g.getTransform()
  const snap = (n, scale, shift) => (Math.round(n*scale+shift)-shift)/scale
  const a = [x, x+edge, x+w-edge, x+w].map(n => snap(n, transform.a, transform.e))
  const b = [y, y+edge*qt/qx*H/W, y+h-edge*qb/qx*H/W, y+h].map(n => snap(n, transform.d, transform.f))
  for(let j=0; j<3; j++) for(let i=0; i<3; i++) {
    g.drawImage(img,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],a[i],b[j],a[i+1]-a[i],b[j+1]-b[j])
  }
}
function rounded(g,x,y,w,h,r,paint) {
  g.fillStyle=paint
  g.beginPath()
  g.roundRect(x,y,w,h,r)
  g.fill()
}
function ink(g,str,x,y,px,color,limit) {
  g.fillStyle=color
  g.textAlign='center'
  g.textBaseline='alphabetic'
  g.font='bold '+px+'px "PingFang SC","Microsoft YaHei",sans-serif'
  const m=g.measureText(str)
  const offset = Number.isFinite(m.actualBoundingBoxAscent) ?
    (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5 : px*.35
  g.fillText(str,x,y+offset,limit)
}
function spool(g,im,x,y,n,state) {
  const active=state==='now', done=state==='done'
  rounded(g,x-12.5,y-12,25,26,12.5,active?'#a6612c':done?'#3c8163':'#c0a27d')
  const face=g.createLinearGradient(x-4,y-12,x+4,y+11)
  face.addColorStop(0, active?'#fff4aa':done?'#e5fff1':'#e8d7bf')
  face.addColorStop(.48, active?'#ffda69':done?'#99e9b6':'#fbf0da')
  face.addColorStop(1,active?'#ffb53d':done?'#75c796':'#fff6e4')
  rounded(g,x-12.25,y-12.6,24.5,24.5,12.25,face)
  if(done) g.drawImage(im.markCheck,x-10,y-10,20,20)
  else ink(g,String(n),x,y-.55,16,active?cocoa:'#705740',15)
}

// Keep the same nine-slice cuts, card fittings and fingertip pivot as guide/teach.js.
// The guide is distributed independently so loading this file does not need level 4.
function card(g,im,o,step,zone,cell,retry) {
  const s=o.s, h=Math.min(60,(o.tray-o.shelfEnd)/s-8)
  const single=step==='large', reveal=step==='reveal'
  let message
  // No destination, color, route or shelf lookup while the question label is hidden.
  if(step==='scan')message=retry?'再点一下问号包裹':'点问号包裹扫码'
  else {
    const region=o.rack.labels[zone]
    const double=single && cell && cell[3]>o.layout.cells[zone][0][3]*1.5
    message=retry?'再试试，拖到'+region:single?
      '把大件拖到'+region+(double?'，占两格':''):'把包裹拖到'+region
  }
  g.save()
  g.translate(o.W*.5,(o.tray+o.shelfEnd)*.5)
  g.scale(s,s)
  const y=-h*.5
  rounded(g,-167,y+3,334,h-1,15,'rgba(113,56,18,.32)')
  slice(g,im.markFrame,-170,y,340,h,17,true)
  slice(g,im.markPaper,-165,y+4.5,330,h-10.5,13,false)
  if(single)spool(g,im,-148,-1,1,'now')
  else {
    rounded(g,-143,-3,31,5,2.5,reveal?'#4b9873':'#d6b98d')
    spool(g,im,-148,-1,1,reveal?'done':'now')
    spool(g,im,-117,-1,2,reveal?'now':'next')
  }
  ink(g,message,single?-18:-3,-1,18,cocoa,single?216:190)
  // A small printed status tab with no independent hit area.
  rounded(g,99,-13,59,25,9,'#c2a67c')
  rounded(g,99,-14,59,24.5,9,'#175e51')
  rounded(g,106,-7.5,3.1,11.5,1.45,'#fff7da')
  rounded(g,111.5,-7.5,3.1,11.5,1.45,'#fff7da')
  ink(g,'时停',135,-1.7,15,'#fff7da',33)
  g.restore()
}
function hand(g,img,x,y,h,angle,flip) {
  const w=img.width*h/img.height
  g.save()
  g.translate(x,y)
  if (flip) g.scale(-1,1)
  g.rotate(angle)
  const dpi=Math.abs(g.getTransform().a)+Math.abs(g.getTransform().b)
  g.shadowColor='rgba(66,31,10,.58)'
  g.shadowOffsetY=.95*dpi
  g.shadowBlur=.55*dpi
  // Pivot at the tip of the index finger. Keep the cuff outside the label.
  g.drawImage(img,-w*.343,-h*.017,w,h)
  g.restore()
}

function drag(g,im,o,zone,box,cell,t,reduced) {
  const {s,layout}=o
  const [x,y,w,h]=cell
  const side=zone===0 || (zone<layout.heads.length-1 && box.x>x+w*.5)?1:-1
  const a=layout.heads[zone], b=layout.heads[zone+side]
  const gate=side>0?(a[0]+a[2]+b[0])*.5:(a[0]+b[0]+b[2])*.5
  const fromX=box.x+box.w*.11*side, bottom=box.y+box.h*.5
  const fromY=bottom+4*s, bendY=a[1]-7*s
  const endX=x+w*.5+side*(w*.5-5.5*s), endY=y+h*.5
  const lane=o.lanes[0], badgeBottom=lane.foot+lane.beltH*(.264+.367*.5)
  // Run down the shared stile to the actual one- or two-cell target. Nothing
  // crosses a sign, or the face of a parcel already stacked in a neighboring bay.
  g.lineJoin='round'
  g.lineCap='round'
  g.setLineDash([5*s,7*s])
  for(const [size,paint] of [[5,'#79482a'],[3,'#fff3a8']]) {
    g.beginPath()
    g.moveTo(fromX,fromY)
    g.bezierCurveTo(fromX+(gate-fromX)*.2,fromY+17*s,gate,Math.max(bendY-14*s,badgeBottom+8*s),gate,bendY)
    g.lineTo(gate,endY-13*s)
    g.quadraticCurveTo(gate,endY,endX+5*side*s,endY)
    g.strokeStyle=paint
    g.lineWidth=size*s
    g.stroke()
  }
  g.setLineDash([])
  g.beginPath()
  g.moveTo(endX,endY)
  g.lineTo(endX+10*side*s,endY-9*s)
  g.lineTo(endX+12*side*s,endY+5*s)
  g.closePath()
  g.lineWidth=2*s
  g.strokeStyle='#79482a'
  g.stroke()
  g.fillStyle='#ffed7a'
  g.fill()
  const cycle=t%1800
  const p=reduced || cycle>=1265?0:ease((cycle-200)/730)
  const dist=Math.min(Math.abs(gate-fromX)*.52,68*s)
  const height=Math.min(41*s,(a[1]-fromY)*1.04)
  if(!reduced)g.globalAlpha*=1-ease((cycle-900)/210)*(1-ease((cycle-1420)/210))
  g.beginPath()
  g.rect(0,bottom+1,o.W,a[1]-2-bottom)
  g.clip()
  hand(g,im.markHand,fromX-side*p*dist,fromY+5*s+6*s*p,height,-1.14,side<0)
}
function tap(g,im,o,box,t,reduced) {
  // Press just below the label. Change only the fingertip and one concentric
  // local ring. The tap has no horizontal travel and never points to the rack.
  const {s}=o
  const bottom=box.y+box.h*.5
  const gap=o.sy-bottom-2*s
  const tipX=box.x, tipY=bottom+3*s
  const cycle=t%1450
  const press=reduced?1:ease((cycle-140)/110)*(1-ease((cycle-320)/170))
  const wave=reduced?.55:clamp((cycle-240)/550)
  g.beginPath()
  g.rect(0,bottom+.7*s,o.W,gap)
  g.clip()
  if(wave>0&&wave<1) {
    g.save()
    g.globalAlpha*=1-ease((wave-.65)/.35)
    g.beginPath()
    g.arc(tipX,tipY,(5+11*wave)*s,0,2*Math.PI)
    g.strokeStyle='#17695f'
    g.lineWidth=5*s
    g.stroke()
    g.strokeStyle='#edfff7'
    g.lineWidth=2.8*s
    g.stroke()
    g.restore()
  }
  const height=Math.min(42*s,gap-5*s)
  hand(g,im.markHand,tipX,tipY+(1-press)*2*s,height*(1-press*.105),-.13,false)
}
function draw(g,im,{o,step,t=0,zone=0,box,cell,dragging=false,reduced=false,retry=false}) {
  if(step!=='large'&&step!=='scan'&&step!=='reveal')return
  g.save()
  card(g,im,o,step,zone,cell,retry)
  if(!dragging&&box) {
    if(step==='scan')tap(g,im,o,box,t,reduced)
    else if(cell)drag(g,im,o,zone,box,cell,t,reduced)
  }
  g.restore()
}
const api={files,draw}
if(typeof module!=='undefined'&&module.exports)module.exports=api
root.MarkFX=api
})(globalThis)

})();
(function(){
// Canvas renderer. Only the art moves. The input bounds are immutable logical pixels.
;(function(){
  const timings={down:70,up:110,pending:1080,select:98}
  const unit=x=>Math.min(1,Math.max(0,x))
  const ease=t=>1-Math.pow(1-unit(t),3)
  function value(anim,now){
    // A confirmed tap may finish before the first display frame. Only the
    // illustration finishes its downward travel. The selection is already live.
    if(anim.release!=null){
      if(now<anim.release)return anim.from+(1-anim.from)*ease((now-anim.t)/timings.down)
      return 1-ease((now-anim.release)/timings.up)
    }
    if(anim.to===anim.from)return anim.to
    const k=ease((now-anim.t)/(anim.to?timings.down:timings.up))
    return anim.from+(anim.to-anim.from)*k
  }
  function retarget(anim,pressed,now,confirmed=false){
    if(!pressed&&confirmed&&anim.to===1&&now<anim.t+timings.down){
      return {t:anim.t,from:anim.from,to:0,release:anim.t+timings.down}
    }
    return {t:now,from:value(anim,now),to:pressed?1:0}
  }
  function running(anim,now){
    if(anim.release!=null)return now<anim.release+timings.up
    return anim.from!==anim.to&&now<anim.t+(anim.to?timings.down:timings.up)
  }
  function selection(anim,t){
    return anim.from+(anim.to-anim.from)*ease((t-anim.t)/timings.select)
  }
  function draw(g,im,s,o={}){
    const {W,H,top,items,caption}=s
    const {selected=0,lock='ready',time=0,push=[],marks=[],low=false,hits=false}=o
    g.drawImage(im.shop,0,0,W,H)
    g.save();g.translate(0,-top)
    for(const [i,{x,y,w,h}] of items.entries()){
      const p=push[i]||0
      const primary=i===3,active=i===selected
      const mark=low||marks[i]==null?(active?1:0):marks[i]
      const moving=low?0:p
      const offset=1.7*W/360*moving
      g.save()
      g.translate(x+w/2,y+h/2+offset)
      g.scale(1-.012*moving,1-.025*moving)
      const show=(pic,alpha=1,dx=0,dy=0)=>{
        if(alpha<=0)return
        g.globalAlpha=alpha
        const a=primary?w+2*(W-w)/2:w+12
        const b=primary?s.start.h:h+12
        g.drawImage(pic,-a/2+dx,(primary?s.start.y-y-h/2:-b/2)+dy,a,b)
        g.globalAlpha=1
      }
      if(lock!=='ready')show(im[lock+(primary?'Big':'Small'+i)])
      else if(primary)show(im.start)
      else{
        // Blend only the material. Move one text layer aside for the check.
        if(mark<1){
          if(moving<1)show(im.mint)
          show(im.mintDown,moving)
        }
        show(im.gold,mark)
        const shift=15.5*(W/360)*.68*Math.min(1,mark*1.6)
        show(im['word'+i],1,shift,.027*h*moving*(1-mark))
        show(im['tick'+i],Math.max(0,(mark-.42)/.58))
      }
      if(low&&p>0){
        g.beginPath();g.roundRect(-w*.474,-h*.441,w*.948,h*.86,h*.45)
        g.lineWidth=2.5;g.strokeStyle='#1c5047';g.stroke()
      }
      if(lock==='pending'&&primary){
        for(let n=0;n<3;n++){
          g.fillStyle='#44281b';g.beginPath()
          g.globalAlpha=low?1:.38+.62*unit(1-Math.abs(((time/920+1-n*.16)%1)-.45)*3)
          g.arc((56+9*n)*W/360,-1,2.8*W/360,0,Math.PI*2);g.fill()
        }
      }
      g.restore()
      if(hits){
        g.save();g.fillStyle='#135eb615';g.fillRect(x,y,w,h)
        g.lineWidth=1.6;g.strokeStyle='#115c9a';g.setLineDash([5,3]);g.strokeRect(x,y,w,h)
        g.restore()
      }
    }
    g.drawImage(im['caption'+selected],0,caption-11,W,22)
    g.restore()
  }
  const api={draw,timings,retarget,value,running,selection}
  if(typeof module==='object')module.exports=api
  globalThis.ButtonFX=api
}())

})();
(function(){
// Offline B04 previews. Only the owning pointer / key may confirm playback.
;(function (root) {
  'use strict'
  const {running,retarget,value,timings}=root.ButtonFX
  root.bindPreviewKey=function(button,enabled,toggle,repaint) {
    const idle=()=>({t:0,from:0,to:0})
    let owner=null,anim=idle(),rimUntil=0,raf=0,layout=''
    function clearOwner() {
      const id=owner
      owner=null
      delete button.dataset.down
      if(typeof id==='number'&&button.hasPointerCapture(id))button.releasePointerCapture(id)
    }
    function reset() {
      clearOwner();anim=idle();rimUntil=0
      cancelAnimationFrame(raf)
    }
    function pulse(){
      if(!repaint)return
      cancelAnimationFrame(raf)
      const now=performance.now()
      repaint()
      if(running(anim,now)||now<rimUntil)raf=requestAnimationFrame(pulse)
    }
    function press(id){
      if(owner!==null||!enabled())return
      owner=id;rimUntil=0
      button.dataset.down='1'
      anim=retarget(anim,true,performance.now())
      if(typeof id==='number')button.setPointerCapture(id)
      pulse()
    }
    function finish(ok=false) {
      if(owner===null)return
      clearOwner()
      rimUntil=ok?anim.t+timings.down:0
      anim=retarget(anim,false,performance.now(),ok)
      if(ok)toggle()
      pulse()
    }
    const inside=e=>{
      const r=button.getBoundingClientRect()
      return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
    }
    button.onpointerdown=e=>{
      if(e.isPrimary&&e.button===0){e.preventDefault();press(e.pointerId)}
    }
    button.onpointermove=e=>{if(owner===e.pointerId&&!inside(e))finish()}
    button.onpointerup=e=>{if(owner===e.pointerId)finish(inside(e))}
    button.onpointercancel=button.onlostpointercapture=e=>{if(owner===e.pointerId)finish()}
    button.onkeydown=e=>{
      if(!['Enter',' '].includes(e.key))return
      e.preventDefault()
      if(!e.repeat)press(e.key)
    }
    button.onkeyup=e=>{if(owner===e.key){e.preventDefault();finish(true)}}
    button.onblur=()=>{if(typeof owner==='string')finish()}
    button.onclick=e=>{
      if(e.detail||e.pointerType||owner!==null)return
      press('accessible');finish(true)
    }
    button.oncontextmenu=e=>e.preventDefault()
    return {
      busy:()=>owner!==null,
      cancel:()=>finish(),
      reset,
      place(o,[x,y,w,h]){
        const key=[o.W,o.H,x,y,w,h].join('/')
        if(key===layout)return
        layout=key
        Object.assign(button.style,{left:x/o.W*100+'%',top:y/o.H*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
      },
      depth(low){
        const now=performance.now(),p=low?Number(owner!==null||now<rimUntil):value(anim,now)
        button.dataset.depth=p
        return p
      }
    }
  }
})(globalThis)

})();
(function(){
'use strict'
// Art samples only. Times below stage the gestures and the visual responses.
// The review player never reads or changes live level state.
;(function(root){
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,p)=>a+(b-a)*p
 const family=id=>id==='scan'||id==='auto'?'scan':'large'
 function timing(id){
  const start=id==='scan'?2200:800,land=start+820
  return {tap:800,ready:1400,start,land,duration:land+1150}
 }
 const hit=([x,y,w,h],X,Y)=>X>=x&&X<x+w&&Y>=y&&Y<y+h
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
 function bed(g,im,x,y,w){
  center(g,im.contact,x,y,w*1.09,w*.118)
 }
 function spot(g,o,z,box){
  const target=o.layout.targets[z]
  g.save();g.beginPath();g.rect(0,o.work,o.W,o.shelfEnd-o.work)
  if(target){const [x,y,w,h]=target;g.roundRect(x+1,y+1,w-2,h-2,11)}
  if(box)g.roundRect(box.x-box.w*.5-2,box.y-box.h*.5-4,box.w+4,box.h+8,9)
  g.fillStyle='#2f283f66';g.fill('evenodd');g.restore()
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

 function destination(o,id,z){
  const col=o.layout.cells[z]
  if(id==='last')return col[3]
  if(id!=='large')return col[0]
  const [x,y,w,h]=col[0],top=col[1][1]
  return [x,top,w,y+h-top]
 }
 function move(o,box,cell,ms,reduced){
  const [x,y,w,h]=cell,u=ease((ms-55)/725),v=ease((ms-40)/120)
  const width=mix(box.w,o.layout.boxW,v),height=width*.891*(reduced?1:1-.044*sin(PI*clamp(ms/60)))
  return {x:mix(box.x,x+w*.5,u),y:mix(box.y,y+h-height*.5-1,u)-(reduced?0:(v-u)*25*o.s),
   w:width,h:height,angle:reduced?0:-sin(PI*u)*PI/45}
 }
 function render(g,im,o,id,t,reduced=false,live={},playback){
  const {W,H,layout:L}=o,l=o.lanes[0],kind=family(id),plate=im[kind+o.id]
  const {SlotFX,MeterFX,BeltFX,PackFX,TicketFX,MarkFX,ShiftFX,ScanFX,LargeFX}=root
  const {tap,ready,start,land}=timing(id),age=t-land,settled=age>=0
  const z=id==='last'?0:1,scan=id==='scan',auto=id==='auto',big=kind==='large'
  const ms=scan?t-tap:-1,hidden=scan&&t<ready,busy=hidden&&ms>=0
  const guide=settled||busy?null:id==='large'?'large':scan?hidden?'scan':'reveal':null
  // Never infer a destination from the invisible parcel, including in review overlays.
  const zone=hidden?null:z,cell=hidden?null:destination(o,id,z)
  // Non-lesson comparisons hold the opening pose until pickup. During the
  // scripted drag the other parcels move independently of the held one.
  const run=id!=='large'&&!scan&&!live.interactive
  const seconds=(scan?clamp(ms/600)*.6:0)+max(0,run?t-start:age)/1000
  const elapsed=l.seconds*(2/7+(1010-1080*l.positions[1])/940)
  const travel=seconds*W*940/1080/l.seconds
  const box={x:W*l.positions[1]-(run?0:travel),y:l.cy,w:l.boxW,h:l.boxW*.891}
  const held=live.drag||(!live.interactive&&t>=start&&!settled?move(o,box,cell,t-start,reduced):null)
  const packed=settled&&id==='last',slots=id==='large'||id==='last'?2:1
  const press=live.press??(scan&&!live.interactive?ease((ms+70)/70)*(1-ease(ms/110)):0)
  const hero=p=>big?LargeFX.draw(g,im,{...p,zone:z,shrunk:id==='shrink'&&settled,reduced}):
   ScanFX.draw(g,im,{...p,zone:z,ms,auto,reduced})
  const status={zone,cell,box,guide,busy,settled,held,slots,travel,stamp:false,particles:0}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  plate(false);im.mark('meter')
  const hud=MeterFX.draw(g,im,{...o.hud,seconds:o.hud.seconds-elapsed-seconds,score:packed?146:settled?13:0,
    combo:+settled,packed:+packed,reduced,playback})
  status.pause=hud.pause
im.mark("motion");  BeltFX.draw(g,im,{o,reduced,travel,stopped:!!guide})
im.mark("arrivals");  l.order.forEach((region,i)=>{
   if(i===1&&(held||settled))return
   const x=l.positions[i]*W-travel
   bed(g,im,x,l.foot,box.w)
   if(i!==1)center(g,im['scanZone'+region],x,box.y,box.w,box.h)
   else {
    const down=reduced?0:press
    hero({...box,y:box.y+down*1.2*o.s,h:box.h*(1-.065*down)})
   }
  })
  if(!guide){
   im.desk()
im.mark("actor");   ShiftFX.draw(g,im,{...o.actor,t,ms:packed?age:-1,reduced,look:hidden?0:z-1,dragging:!!held})
im.mark("notice");   const before={last:'剩一格也能放',shrink:'入柜时缩格',auto:'已自动显形',scan:'扫码中'}
   const after={large:'大件占两格',last:'满列发货',shrink:'打包台缩为一格',auto:'已放入西区',scan:'已放入西区'}
   note(g,o,settled?after[id]:live.retry&&!busy?'再试试，拖到'+o.rack.labels[z]:before[id],settled,busy?ms/600:0)
  }
im.mark("stock");  if(!packed)for(const [x,y,w,h] of L.cells[0].slice(0,3)){
   bed(g,im,x+w/2,y+h-1,L.boxW)
   center(g,im.scanZone0,x+w/2,y+h-1-L.boxW*.4455,L.boxW,L.boxW*.891)
  }
im.mark("receipt");  if(packed){
   const cells=L.cells[0],boxes=[im.scanZone0,im.scanZone0,im.scanZone0,im.bigEast]
   status.particles=PackFX.draw(g,im,{cells,boxes,ms:age,reduced,boxW:L.boxW})
   status.stamp=PackFX.pose(age,reduced,true).stamp
   const [x,y,w]=cells.at(-1)
   TicketFX.draw(g,im,{ms:age,x,y,w,h:65*o.s,points:146,chain:1,multiplier:1,packed:true,reduced})
  }else if(settled){
im.mark("placed");   const [x,y,w,h]=cell,cx=x+w/2,base=y+h-1,width=L.boxW
   const extend=reduced?1:ease(age/180)
   const fall=reduced?0:age<70?ease(age/70):age<150?1-1.4*ease((age-70)/80):-.4*(1-ease((age-150)/130))
   const height=min(h-1,mix(width*.891,slots===2?min(1.9*width,h-3):width*.891,extend)*(1-.1*fall))
   bed(g,im,cx,base,width)
   hero({x:cx,y:base-height*.5,w:width*(1+.08*fall),h:height})
   landing(g,cx,base,width,height,age,true,reduced)
  }
im.mark("guide");  if(guide)spot(g,o,zone,held?null:box)
  if(!settled&&cell){
   if(guide)SlotFX.rim(g,cell)
   else if(held&&held.target>=0){
    const hover=held.target===z?cell:L.cells[held.target][held.target===0?3:0]
    SlotFX.rim(g,hover,reduced?1:.55+.45*ease(held.entered/70))
   }else if(!live.interactive&&held&&hit(L.targets[z],held.x,held.y))SlotFX.rim(g,cell)
  }
  if(press>0){
   g.save();g.globalAlpha*=min(1,press*3)
   shape(g,box.x-box.w/2-1,box.y-box.h/2-2,box.w+2,box.h+4,8,null,'#fff4aa',2)
   g.restore()
  }
im.mark("held");  if(held){
   const p=held
   g.save();g.globalAlpha*=p.alpha??1
   center(g,im.hover,p.x,p.y+p.h*.45,p.w*1.2,p.h*.3)
   hero(p);g.restore()
   SlotFX.foreground(g,plate,o,p.y,p.h*.56)
   const [,lip,,height]=L.heads[0]
   if(guide&&p.y+p.h*.56>lip&&p.y-p.h*.56<lip+height){
    g.save();g.beginPath()
    for(const [x,y,w,h]of L.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
    g.clip();spot(g,o,z,null);g.restore()
   }
  }
im.mark("receipt");  if(settled&&age<650&&!packed){
   const [x,y,w,h]=cell
   TicketFX.draw(g,im,{ms:age,x:x+w*.723,y:y+4,w:w*.298,h:min(h*.78,46*o.s),points:13,reduced})
  }
im.mark("guide");  if(guide)MarkFX.draw(g,im,{o,step:guide,t:live.guideTime??(guide==='reveal'?t-ready:t),
    zone,box,cell,dragging:!!held||press>0,reduced,retry:!!live.retry})
  g.restore()
  return status
 }
 const api={family,timing,hit,render}
 root.SpecialFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
DispatchEngines.special=globalThis.SpecialFX
})({},DispatchGallery.data.special)
;(function(globalThis,DATA,module){
(function(){
'use strict'
// Shared by both animated previews. All hit tests still use the fingertip.
;(function(root){
 const {min,max}=Math
 function lift(o,touchY,free,half,topSlot,settle=1){
  const [,head]=o.layout.heads[0], [,top,,h]=o.layout.cells[0].at(-1)
  const ceiling=head-half-1, floor=top+half+1
  // Pass behind the lip while crossing it. At rest on the header the parcel
  // is above the name. For a final slot, centre the face inside its outline.
  const travel=topSlot?h*.5:h*.6
  const t=min(1,max(0,(touchY-top)/travel)),u=t*t*(3-2*t)
  // A finger parked on the seam must never leave the face hidden. Follow
  // continuously during travel, then settle to the nearer side on release of motion.
  const k=u+(Number(t>=.5)-u)*settle
  const above=min(free,ceiling),below=max(free,topSlot?top+h*.5:floor)
  const y=above+(below-above)*k
  return max(o.work+half,min(o.shelfEnd-half,y))
 }
 function foreground(g,plate,o,cy,half){
  const [,top,,h]=o.layout.heads[0]
  if(cy+half<=top||cy-half>=top+h)return
  g.save();g.beginPath()
  for(const [x,y,w,h] of o.layout.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
  g.clip();plate(true);g.restore()
 }
 // Warm recessed thread and matching contrast edge. Both follow one path,
 // with no off-cell glow and no red/green cue before the actual result.
 function rim(g,cell,alpha=1){
  const [x,y,w,h]=cell
  const d=min(2.6,h*.057),pad=d*.92,step=min(7.2,h*.126)
  g.save();g.globalAlpha*=alpha
  g.lineCap='round';g.lineJoin='round'
  g.beginPath();g.roundRect(x+pad,y+pad,w-pad*2,h-pad*2,min(8,h*.145))
  g.lineWidth=d+1.65;g.strokeStyle='#874315';g.stroke()
  g.lineWidth=d;g.setLineDash([step,step*.83]);g.strokeStyle='#fff5a0';g.stroke()
  g.restore()
 }
 const api={files:{},rim,lift,foreground}
 root.SlotFX=api
 if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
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

})();
(function(){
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

  const title=daily?'第 '+wave+' 波':relax?'解压 · '+tier:'第 '+level+' 关'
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


})();
(function(){
// FX-10 to FX-12. Draw in phone logical pixels. Nothing in this file changes a score.
;(function (root) {
  'use strict'
  const files = { ticketImprint:'../../../B03/v0.0.1/actor/stamp_imprint.png' }
  const ink='#35251F', green='#12624F', loss='#A52924'
  const clamp=n=>Math.min(1,Math.max(0,n))
  const out=t=>1-(1-clamp(t))**3
  const smooth=t=>clamp(t)**2*(3-2*clamp(t))
  function grad(g,y,h,...colors) {
    const f=g.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
    return f
  }
  function rect(g,x,y,w,h,r,c) {
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(w/2,h/2,r));g.fill()
  }
  function dot(g,x,y,r,c) {
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  // Keep numeric strings intact. Constrain their width only on the narrowest shelf.
  function type(g,t,x,y,size,max,c=ink,rim=0) {
    g.save()
    g.font='800 '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
    g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round'
    const m=g.measureText(t),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
    g.translate(x,y);g.scale(Math.min(1,max/Math.max(m.width,1)),1)
    if(rim) {
      g.strokeStyle='#63340d72';g.lineWidth=rim+.75;g.strokeText(t,0,base+1)
      g.strokeStyle='#fffcf4';g.lineWidth=rim;g.strokeText(t,0,base)
    }
    g.strokeStyle=c;g.fillStyle=c;g.lineWidth=size*.028
    g.strokeText(t,0,base);g.fillText(t,0,base)
    g.restore()
  }
  function clip(g,x,y,w,h) {
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+w/2,y+h/2)
  }
  function crown(g,x,y) {
    g.save();g.translate(x,y);g.rotate(.175)
    g.lineJoin='round';g.lineWidth=1.4;g.strokeStyle='#784221'
    g.beginPath();g.moveTo(-7,5);g.lineTo(-10,-5);g.lineTo(-4,-2)
    g.lineTo(0,-8);g.lineTo(4,-2);g.lineTo(10,-5);g.lineTo(7,5);g.closePath()
    g.fillStyle=grad(g,-7,14,'#fff1a5','#ffcc36','#e5871f')
    g.stroke();g.fill()
    for(const j of [-1,0,1])dot(g,10*j,j?-5:-8,1.54,'#fbd351')
    rect(g,-7.7,3,15.4,3.1,1.5,'#794325')
    rect(g,-7.2,3.2,14.4,2,1,'#ffe581')
    dot(g,0,.25,2.1,'#f47758');dot(g,-.6,-.35,.76,'#fffadd')
    g.restore()
  }
  // A rolled lip and half-round nicks on both edges of the perforation.
  function paper(g,w,h,t,offset) {
    const x=-w/2+offset,y=-h/2+offset,r=5-offset,R=2.65+offset*.3
    g.beginPath();g.moveTo(x+r,y);g.lineTo(-x-r,y);g.quadraticCurveTo(-x,y,-x,y+r)
    g.lineTo(-x,t-R);g.arc(-x,t,R,-Math.PI/2,-Math.PI*1.5,true)
    g.lineTo(-x,-y-r);g.quadraticCurveTo(-x,-y,-x-r,-y)
    g.lineTo(x+r,-y);g.quadraticCurveTo(x,-y,x,-y-r)
    g.lineTo(x,t+R);g.arc(x,t,R,Math.PI/2,-Math.PI/2,true)
    g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()
  }
  // The unprinted row signals how many marks will arrive on contact.
  function stamps(g,im,x,y,count,hit,header) {
    const d=count===1 ? 17 : count===2 ? 12 : 9
    const width=count===1 ? 21 : count===2 ? 27 : 29
    const height=Math.min(header-4,count<=3&&count>1?16:20)
    rect(g,x-width/2,y-height/2,width,height,height*.4,grad(g,y-height/2,height,'#653e26','#996137'))
    rect(g,x-width/2+.7,y-height/2+1.3,width-1.4,height-2,height*.4,grad(g,y-height/2,height,'#1c554a','#247161'))
    g.save()
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    for(let i=0;i<count;i++) {
      const n=count<=2?count:i<3?3:count-3
      const cx=x+(i%3-(n-1)/2)*d,cy=y+(count<=3?0:i<3?-4.1:4.1)
      if(!hit) {
        dot(g,cx,cy,count===1 ? 3.5:1.8,'#163f35')
        dot(g,cx,cy,count===1 ? 2.4:1,'#f7d56b')
        continue
      }
      g.save();g.translate(cx,cy+.4);g.rotate(i%2 ? .1 : -.1)
      g.drawImage(im,-d/2,-d*.44,d,d*.88)
      g.restore()
    }
    g.restore()
  }
  function pack(g,im,data,a) {
    const {ms,w,h,points,vip,urgent,chain,multiplier,reduced,grouped}=data
    const strong=chain>=4||vip
    const common=grouped&&urgent, separate=urgent&&!grouped
    const W=Math.min(w-8,114),H=Math.min(h-(urgent?5.5:8),separate?59:common?48:44)
    const header=H-(separate?33:common?22:17.5),mid=-H/2+header
    const rise=reduced?0:(.5-a.rise)*Math.min(29,h-H-5)
    const lift=reduced?1:.94+.06*a.enter
    g.translate(0,rise-.7);g.scale(lift,lift)
    g.save();g.translate(0,2);paper(g,W,H,mid,0);g.fillStyle='#68381983';g.fill();g.restore()
    paper(g,W,H,mid,0)
    g.fillStyle=strong?grad(g,-H/2,H,'#fff4a6','#ffcf32','#d39627'):'#c48248';g.fill()
    g.save()
    paper(g,W,H,mid,strong?2:1);g.clip()
    rect(g,-W/2,-H/2,W,H,0,grad(g,-H/2,header,'#fffcf4','#fff3dd','#ffdfa6'))
    rect(g,-W/2,mid,W,H/2-mid,0,strong?grad(g,mid,17,'#ffe99d','#f7d56b'):'#fef4da')
    if(separate)rect(g,-W/2,mid+16,W,17,0,loss)
    g.strokeStyle='#be7e40';g.lineWidth=1;g.setLineDash([2,3])
    g.beginPath();g.moveTo(-W/2+4,mid);g.lineTo(W/2-4,mid);g.stroke();g.restore()
    const dy=(mid-H/2)/2
    const p=Math.max(1,Math.min(5,chain||1))
    const imprint=im.ticketImprint
    const stub=imprint&&W>=82 ? (p===1 ? 27 : p===2 ? 33 : 35) : 4
    const room=W-stub-(vip?12:4)
    // Stamps appear on the contact frame, not on a speculative placement.
    if(stub!==4)stamps(g,imprint,(-W+stub+3)/2,dy,p,ms>=(reduced?32:300),header)
    const zoom=1+.12*a.press
    type(g,points,(-W+2*stub+room)/2,dy,Math.min(header-3,21)*zoom,room-3,green)
    const baseline=mid+(urgent?7.9:8.35)
    // A grouped score includes different multipliers. Never label the sum
    // with the last parcel's factor. Only show a shared danger bonus.
    if(common){
      const half=W*.5,tag=Math.min(54,W*.53)
      const center=half-tag*.5-3
      rect(g,half-tag-3,mid+2,tag,17.5,5,'#79261e')
      rect(g,half-tag-3,mid+2,tag,16,5,grad(g,mid+2,16,'#bb442a','#a52924'))
      type(g,chain+' 连包',-tag*.5+1,mid+10.5,14,W-tag-7)
      type(g,'危急×2',center,mid+10.1,12,tag-4,'#fff')
    }else if(grouped){
      type(g,chain+' 连包',0,baseline,14,W-10)
    }else if(chain>=2) {
      const show=Number.isFinite(multiplier)&&multiplier>1
      type(g,chain+' 连包',show?-W*.175:0,baseline,14,show?W*.53:W-10)
      if(show){
        rect(g,W*.098,mid+2.6,1,11,0,'#c48449')
        type(g,'×'+multiplier,W*.282,baseline,12,W*.318)
      }
    } else type(g,'已发货',0,baseline,12.4,W-8)
    if(separate)type(g,'打包 ×2',0,mid+23.45,12,W-8,'#fff')
    if(vip){
      g.save();g.translate(W*.5-5.2,-H*.5+5.6);g.scale(.73,.73)
      crown(g,0,0);g.restore()
    }
  }
  function motion(ms,packed,reduced) {
    const end=packed?620:490,delay=packed&&!reduced?112:0
    if(ms<delay||ms>=end)return null
    const enter=out((ms-delay)/(reduced?110:93))
    return {
      alpha:enter*(1-smooth((ms-end+104)/104)),enter,
      rise:reduced ? .5:out((ms-delay)/(end-delay+65)),
      press:reduced?0:ms<300?smooth((ms-265)/35):1-smooth((ms-300)/92)
    }
  }
  function draw(g,images,{ms,x,y,w,h,points,packed=false,chain=1,multiplier,vip=false,urgent=false,grouped=false,reduced=false}) {
    const a=motion(ms,packed,reduced)
    if(!a||a.alpha<=0||!Number.isFinite(points)||points===0||w<=0||h<=0)return false
    clip(g,x,y,w,h);g.globalAlpha*=a.alpha
    const digits=(points>0?'+':'−')+Math.abs(points)
    if(packed&&points>0&&w>=78&&h>=(urgent?58:51)) {
      pack(g,images||{},{ms,x,y,w,h,points:digits,chain,multiplier,vip,urgent,grouped,reduced},a)
    } else {
      const size=Math.min(20,h*.425)
      const dy=(.5-a.rise)*Math.min(32,h-size*.85-2)
      type(g,digits,0,dy,size,w-5,points>0?green:loss,3.3)
    }
    g.restore()
    return true
  }
  function isMilestone(combo) {
    return [10,20,30,50,75,100].includes(combo)||(combo>100&&combo%50===0)
  }
  // Overlay the existing combo readout only during an event. On a break the caller
  // supplies the old number here and keeps the underlying HUD at its new value.
  function milestone(g,images,{ms,x,y,w,h,combo,reduced=false,broken=false}) {
    if(ms<0||ms>=(broken?145:280)||!(broken||isMilestone(combo))||combo<=0)return false
    clip(g,x,y,w,h)
    const t=broken?smooth(ms/145):0
    const pulse=reduced||broken?0:ms<82?out(ms/82):1-smooth((ms-82)/198)
    const d=Math.min(30,h-1),r=d/(2*1.2),cx=-w*.5+d*.5+.5
    g.globalAlpha*=1-t
    if(!reduced&&broken)g.scale(1-.2*t,1-.2*t)
    rect(g,cx,-r+1.5,w*.5-cx-1,2*r-3,r,grad(g,-r,2*r,'#ffefa6','#f7d56b','#e3a43b'))
    type(g,'连击',d*.25+4,0,Math.min(14,r*1.18),w-d-8)
    g.translate(cx,0);g.scale(1+.2*pulse,1+.2*pulse)
    dot(g,0,0,r,'#a96323');dot(g,0,-.5,r-.7,grad(g,-r,2*r,'#fffaca','#ffdc6b','#fbbc42'))
    type(g,String(combo),0,-.5,Math.min(16,1.36*r),2*r-3)
    g.restore()
    return true
  }
  const api={draw,files,isMilestone,milestone,motion}
  root.TicketFX=api
  if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)


})();
(function(){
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

})();
(function(){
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

})();
(function(){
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

})();
(function(){
// Three short lessons. Reuse the frame proportions and glove pivot of B05 step cards.
;(function (root) {
'use strict'
const files = {
  markHand: '../../../../B03/v0.0.1/props/hand.png',
  markFrame: '../../../../B01/v0.0.1/foundation/png/frame.png',
  markPaper: '../../../../B01/v0.0.1/foundation/png/paper.png',
  markCheck: '../../../../B01/v0.0.1/foundation/icons/png/check.png'
}
const clamp = t => Math.min(1, Math.max(0, t))
const ease = t => (t = clamp(t), t*t*(3-2*t))
const cocoa = '#3b271b'

// The review viewer may pack smaller copies. Keep B01's original relative cuts.
function slice(g, img, x, y, w, h, edge, frame) {
  const W = img.width, H = img.height
  const [qx, qt, qb] = frame ? [86/606, 83/420, 103/420] : [66/540, 62/390, 76/390]
  const u = [0, Math.round(W*qx), Math.round(W*(1-qx)), W]
  const v = [0, Math.round(H*qt), Math.round(H*(1-qb)), H]
  const transform = g.getTransform()
  const snap = (n, scale, shift) => (Math.round(n*scale+shift)-shift)/scale
  const a = [x, x+edge, x+w-edge, x+w].map(n => snap(n, transform.a, transform.e))
  const b = [y, y+edge*qt/qx*H/W, y+h-edge*qb/qx*H/W, y+h].map(n => snap(n, transform.d, transform.f))
  for(let j=0; j<3; j++) for(let i=0; i<3; i++) {
    g.drawImage(img,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],a[i],b[j],a[i+1]-a[i],b[j+1]-b[j])
  }
}
function rounded(g,x,y,w,h,r,paint) {
  g.fillStyle=paint
  g.beginPath()
  g.roundRect(x,y,w,h,r)
  g.fill()
}
function ink(g,str,x,y,px,color,limit) {
  g.fillStyle=color
  g.textAlign='center'
  g.textBaseline='alphabetic'
  g.font='bold '+px+'px "PingFang SC","Microsoft YaHei",sans-serif'
  const m=g.measureText(str)
  const offset = Number.isFinite(m.actualBoundingBoxAscent) ?
    (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5 : px*.35
  g.fillText(str,x,y+offset,limit)
}
function spool(g,im,x,y,n,state) {
  const active=state==='now', done=state==='done'
  rounded(g,x-12.5,y-12,25,26,12.5,active?'#a6612c':done?'#3c8163':'#c0a27d')
  const face=g.createLinearGradient(x-4,y-12,x+4,y+11)
  face.addColorStop(0, active?'#fff4aa':done?'#e5fff1':'#e8d7bf')
  face.addColorStop(.48, active?'#ffda69':done?'#99e9b6':'#fbf0da')
  face.addColorStop(1,active?'#ffb53d':done?'#75c796':'#fff6e4')
  rounded(g,x-12.25,y-12.6,24.5,24.5,12.25,face)
  if(done) g.drawImage(im.markCheck,x-10,y-10,20,20)
  else ink(g,String(n),x,y-.55,16,active?cocoa:'#705740',15)
}

function hand(g,img,x,y,h,angle,flip) {
  const w=img.width*h/img.height
  g.save()
  g.translate(x,y)
  if (flip) g.scale(-1,1)
  g.rotate(angle)
  const dpi=Math.abs(g.getTransform().a)+Math.abs(g.getTransform().b)
  g.shadowColor='rgba(66,31,10,.58)'
  g.shadowOffsetY=.95*dpi
  g.shadowBlur=.55*dpi
  // Pivot at the tip of the index finger. Keep the cuff outside the label.
  g.drawImage(img,-w*.343,-h*.017,w,h)
  g.restore()
}

function draw(g,im,{o,kind,box,focus,t,held,low,retry,badge}){
 const {W,s,work,layout:L,tray,trayH}=o
 const urgent=kind==='rush',bin=kind==='returns',a=focus
 const [x,y,w,h]=a
 g.save()
 // Leave the score, native menu reservation and level label untouched.
 g.beginPath();g.rect(0,work,W,tray-work)
 g.roundRect(x+1,y+1,w-2,h-2,10*s)
 if(!held){
  const top=badge?badge[1]-1:box.y-box.h*.5-3*s
  g.roundRect(box.x-box.w/2-2,top,box.w+4,box.y+box.h*.5+4*s-top,9*s)
 }
 g.fillStyle='#30273f66';g.fill('evenodd')
 const cell=L.cells[1][0],gap=bin?3:urgent?2:1
 const A=L.heads[gap-1],B=L.heads[gap],mid=(A[0]+A[2]+B[0])*.5
 const endY=urgent?cell[1]+cell[3]*.47:y+4*s
 const endX=urgent?cell[0]+cell[2]-6*s:mid
 if(!held){
  const top=box.y+box.h*.5+3*s,bend=A[1]-6*s
  g.lineCap='round';g.lineJoin='round';g.setLineDash([5*s,7*s])
  for(const [th,color]of [[5,'#76431f'],[2.7,'#fff6a7']]){
   g.beginPath();g.moveTo(box.x,top)
   g.bezierCurveTo(box.x-6*s,bend-6*s,mid,bend-19*s,mid,bend)
   g.lineTo(mid,endY-(urgent?11:4)*s)
   if(urgent)g.quadraticCurveTo(mid,endY,endX,endY)
   g.lineWidth=th*s;g.strokeStyle=color;g.stroke()
  }
  g.setLineDash([])
  g.save();g.translate(endX,endY);if(urgent)g.rotate(Math.PI/2)
  g.beginPath();g.moveTo(0,1);g.lineTo(-6*s,-10*s);g.lineTo(6*s,-10*s);g.closePath()
  g.lineWidth=1.7*s;g.strokeStyle='#75441f';g.stroke();g.fillStyle='#fff3a0';g.fill()
  g.restore()
  const phase=t%1800,u=low?0:ease((phase-125)/820)
  g.save()
  g.globalAlpha*=low?1:1-ease((phase-940)/250)+ease((phase-1510)/270)
  const dx=Math.min(59*s,(box.x-mid)*.59)
  hand(g,im.markHand,box.x+1-u*dx,top+5*s+7*s*u,Math.min(40*s,(A[1]-top)*1.02),-1.13,false)
  g.restore()
 }
 // Cover the unavailable props during this lesson, never the station.
 g.fillStyle='#a25b32';g.fillRect(0,tray,W,trayH)
 const grad=g.createLinearGradient(0,tray,0,tray+trayH)
 grad.addColorStop(0,'#b77545');grad.addColorStop(.19,'#f3bb80');grad.addColorStop(1,'#e5a269')
 g.fillStyle=grad;g.fillRect(0,tray+1,W,trayH-1)
 const hh=Math.min(64,trayH/s-8)
 g.translate(W/2,tray+trayH*.5);g.scale(s,s)
 slice(g,im.markFrame,-171,-hh/2,342,hh,18,true)
 slice(g,im.markPaper,-166,-hh/2+4.5,332,hh-10.5,13,false)
 spool(g,im,-147,-1,1,'now')
 const text=urgent?(retry?'再试试，拖到食品列':'把急件拖到食品列'):bin?
   (retry?'退货放右下异常箱':'把退货袋拖到右下异常箱'):(retry?'先放左下磅秤':'把超重件拖到左下磅秤')
 ink(g,text,-16,-1,17.5,cocoa,220)
 rounded(g,103,-13,54,26,9,'#b38761')
 rounded(g,103,-14,54,24.5,9,'#175e51')
 for(const x of [109,115])rounded(g,x,-7.5,3,11.5,1.5,'#fff7da')
 ink(g,'时停',136.5,-1.7,14,'#fff7da',31)
 g.restore()
}
const api={files,draw}
root.StationGuide=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
// Canvas renderer. Only the art moves. The input bounds are immutable logical pixels.
;(function(){
  const timings={down:70,up:110,pending:1080,select:98}
  const unit=x=>Math.min(1,Math.max(0,x))
  const ease=t=>1-Math.pow(1-unit(t),3)
  function value(anim,now){
    // A confirmed tap may finish before the first display frame. Only the
    // illustration finishes its downward travel. The selection is already live.
    if(anim.release!=null){
      if(now<anim.release)return anim.from+(1-anim.from)*ease((now-anim.t)/timings.down)
      return 1-ease((now-anim.release)/timings.up)
    }
    if(anim.to===anim.from)return anim.to
    const k=ease((now-anim.t)/(anim.to?timings.down:timings.up))
    return anim.from+(anim.to-anim.from)*k
  }
  function retarget(anim,pressed,now,confirmed=false){
    if(!pressed&&confirmed&&anim.to===1&&now<anim.t+timings.down){
      return {t:anim.t,from:anim.from,to:0,release:anim.t+timings.down}
    }
    return {t:now,from:value(anim,now),to:pressed?1:0}
  }
  function running(anim,now){
    if(anim.release!=null)return now<anim.release+timings.up
    return anim.from!==anim.to&&now<anim.t+(anim.to?timings.down:timings.up)
  }
  function selection(anim,t){
    return anim.from+(anim.to-anim.from)*ease((t-anim.t)/timings.select)
  }
  function draw(g,im,s,o={}){
    const {W,H,top,items,caption}=s
    const {selected=0,lock='ready',time=0,push=[],marks=[],low=false,hits=false}=o
    g.drawImage(im.shop,0,0,W,H)
    g.save();g.translate(0,-top)
    for(const [i,{x,y,w,h}] of items.entries()){
      const p=push[i]||0
      const primary=i===3,active=i===selected
      const mark=low||marks[i]==null?(active?1:0):marks[i]
      const moving=low?0:p
      const offset=1.7*W/360*moving
      g.save()
      g.translate(x+w/2,y+h/2+offset)
      g.scale(1-.012*moving,1-.025*moving)
      const show=(pic,alpha=1,dx=0,dy=0)=>{
        if(alpha<=0)return
        g.globalAlpha=alpha
        const a=primary?w+2*(W-w)/2:w+12
        const b=primary?s.start.h:h+12
        g.drawImage(pic,-a/2+dx,(primary?s.start.y-y-h/2:-b/2)+dy,a,b)
        g.globalAlpha=1
      }
      if(lock!=='ready')show(im[lock+(primary?'Big':'Small'+i)])
      else if(primary)show(im.start)
      else{
        // Blend only the material. Move one text layer aside for the check.
        if(mark<1){
          if(moving<1)show(im.mint)
          show(im.mintDown,moving)
        }
        show(im.gold,mark)
        const shift=15.5*(W/360)*.68*Math.min(1,mark*1.6)
        show(im['word'+i],1,shift,.027*h*moving*(1-mark))
        show(im['tick'+i],Math.max(0,(mark-.42)/.58))
      }
      if(low&&p>0){
        g.beginPath();g.roundRect(-w*.474,-h*.441,w*.948,h*.86,h*.45)
        g.lineWidth=2.5;g.strokeStyle='#1c5047';g.stroke()
      }
      if(lock==='pending'&&primary){
        for(let n=0;n<3;n++){
          g.fillStyle='#44281b';g.beginPath()
          g.globalAlpha=low?1:.38+.62*unit(1-Math.abs(((time/920+1-n*.16)%1)-.45)*3)
          g.arc((56+9*n)*W/360,-1,2.8*W/360,0,Math.PI*2);g.fill()
        }
      }
      g.restore()
      if(hits){
        g.save();g.fillStyle='#135eb615';g.fillRect(x,y,w,h)
        g.lineWidth=1.6;g.strokeStyle='#115c9a';g.setLineDash([5,3]);g.strokeRect(x,y,w,h)
        g.restore()
      }
    }
    g.drawImage(im['caption'+selected],0,caption-11,W,22)
    g.restore()
  }
  const api={draw,timings,retarget,value,running,selection}
  if(typeof module==='object')module.exports=api
  globalThis.ButtonFX=api
}())

})();
(function(){
// Offline B04 previews. Only the owning pointer / key may confirm playback.
;(function (root) {
  'use strict'
  const {running,retarget,value,timings}=root.ButtonFX
  root.bindPreviewKey=function(button,enabled,toggle,repaint) {
    const idle=()=>({t:0,from:0,to:0})
    let owner=null,anim=idle(),rimUntil=0,raf=0,layout=''
    function clearOwner() {
      const id=owner
      owner=null
      delete button.dataset.down
      if(typeof id==='number'&&button.hasPointerCapture(id))button.releasePointerCapture(id)
    }
    function reset() {
      clearOwner();anim=idle();rimUntil=0
      cancelAnimationFrame(raf)
    }
    function pulse(){
      if(!repaint)return
      cancelAnimationFrame(raf)
      const now=performance.now()
      repaint()
      if(running(anim,now)||now<rimUntil)raf=requestAnimationFrame(pulse)
    }
    function press(id){
      if(owner!==null||!enabled())return
      owner=id;rimUntil=0
      button.dataset.down='1'
      anim=retarget(anim,true,performance.now())
      if(typeof id==='number')button.setPointerCapture(id)
      pulse()
    }
    function finish(ok=false) {
      if(owner===null)return
      clearOwner()
      rimUntil=ok?anim.t+timings.down:0
      anim=retarget(anim,false,performance.now(),ok)
      if(ok)toggle()
      pulse()
    }
    const inside=e=>{
      const r=button.getBoundingClientRect()
      return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
    }
    button.onpointerdown=e=>{
      if(e.isPrimary&&e.button===0){e.preventDefault();press(e.pointerId)}
    }
    button.onpointermove=e=>{if(owner===e.pointerId&&!inside(e))finish()}
    button.onpointerup=e=>{if(owner===e.pointerId)finish(inside(e))}
    button.onpointercancel=button.onlostpointercapture=e=>{if(owner===e.pointerId)finish()}
    button.onkeydown=e=>{
      if(!['Enter',' '].includes(e.key))return
      e.preventDefault()
      if(!e.repeat)press(e.key)
    }
    button.onkeyup=e=>{if(owner===e.key){e.preventDefault();finish(true)}}
    button.onblur=()=>{if(typeof owner==='string')finish()}
    button.onclick=e=>{
      if(e.detail||e.pointerType||owner!==null)return
      press('accessible');finish(true)
    }
    button.oncontextmenu=e=>e.preventDefault()
    return {
      busy:()=>owner!==null,
      cancel:()=>finish(),
      reset,
      place(o,[x,y,w,h]){
        const key=[o.W,o.H,x,y,w,h].join('/')
        if(key===layout)return
        layout=key
        Object.assign(button.style,{left:x/o.W*100+'%',top:y/o.H*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
      },
      depth(low){
        const now=performance.now(),p=low?Number(owner!==null||now<rimUntil):value(anim,now)
        button.dataset.depth=p
        return p
      }
    }
  }
})(globalThis)

})();
(function(){
'use strict'
// Single-gesture review clips. These poses never consume gameplay events or saves.
;(function(root){
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,p)=>a+(b-a)*p
 const family=id=>['rush','delay'].includes(id)?'rush':['returns','reject'].includes(id)?'returns':'weigh'
 const tutorial=id=>['weigh','rush','returns'].includes(id)
 const rejected=id=>['busy','need','reject'].includes(id)
 function timing(id){
  const start=800,land=id==='delay'?3700:1620
  const release=land+800+(id==='lock'?900:0)
  const duration=(['weigh','lock'].includes(id)?release+280:land)+1180
  return {start,land,release,duration}
 }
 const hit=([x,y,w,h],X,Y)=>X>=x&&X<x+w&&Y>=y&&Y<y+h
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
 function bed(g,im,x,y,w){
  center(g,im.contact,x,y,w*1.09,w*.118)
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


 const at=(o,p)=>fxHit(o.scale,p)?'scale':o.bin&&fxHit(o.bin,p)?'bin':o.layout.targets.findIndex(a=>fxHit(a,p))
 const fxHit=(rect,p)=>hit(rect,p.x,p.y)
 function dock(o,id,route){
  if(route==='scale')return root.WeighFX.anchor(o.scale)
  if(route==='bin')return root.ReturnFX.anchor(o.bin)
  const row=route===0?o.rack.rows-1:0
  const [x,y,w,h]=o.layout.cells[route][row],width=o.layout.boxW
  return {x:x+w/2,y:y+h-width*.4455-1,w:width,h:width*.891}
 }
 const path=(a,b,u,arc=0)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-sin(PI*u)*arc,w:mix(a.w,b.w,u),h:mix(a.h,b.h,u)})
 function move(o,box,goal,ms,low){
  const u=ease((ms-45)/751),v=ease(ms/110),end=ease((ms-612)/188)
  const w=mix(box.w*(1+(low?0:.07*v)),goal.w,end),h=mix(box.h*(1+(low?0:.07*v)),goal.h,end)
  const pos=path(box,goal,u,low?0:18*o.s)
  return {...pos,w,h,angle:low?0:-.067*sin(PI*u)}
 }
 function notice(g,o,word,color='#245d72'){
  const [x,y,w,h]=o.scale,s=o.s,cx=o.W*.739,cy=y+h*.48
  const width=146*s,height=34*s
  shape(g,cx-width*.5,cy-height*.5+2,width,height,11*s,'#9c522b99')
  shape(g,cx-width*.5,cy-height*.5,width,height,11*s,color,'#fff4d0',1.7*s)
  type(g,word,cx,cy,15.5*s,'#fffced',width-10*s)
 }
 function lock(g,im,o,zone,unseal){
  const [x,y,w,h]=o.layout.cells[zone].at(-1)
  const d=min(28*o.s,h-4)
  if(unseal>=0)return
  const cells=o.layout.cells[zone],hd=cells[0][1]+cells[0][3]-y
  shape(g,x-1,y-1,w+2,hd+2,6,null,'#235575',3.2)
  shape(g,x-1,y-1,w+2,hd+2,6,null,'#bceeff',1.65)
  shape(g,x+w/2-d/2,y+3,d,d,d/2,'#bef0ff','#377594',1.3)
  center(g,im.weighLock,x+w/2,y+3+d/2,d*.9,d*.9)
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {SlotFX,MeterFX,BeltFX,TicketFX,StationGuide,WeighFX,ReturnFX,UrgentFX}=root
  const {W,H,layout:L,s}=o,l=o.lanes[0],kind=family(id),plate=im[kind+o.id]
  const {start,land,release}=timing(id),onTime=live.delivered!=null,age=t-(live.delivered??land),after=age>=0
  const running=id==='delay',failed=rejected(id),guide=tutorial(id)&&!after
  const returned=id==='returns',heavy=kind==='weigh',rush=kind==='rush'
  const weighing=id==='weigh'||id==='lock',waiting=id==='lock'&&age>=800&&t<release
  const drop=live.destination??(id==='need'?1:heavy?'scale':rush?1:'bin')
  const target=dock(o,id,drop),dst=dock(o,id,1)
  const reached=weighing?t-release:age,placed=weighing&&reached>=0||id==='rush'&&after||returned&&after||onTime
  const stopped=running&&t>=1150&&t<2050
  const passed=running?max(t-start,0)-min(900,max(t-1150,0)):max(0,age)
  const total=4.552,left=running?max(0,2-passed/1000):3.503
  const expired=running&&after&&!onTime
  const pic=k=>im[(kind==='returns'?'fresh':'promo')+k]
  const elapsed=l.seconds*(2/7+(1010-1080*l.positions[1])/940)
  const scoreBase=running?130:failed?30:0,oldChain=running||failed?3:0
  const points=onTime?15:expired?-50:placed?rush?19:10:0
  const score=scoreBase+points,broken=expired||id==='reject'&&after&&drop==='bin'
  const combo=broken?0:oldChain+Number(placed)
  const travel=passed/1000*W*940/1080/l.seconds
  const spacing=W*940/1080/7,cx=running?W*(1010-940*(total-2)/l.seconds)/1080:l.positions[1]*W
  const box={x:cx-(failed||live.interactive&&running?travel:0),y:l.cy,w:l.boxW,h:l.boxW*.891}
  const focus=heavy?o.scale:rush?L.targets[1]:o.bin
  const showLock=id==='lock'||id==='busy',lockCol=id==='busy'?2:1
  const result={box,score,combo,points,overflow:+expired,guide,stopped,left,total,waiting,placed,after,focus,
   expired,travel,drop,held:null,clock:null,zone:heavy?weighing&&age>=800?1:null:rush?1:null,
   phase:after?expired?'expired':failed?'refused':waiting?'locked':weighing?age<800?'weighing':reached<280?'flying':'placed':returned?'received':'placed':'ready'}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  plate(false);im.mark('meter')
  const hud=MeterFX.draw(g,im,{...o.hud,seconds:o.hud.seconds-elapsed-(running?max(0,t-start)/1000:passed/1000),
   score,packed:0,combo,overflow:+expired,leakAge:expired?age:-1,reduced:low,playback})
  result.pause=hud.pause
im.mark("motion");  BeltFX.draw(g,im,{o,reduced:low,travel,stopped:guide||stopped,leakAge:expired?age:-1})
  const motion=move(o,box,target,min(820,t-start),low)
  let held=live.drag
  if(!live.interactive&&!after&&t>=start){
   held=running?move(o,box,{...dst,x:W*.48,y:o.sy+(o.shelfEnd-o.sy)*.56,w:box.w,h:box.h},(t-start)*.57,low):motion
  }
  if(after&&failed&&age<(low?125:190))held=low?{...box,alpha:age/125}:path(target,box,ease(age/190),15*s)
  if(expired)held=null
  if(held&&!after)result.phase='drag'
  result.held=held||null
  const hovered=held&&!after?(held.target??at(o,held)):-1
  const hero=p=>{
   if(heavy)WeighFX.parcel(g,im,{...p,reduced:low})
   else if(returned)ReturnFX.parcel(g,im,{...p,reduced:low})
   else if(rush)result.clock=UrgentFX.draw(g,im,{o,...p,pic:pic(1),left,total,expired:expired?age:-1,stopped,reduced:low,dragging:!!held})
   else {g.save();g.translate(p.x,p.y);g.rotate(p.angle||0);center(g,pic(1),0,0,p.w,p.h);g.restore()}
  }
im.mark("arrivals");  for(const i of [0,2]){
   const x=cx+(i-1)*spacing-travel
   bed(g,im,x,l.foot,box.w);center(g,pic(l.order[i]),x,l.cy,box.w,box.h)
  }
im.mark("parcel");  if(!held&&(!after||failed)){
   bed(g,im,box.x,l.foot,box.w);hero(box)
  }
im.mark("stock");  const placedBox=(zone,row,ms=-1)=>{
   const [x,y,w,h]=L.cells[zone][row],cx=x+w*.5,base=y+h-1
   const fall=low||ms<0?0:ms<70?ease(ms/70):ms<150?1-1.4*ease((ms-70)/80):-.4*(1-ease((ms-150)/130))
   const width=L.boxW*(1+.08*fall),height=min(h,L.boxW*.891*(1-.1*fall))
   bed(g,im,cx,base,width)
   center(g,pic(zone),cx,base-height*.5,width,height)
   landing(g,cx,base,width,height,ms,id==='rush'&&zone===1,low)
  }
  for(let i=0;i<o.rack.rows-1;i++)placedBox(0,i)
  // A second item is already occupying the pan in the busy comparison.
  if(showLock){
   const [x,y,w,h]=L.cells[lockCol][0]
   const d=L.boxW
   bed(g,im,x+w/2,y+h-1,d)
   center(g,pic(lockCol),x+w/2,y+h-1-d*.445,d,d*.89)
   shape(g,x+w/2-d/2,y+h-d*.89-1,d,d*.89,6,null,'#86d4fa',2)
im.mark("lock");   lock(g,im,o,lockCol,id==='busy'?-1:reached)
  }
  const error=after&&failed
  const panMs=id==='busy'?800:!weighing||!after?-1:min(age,800)+max(0,reached)
  const scaleError=error&&drop==='scale'?(id==='busy'?'磅秤使用中':'只称超重件'):''
im.mark("scale");  WeighFX.draw(g,im,{rect:o.scale,ms:panMs,locked:waiting||id==='busy',
    label:o.rack.labels[lockCol],pic:panMs>=800?pic(lockCol):null,reduced:low,hover:!guide&&hovered==='scale',error:scaleError})
im.mark("bin");  if(o.bin)ReturnFX.draw(g,im,{rect:o.bin,ms:age,count:+(returned&&after),reduced:low,
   hover:!guide&&hovered==='bin',error:error&&drop==='bin'?'wrong':''})
im.mark("notice");  if(!o.bin){
   if(id==='delay')notice(g,o,onTime?'急件已送达':expired?'超时  −50  ·  溢出 1':stopped?'停带中，读秒冻结':t<start?'拖起后继续读秒':'急件计时中',expired?'#a52924':'#245970')
   else if(error&&id==='need')notice(g,o,'先放左下磅秤','#a52924')
   else if(id==='busy'&&!after)notice(g,o,'秤上已有包裹')
   else if(weighing&&after&&!waiting&&age<800)notice(g,o,'称重  '+(Math.ceil((800-age)/100)/10).toFixed(1)+' 秒')
   else if(placed)notice(g,o,rush?'急件已送达':'已称重，转入食品','#206553')
   else {
    const d=min(o.deskH-5,66*s)
    center(g,im.buddy,W*.764,o.tray-5*s-d*.5,d*im.buddy.width/im.buddy.height,d)
   }
  }
im.mark("guide");  if(guide)StationGuide.draw(g,im,{o,kind,box,focus,t:live.guideTime??t,held,low,retry:live.retry,badge:result.clock?.badge})
  if(guide&&rush)SlotFX.rim(g,L.cells[1][0])
  if(guide&&!rush)SlotFX.rim(g,focus)
  if(!guide&&typeof hovered==='number'&&hovered>=0)SlotFX.rim(g,L.cells[hovered][hovered===0?o.rack.rows-1:0],low?1:.6+.4*ease((held.entered??80)/80))
im.mark("held");  if(held){
   g.save();g.globalAlpha*=held.alpha??1
   center(g,im.hover,held.x,held.y+held.h*.46,held.w*1.17,held.h*.31)
   hero(held);g.restore()
   SlotFX.foreground(g,plate,o,held.y,held.h*.59)
   const [,lip,,height]=L.heads[0]
   if(guide&&held.y+held.h*.59>lip&&held.y-held.h*.59<lip+height){
    g.save();g.beginPath()
    for(const [x,y,w,h]of L.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
    g.clip();g.fillStyle='#30273f66'
    for(const [i,r]of L.heads.entries())if(!rush||i!==1)g.fillRect(...r)
    g.restore()
   }
  }
im.mark("parcel");  if(expired)hero(live.origin||{...box,x:W*.48,y:o.sy+(o.shelfEnd-o.sy)*.56})
im.mark("placed");  if(placed&&!returned){
   const row=id==='lock'?1:0,[x,y,w,h]=L.cells[1][row],arrival=weighing&&!low?280:0
   if(reached<arrival){
    const u=ease(reached/arrival)
    const p=path(WeighFX.anchor(o.scale),{...dst,y:y+h-dst.h*.5-1},u,21*s)
    g.save();g.translate(p.x,p.y);g.rotate(.07*sin(PI*u));center(g,pic(1),0,0,p.w,p.h);g.restore()
   }else placedBox(1,row,reached-arrival)
   const next=L.cells[1][row+1]
im.mark("receipt");   TicketFX.draw(g,im,{ms:reached,x:next[0],y:next[1],w:next[2],h:next[3],points,reduced:low})
  }
im.mark("receipt");  if(returned&&after&&age<690){
   // Keep the credit physically attached to the receiving bin, away from the shelf.
   const [x,y,w]=o.bin,u=low?1:ease(age/130)
   g.save();g.globalAlpha*=1-ease((age-480)/210)
   const cx=x+w*.63,cy=y-(low?9:6+5*u)*s
   shape(g,cx-24*s,cy-11*s,48*s,22*s,9*s,'#18614f','#fff7cd',1.8*s)
   g.beginPath();g.moveTo(cx-5*s,cy+9*s);g.lineTo(cx,cy+15*s);g.lineTo(cx+5*s,cy+9*s)
   g.fillStyle='#18614f';g.fill()
   type(g,'+10',cx,cy,16*s,'#fffde4',42*s);g.restore()
  }
  g.restore()
  return result
 }
 const api={render,family,timing,hit,at,tutorial,rejected,dock}
 root.StationFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
DispatchEngines.stations=globalThis.StationFX
})({},DispatchGallery.data.stations)
;(function(globalThis,DATA,module){
globalThis.CueSheet=DATA.cues;
(function(){
'use strict'
// Shared by both animated previews. All hit tests still use the fingertip.
;(function(root){
 const {min,max}=Math
 function lift(o,touchY,free,half,topSlot,settle=1){
  const [,head]=o.layout.heads[0], [,top,,h]=o.layout.cells[0].at(-1)
  const ceiling=head-half-1, floor=top+half+1
  // Pass behind the lip while crossing it. At rest on the header the parcel
  // is above the name. For a final slot, centre the face inside its outline.
  const travel=topSlot?h*.5:h*.6
  const t=min(1,max(0,(touchY-top)/travel)),u=t*t*(3-2*t)
  // A finger parked on the seam must never leave the face hidden. Follow
  // continuously during travel, then settle to the nearer side on release of motion.
  const k=u+(Number(t>=.5)-u)*settle
  const above=min(free,ceiling),below=max(free,topSlot?top+h*.5:floor)
  const y=above+(below-above)*k
  return max(o.work+half,min(o.shelfEnd-half,y))
 }
 function foreground(g,plate,o,cy,half){
  const [,top,,h]=o.layout.heads[0]
  if(cy+half<=top||cy-half>=top+h)return
  g.save();g.beginPath()
  for(const [x,y,w,h] of o.layout.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
  g.clip();plate(true);g.restore()
 }
 // Warm recessed thread and matching contrast edge. Both follow one path,
 // with no off-cell glow and no red/green cue before the actual result.
 function rim(g,cell,alpha=1){
  const [x,y,w,h]=cell
  const d=min(2.6,h*.057),pad=d*.92,step=min(7.2,h*.126)
  g.save();g.globalAlpha*=alpha
  g.lineCap='round';g.lineJoin='round'
  g.beginPath();g.roundRect(x+pad,y+pad,w-pad*2,h-pad*2,min(8,h*.145))
  g.lineWidth=d+1.65;g.strokeStyle='#874315';g.stroke()
  g.lineWidth=d;g.setLineDash([step,step*.83]);g.strokeStyle='#fff5a0';g.stroke()
  g.restore()
 }
 const api={files:{},rim,lift,foreground}
 root.SlotFX=api
 if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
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

})();
(function(){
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

  const title=daily?'第 '+wave+' 波':relax?'解压 · '+tier:'第 '+level+' 关'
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


})();
(function(){
// FX-10 to FX-12. Draw in phone logical pixels. Nothing in this file changes a score.
;(function (root) {
  'use strict'
  const files = { ticketImprint:'../../../B03/v0.0.1/actor/stamp_imprint.png' }
  const ink='#35251F', green='#12624F', loss='#A52924'
  const clamp=n=>Math.min(1,Math.max(0,n))
  const out=t=>1-(1-clamp(t))**3
  const smooth=t=>clamp(t)**2*(3-2*clamp(t))
  function grad(g,y,h,...colors) {
    const f=g.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
    return f
  }
  function rect(g,x,y,w,h,r,c) {
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(w/2,h/2,r));g.fill()
  }
  function dot(g,x,y,r,c) {
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  // Keep numeric strings intact. Constrain their width only on the narrowest shelf.
  function type(g,t,x,y,size,max,c=ink,rim=0) {
    g.save()
    g.font='800 '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
    g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round'
    const m=g.measureText(t),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
    g.translate(x,y);g.scale(Math.min(1,max/Math.max(m.width,1)),1)
    if(rim) {
      g.strokeStyle='#63340d72';g.lineWidth=rim+.75;g.strokeText(t,0,base+1)
      g.strokeStyle='#fffcf4';g.lineWidth=rim;g.strokeText(t,0,base)
    }
    g.strokeStyle=c;g.fillStyle=c;g.lineWidth=size*.028
    g.strokeText(t,0,base);g.fillText(t,0,base)
    g.restore()
  }
  function clip(g,x,y,w,h) {
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+w/2,y+h/2)
  }
  function crown(g,x,y) {
    g.save();g.translate(x,y);g.rotate(.175)
    g.lineJoin='round';g.lineWidth=1.4;g.strokeStyle='#784221'
    g.beginPath();g.moveTo(-7,5);g.lineTo(-10,-5);g.lineTo(-4,-2)
    g.lineTo(0,-8);g.lineTo(4,-2);g.lineTo(10,-5);g.lineTo(7,5);g.closePath()
    g.fillStyle=grad(g,-7,14,'#fff1a5','#ffcc36','#e5871f')
    g.stroke();g.fill()
    for(const j of [-1,0,1])dot(g,10*j,j?-5:-8,1.54,'#fbd351')
    rect(g,-7.7,3,15.4,3.1,1.5,'#794325')
    rect(g,-7.2,3.2,14.4,2,1,'#ffe581')
    dot(g,0,.25,2.1,'#f47758');dot(g,-.6,-.35,.76,'#fffadd')
    g.restore()
  }
  // A rolled lip and half-round nicks on both edges of the perforation.
  function paper(g,w,h,t,offset) {
    const x=-w/2+offset,y=-h/2+offset,r=5-offset,R=2.65+offset*.3
    g.beginPath();g.moveTo(x+r,y);g.lineTo(-x-r,y);g.quadraticCurveTo(-x,y,-x,y+r)
    g.lineTo(-x,t-R);g.arc(-x,t,R,-Math.PI/2,-Math.PI*1.5,true)
    g.lineTo(-x,-y-r);g.quadraticCurveTo(-x,-y,-x-r,-y)
    g.lineTo(x+r,-y);g.quadraticCurveTo(x,-y,x,-y-r)
    g.lineTo(x,t+R);g.arc(x,t,R,Math.PI/2,-Math.PI/2,true)
    g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()
  }
  // The unprinted row signals how many marks will arrive on contact.
  function stamps(g,im,x,y,count,hit,header) {
    const d=count===1 ? 17 : count===2 ? 12 : 9
    const width=count===1 ? 21 : count===2 ? 27 : 29
    const height=Math.min(header-4,count<=3&&count>1?16:20)
    rect(g,x-width/2,y-height/2,width,height,height*.4,grad(g,y-height/2,height,'#653e26','#996137'))
    rect(g,x-width/2+.7,y-height/2+1.3,width-1.4,height-2,height*.4,grad(g,y-height/2,height,'#1c554a','#247161'))
    g.save()
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    for(let i=0;i<count;i++) {
      const n=count<=2?count:i<3?3:count-3
      const cx=x+(i%3-(n-1)/2)*d,cy=y+(count<=3?0:i<3?-4.1:4.1)
      if(!hit) {
        dot(g,cx,cy,count===1 ? 3.5:1.8,'#163f35')
        dot(g,cx,cy,count===1 ? 2.4:1,'#f7d56b')
        continue
      }
      g.save();g.translate(cx,cy+.4);g.rotate(i%2 ? .1 : -.1)
      g.drawImage(im,-d/2,-d*.44,d,d*.88)
      g.restore()
    }
    g.restore()
  }
  function pack(g,im,data,a) {
    const {ms,w,h,points,vip,urgent,chain,multiplier,reduced,grouped}=data
    const strong=chain>=4||vip
    const common=grouped&&urgent, separate=urgent&&!grouped
    const W=Math.min(w-8,114),H=Math.min(h-(urgent?5.5:8),separate?59:common?48:44)
    const header=H-(separate?33:common?22:17.5),mid=-H/2+header
    const rise=reduced?0:(.5-a.rise)*Math.min(29,h-H-5)
    const lift=reduced?1:.94+.06*a.enter
    g.translate(0,rise-.7);g.scale(lift,lift)
    g.save();g.translate(0,2);paper(g,W,H,mid,0);g.fillStyle='#68381983';g.fill();g.restore()
    paper(g,W,H,mid,0)
    g.fillStyle=strong?grad(g,-H/2,H,'#fff4a6','#ffcf32','#d39627'):'#c48248';g.fill()
    g.save()
    paper(g,W,H,mid,strong?2:1);g.clip()
    rect(g,-W/2,-H/2,W,H,0,grad(g,-H/2,header,'#fffcf4','#fff3dd','#ffdfa6'))
    rect(g,-W/2,mid,W,H/2-mid,0,strong?grad(g,mid,17,'#ffe99d','#f7d56b'):'#fef4da')
    if(separate)rect(g,-W/2,mid+16,W,17,0,loss)
    g.strokeStyle='#be7e40';g.lineWidth=1;g.setLineDash([2,3])
    g.beginPath();g.moveTo(-W/2+4,mid);g.lineTo(W/2-4,mid);g.stroke();g.restore()
    const dy=(mid-H/2)/2
    const p=Math.max(1,Math.min(5,chain||1))
    const imprint=im.ticketImprint
    const stub=imprint&&W>=82 ? (p===1 ? 27 : p===2 ? 33 : 35) : 4
    const room=W-stub-(vip?12:4)
    // Stamps appear on the contact frame, not on a speculative placement.
    if(stub!==4)stamps(g,imprint,(-W+stub+3)/2,dy,p,ms>=(reduced?32:300),header)
    const zoom=1+.12*a.press
    type(g,points,(-W+2*stub+room)/2,dy,Math.min(header-3,21)*zoom,room-3,green)
    const baseline=mid+(urgent?7.9:8.35)
    // A grouped score includes different multipliers. Never label the sum
    // with the last parcel's factor. Only show a shared danger bonus.
    if(common){
      const half=W*.5,tag=Math.min(54,W*.53)
      const center=half-tag*.5-3
      rect(g,half-tag-3,mid+2,tag,17.5,5,'#79261e')
      rect(g,half-tag-3,mid+2,tag,16,5,grad(g,mid+2,16,'#bb442a','#a52924'))
      type(g,chain+' 连包',-tag*.5+1,mid+10.5,14,W-tag-7)
      type(g,'危急×2',center,mid+10.1,12,tag-4,'#fff')
    }else if(grouped){
      type(g,chain+' 连包',0,baseline,14,W-10)
    }else if(chain>=2) {
      const show=Number.isFinite(multiplier)&&multiplier>1
      type(g,chain+' 连包',show?-W*.175:0,baseline,14,show?W*.53:W-10)
      if(show){
        rect(g,W*.098,mid+2.6,1,11,0,'#c48449')
        type(g,'×'+multiplier,W*.282,baseline,12,W*.318)
      }
    } else type(g,'已发货',0,baseline,12.4,W-8)
    if(separate)type(g,'打包 ×2',0,mid+23.45,12,W-8,'#fff')
    if(vip){
      g.save();g.translate(W*.5-5.2,-H*.5+5.6);g.scale(.73,.73)
      crown(g,0,0);g.restore()
    }
  }
  function motion(ms,packed,reduced) {
    const end=packed?620:490,delay=packed&&!reduced?112:0
    if(ms<delay||ms>=end)return null
    const enter=out((ms-delay)/(reduced?110:93))
    return {
      alpha:enter*(1-smooth((ms-end+104)/104)),enter,
      rise:reduced ? .5:out((ms-delay)/(end-delay+65)),
      press:reduced?0:ms<300?smooth((ms-265)/35):1-smooth((ms-300)/92)
    }
  }
  function draw(g,images,{ms,x,y,w,h,points,packed=false,chain=1,multiplier,vip=false,urgent=false,grouped=false,reduced=false}) {
    const a=motion(ms,packed,reduced)
    if(!a||a.alpha<=0||!Number.isFinite(points)||points===0||w<=0||h<=0)return false
    clip(g,x,y,w,h);g.globalAlpha*=a.alpha
    const digits=(points>0?'+':'−')+Math.abs(points)
    if(packed&&points>0&&w>=78&&h>=(urgent?58:51)) {
      pack(g,images||{},{ms,x,y,w,h,points:digits,chain,multiplier,vip,urgent,grouped,reduced},a)
    } else {
      const size=Math.min(20,h*.425)
      const dy=(.5-a.rise)*Math.min(32,h-size*.85-2)
      type(g,digits,0,dy,size,w-5,points>0?green:loss,3.3)
    }
    g.restore()
    return true
  }
  function isMilestone(combo) {
    return [10,20,30,50,75,100].includes(combo)||(combo>100&&combo%50===0)
  }
  // Overlay the existing combo readout only during an event. On a break the caller
  // supplies the old number here and keeps the underlying HUD at its new value.
  function milestone(g,images,{ms,x,y,w,h,combo,reduced=false,broken=false}) {
    if(ms<0||ms>=(broken?145:280)||!(broken||isMilestone(combo))||combo<=0)return false
    clip(g,x,y,w,h)
    const t=broken?smooth(ms/145):0
    const pulse=reduced||broken?0:ms<82?out(ms/82):1-smooth((ms-82)/198)
    const d=Math.min(30,h-1),r=d/(2*1.2),cx=-w*.5+d*.5+.5
    g.globalAlpha*=1-t
    if(!reduced&&broken)g.scale(1-.2*t,1-.2*t)
    rect(g,cx,-r+1.5,w*.5-cx-1,2*r-3,r,grad(g,-r,2*r,'#ffefa6','#f7d56b','#e3a43b'))
    type(g,'连击',d*.25+4,0,Math.min(14,r*1.18),w-d-8)
    g.translate(cx,0);g.scale(1+.2*pulse,1+.2*pulse)
    dot(g,0,0,r,'#a96323');dot(g,0,-.5,r-.7,grad(g,-r,2*r,'#fffaca','#ffdc6b','#fbbc42'))
    type(g,String(combo),0,-.5,Math.min(16,1.36*r),2*r-3)
    g.restore()
    return true
  }
  const api={draw,files,isMilestone,milestone,motion}
  root.TicketFX=api
  if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)


})();
(function(){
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

})();
(function(){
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
    const p=sample(opt)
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
    const lift=29*p.tense+7*p.joy-12*p.dip
    g.translate(0,808);g.scale(1,1+lift/282)
    g.drawImage(a.shirt,312,-282,680,282)
    g.restore()
    g.save()
    g.translate(552-30*p.tense,604+34*p.tense+15*p.dip-23*p.joy)
    g.scale(1.09,.95)
    g.rotate(-.14+.19*p.tense-.035*p.joy+.03*p.dip)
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
    const dx=12*p.gaze,dy=-10-3*p.joy-5*p.tense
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

})();
(function(){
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


})();
(function(){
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

})();
(function(){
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

})();
(function(){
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

})();
(function(){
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

})();
(function(){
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

})();
(function(){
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

})();
(function(){
'use strict'
// One activated sandglass for the static dock, pressure recording and prop demo.
// The face uses the clay tile of the resting control. Seconds and stock stay live.
;(function(root){
 const {min,max,ceil}=Math
 const skin=tile=>tile('sky',104,70,18)
 function panel(g,x,y,w,h,r,colors){
  const fill=g.createLinearGradient(x,y,x+.24*w,y+h)
  colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color))
  g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function label(g,word,x,y,size,width){
  g.font='800 '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
  g.fillStyle='#35251f';g.textAlign='center';g.textBaseline='alphabetic'
  const m=g.measureText(word)
  g.fillText(word,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,width)
 }
 function draw(g,{icon,clay},rect,s,{seconds=0,amount,pressed=0,low=false,snap=0}){
  const [x,y,w,h]=rect,cx=x+w/2,active=seconds>0,r=min(18*s,h*.27)
  const push=low?0:pressed*min(1.8*s,h*.035),top=y+push
  g.save()
  // Keep the blue face and raised edge. Only the narrow clasp changes colour.
  if(active){
   panel(g,x-2*s,y-2*s,w+4*s,h+4.5*s,r+2*s,['#25856a','#135a4a'])
   panel(g,x-1.3*s,y-1.4*s,w+2.3*s,h+2.3*s,r+1.2*s,['#bef9d5','#79cdb3','#288263'])
  }
  if(pressed)panel(g,x,y,w,h,r,['#407886','#6ba8bf'])
  g.drawImage(clay,x,top,w,h-push)
  if(pressed){
   g.save();g.globalAlpha=pressed*.13
   panel(g,x,top,w,h-push,r,['#3b3b27','#553621'])
   g.restore()
   if(low){g.beginPath();g.roundRect(x+1,y+1,w-2,h-2,r);g.strokeStyle='#5d5444';g.lineWidth=2;g.stroke()}
  }
  const size=min(49*s,h*.555),cy=top+h*.328,ratio=icon.width/icon.height
  const pulse=low?0:snap
  g.save()
  g.translate(cx-(active?11:1)*s,cy+2*s*pulse)
  g.rotate(pulse*.15);g.scale(1+.045*pulse,1-.12*pulse)
  g.shadowColor='#64260660';g.shadowBlur=2.6*s*g.getTransform().a;g.shadowOffsetY=1.7*s*g.getTransform().a
  g.drawImage(icon,-size*ratio/2,-size/2,size*ratio,size)
  g.restore()
  if(active){
   const d=min(16*s,h*.24),u=cx+min(7*s,size*.43-10*s)
   for(const dx of [0,6*s])panel(g,u+dx,cy-d*.48,3.8*s,d,1.9*s,['#17735c','#10493d'])
  }
  const name=active?'停带 '+ceil(seconds)+'s':amount?'喘息':'喘息用尽'
  label(g,name,cx,top+h*.757,active?min(15.5*s,h*.275):min(18*s,h*.287),w-6*s)
  const d=min(24*s,h*.38),bw=d+(active?12:1)*s,bx=x+w-bw,by=top-.13*d
  panel(g,bx,by,bw,d+1.1*s,d/2,['#d8ad73','#ad7543'])
  panel(g,bx,by,bw,d-1.1*s,d/2,['#fffef8','#fff3dd','#f2d1a6'])
  label(g,String(amount)+(active?'次':''),bx+bw/2,by+d*.456,active?12.5*s:max(12*s,d*.664),bw-3*s)
  g.restore()
 }
 const api={skin,draw}
 root.BreathFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
'use strict'
// Recorded rewards come from cues.cjs. This file schedules the visual examples only.
;(function(root){
 const rows={
  vip:['base',7,2920,'万能件','皇冠到货，任意空位','把礼箱拖往西区或北区。投向锁住的南区会回带，东区只差一格就能发货。'],
  gold:['base',7,2920,'满列赏金','上架与赏金合签','把礼箱拖到东区，留意金边发货签。上架分和打包赏金已经计入同一笔。'],
  breath:['rush',33,11900,'喘息','停带和加倍各走一条','轻点左下喘息。急件读秒暂停，扫码与称重继续。6 秒后加倍结束，再过 4 秒恢复走带。'],
  clear:['base',7,2930,'清仓','锁住也能发货','点清仓，再选西区锁列或其他非空列。点空列或再点清仓可取消，不消耗次数。'],
  helper:['fresh',42,4100,'帮手','一次出勤，五件送达','点右下帮手。前三件连续送往两个货架和异常箱，留意手中件与剩余件数。'],
  clerk:['base',7,2560,'店员','普通件交给店员','观察店员跳过特殊件，把普通件送到西区。分数增加，连击保持不变。'],
  urge:['base',7,11500,'催件','只催西区这一列','比较西区和南区的蓝色锁扣。西区自动加固更快，锁住时也能点列主动加固。'],
  stall:['high',10,4800,'抛锚','进件口的小车停了','看扳手标识、停带时长和道具余量。挑战表继续走，3 秒后小车复驶。'],
  group:['high',8,2360,'团购','有效列立即发货','东区已有三件，事件生效时直接发货。查看单笔得分和章面，未使用清仓。'],
  skip:['high',8,2360,'无效团购','锁列保留原件','同一事件遇到锁列，观察货架、得分和打包数。点时间轴对照有效片段。'],
  rescue:['base',7,9500,'挑战救场','先确认，再清带','爆仓后可选模拟复活或放弃。完成前保留积压，成功后清带、溢出归零，保留货架。'],
  daily:['daily',900,9500,'每日救场','每日无尽保留波次','同样的救场动作，换成每日计时和波次。只演示结果，不会播放广告或消耗额度。']
 }
 const family=id=>rows[id][0],vip=id=>id==='vip'||id==='gold'
 const rescue=id=>id==='rescue'||id==='daily'
 const targets=[1150,1183,1216,2060,2960]
 const timing=id=>({start:800,land:vip(id)||id==='clear'?1620:800,duration:rows[id][2]})
 function marks(id){
  if(vip(id))return [[180,'冠尖'],[1300,'拖起'],[1620,'入列'],[1920,id==='gold'?'落章':'加分']]
  if(rescue(id))return [[390,'推荐'],[1180,'确认'],[2120,'等待'],[2560,'清带'],[8580,'恢复']]
  return {
   breath:[[800,'扣合'],[1520,'扫码'],[1710,'称完'],[6800,'停倍'],[10950,'恢复']],
   clear:[[390,'推荐'],[920,'选列'],[1620,'发货'],[1920,'落章']],
   helper:[[905,'起飞'],[1300,'并发'],[2180,'夹取'],[2970,'末件'],[3580,'退场']],
   clerk:[[500,'工牌'],[825,'接件'],[1010,'转入'],[1270,'上架']],
   urge:[[850,'催件'],[1800,'对照'],[2440,'解锁'],[4100,'普通列'],[10950,'结束']],
   stall:[[500,'来件'],[910,'抛锚'],[3550,'停带'],[4000,'复驶']],
   group:[[480,'货架'],[800,'发货'],[1100,'盖章'],[1860,'清空']],
   skip:[[480,'货架'],[800,'触发'],[1100,'锁列'],[1860,'保留']]
  }[id]
 }
 const hit=([x,y,w,h],X,Y)=>X>=x&&X<x+w&&Y>=y&&Y<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(r=>hit(r,x,y))
 function state(o,id,t,data,live={}){
  const {land,duration}=timing(id),level=rows[id][1],lv=data.levels[level],age=t-land,ms=t-800
  const V=vip(id),R=rescue(id),daily=id==='daily',C=id==='clear',H=id==='helper',B=id==='breath'
  const z=live.zone??(id==='gold'||id==='group'||id==='skip'?0:1)
  const hits=H?targets.filter(ts=>ts<=t).length:0
  const valid=V?data.vip[z].accepted:C?data.clear[z].ok:true
  const event=V?data.vip[z]:C?data.clear[z]:id==='group'?data.group[0]:id==='skip'?data.group[1]:null
  const packed=!!(event?.packs&&age>=0&&!live.cancel),taken=V&&valid&&age>=0
  const selecting=C&&ms>=0&&age<0&&!live.cancel
  const revived=R&&t>=2400&&!live.cancel,failed=R&&t>=800&&!revived
  const stop=B&&ms>=0?Math.max(0,data.breath.stall-ms/1000):
   id==='stall'&&ms>=0?Math.max(0,3-ms/1000):revived?Math.max(0,data.revive-(t-2400)/1000):0
  const flow=B&&ms>=0?Math.max(0,data.breath.flow-ms/1000):0
  const scale=B&&ms>=800,clearAge=revived?t-2400:-1
  const score=V?1500:daily?2670:H?400:B?630:820
  const result=event&&age>=0&&!live.cancel?event:H&&hits?data.crew[hits-1]:id==='clerk'&&ms>=0?data.clerk:scale?data.breath:null
  const bonus=result?.score??0
  const combo=result?.combo??(V?10:B||H?0:3)
  const overflow=R?revived?0:failed?3:2:0
  const counts=V?[3,1,1,0]:C?[2,2,0,1]:id==='group'?[3,0,1,2]:id==='skip'?[2,0,1,2]:
   H?[1,0,1,0,1]:id==='clerk'?[1,0,2,1]:B?[1,0,0,2]:id==='urge'?[1,2,2,1]:[2,1,0,2]
  const locks=V?[2]:C?[1]:id==='skip'?[0]:id==='urge'?[1,2]:[]
  const trigger=lv?.at||12
  const elapsed=R?Math.min(t,800)+Math.max(0,clearAge):t
  const seconds=daily?43.2+elapsed/1000:lv.duration-(['urge','stall','group','skip'].includes(id)?trigger:12)-(elapsed-800)/1000
  const beltElapsed=R?revived?Math.max(0,clearAge-6000):Math.min(800,t):B||id==='stall'?Math.min(800,t)+Math.max(0,ms-(B?10000:3000)):t
  const step=live.cancel?'cancel':R?revived?stop>0?'revived':'resume':t>=1800?'wait':t>=980?'ask':t>=800?'fail':'hint':
   V?taken?packed?'pack':'land':live.drag||!live.interactive&&t>=800?'drag':'ready':
   C?selecting?'select':packed?'pack':'ready':ms<0?'ready':id==='skip'?'skip':packed?'pack':H?hits===5?'leave':'fly':
   id==='urge'?ms<10000?'urge':'done':B||id==='stall'?stop?'stop':'resume':'land'
  return {id,level,V,R,C,H,B,t,age,ms,z,step,stop,flow,seconds,daily,hits,revived,failed,clearAge,packed,valid,
   selecting,taken,counts,locks,scale,score:score+bonus,bonus,combo,overflow,packedCount:2+Number(packed),
   travel:beltElapsed/1000*o.W*940/1080/(lv?.travel||7.35),duration}
 }
 const api={rows,family,vip,rescue,timing,marks,hit,target,targets,state,files:{}}
 root.ShiftStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
'use strict'
// Drawn in device logical pixels. All labels stay live at the selected width.
;(function(root){
 const {min,max,round,ceil,sin,PI}=Math
 function shape(g,x,y,w,h,r,fill,edge,line=1){
  g.beginPath();g.roundRect(x,y,w,h,r)
  if(fill){g.fillStyle=fill;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=line;g.stroke()}
 }
 function shade(g,y,h,...colors){
  const p=g.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>p.addColorStop(i/(colors.length-1),v))
  return p
 }
 function type(g,word,x,y,size,color,width){
  g.font='bold '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
  g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
  g.fillText(word,x,y,width)
 }
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function action(g,skin,rect,pressed,low,s,primary){
  const [x,y,w,h]=rect,dy=low?0:1.8*s*pressed
  g.save()
  g.translate(x+w/2,y+h/2+dy)
  g.scale(1-(low?0:.02*pressed),1-(low?0:.035*pressed))
  if(primary)g.drawImage(skin,-w*.5225,-h*.675,w*1.045,h*1.35)
  else {
   // Keep the pill ends circular in the short cancel action.
   const cap=skin.height*.6,end=h*.6
   const t=g.getTransform(),X=[0,cap,skin.width-cap,skin.width]
   const T=[-w/2,-w/2+end,w/2-end,w/2].map(v=>(round(v*t.a+t.e)-t.e)/t.a)
   for(let i=0;i<3;i++)g.drawImage(skin,X[i],0,X[i+1]-X[i],skin.height,T[i],-h/2,T[i+1]-T[i],h)
  }
  if(pressed&&low)shape(g,-w*.5+5*s,-h*.5+3*s,w-10*s,h-6*s,h/2,null,'#743619',2.8*s)
  g.restore()
  return dy
 }
 function dock(g,im,o,f,low,live){
  const {s}=o
  for(const {id,name,rect,amount} of o.dock){
   const [x,y,w,h]=rect,pressed=live.push?.[id]??(!live.interactive&&f.id===id&&f.ms>=0&&f.ms<180?(f.ms<70?1-(1-f.ms/70)**3:(1-(f.ms-70)/110)**3):0)
   const hint=f.ms<0&&(f.R&&id==='breath'||f.C&&id==='clear')
   if(hint&&!f.failed){
    const a=low?1:.8+.2*sin(f.t*.008)
    g.save();g.globalAlpha=a
    shape(g,x-2,y-2,w+4,h+4,18*s,null,'#ac5a19',4*s)
    shape(g,x-2,y-2,w+4,h+4,18*s,null,'#ffed82',2.3*s)
    g.restore()
   }
   if(!(pressed||id===f.id&&f.ms>=0&&!live.cancel))continue
   const spent=f.ms>=0&&id===f.id&&!f.selecting&&!live.cancel
   const n=amount-Number(spent),active=spent&&f.stop>0&&f.B||f.selecting||spent&&f.H&&f.hits<5
   if(id==='breath'){
    const snap=spent&&!low?sin(PI*min(1,f.ms/175)):0
    root.BreathFX.draw(g,{icon:im.propbreath,clay:im.breathClay},rect,s,{seconds:active?f.stop:0,amount:n,pressed,low,snap})
   }else{
    const caption=active?f.C?'取消清仓':'帮手余 '+(5-f.hits)+' 件':n?name:name+'用尽'
    const d=low?0:1.8*s*pressed,face=n?im[id+'Clay']:im.spentClay
    const radius=min(18*s,h*.27)
    if(active)shape(g,x-1,y-1,w+2,h+2,radius,null,'#167961',3*s)
    g.drawImage(face,x,y+d,w,h-d)
    if(pressed){
     g.save();g.globalAlpha=pressed
     shape(g,x+1,y+d+1,w-2,h-d-2,radius,'#44271b22',low?'#58402d':null,2*s)
     g.restore()
    }
    const pic=im['prop'+id],size=min(49*s,h*.555)
    g.save();if(!n)g.globalAlpha=.52
    center(g,pic,x+w/2-(active&&f.H?8:1)*s,y+h*.328+d,size*pic.width/pic.height,size);g.restore()
    type(g,caption,x+w/2,y+h*.741+d,active||!n?min(15.5*s,h*.275):min(18*s,h*.287),'#35251f',w-8*s)
    const diameter=min(24*s,h*.38),bw=diameter+(active?12:1)*s,top=y+d-.13*diameter
    shape(g,x+w-bw,top,bw,diameter+1.1*s,diameter/2,'#ad7543')
    shape(g,x+w-bw,top,bw,diameter-1.1*s,diameter/2,shade(g,top,diameter,'#fffef8','#fff3dd','#f2d1a6'))
    type(g,String(n)+(active?'次':''),x+w-bw/2,top+diameter*.456,active?12.5*s:16*s,'#35251f',bw-3*s)
   }
   if(active&&!f.C){
    const pct=f.B?f.stop/10:(5-f.hits)/5
    shape(g,x+9*s,y+h-7*s,w-18*s,4*s,2*s,'#27564d')
    shape(g,x+9*s,y+h-7*s,(w-18*s)*pct,4*s,2*s,'#fff1a1')
   }
  }
 }
 function notice(g,im,o,f,low,live){
  const {W,s}=o,{t,id,ms}=f
  if(o.bin||f.failed)return
  const clerk=id==='clerk',cx=W*(o.scale?.741:clerk?.676:.607),cy=o.shelfEnd+o.deskH*.49
  const w=(o.scale?147:clerk?196:212)*s,h=35*s
  const place=['东区','西区','南区','北区'][f.z]
  const remain=ceil(f.stop)+' 秒'
  let label=f.V?f.taken?f.packed?'贵宾赏金已计入':place+'已收下礼箱':live.refused?'南区锁住了':f.step==='drag'?'放到未锁的空位':live.interactive?'拖动皇冠件到未锁列':'皇冠件可放任一区':
   f.C?live.cancel?'已取消，次数保留':f.packed?place+'已发货':f.selecting?'选一列，点空列取消':'选清仓，再选货架':
   f.R?f.revived?f.stop?'已清带  ·  停带 '+remain:'继续收件':'快满了，试试喘息':
   f.B?ms<0?'喘息可暂停传送带':f.stop?'停带中  '+remain:'恢复走带':
   clerk?ms<0?'店员只接普通件':'店员代收  ·  连击不变':
   id==='urge'?ms<0?'两列等待加固':ms<10000?'西区催件中  '+ceil((10000-ms)/1000)+' 秒':'催件结束':
   id==='stall'?ms<0?'货车进站':f.stop?'抛锚  ·  暂时停带 '+remain:'货车已复驶':
   ms<0?'东区团购即将到站':f.packed?'东区团购已发货':'东区锁住，团购跳过'
  const color=live.refused||f.step==='skip'?'#973f26':f.taken||f.packed||f.revived?'#206651':'#215871'
  shape(g,cx-w/2,cy-h/2+2,w,h,12*s,'#a86132aa')
  shape(g,cx-w/2,cy-h/2,w,h,12*s,color,'#fff4d0',1.7*s)
  type(g,label,cx,cy,15.7*s,'#fffced',w-12*s)
  if(clerk)root.CrewFX.tag(g,im,{x:W*.318,y:cy,w:42*s,ms,reduced:low})
 }
 function rescue(g,im,o,f,low,live){
  if(!f.failed||f.t<980)return null
  const {W,H,s}=o,wait=f.t>=1800&&!live.cancel
  const start=min(1,(f.t-980)/130),w=302*s,h=206*s,x=W/2-w/2,y=(H-h)*.495
  const cx=W/2,b=y+h-73*s
  const no=[x+17*s,b,90*s,50*s],yes=[x+117*s,b,w-134*s,50*s]
  g.save()
  g.globalAlpha*=low?1:start
  g.drawImage(im.scrim,0,0,W,H)
  g.translate(0,low?0:11*(1-start)**2)
  // Reuse the B07 dialog slip. Preserve the clip and the lower paper edge;
  // reposition the perforation just below the title in this compact variant.
  const card=im.slip
  g.save();g.shadowColor='#522d1b78';g.shadowOffsetY=5*s;g.shadowBlur=9*s
  shape(g,x+4*s,y-15*s,w-8*s,h+30*s,24*s,'#925027');g.restore()
  const t=g.getTransform(),Y=[-20,22,62,179,224].map(v=>(round((y+v*s)*t.d+t.f)-t.f)/t.d)
  const strips=[[0,42],[82,122],[122,275],[275,320]]
  for(const [i,[a,z]]of strips.entries()){
   g.drawImage(card,0,card.height*a/320,card.width,card.height*(z-a)/320,x,Y[i],w,Y[i+1]-Y[i])
  }
  type(g,live.cancel?'本次放弃救场':wait?'等待模拟结果':'传送带满了',cx,y+30*s,22*s,'#35251f',210*s)
  type(g,live.cancel?'保留爆仓画面，校样结束':wait?'确认后才清空传送带':'清空传送带，保留货架和分数',cx,y+78*s,16*s,'#35251f',266*s)
  type(g,live.cancel?'可重新试操作':wait?'积压仍在  ·  不播放广告':'复活后停带 6 秒  ·  不播放广告',cx,y+104*s,14*s,'#694838',264*s)
  if(!wait&&!live.cancel){
   const d=action(g,im.quiet,no,live.push?.no||0,low,s,false)
   type(g,'放弃',no[0]+no[2]/2,b+23*s+d,17*s,'#483524',no[2]-10)
   const e=action(g,im.primary,yes,live.push?.yes||0,low,s,true)
   center(g,im.video,yes[0]+31*s,b+21*s+e,28*s)
   type(g,'模拟复活',yes[0]+yes[2]*.601,b+22*s+e,18*s,'#35251f',yes[2]-55*s)
  }else if(wait){
   shape(g,cx-99*s,b+14*s,198*s,12*s,6*s,'#e7bf8b')
   shape(g,cx-99*s,b+14*s,198*s*min(1,(f.t-1800)/600),12*s,6*s,'#307761')
  }else center(g,im.error,cx,b+19*s,35*s)
  g.restore()
  return wait||live.cancel?{}:{yes,no}
 }
 root.CounterFX={files:{},center,shape,type,dock,notice,rescue}
 if(typeof module==='object'&&module.exports)module.exports=root.CounterFX
})(globalThis)

})();
(function(){
// Canvas renderer. Only the art moves. The input bounds are immutable logical pixels.
;(function(){
  const timings={down:70,up:110,pending:1080,select:98}
  const unit=x=>Math.min(1,Math.max(0,x))
  const ease=t=>1-Math.pow(1-unit(t),3)
  function value(anim,now){
    // A confirmed tap may finish before the first display frame. Only the
    // illustration finishes its downward travel. The selection is already live.
    if(anim.release!=null){
      if(now<anim.release)return anim.from+(1-anim.from)*ease((now-anim.t)/timings.down)
      return 1-ease((now-anim.release)/timings.up)
    }
    if(anim.to===anim.from)return anim.to
    const k=ease((now-anim.t)/(anim.to?timings.down:timings.up))
    return anim.from+(anim.to-anim.from)*k
  }
  function retarget(anim,pressed,now,confirmed=false){
    if(!pressed&&confirmed&&anim.to===1&&now<anim.t+timings.down){
      return {t:anim.t,from:anim.from,to:0,release:anim.t+timings.down}
    }
    return {t:now,from:value(anim,now),to:pressed?1:0}
  }
  function running(anim,now){
    if(anim.release!=null)return now<anim.release+timings.up
    return anim.from!==anim.to&&now<anim.t+(anim.to?timings.down:timings.up)
  }
  function selection(anim,t){
    return anim.from+(anim.to-anim.from)*ease((t-anim.t)/timings.select)
  }
  function draw(g,im,s,o={}){
    const {W,H,top,items,caption}=s
    const {selected=0,lock='ready',time=0,push=[],marks=[],low=false,hits=false}=o
    g.drawImage(im.shop,0,0,W,H)
    g.save();g.translate(0,-top)
    for(const [i,{x,y,w,h}] of items.entries()){
      const p=push[i]||0
      const primary=i===3,active=i===selected
      const mark=low||marks[i]==null?(active?1:0):marks[i]
      const moving=low?0:p
      const offset=1.7*W/360*moving
      g.save()
      g.translate(x+w/2,y+h/2+offset)
      g.scale(1-.012*moving,1-.025*moving)
      const show=(pic,alpha=1,dx=0,dy=0)=>{
        if(alpha<=0)return
        g.globalAlpha=alpha
        const a=primary?w+2*(W-w)/2:w+12
        const b=primary?s.start.h:h+12
        g.drawImage(pic,-a/2+dx,(primary?s.start.y-y-h/2:-b/2)+dy,a,b)
        g.globalAlpha=1
      }
      if(lock!=='ready')show(im[lock+(primary?'Big':'Small'+i)])
      else if(primary)show(im.start)
      else{
        // Blend only the material. Move one text layer aside for the check.
        if(mark<1){
          if(moving<1)show(im.mint)
          show(im.mintDown,moving)
        }
        show(im.gold,mark)
        const shift=15.5*(W/360)*.68*Math.min(1,mark*1.6)
        show(im['word'+i],1,shift,.027*h*moving*(1-mark))
        show(im['tick'+i],Math.max(0,(mark-.42)/.58))
      }
      if(low&&p>0){
        g.beginPath();g.roundRect(-w*.474,-h*.441,w*.948,h*.86,h*.45)
        g.lineWidth=2.5;g.strokeStyle='#1c5047';g.stroke()
      }
      if(lock==='pending'&&primary){
        for(let n=0;n<3;n++){
          g.fillStyle='#44281b';g.beginPath()
          g.globalAlpha=low?1:.38+.62*unit(1-Math.abs(((time/920+1-n*.16)%1)-.45)*3)
          g.arc((56+9*n)*W/360,-1,2.8*W/360,0,Math.PI*2);g.fill()
        }
      }
      g.restore()
      if(hits){
        g.save();g.fillStyle='#135eb615';g.fillRect(x,y,w,h)
        g.lineWidth=1.6;g.strokeStyle='#115c9a';g.setLineDash([5,3]);g.strokeRect(x,y,w,h)
        g.restore()
      }
    }
    g.drawImage(im['caption'+selected],0,caption-11,W,22)
    g.restore()
  }
  const api={draw,timings,retarget,value,running,selection}
  if(typeof module==='object')module.exports=api
  globalThis.ButtonFX=api
}())

})();
(function(){
// Offline B04 previews. Only the owning pointer / key may confirm playback.
;(function (root) {
  'use strict'
  const {running,retarget,value,timings}=root.ButtonFX
  root.bindPreviewKey=function(button,enabled,toggle,repaint) {
    const idle=()=>({t:0,from:0,to:0})
    let owner=null,anim=idle(),rimUntil=0,raf=0,layout=''
    function clearOwner() {
      const id=owner
      owner=null
      delete button.dataset.down
      if(typeof id==='number'&&button.hasPointerCapture(id))button.releasePointerCapture(id)
    }
    function reset() {
      clearOwner();anim=idle();rimUntil=0
      cancelAnimationFrame(raf)
    }
    function pulse(){
      if(!repaint)return
      cancelAnimationFrame(raf)
      const now=performance.now()
      repaint()
      if(running(anim,now)||now<rimUntil)raf=requestAnimationFrame(pulse)
    }
    function press(id){
      if(owner!==null||!enabled())return
      owner=id;rimUntil=0
      button.dataset.down='1'
      anim=retarget(anim,true,performance.now())
      if(typeof id==='number')button.setPointerCapture(id)
      pulse()
    }
    function finish(ok=false) {
      if(owner===null)return
      clearOwner()
      rimUntil=ok?anim.t+timings.down:0
      anim=retarget(anim,false,performance.now(),ok)
      if(ok)toggle()
      pulse()
    }
    const inside=e=>{
      const r=button.getBoundingClientRect()
      return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
    }
    button.onpointerdown=e=>{
      if(e.isPrimary&&e.button===0){e.preventDefault();press(e.pointerId)}
    }
    button.onpointermove=e=>{if(owner===e.pointerId&&!inside(e))finish()}
    button.onpointerup=e=>{if(owner===e.pointerId)finish(inside(e))}
    button.onpointercancel=button.onlostpointercapture=e=>{if(owner===e.pointerId)finish()}
    button.onkeydown=e=>{
      if(!['Enter',' '].includes(e.key))return
      e.preventDefault()
      if(!e.repeat)press(e.key)
    }
    button.onkeyup=e=>{if(owner===e.key){e.preventDefault();finish(true)}}
    button.onblur=()=>{if(typeof owner==='string')finish()}
    button.onclick=e=>{
      if(e.detail||e.pointerType||owner!==null)return
      press('accessible');finish(true)
    }
    button.oncontextmenu=e=>e.preventDefault()
    return {
      busy:()=>owner!==null,
      cancel:()=>finish(),
      reset,
      place(o,[x,y,w,h]){
        const key=[o.W,o.H,x,y,w,h].join('/')
        if(key===layout)return
        layout=key
        Object.assign(button.style,{left:x/o.W*100+'%',top:y/o.H*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
      },
      depth(low){
        const now=performance.now(),p=low?Number(owner!==null||now<rimUntil):value(anim,now)
        button.dataset.depth=p
        return p
      }
    }
  }
})(globalThis)

})();
(function(){
'use strict'
// B05 · 3. Timelines are local presentation examples. No live game subscriptions.
;(function(root){
 const story=root.ShiftStory
 const {min,max,sin,PI}=Math,clamp=v=>max(0,min(1,v))
 const ease=v=>(v=clamp(v),v*v*(3-2*v)),mix=(a,b,v)=>a+(b-a)*v
 const {center,shape,notice,dock,rescue}=root.CounterFX
 const move=(a,b,u,arc=0)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-arc*sin(PI*u),w:mix(a.w,b.w,u),h:mix(a.h,b.h,u)})
 function slot(o,z,r){
  const [x,y,w,h]=o.layout.cells[z][r],d=o.layout.boxW
  return {x:x+w*.5,y:y+h-d*.4455-1,w:d,h:d*.891}
 }
 function lock(g,im,o,z){
  const [x,y,w,h]=o.layout.cells[z].at(-1),[ ,a,,b]=o.layout.cells[z][0]
  const d=min(28*o.s,h-5)
  shape(g,x-1,y-1,w+2,a+b-y+2,6,null,'#235575',3.2)
  shape(g,x-1,y-1,w+2,a+b-y+2,6,null,'#bceeff',1.65)
  shape(g,x+w/2-d/2,y+3,d,d,d/2,'#bef0ff','#377594',1.3)
  center(g,im.lock,x+w/2,y+3+d/2,d*.9)
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {SlotFX,MeterFX,BeltFX,TicketFX,ShiftFX,CrownFX,CrewFX,PackFX,ReturnFX,WeighFX,FragileFX,ScanFX,UrgentFX}=root
  const {W,H,s,layout:L}=o,l=o.lanes[0],kind=story.family(id),plate=im[kind+o.id],data=root.CueSheet
  const f=story.state(o,id,t,data,live),{V,B,C,H:helper,R,age,z,ms,packed,counts,locks}=f
  const urge=id==='urge',stall=id==='stall',clerk=id==='clerk'
  const pic=i=>im[(helper?'fresh':B||f.daily?'promo':'scanZone')+i]
  const draw=(p,img,base=true)=>{
   if(base)center(g,im.contact,p.x,p.y+p.h*.5,p.w*1.14,p.w*.134)
   center(g,img,p.x,p.y,p.w,p.h)
  }
  const ribbon=(n,a,pts,full=false)=>{
   const [x,y,w]=L.cells[n].at(-1),width=full?max(78,w+7):w
   im.mark('receipt');return TicketFX.draw(g,im,{ms:a,x:x+(w-width)/2,y,w:width,h:57*s,points:pts,
    packed:full,vip:V&&full,chain:1,multiplier:1,reduced:low})
  }
  const sp=W*940/1080/7,boxW=l.boxW
  const belt=(x,w=boxW)=>({x,y:l.cy+(boxW-w)*.4455,w,h:w*.891})
  const box=belt(.836*W-f.travel)
  const dest=V?slot(o,z,counts[z]):null
  const held=live.drag||V&&!live.interactive&&t>=800&&age<0&&move(belt(.836*W-800/t*f.travel),dest,ease(ms/820),low?0:19*s)
  const hover=held?(held.target??story.target(o,held.x,held.y)):-1
  const result={...f,box,held:held||null,hover,clock:null,particles:0,locks:[],panel:null,receipt:false}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  plate(false);im.mark('meter')
  const hud=MeterFX.draw(g,im,{...o.hud,mode:f.daily?'daily':'challenge',level:f.level,
   goal:data.levels[f.level]?.goal||0,seconds:f.seconds,score:f.score,combo:f.combo,packed:f.packedCount,
   overflow:f.overflow,flowLeft:f.flow,flowAge:B?ms:-1,flowEndAge:B?ms-6000:-1,
   clearAge:f.clearAge,leakAge:f.failed?ms:-1,reduced:low,playback})
  result.pause=hud.pause
im.mark("motion");  BeltFX.draw(g,im,{o,travel:f.travel,stopped:f.stop>0||f.failed,reduced:low,leakAge:f.failed?ms:-1})
im.mark(o.scale?'scale':'actor');  if(!o.scale)ShiftFX.draw(g,im,{...o.actor,t,reduced:low,look:.42,alarm:f.failed,release:f.clearAge,ms:packed?age:-1,dragging:!!held})
  else WeighFX.draw(g,im,{rect:o.scale,ms:B?ms:-1,locked:false,label:o.rack.labels[2],reduced:low})
im.mark("bin");  if(o.bin)ReturnFX.draw(g,im,{rect:o.bin,ms:t-1216,count:+(t>=1216),reduced:low})
im.mark("notice");  notice(g,im,o,f,low,live)
im.mark("tools");  dock(g,im,o,f,low,live)
  // The upper lip is drawn again over parcels crossing the labelled planks.
  const mask=p=>SlotFX.foreground(g,plate,o,p.y,p.h*.56)
  const shadow=p=>center(g,im.hover,p.x,p.y+p.h*.46,p.w*1.32,p.w*.3)
  const at=(a,b,u)=>move(a,b,low?Number(u>=1):ease(u),low?0:14*s)
  for(let i=0;i<counts.length;i++){
im.mark("stock");   const n=counts[i],locked=locks.includes(i)
   if(packed&&z===i){
im.mark("receipt");    const boxes=Array.from({length:n},(_,j)=>locked&&j===n-1?im['bare'+i]:pic(i))
    if(V)boxes.push(im.crVIP)
    result.particles=PackFX.draw(g,im,{ms:age,cells:L.cells[i],boxes,boxW:L.boxW,strong:V,reduced:low,budget:16})
    result.receipt=ribbon(i,age,f.bonus,true)
    continue
   }
   const span=data.levels[7].rescue*1000/(i===1?2:1),manual=live.manual?.[i]
   const due=urge?min(800+span,manual==null?Infinity:manual+400):Infinity
   const done=t>=due,progress=urge?clamp(max(ms/span,manual==null?0:(t-manual)/400)):0
   for(let j=0;j<n;j++){
    const p=slot(o,i,j)
    if(locked&&j===n-1){
     center(g,im.contact,p.x,p.y+p.h/2,p.w*1.1,p.w*.12)
     FragileFX.draw(g,im,{...p,zone:i,progress,done,age:done?t-due:-1,reduced:low})
    }else draw(p,pic(i))
   }
im.mark("lock");   if(locked&&!done){lock(g,im,o,i);result.locks.push(i)}
im.mark("event");   if(urge&&i===1&&ms>=0&&ms<10000){
    const [x,y,w,h]=L.cells[i][n]
    CrownFX.bell(g,im,{x:x+w/2,y:y+h/2,w:min(34*s,h*.89),ms,reduced:low,locked:!done})
   }
   if(f.selecting&&n){
    const [x,y,w,h]=L.targets[i],d=min(w*.91,75*s)
    CrownFX.seal(g,im,{rect:[x+(w-d)/2,y+h*.49-d*.27,d,d*.54],ms,reduced:low,pressed:live.press==='zone'+i})
   }
im.mark("guide");   if(held&&V&&!locked)SlotFX.rim(g,L.cells[i][n],i===hover?1:.65)
  }
im.mark("arrivals");  if(V){
   for(const [offset,i] of [[-3,3],[-1,2],[1,0]])draw(belt(box.x+offset*sp),pic(i))
im.mark("parcel");   if(f.taken){
    if(!packed){
     draw(dest,im.crVIP)
     if(!low&&age<250){g.save();g.globalAlpha*=1-ease(age/250);draw(dest,im.crRim,false);g.restore()}
     result.receipt=ribbon(z,age,f.bonus)
    }
   }else{
    const p=held||box
    if(held)shadow(p)
    else center(g,im.contact,p.x,l.foot,p.w*1.1,p.w*.12)
    CrownFX.parcel(g,im,{...p,angle:held&&!low?(held.angle||-.055*sin(PI*clamp(ms/820))):0,ms:t,reduced:low})
    if(held)mask(p)
   }
  }else if(B){
im.mark("parcel");   const a=belt(W*.69-f.travel),b=belt(a.x+sp*1.52)
   result.left=2.4+(max(-ms,0)-max(ms-10000,0))/1000
   result.clock=UrgentFX.draw(g,im,{o,...a,pic:pic(3),total:4.552,left:result.left,stopped:f.stop>0,reduced:low})
   ScanFX.draw(g,{__proto__:im,scanZone1:pic(1)},{...b,zone:1,ms,reduced:low})
   if(ms<0)WeighFX.parcel(g,im,{...belt(a.x-1.67*sp),reduced:low})
   if(f.scale){draw(slot(o,2,0),pic(2));result.receipt=ribbon(2,ms-800,f.bonus)}
  }else if(helper){
im.mark("parcel");   const times=story.targets,launch=[805,845,884,1740,2640]
   const positions=[.32,.49,.66,.83,1.025]
   const droneW=min(58*s,68)
   const parts=data.crew.map(({kind,z:i},j)=>{
    const when=times[j],now=launch[j],u=clamp((t-now)/(when-now))
    const source=belt(W*positions[j]-f.travel*(t>now?now/t:1))
    const bin=kind==='return'
    const goal=bin?ReturnFX.anchor(o.bin):slot(o,i,counts[i])
    const p=at(source,goal,u)
    if(t>=when){
     if(!bin)draw(goal,pic(i))
    }else{
     if(u>0)shadow(p)
     if(j===0)ScanFX.draw(g,{__proto__:im,scanZone1:pic(1)},{...p,zone:1,ms:-1,auto:t>=now})
     if(j===1)WeighFX.parcel(g,im,{...p,reduced:low})
     if(j===2)ReturnFX.parcel(g,im,p)
     if(j>2)draw(p,pic(i),u===0)
     mask(p)
    }
    return {...p,y:p.y-p.h/2-.33*droneW}
   })
   // The player's raised parcel remains out of the automatic pickup stream.
im.mark("held");   const p=slot(o,4,2)
   p.x-=8*s;p.y+=4*s
   shadow(p);g.save();g.translate(p.x,p.y);g.rotate(low?0:-.085)
   center(g,pic(4),0,0,p.w*1.07,p.h*1.07);g.restore();SlotFX.rim(g,L.cells[4][1])
im.mark("crew");   if(ms>=0&&t<3510){
    const first=parts[0],k=t<=times[0]?0:t<=times[3]?3:4
    let dest=parts[k],u=1
    if(k===0)u=ease(ms/100)
    else u=ease((t-times[k===3?0:3])/470)
    const prev=k===0?{x:first.x-30*s,y:first.y}:parts[k===3?0:3]
    const leave=ease((t-2960)/520)
    const x=low?dest.x:mix(prev.x,dest.x,u)+leave*64*s
    const y=max(o.work+droneW*.265,low?dest.y:mix(prev.y,dest.y,u)-20*s*sin(u*PI)-leave*74*s)
    const grip=max(ease((t-3020)/120),ease((t-launch[k]+90)/140)*(1-ease((t-times[k]+40)/110)))
    g.save();g.globalAlpha*=ease(ms/120)*(1-leave)
    CrewFX.drone(g,im,{x,y,w:droneW,ms,grip,reduced:low})
    g.restore();mask({y,h:droneW*.72})
   }
  }else if(clerk){
im.mark("arrivals");   const a=.68*W-f.travel,goal=slot(o,1,0)
   draw(belt(a-sp*1.38,boxW*1.25),im.large)
   draw(belt(a+sp*1.5),pic(2))
im.mark("crew");   const p=at(belt(.68*W-f.travel*(ms>0?800/t:1)),goal,ms/365)
   draw(p,pic(1),ms<0||ms>=365);mask(p)
   result.receipt=ribbon(1,ms-350,f.bonus)
  }else if(R){
im.mark("arrivals");   if(!f.revived){
    for(let j=0;j<7;j++)draw(belt(W*.178+j*sp-f.travel),pic((j*3+1)%4))
   }else if(!f.stop)draw(belt(W*.972-f.travel),pic(2))
   else if(!low&&f.clearAge<240){
    const u=ease(f.clearAge/240)
    g.save();g.globalAlpha*=1-u
    for(let j=0;j<7;j++){
     const p=belt(W*.178+j*sp-W*940/1080*.8/(data.levels[f.level]?.travel||7.35)+u*23*s,boxW*(1-u*.27))
     p.y-=u*(7+j*1.8)*s;draw(p,pic((j*3+1)%4),false)
    }
    g.restore()
   }
  }else{
im.mark("arrivals");   for(let j=0;j<12;j++){
    const x=W*.42+j*sp*1.32-f.travel
    if(x<0||x>W||stall&&j>2)continue
    draw(belt(x),pic((j+1)%4))
   }
im.mark("event");   if(stall)CrownFX.van(g,im,{x:W*.92-f.travel*.6,y:l.cy,w:53*s,ms,reduced:low})
  }
im.mark("panel");  result.panel=rescue(g,im,o,f,low,live)
  g.restore();return result
 }
 const api={...story,render}
 root.DispatchFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
DispatchEngines.dispatch=globalThis.DispatchFX
})({},DispatchGallery.data.dispatch)
;(function(globalThis,DATA,module){
(function(){
'use strict'
// Shared by both animated previews. All hit tests still use the fingertip.
;(function(root){
 const {min,max}=Math
 function lift(o,touchY,free,half,topSlot,settle=1){
  const [,head]=o.layout.heads[0], [,top,,h]=o.layout.cells[0].at(-1)
  const ceiling=head-half-1, floor=top+half+1
  // Pass behind the lip while crossing it. At rest on the header the parcel
  // is above the name. For a final slot, centre the face inside its outline.
  const travel=topSlot?h*.5:h*.6
  const t=min(1,max(0,(touchY-top)/travel)),u=t*t*(3-2*t)
  // A finger parked on the seam must never leave the face hidden. Follow
  // continuously during travel, then settle to the nearer side on release of motion.
  const k=u+(Number(t>=.5)-u)*settle
  const above=min(free,ceiling),below=max(free,topSlot?top+h*.5:floor)
  const y=above+(below-above)*k
  return max(o.work+half,min(o.shelfEnd-half,y))
 }
 function foreground(g,plate,o,cy,half){
  const [,top,,h]=o.layout.heads[0]
  if(cy+half<=top||cy-half>=top+h)return
  g.save();g.beginPath()
  for(const [x,y,w,h] of o.layout.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
  g.clip();plate(true);g.restore()
 }
 // Warm recessed thread and matching contrast edge. Both follow one path,
 // with no off-cell glow and no red/green cue before the actual result.
 function rim(g,cell,alpha=1){
  const [x,y,w,h]=cell
  const d=min(2.6,h*.057),pad=d*.92,step=min(7.2,h*.126)
  g.save();g.globalAlpha*=alpha
  g.lineCap='round';g.lineJoin='round'
  g.beginPath();g.roundRect(x+pad,y+pad,w-pad*2,h-pad*2,min(8,h*.145))
  g.lineWidth=d+1.65;g.strokeStyle='#874315';g.stroke()
  g.lineWidth=d;g.setLineDash([step,step*.83]);g.strokeStyle='#fff5a0';g.stroke()
  g.restore()
 }
 const api={files:{},rim,lift,foreground}
 root.SlotFX=api
 if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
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

})();
(function(){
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

  const title=daily?'第 '+wave+' 波':relax?'解压 · '+tier:'第 '+level+' 关'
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


})();
(function(){
// FX-10 to FX-12. Draw in phone logical pixels. Nothing in this file changes a score.
;(function (root) {
  'use strict'
  const files = { ticketImprint:'../../../B03/v0.0.1/actor/stamp_imprint.png' }
  const ink='#35251F', green='#12624F', loss='#A52924'
  const clamp=n=>Math.min(1,Math.max(0,n))
  const out=t=>1-(1-clamp(t))**3
  const smooth=t=>clamp(t)**2*(3-2*clamp(t))
  function grad(g,y,h,...colors) {
    const f=g.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
    return f
  }
  function rect(g,x,y,w,h,r,c) {
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(w/2,h/2,r));g.fill()
  }
  function dot(g,x,y,r,c) {
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  // Keep numeric strings intact. Constrain their width only on the narrowest shelf.
  function type(g,t,x,y,size,max,c=ink,rim=0) {
    g.save()
    g.font='800 '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
    g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round'
    const m=g.measureText(t),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
    g.translate(x,y);g.scale(Math.min(1,max/Math.max(m.width,1)),1)
    if(rim) {
      g.strokeStyle='#63340d72';g.lineWidth=rim+.75;g.strokeText(t,0,base+1)
      g.strokeStyle='#fffcf4';g.lineWidth=rim;g.strokeText(t,0,base)
    }
    g.strokeStyle=c;g.fillStyle=c;g.lineWidth=size*.028
    g.strokeText(t,0,base);g.fillText(t,0,base)
    g.restore()
  }
  function clip(g,x,y,w,h) {
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+w/2,y+h/2)
  }
  function crown(g,x,y) {
    g.save();g.translate(x,y);g.rotate(.175)
    g.lineJoin='round';g.lineWidth=1.4;g.strokeStyle='#784221'
    g.beginPath();g.moveTo(-7,5);g.lineTo(-10,-5);g.lineTo(-4,-2)
    g.lineTo(0,-8);g.lineTo(4,-2);g.lineTo(10,-5);g.lineTo(7,5);g.closePath()
    g.fillStyle=grad(g,-7,14,'#fff1a5','#ffcc36','#e5871f')
    g.stroke();g.fill()
    for(const j of [-1,0,1])dot(g,10*j,j?-5:-8,1.54,'#fbd351')
    rect(g,-7.7,3,15.4,3.1,1.5,'#794325')
    rect(g,-7.2,3.2,14.4,2,1,'#ffe581')
    dot(g,0,.25,2.1,'#f47758');dot(g,-.6,-.35,.76,'#fffadd')
    g.restore()
  }
  // A rolled lip and half-round nicks on both edges of the perforation.
  function paper(g,w,h,t,offset) {
    const x=-w/2+offset,y=-h/2+offset,r=5-offset,R=2.65+offset*.3
    g.beginPath();g.moveTo(x+r,y);g.lineTo(-x-r,y);g.quadraticCurveTo(-x,y,-x,y+r)
    g.lineTo(-x,t-R);g.arc(-x,t,R,-Math.PI/2,-Math.PI*1.5,true)
    g.lineTo(-x,-y-r);g.quadraticCurveTo(-x,-y,-x-r,-y)
    g.lineTo(x+r,-y);g.quadraticCurveTo(x,-y,x,-y-r)
    g.lineTo(x,t+R);g.arc(x,t,R,Math.PI/2,-Math.PI/2,true)
    g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()
  }
  // The unprinted row signals how many marks will arrive on contact.
  function stamps(g,im,x,y,count,hit,header) {
    const d=count===1 ? 17 : count===2 ? 12 : 9
    const width=count===1 ? 21 : count===2 ? 27 : 29
    const height=Math.min(header-4,count<=3&&count>1?16:20)
    rect(g,x-width/2,y-height/2,width,height,height*.4,grad(g,y-height/2,height,'#653e26','#996137'))
    rect(g,x-width/2+.7,y-height/2+1.3,width-1.4,height-2,height*.4,grad(g,y-height/2,height,'#1c554a','#247161'))
    g.save()
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    for(let i=0;i<count;i++) {
      const n=count<=2?count:i<3?3:count-3
      const cx=x+(i%3-(n-1)/2)*d,cy=y+(count<=3?0:i<3?-4.1:4.1)
      if(!hit) {
        dot(g,cx,cy,count===1 ? 3.5:1.8,'#163f35')
        dot(g,cx,cy,count===1 ? 2.4:1,'#f7d56b')
        continue
      }
      g.save();g.translate(cx,cy+.4);g.rotate(i%2 ? .1 : -.1)
      g.drawImage(im,-d/2,-d*.44,d,d*.88)
      g.restore()
    }
    g.restore()
  }
  function pack(g,im,data,a) {
    const {ms,w,h,points,vip,urgent,chain,multiplier,reduced,grouped}=data
    const strong=chain>=4||vip
    const common=grouped&&urgent, separate=urgent&&!grouped
    const W=Math.min(w-8,114),H=Math.min(h-(urgent?5.5:8),separate?59:common?48:44)
    const header=H-(separate?33:common?22:17.5),mid=-H/2+header
    const rise=reduced?0:(.5-a.rise)*Math.min(29,h-H-5)
    const lift=reduced?1:.94+.06*a.enter
    g.translate(0,rise-.7);g.scale(lift,lift)
    g.save();g.translate(0,2);paper(g,W,H,mid,0);g.fillStyle='#68381983';g.fill();g.restore()
    paper(g,W,H,mid,0)
    g.fillStyle=strong?grad(g,-H/2,H,'#fff4a6','#ffcf32','#d39627'):'#c48248';g.fill()
    g.save()
    paper(g,W,H,mid,strong?2:1);g.clip()
    rect(g,-W/2,-H/2,W,H,0,grad(g,-H/2,header,'#fffcf4','#fff3dd','#ffdfa6'))
    rect(g,-W/2,mid,W,H/2-mid,0,strong?grad(g,mid,17,'#ffe99d','#f7d56b'):'#fef4da')
    if(separate)rect(g,-W/2,mid+16,W,17,0,loss)
    g.strokeStyle='#be7e40';g.lineWidth=1;g.setLineDash([2,3])
    g.beginPath();g.moveTo(-W/2+4,mid);g.lineTo(W/2-4,mid);g.stroke();g.restore()
    const dy=(mid-H/2)/2
    const p=Math.max(1,Math.min(5,chain||1))
    const imprint=im.ticketImprint
    const stub=imprint&&W>=82 ? (p===1 ? 27 : p===2 ? 33 : 35) : 4
    const room=W-stub-(vip?12:4)
    // Stamps appear on the contact frame, not on a speculative placement.
    if(stub!==4)stamps(g,imprint,(-W+stub+3)/2,dy,p,ms>=(reduced?32:300),header)
    const zoom=1+.12*a.press
    type(g,points,(-W+2*stub+room)/2,dy,Math.min(header-3,21)*zoom,room-3,green)
    const baseline=mid+(urgent?7.9:8.35)
    // A grouped score includes different multipliers. Never label the sum
    // with the last parcel's factor. Only show a shared danger bonus.
    if(common){
      const half=W*.5,tag=Math.min(54,W*.53)
      const center=half-tag*.5-3
      rect(g,half-tag-3,mid+2,tag,17.5,5,'#79261e')
      rect(g,half-tag-3,mid+2,tag,16,5,grad(g,mid+2,16,'#bb442a','#a52924'))
      type(g,chain+' 连包',-tag*.5+1,mid+10.5,14,W-tag-7)
      type(g,'危急×2',center,mid+10.1,12,tag-4,'#fff')
    }else if(grouped){
      type(g,chain+' 连包',0,baseline,14,W-10)
    }else if(chain>=2) {
      const show=Number.isFinite(multiplier)&&multiplier>1
      type(g,chain+' 连包',show?-W*.175:0,baseline,14,show?W*.53:W-10)
      if(show){
        rect(g,W*.098,mid+2.6,1,11,0,'#c48449')
        type(g,'×'+multiplier,W*.282,baseline,12,W*.318)
      }
    } else type(g,'已发货',0,baseline,12.4,W-8)
    if(separate)type(g,'打包 ×2',0,mid+23.45,12,W-8,'#fff')
    if(vip){
      g.save();g.translate(W*.5-5.2,-H*.5+5.6);g.scale(.73,.73)
      crown(g,0,0);g.restore()
    }
  }
  function motion(ms,packed,reduced) {
    const end=packed?620:490,delay=packed&&!reduced?112:0
    if(ms<delay||ms>=end)return null
    const enter=out((ms-delay)/(reduced?110:93))
    return {
      alpha:enter*(1-smooth((ms-end+104)/104)),enter,
      rise:reduced ? .5:out((ms-delay)/(end-delay+65)),
      press:reduced?0:ms<300?smooth((ms-265)/35):1-smooth((ms-300)/92)
    }
  }
  function draw(g,images,{ms,x,y,w,h,points,packed=false,chain=1,multiplier,vip=false,urgent=false,grouped=false,reduced=false}) {
    const a=motion(ms,packed,reduced)
    if(!a||a.alpha<=0||!Number.isFinite(points)||points===0||w<=0||h<=0)return false
    clip(g,x,y,w,h);g.globalAlpha*=a.alpha
    const digits=(points>0?'+':'−')+Math.abs(points)
    if(packed&&points>0&&w>=78&&h>=(urgent?58:51)) {
      pack(g,images||{},{ms,x,y,w,h,points:digits,chain,multiplier,vip,urgent,grouped,reduced},a)
    } else {
      const size=Math.min(20,h*.425)
      const dy=(.5-a.rise)*Math.min(32,h-size*.85-2)
      type(g,digits,0,dy,size,w-5,points>0?green:loss,3.3)
    }
    g.restore()
    return true
  }
  function isMilestone(combo) {
    return [10,20,30,50,75,100].includes(combo)||(combo>100&&combo%50===0)
  }
  // Overlay the existing combo readout only during an event. On a break the caller
  // supplies the old number here and keeps the underlying HUD at its new value.
  function milestone(g,images,{ms,x,y,w,h,combo,reduced=false,broken=false}) {
    if(ms<0||ms>=(broken?145:280)||!(broken||isMilestone(combo))||combo<=0)return false
    clip(g,x,y,w,h)
    const t=broken?smooth(ms/145):0
    const pulse=reduced||broken?0:ms<82?out(ms/82):1-smooth((ms-82)/198)
    const d=Math.min(30,h-1),r=d/(2*1.2),cx=-w*.5+d*.5+.5
    g.globalAlpha*=1-t
    if(!reduced&&broken)g.scale(1-.2*t,1-.2*t)
    rect(g,cx,-r+1.5,w*.5-cx-1,2*r-3,r,grad(g,-r,2*r,'#ffefa6','#f7d56b','#e3a43b'))
    type(g,'连击',d*.25+4,0,Math.min(14,r*1.18),w-d-8)
    g.translate(cx,0);g.scale(1+.2*pulse,1+.2*pulse)
    dot(g,0,0,r,'#a96323');dot(g,0,-.5,r-.7,grad(g,-r,2*r,'#fffaca','#ffdc6b','#fbbc42'))
    type(g,String(combo),0,-.5,Math.min(16,1.36*r),2*r-3)
    g.restore()
    return true
  }
  const api={draw,files,isMilestone,milestone,motion}
  root.TicketFX=api
  if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)


})();
(function(){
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

})();
(function(){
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
    const p=sample(opt)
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
    const lift=29*p.tense+7*p.joy-12*p.dip
    g.translate(0,808);g.scale(1,1+lift/282)
    g.drawImage(a.shirt,312,-282,680,282)
    g.restore()
    g.save()
    g.translate(552-30*p.tense,604+34*p.tense+15*p.dip-23*p.joy)
    g.scale(1.09,.95)
    g.rotate(-.14+.19*p.tense-.035*p.joy+.03*p.dip)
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
    const dx=12*p.gaze,dy=-10-3*p.joy-5*p.tense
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

})();
(function(){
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

})();
(function(){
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

})();
(function(){
// Three short lessons. Reuse the frame proportions and glove pivot of B05 step cards.
;(function (root) {
'use strict'
const files = {
  markHand: '../../../../B03/v0.0.1/props/hand.png',
  markFrame: '../../../../B01/v0.0.1/foundation/png/frame.png',
  markPaper: '../../../../B01/v0.0.1/foundation/png/paper.png',
  markCheck: '../../../../B01/v0.0.1/foundation/icons/png/check.png'
}
const clamp = t => Math.min(1, Math.max(0, t))
const ease = t => (t = clamp(t), t*t*(3-2*t))
const cocoa = '#3b271b'
// The review viewer may pack smaller copies. Keep B01's original relative cuts.
function slice(g, img, x, y, w, h, edge, frame) {
  const W = img.width, H = img.height
  const [qx, qt, qb] = frame ? [86/606, 83/420, 103/420] : [66/540, 62/390, 76/390]
  const u = [0, Math.round(W*qx), Math.round(W*(1-qx)), W]
  const v = [0, Math.round(H*qt), Math.round(H*(1-qb)), H]
  const transform = g.getTransform()
  const snap = (n, scale, shift) => (Math.round(n*scale+shift)-shift)/scale
  const a = [x, x+edge, x+w-edge, x+w].map(n => snap(n, transform.a, transform.e))
  const b = [y, y+edge*qt/qx*H/W, y+h-edge*qb/qx*H/W, y+h].map(n => snap(n, transform.d, transform.f))
  for(let j=0; j<3; j++) for(let i=0; i<3; i++) {
    g.drawImage(img,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],a[i],b[j],a[i+1]-a[i],b[j+1]-b[j])
  }
}
function rounded(g,x,y,w,h,r,paint) {
  g.fillStyle=paint
  g.beginPath()
  g.roundRect(x,y,w,h,r)
  g.fill()
}
function ink(g,str,x,y,px,color,limit) {
  g.fillStyle=color
  g.textAlign='center'
  g.textBaseline='alphabetic'
  g.font='bold '+px+'px "PingFang SC","Microsoft YaHei",sans-serif'
  const m=g.measureText(str)
  const offset = Number.isFinite(m.actualBoundingBoxAscent) ?
    (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5 : px*.35
  g.fillText(str,x,y+offset,limit)
}
function spool(g,im,x,y,n,state) {
  const active=state==='now', done=state==='done'
  rounded(g,x-12.5,y-12,25,26,12.5,active?'#a6612c':done?'#3c8163':'#c0a27d')
  const face=g.createLinearGradient(x-4,y-12,x+4,y+11)
  face.addColorStop(0, active?'#fff4aa':done?'#e5fff1':'#e8d7bf')
  face.addColorStop(.48, active?'#ffda69':done?'#99e9b6':'#fbf0da')
  face.addColorStop(1,active?'#ffb53d':done?'#75c796':'#fff6e4')
  rounded(g,x-12.25,y-12.6,24.5,24.5,12.25,face)
  if(done) g.drawImage(im.markCheck,x-10,y-10,20,20)
  else ink(g,String(n),x,y-.55,16,active?cocoa:'#705740',15)
}
function hand(g,img,x,y,h,angle,flip) {
  const w=img.width*h/img.height
  g.save()
  g.translate(x,y)
  if (flip) g.scale(-1,1)
  g.rotate(angle)
  const dpi=Math.abs(g.getTransform().a)+Math.abs(g.getTransform().b)
  g.shadowColor='rgba(66,31,10,.58)'
  g.shadowOffsetY=.95*dpi
  g.shadowBlur=.55*dpi
  // Pivot at the tip of the index finger. Keep the cuff outside the label.
  g.drawImage(img,-w*.343,-h*.017,w,h)
  g.restore()
}
function draw(g,im,{o,zone,box,cell,t,held,low,retry,packed}){
 const {W,s,work,layout:L,tray,trayH}=o
 const [x,y,w,h]=L.targets[zone]
 const [ax,ay,aw,ah]=cell
 const side=zone===0 || (zone<L.heads.length-1&&box.x>ax+aw*.5)?1:-1
 const A=L.heads[zone],B=L.heads[zone+side]
 const mid=side>0?(A[0]+A[2]+B[0])/2:(A[0]+B[0]+B[2])/2
 const endY=ay+ah*.5,endX=ax+aw/2+side*(aw/2-12*s)
 g.save()
 g.beginPath();g.rect(0,work,W,tray-work)
 g.roundRect(x+1,y+1,w-2,h-2,10*s)
 if(!held)g.roundRect(box.x-box.w/2-2,box.y-box.h/2-2,box.w+4,box.h+4,8*s)
 g.fillStyle='#30273f66';g.fill('evenodd')
 if(!held){
   const bottom=box.y+box.h*.5,top=bottom+3*s,bend=A[1]-4*s
   // Follow the stile. Cross below both belts and leave the stop marker legible.
   const lane=o.lanes.at(-1),floor=lane.foot+lane.beltH*.448+4*s
   const approach=Math.max(floor,bend-13*s)
   g.lineCap='round';g.lineJoin='round';g.setLineDash([5*s,7*s])
   for(const [th,color]of [[5,'#76431f'],[2.7,'#fff6a7']]){
     g.beginPath();g.moveTo(box.x,top)
     g.bezierCurveTo(box.x-7*s,approach,mid,approach,mid,bend)
     g.lineTo(mid,endY-10*s)
     g.quadraticCurveTo(mid,endY,endX+4*side*s,endY)
     g.lineWidth=th*s;g.strokeStyle=color;g.stroke()
   }
   g.setLineDash([])
   g.beginPath();g.moveTo(endX,endY);g.lineTo(endX+10*side*s,endY-7*s)
   g.lineTo(endX+10*side*s,endY+7*s);g.closePath()
   g.lineWidth=1.7*s;g.strokeStyle='#75441f';g.stroke();g.fillStyle='#fff3a0';g.fill()
   const phase=t%1800,u=low||phase>=1320?0:ease((phase-125)/820)
   g.save()
   g.globalAlpha*=low?1:1-ease((phase-940)/250)+ease((phase-1510)/270)
   if(o.twin){
     // The lower belt is too close to the header for a glove underneath.
     hand(g,im.markHand,box.x-box.w*.59-u*44*s,box.y+4*s+u*6*s,36*s,1.12,false)
   }else{
     g.beginPath();g.rect(0,bottom+.8,W,A[1]-bottom-1.6);g.clip()
     const dx=Math.min(59*s,(box.x-mid)*.59)
     hand(g,im.markHand,box.x+1-u*dx,top+5*s+7*s*u,Math.min(40*s,(A[1]-top)*1.02),-1.13,false)
   }
   g.restore()
 }
 const text=prompt(o,zone,retry,packed)
 // Cover the unavailable props during this lesson, never the station.
 g.fillStyle='#a25b32';g.fillRect(0,tray,W,trayH)
 const grad=g.createLinearGradient(0,tray,0,tray+trayH)
 grad.addColorStop(0,'#b77545');grad.addColorStop(.19,'#f3bb80');grad.addColorStop(1,'#e5a269')
 g.fillStyle=grad;g.fillRect(0,tray+1,W,trayH-1)
 const hh=Math.min(64,trayH/s-8)
 g.translate(W/2,tray+trayH*.5);g.scale(s,s)
 slice(g,im.markFrame,-171,-hh/2,342,hh,18,true)
 slice(g,im.markPaper,-166,-hh/2+4.5,332,hh-10.5,13,false)
 spool(g,im,-147,-1,1,'now')
 ink(g,text,-16,-1,17.5,cocoa,220)
 rounded(g,103,-13,54,26,9,'#b38761')
 rounded(g,103,-14,54,24.5,9,'#175e51')
 for(const x of [109,115])rounded(g,x,-7.5,3,11.5,1.5,'#fff7da')
 ink(g,'时停',136.5,-1.7,14,'#fff7da',31)
 g.restore()
}
function prompt(o,zone,retry,packed){
 const name=o.rack.labels[zone]
 return o.twin?(retry?'再试试，下带奶茶放饮品':'把下带奶茶拖到饮品列'):
   retry?'再试试，拖到'+name:packed?'拖到'+name+'，放满就发货':'把'+name+'包裹拖到'+name
}
const api={files,draw,prompt}
root.LessonGuide=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
// Canvas renderer. Only the art moves. The input bounds are immutable logical pixels.
;(function(){
  const timings={down:70,up:110,pending:1080,select:98}
  const unit=x=>Math.min(1,Math.max(0,x))
  const ease=t=>1-Math.pow(1-unit(t),3)
  function value(anim,now){
    // A confirmed tap may finish before the first display frame. Only the
    // illustration finishes its downward travel. The selection is already live.
    if(anim.release!=null){
      if(now<anim.release)return anim.from+(1-anim.from)*ease((now-anim.t)/timings.down)
      return 1-ease((now-anim.release)/timings.up)
    }
    if(anim.to===anim.from)return anim.to
    const k=ease((now-anim.t)/(anim.to?timings.down:timings.up))
    return anim.from+(anim.to-anim.from)*k
  }
  function retarget(anim,pressed,now,confirmed=false){
    if(!pressed&&confirmed&&anim.to===1&&now<anim.t+timings.down){
      return {t:anim.t,from:anim.from,to:0,release:anim.t+timings.down}
    }
    return {t:now,from:value(anim,now),to:pressed?1:0}
  }
  function running(anim,now){
    if(anim.release!=null)return now<anim.release+timings.up
    return anim.from!==anim.to&&now<anim.t+(anim.to?timings.down:timings.up)
  }
  function selection(anim,t){
    return anim.from+(anim.to-anim.from)*ease((t-anim.t)/timings.select)
  }
  function draw(g,im,s,o={}){
    const {W,H,top,items,caption}=s
    const {selected=0,lock='ready',time=0,push=[],marks=[],low=false,hits=false}=o
    g.drawImage(im.shop,0,0,W,H)
    g.save();g.translate(0,-top)
    for(const [i,{x,y,w,h}] of items.entries()){
      const p=push[i]||0
      const primary=i===3,active=i===selected
      const mark=low||marks[i]==null?(active?1:0):marks[i]
      const moving=low?0:p
      const offset=1.7*W/360*moving
      g.save()
      g.translate(x+w/2,y+h/2+offset)
      g.scale(1-.012*moving,1-.025*moving)
      const show=(pic,alpha=1,dx=0,dy=0)=>{
        if(alpha<=0)return
        g.globalAlpha=alpha
        const a=primary?w+2*(W-w)/2:w+12
        const b=primary?s.start.h:h+12
        g.drawImage(pic,-a/2+dx,(primary?s.start.y-y-h/2:-b/2)+dy,a,b)
        g.globalAlpha=1
      }
      if(lock!=='ready')show(im[lock+(primary?'Big':'Small'+i)])
      else if(primary)show(im.start)
      else{
        // Blend only the material. Move one text layer aside for the check.
        if(mark<1){
          if(moving<1)show(im.mint)
          show(im.mintDown,moving)
        }
        show(im.gold,mark)
        const shift=15.5*(W/360)*.68*Math.min(1,mark*1.6)
        show(im['word'+i],1,shift,.027*h*moving*(1-mark))
        show(im['tick'+i],Math.max(0,(mark-.42)/.58))
      }
      if(low&&p>0){
        g.beginPath();g.roundRect(-w*.474,-h*.441,w*.948,h*.86,h*.45)
        g.lineWidth=2.5;g.strokeStyle='#1c5047';g.stroke()
      }
      if(lock==='pending'&&primary){
        for(let n=0;n<3;n++){
          g.fillStyle='#44281b';g.beginPath()
          g.globalAlpha=low?1:.38+.62*unit(1-Math.abs(((time/920+1-n*.16)%1)-.45)*3)
          g.arc((56+9*n)*W/360,-1,2.8*W/360,0,Math.PI*2);g.fill()
        }
      }
      g.restore()
      if(hits){
        g.save();g.fillStyle='#135eb615';g.fillRect(x,y,w,h)
        g.lineWidth=1.6;g.strokeStyle='#115c9a';g.setLineDash([5,3]);g.strokeRect(x,y,w,h)
        g.restore()
      }
    }
    g.drawImage(im['caption'+selected],0,caption-11,W,22)
    g.restore()
  }
  const api={draw,timings,retarget,value,running,selection}
  if(typeof module==='object')module.exports=api
  globalThis.ButtonFX=api
}())

})();
(function(){
// Offline B04 previews. Only the owning pointer / key may confirm playback.
;(function (root) {
  'use strict'
  const {running,retarget,value,timings}=root.ButtonFX
  root.bindPreviewKey=function(button,enabled,toggle,repaint) {
    const idle=()=>({t:0,from:0,to:0})
    let owner=null,anim=idle(),rimUntil=0,raf=0,layout=''
    function clearOwner() {
      const id=owner
      owner=null
      delete button.dataset.down
      if(typeof id==='number'&&button.hasPointerCapture(id))button.releasePointerCapture(id)
    }
    function reset() {
      clearOwner();anim=idle();rimUntil=0
      cancelAnimationFrame(raf)
    }
    function pulse(){
      if(!repaint)return
      cancelAnimationFrame(raf)
      const now=performance.now()
      repaint()
      if(running(anim,now)||now<rimUntil)raf=requestAnimationFrame(pulse)
    }
    function press(id){
      if(owner!==null||!enabled())return
      owner=id;rimUntil=0
      button.dataset.down='1'
      anim=retarget(anim,true,performance.now())
      if(typeof id==='number')button.setPointerCapture(id)
      pulse()
    }
    function finish(ok=false) {
      if(owner===null)return
      clearOwner()
      rimUntil=ok?anim.t+timings.down:0
      anim=retarget(anim,false,performance.now(),ok)
      if(ok)toggle()
      pulse()
    }
    const inside=e=>{
      const r=button.getBoundingClientRect()
      return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
    }
    button.onpointerdown=e=>{
      if(e.isPrimary&&e.button===0){e.preventDefault();press(e.pointerId)}
    }
    button.onpointermove=e=>{if(owner===e.pointerId&&!inside(e))finish()}
    button.onpointerup=e=>{if(owner===e.pointerId)finish(inside(e))}
    button.onpointercancel=button.onlostpointercapture=e=>{if(owner===e.pointerId)finish()}
    button.onkeydown=e=>{
      if(!['Enter',' '].includes(e.key))return
      e.preventDefault()
      if(!e.repeat)press(e.key)
    }
    button.onkeyup=e=>{if(owner===e.key){e.preventDefault();finish(true)}}
    button.onblur=()=>{if(typeof owner==='string')finish()}
    button.onclick=e=>{
      if(e.detail||e.pointerType||owner!==null)return
      press('accessible');finish(true)
    }
    button.oncontextmenu=e=>e.preventDefault()
    return {
      busy:()=>owner!==null,
      cancel:()=>finish(),
      reset,
      place(o,[x,y,w,h]){
        const key=[o.W,o.H,x,y,w,h].join('/')
        if(key===layout)return
        layout=key
        Object.assign(button.style,{left:x/o.W*100+'%',top:y/o.H*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
      },
      depth(low){
        const now=performance.now(),p=low?Number(owner!==null||now<rimUntil):value(anim,now)
        button.dataset.depth=p
        return p
      }
    }
  }
})(globalThis)

})();
(function(){
'use strict'
// Staged gestures. One chosen normal draw per case, with actual prefill, number
// of slots, item progress and opening HUD. This module imports no game code.
;(function(root){
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,p)=>a+(b-a)*p
 const family=id=>['first','full'].includes(id)?'first':['pack','south'].includes(id)?'pack':'dual'
 const timing=id=>({start:800,land:1620,duration:id==='lower'?2280:2600})
 const hit=([x,y,w,h],X,Y)=>X>=x&&X<x+w&&Y>=y&&Y<y+h
 const at=(o,p)=>o.layout.targets.findIndex(a=>hit(a,p.x,p.y))
 const modes={
   first:{zones:[1,1],name:'首关 · 西区',title:'第一件在西区',hint:'按住亮圈里的西区包裹，拖到西区任意一格。东区已经有两件，放对第一件也可能暂时不发货。'},
   full:{zones:[0,1],name:'首关 · 东区',title:'差一件就能发货',hint:'这一局先来的是东区件。把它拖到东区，看看最后一格放满时怎样封箱盖章。'},
   pack:{zones:[0,2],name:'第 2 关 · 满列',title:'第三件，刚好满列',hint:'先拿亮圈中的东区包裹。整列都能接收，发货时看同一张签上的总分。'},
   south:{zones:[2,1],name:'第 2 关 · 未满',title:'同一关，换个来件',hint:'这次先到南区件。按面单拖到南区，观察上架后哪一列保留了原来的两件。'},
   lower:{zones:[3,1,2,3,4],name:'第 51 关 · 下带',title:'先看下带的奶茶',hint:'两条传送带交替进件。先把下带的奶茶拖到饮品列，时停结束后可切到上带继续练习。'},
   upper:{zones:[3,1,2,3,4],name:'接上带练习',title:'接着分拣上带鲜花',hint:'接前一段下带教学结束后 0.66 秒。拖左侧上带的郁金香到鲜花列。这是独立定格练习，放错会断连。'}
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
 function bed(g,im,x,y,w){
  center(g,im.contact,x,y,w*1.09,w*.118)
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

 const path=(a,b,u,arc=0)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-sin(PI*u)*arc,w:mix(a.w,b.w,u),h:mix(a.h,b.h,u)})
 function move(o,box,goal,ms,low){
  const u=ease((ms-45)/751),v=ease(ms/110),end=ease((ms-612)/188)
  const w=mix(box.w*(1+(low?0:.07*v)),goal.w,end),h=mix(box.h*(1+(low?0:.07*v)),goal.h,end)
  const pos=path(box,goal,u,low?0:18*o.s)
  return {...pos,w,h,angle:low?0:-.067*sin(PI*u)}
 }
 function render(g,im,o,id,t,low=false,live={},playback){
   const {SlotFX,MeterFX,BeltFX,TicketFX,PackFX,ShiftFX,LessonGuide,WeighFX,ReturnFX}=root
   const {W,H,s,layout:L,twin}=o
   const {start,land}=timing(id),ms=t-land,after=ms>=0
   const upper=id==='upper',guide=!upper&&!after
   const index=id==='lower'?1:0,order=modes[id].zones,zone=order[index]
   const row=o.rack.counts[zone],cell=L.cells[zone][row],focus=L.targets[zone]
   const full=row+1===o.rack.rows,packed=after&&full
   const beltTime=o.lanes[0].seconds
   const progress=(1010-1080*.795)/940
   const opening=(progress+(twin?2:1)/7)*beltTime
   const passed=(upper?.66:0)+max(0,ms)/1000
   const travel=passed*W*940/1080/beltTime
   const p0=progress+(twin?1/7:0)
   const pos=i=>{
     const lane=twin?i%2:0,l=o.lanes[lane]
     const progress=p0-i/7+passed/beltTime-(i===index&&live.grace?.2:0)
     return {x:(1010-940*progress)*W/1080,y:l.cy,w:l.boxW,h:l.boxW*.891,progress,lane}
   }
   const box=pos(index)
   // Progress is frozen in hand. Score against the grab point, including the
   // one-time release grace in the optional upper-lane practice.
   const grabProgress=p0-index/7+(upper?.66/beltTime:0)-(live.grace?.2:0)
   const fast=grabProgress>0&&grabProgress<=.38
   const points=after?Math.round(10*(fast?1.25:1))+(packed?100:0):0
   const score=(upper?13:0)+points,combo=(upper&&!live.broken?1:0)+Number(after)
   const [cx,cy,cw,ch]=cell
   const dest={x:cx+cw/2,y:cy+ch-L.boxW*.4455-1,w:L.boxW,h:L.boxW*.891}
   const held=live.drag||(!live.interactive&&t>=start&&!after?move(o,box,dest,t-start,low):null)
   const phase=after?packed?'packed':'placed':held?'drag':'ready'
   const seconds=o.hud.seconds-opening-passed
   const state={box,cell,focus,zone,full,after,held,phase,points,combo,score,packed,guide,seconds,fast,visible:[]}
   const pic=z=>im[(twin?'fresh':'region')+z]
   const plate=im[o.key]
   g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   plate(false);im.mark('meter')
   state.pause=MeterFX.draw(g,im,{...o.hud,score,combo,packed:+packed,seconds,reduced:low,playback}).pause
im.mark("motion");   BeltFX.draw(g,im,{o,reduced:low,travel,stopped:guide})
im.mark("arrivals");   if(held){
     g.save();g.globalAlpha=.58;bed(g,im,box.x,o.lanes[box.lane].foot,box.w*1.15);g.restore()
   }
   for(const [i,z] of order.entries()){
     if(upper&&i===1||i===index&&(held||after))continue
     const p=pos(i)
     if(p.progress<0)continue
     // A one-time release grace moves the selected flower back toward its
     // neighbour. Separate the adjacent art in this frozen study.
     if(upper&&live.grace&&i===2)p.x+=max(0,box.x+box.w+2*s-p.x)*(1-ease(ms/240))
     state.visible.push({...p,i,z})
     bed(g,im,p.x,o.lanes[p.lane].foot,p.w)
     center(g,pic(z),p.x,p.y,p.w,p.h)
   }
   if(twin){
im.mark("scale");     WeighFX.draw(g,im,{rect:o.scale,ms:-1,locked:false,reduced:low})
im.mark("bin");     ReturnFX.draw(g,im,{rect:o.bin,ms:-1,count:0,reduced:low})
   }else{
im.mark("actor");     ShiftFX.draw(g,im,{...o.actor,t:guide?0:t,ms:packed?ms:-1,reduced:low,look:zone===0?-.2:.8,dragging:!!held})
   }
im.mark("stock");   const placedBox=(z,r,age=-1)=>{
     const [x,y,w,h]=L.cells[z][r],cx=x+w/2,base=y+h-1
     const fall=low||age<0?0:age<70?ease(age/70):age<150?1-1.4*ease((age-70)/80):-.4*(1-ease((age-150)/130))
     const width=L.boxW*(1+.08*fall),height=min(h,L.boxW*.891*(1-.1*fall))
     bed(g,im,cx,base,width)
     center(g,pic(z),cx,base-height*.5,width,height)
     if(age>=0)landing(g,cx,base,width,height,age,fast,low)
   }
   if(!packed)for(let r=0;r<o.rack.counts[0];r++)placedBox(0,r)
   if(upper)placedBox(1,0)
im.mark("receipt");   if(after){
     if(packed)PackFX.draw(g,im,{cells:L.cells[zone],boxes:Array(row+1).fill(pic(zone)),ms,reduced:low,boxW:L.boxW})
     else{
       placedBox(zone,row,ms)
       if(ms<420){
         const d=min(22*s,ch*.42),x=cx+cw-d*.5-2,y=cy+d*.5+2
         g.save();g.globalAlpha*=1-ease((ms-300)/120)
         shape(g,x-d*.5,y-d*.5,d,d,d*.5,'#fffbe2','#278369',1)
         center(g,im.markCheck,x,y,d*.92,d*.92)
         g.restore()
       }
     }
     const [x,y,w,h]=packed?cell:L.cells[zone][row+1]
     TicketFX.draw(g,im,{ms,x,y,w,h:packed?max(h,54*s):h,points,packed,reduced:low})
   }
im.mark("guide");   if(guide){
     LessonGuide.draw(g,im,{o,box,zone,cell,t:live.guideTime??t,held,low,retry:live.retry,packed:full})
     SlotFX.rim(g,cell)
   }else if(!after&&held){
     const z=held.target??at(o,held)
     if(z>=0)SlotFX.rim(g,L.cells[z][z===0?4:z===1?1:0],low?1:.6+.4*ease((held.entered??80)/80))
   }
   if(upper&&!after&&live.fault&&live.fault.age<1120){
     const {z,age}=live.fault
     const [x,y,w,h]=L.cells[z].at(-1),width=min(70*s,w)
     const centerX=x+w/2,mid=y+h/2,hh=min(40*s,h-1)
     g.save();g.globalAlpha*=1-ease((age-948)/172)
     shape(g,centerX-width*.5,mid-hh*.5,width,hh,8,'#9e3324','#fff1bd',1.3)
     const d=hh*.46,top=mid-hh*.23
     shape(g,centerX-d*.5,top-d*.5,d,d,d*.5,'#fff7df')
     center(g,im.rtnError,centerX,top,d*.92,d*.92)
     type(g,'请放鲜花',centerX,mid+hh*.222,14*s,'#fff',width-4)
     g.restore()
   }
im.mark("held");   if(held){
     g.save();g.globalAlpha*=held.alpha??1
     center(g,im.hover,held.x,held.y+held.h*.46,held.w*1.17,held.h*.31)
     g.translate(held.x,held.y);g.rotate(held.angle||0)
     center(g,pic(zone),0,0,held.w,held.h);g.restore()
     SlotFX.foreground(g,plate,o,held.y,held.h*.59)
     const [,lip,,height]=L.heads[0]
     if(guide&&held.y+held.h*.59>lip&&held.y-held.h*.59<lip+height){
       g.save();g.fillStyle='#30273f66'
       for(const [i,r] of L.heads.entries())if(i!==zone)shape(g,...r,7*s,'#30273f66')
       g.restore()
     }
   }
   g.restore()
   return state
 }
 const api={render,modes,at,timing,family}
 if(typeof module==='object'&&module.exports)module.exports=api
 root.LessonFX=api
})(globalThis)

})();
DispatchEngines.lessons=globalThis.LessonFX
})({},DispatchGallery.data.lessons)
globalThis.StationEngines=DispatchEngines
