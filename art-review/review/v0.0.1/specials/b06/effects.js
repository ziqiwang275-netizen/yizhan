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
;(function(root){
 // Coordinates here refer to the selected frame at the moment of pickup.
 const rows={
  four:{z:0,level:21,name:'美妆',progress:.26,stock:[3,1,2,1],queue:[[.22,1],[.382,3],[.544,2]],title:'美妆满列发货',tip:'把口红和粉盒送到同图挂牌下。看最后一格收件、封箱和发货签。'},
  dense:{z:1,level:33,name:'食品',progress:.27,stock:[3,2,1,2],queue:[[.198,3],[.36,0],[.525,2]],title:'食品急件',tip:'找带闪电的汉堡纸袋。观察小屏倒计时和纸袋轮廓，拖到食品列。'},
  five:{z:4,level:36,name:'礼盒',progress:.61,stock:[2,1,3,1,2],queue:[[.222,3],[.737,0],[.906,2]],title:'第五列收礼盒',tip:'找到紫色蝴蝶结，拖到礼盒列。普通礼盒只认自己的列，皇冠件有金星标识。'},
  reveal:{z:2,level:36,name:'数码',progress:.34,stock:[2,1,1,3,1],queue:[[.273,1],[.455,4]],title:'揭开面单再分拣',tip:'先点传送带上的问号。看到商品后按同样图形分拣，留意扫码贴和货架字样。'},
  clothes:{z:3,level:36,name:'服饰',progress:.54,stock:[2,3,1,2,1],queue:[[.286,4],[.786,1],[.943,0]],title:'看袖口认服饰',tip:'把薄荷绿短袖拖到服饰列。可切换灰阶，看袖口和衣领能否帮你分辨。'}
 }
 const family=id=>id
 const timing=id=>{const start=id==='reveal'?1600:850;return {start,land:start+900,duration:start+2350}}
 function marks(id){
  const {start,land}=timing(id)
  if(id==='reveal')return [[600,'扫码'],[1199,'揭开前'],[1352,'显形'],[2030,'拖起'],[2590,'入柜']]
  return [[315,'来件'],[start,'拿取'],[start+580,'对位'],[land,'落位'],[land+300,id==='four'?'盖章':'计分']]
 }
 const hit=([x,y,w,h],a,b)=>a>=x&&b>=y&&a<x+w&&b<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(a=>hit(a,x,y))
 function boxAt(o,id,t,graced){
  const {start}=timing(id),lane=o.lanes[0],span=o.W*940/1080
  const x=o.hero.x+span*(Math.max(0,start-t)/1000/lane.seconds+(graced?.2:0))
  return {...o.hero,x}
 }
 const api={rows,family,timing,marks,hit,target,boxAt,files:{}}
 root.PromoStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
'use strict'
// All scale values are in the caller's units. The name is always live text.
;(function(root){
 const {min,max}=Math
 function fit([x,y,w,h]){
  const size=min(w*.332,h*.78),gap=min(w*.024,h*.061)
  const type=min(h*.583,w*.257,(w-size-gap)/2.23)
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
 root.PromoSign=api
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
// Composition for B06a. The inputs are review timings, not live gameplay.
;(function(root){
 const story=root.PromoStory
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,p)=>a+(b-a)*p
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function unpack(im,atlas,make){
  for(const [k,[x,y,w,h]] of Object.entries(atlas.sprites)){
   if(!/^(symbol|plaque|parcel)/.test(k))continue
   const c=make(w,h)
   c.getContext('2d').drawImage(im.atlas,x,y,w,h,0,0,w,h)
   im[k]=c
  }
  im.scanZone2=im.parcel2
 }
 function place(o,z,r){
  const [x,y,w,h]=o.layout.cells[z][r],d=o.layout.boxW
  return {x:x+w*.5,y:y+h-.4455*d-.65,w:d,h:d*.891}
 }
 function drawParcel(g,im,p,i,base=true){
  const {x,y,w,h,angle=0}=p
  if(base)center(g,im.contact,x,y+h/2,w*1.12,w*.14)
  g.save();g.translate(x,y);g.rotate(angle)
  center(g,im['parcel'+i],0,0,w,h)
  g.restore()
 }
 function face(g,im,o,i){
  root.PromoSign.draw(g,im,o.layout.heads[i],i,o.rack.labels[i])
 }
 function high(g,o,im,plate,p){
  root.SlotFX.foreground(g,plate,o,p.y,p.h*.56)
  if(!im.hide.signs)for(const [i,[,y,,h]]of o.layout.heads.entries()){
   if(p.y+p.h*.56>y&&p.y-p.h*.56<y+h)face(g,im,o,i)
  }
 }
 function card(g,o,txt,error){
  const s=o.s,w=(o.scale?80:112)*s,h=30*s,x=o.W*(o.scale?.608:.45),y=o.shelfEnd+.47*o.deskH
  g.save()
  g.fillStyle=error?'#8a3627':'#255d65';g.strokeStyle='#ffefce';g.lineWidth=1.8*s
  g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,10*s);g.fill();g.stroke()
  g.textAlign='center';g.textBaseline='middle';g.font='bold '+14.5*s+'px "Microsoft YaHei",sans-serif'
  g.fillStyle='#fff9eb';g.fillText(txt,x,y,w-8*s)
  g.restore()
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {W,H,s,layout:L}=o,plate=im[o.plate],l=o.lanes[0],row=story.rows[id]
  const {z,stock}=row,{land,start}=story.timing(id),age=t-land,after=age>=0
  const urgent=id==='dense',scan=id==='reveal',scanAge=t-600
  const visible=!scan||scanAge>=600,interactive=live.interactive
  const receipt=live.wrong?(live.graced?'retry':'wrongOnly'):(live.graced?'back':'direct')
  const bonus=o.rewards[receipt]
  const pack=after&&!!bonus.packed
  const combo=after?bonus.combo:live.wrong?0:o.hud.combo
  const score=o.hud.score+(after?bonus.score:0)
  const box=story.boxAt(o,id,t,live.graced),goal=place(o,z,stock[z])
  const travel=t/1000*W*940/1080/l.seconds
  const dragging=!interactive&&t>=start&&!after
  let p=live.drag
  if(dragging){
   const u=ease((t-start)/900),a=sin(u*PI),d=mix(box.w,goal.w,ease((t-start-650)/245))
   const w=d*(1+(low?0:.075*a))
   p={x:mix(box.x,goal.x,u),y:mix(box.y,goal.y,u)-(low?0:16*s*a),w,h:w*.891,
    angle:low?0:(z<2?-.066:.066)*a,target:t>start+437?z:-1}
  }
  const step=after?pack?'pack':'land':live.back?live.mistake?'wrong':'back':p?'drag':
   scan&&(live.scanning||scanAge<752)?(scanAge<=0&&!live.scanning?'hidden':'scan'):'ready'
  const info={box,step,age,held:p||null,score,combo,z:visible?z:null,packed:pack,
   particles:0,travel,clock:null,hover:p&&!live.back?p.target:-1,points:after?bonus.score:0,visible}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  plate(false);im.mark('meter')
  const hud=root.MeterFX.draw(g,im,{...o.hud,score,combo,seconds:o.hud.seconds-t/1000,
   packed:o.hud.packed+Number(pack),reduced:low,playback})
  info.pause=hud.pause
im.mark('motion');  root.BeltFX.draw(g,im,{o,travel,reduced:low})
im.mark('scale');  if(o.scale)root.WeighFX.draw(g,im,{rect:o.scale,ms:-1,locked:false,reduced:low})
  if(interactive&&!after&&!p&&!live.back)card(g,o,live.message?'放'+row.name+'列':step==='hidden'?'点问号':step==='scan'?'扫码中':'拖'+row.name+'件',live.message)
im.mark('actor');  root.ShiftFX.draw(g,im,{...o.actor,t,look:p?p.x/W*2-1:.33,dragging:!!p,ms:pack?age:-1,reduced:low})
im.mark('stock');  for(let i=0;i<stock.length;i++){
im.mark('signs');   face(g,im,o,i)
im.mark('stock');   const n=stock[i]
   if(i===z&&pack){
im.mark('pack');    info.particles=root.PackFX.draw(g,im,{ms:age,cells:L.cells[z],boxes:Array(n+1).fill(im['parcel'+z]),boxW:L.boxW,reduced:low,budget:12})
    continue
   }
   for(let j=0;j<n;j++)drawParcel(g,im,place(o,i,j),i)
   if(i===info.hover)root.SlotFX.rim(g,L.cells[i][n])
  }
im.mark('arrivals');  for(const [at,i]of row.queue){
   const x=W*at-(t-start)/1000*W*940/1080/l.seconds
   if(x>-l.boxW/2&&x<W+l.boxW/2)drawParcel(g,im,{...box,x},i)
  }
im.mark('placed');  if(after){
   if(!pack){
    const pulse=low||age>=230?0:age<62?ease(age/62):age<152?1-1.34*ease((age-62)/90):-.34*(1-ease((age-152)/78))
    const h=goal.h*(1-.085*pulse)
    drawParcel(g,im,{...goal,y:goal.y+(goal.h-h)/2,w:goal.w*(1+.06*pulse),h},z)
    if(age<380){
     g.save();g.globalAlpha*=1-ease((age-235)/145)
     const d=min(18*s,goal.w*.4)
     center(g,im.check,goal.x+goal.w*.348,goal.y-goal.h*.286,d)
     g.restore()
    }
   }
   const [x,y,w]=L.cells[z].at(-1),tw=pack?max(78,w+7):w
im.mark('receipt');   info.receipt=root.TicketFX.draw(g,im,{ms:age,x:x+(w-tw)/2,y,w:tw,h:56*s,points:bonus.score,packed:pack,chain:1,multiplier:1,reduced:low})
  }else{
im.mark('parcel');   const a=p||(live.touch&&!low?{...box,y:box.y+1.5*s,h:box.h-2*s}:box)
   g.save();g.globalAlpha*=a.alpha??1
   if(!p)center(g,im.contact,box.x,l.foot,box.w*1.16,box.w*.13)
   else center(g,im.hover,a.x,a.y+a.h*.49,a.w*1.26,a.w*.28)
   if(scan)root.ScanFX.draw(g,im,{...a,zone:2,ms:scanAge,reduced:low})
   else if(urgent){
    const left=4.552-l.seconds*row.progress-(t-start)/1000
    info.clock=root.UrgentFX.draw(g,im,{o,...a,pic:im.parcel1,left,total:4.552,dragging:!!p,reduced:low})
   }else drawParcel(g,im,a,z,false)
   if(live.touch&&low)root.SlotFX.rim(g,[a.x-a.w*.52,a.y-a.h*.54,a.w*1.04,a.h*1.08])
   if(p)high(g,o,im,plate,p)
   g.restore()
   if(live.message&&live.bad>=0){
    const [x,y,w,h]=L.cells[live.bad][stock[live.bad]]
    center(g,im.error,x+w/2,y+h/2,min(24*s,h*.71))
   }
  }
  g.restore()
  return info
 }
 const api={...story,unpack,render,place}
 root.PromoFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
DispatchEngines.promo=globalThis.PromoFX
})({},DispatchGallery.data.promo)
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
;(function(root){
 // Coordinates here refer to the selected frame at the moment of pickup.
 const rows={
  single:{level:42,item:0,lane:0,progress:.32,stock:[4,2,1,3,2],queue:[[.154,7],[.315,14],[.49,17]],name:'单带五列',title:'同城鲜活 · 清晨到货',tip:'把白角标记的包裹拖到对应类别。生鲜列还差一件就能封箱。'},
  lower:{level:51,item:6,lane:1,progress:.32,stock:[2,2,3,1,2],queue:[[.154,2],[.315,16],[.49,10]],other:[14,9,3,5],name:'双带五列',title:'双带 · 下层来件',tip:'看下方传送带，按面单上的商品找类别。试着从上层包裹间穿过，检查拖起时的遮挡。'},
  twin:{level:56,item:23,lane:0,progress:.32,stock:[3,2,1,3,2,2],queue:[[.154,17],[.315,21],[.49,8]],other:[3,5,12,13],name:'双带六列',title:'双带 · 六列满铺',tip:'上层白角标出本次试件。下层并排放了玫瑰和向日葵，可切到灰阶对照花心与轮廓。'}
 }
 const timing=()=>({start:860,land:1760,duration:3200})
 const marks=()=>[[350,'来件'],[860,'拿取'],[1440,'对位'],[1760,'落位'],[2060,'回执']]
 const hit=([x,y,w,h],a,b)=>a>=x&&b>=y&&a<x+w&&b<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(a=>hit(a,x,y))
 function boxAt(o,id,t,graced){
  const {start}=timing(id),lane=o.lanes[rows[id].lane],span=o.W*940/1080
  const x=o.hero.x+span*(Math.max(0,start-t)/1000/lane.seconds+(graced?.2:0))
  return {...o.hero,x}
 }
 const api={rows,timing,marks,hit,target,boxAt,files:{}}
 root.FreshStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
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
// Composition for B06b. The inputs are review timings, not live gameplay.
;(function(root){
 const story=root.FreshStory
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,p)=>a+(b-a)*p
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function unpack(im,atlas,make){
  for(const [k,[x,y,w,h]] of Object.entries(atlas.sprites)){
   if(!/^(symbol|plaque|parcel)/.test(k))continue
   const c=make(w,h)
   c.getContext('2d').drawImage(im.atlas,x,y,w,h,0,0,w,h)
   im[k]=c
  }
 }
 function place(o,z,r){
  const [x,y,w,h]=o.layout.cells[z][r],d=o.layout.boxW
  return {x:x+w*.5,y:y+h-.4455*d-.65,w:d,h:d*.891}
 }
 function drawParcel(g,im,p,i,base=true){
  const {x,y,w,h,angle=0}=p
  if(base)center(g,im.contact,x,y+h/2,w*1.12,w*.14)
  g.save();g.translate(x,y);g.rotate(angle)
  center(g,im['parcel'+i],0,0,w,h)
  g.restore()
 }
 function face(g,im,o,i){
  root.FreshSign.draw(g,im,o.layout.heads[i],i,o.rack.labels[i])
 }
 function high(g,o,im,plate,p){
  root.SlotFX.foreground(g,plate,o,p.y,p.h*.56)
  if(!im.hide.signs)for(const [i,[,y,,h]]of o.layout.heads.entries()){
   if(p.y+p.h*.56>y&&p.y-p.h*.56<y+h)face(g,im,o,i)
  }
 }
 function corners(g,p,s){
  g.save();g.translate(p.x,p.y)
  for(let i=0;i<4;i++){
   g.save();g.scale(i&1?-1:1,i&2?-1:1)
   const x=p.w/2+2*s,y=p.h/2+1.7*s
   g.beginPath();g.moveTo(x,y-8*s);g.quadraticCurveTo(x,y,x-5*s,y);g.lineTo(x-8*s,y)
   g.lineCap='round';g.strokeStyle='#66361ebb';g.lineWidth=4*s;g.stroke()
   g.strokeStyle='#fffef0';g.lineWidth=2.25*s;g.stroke();g.restore()
  }
  g.restore()
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {W,H,s,layout:L}=o,plate=im[o.plate],row=story.rows[id],l=o.lanes[row.lane]
  const item=live.item??row.item,z=item>>2,{stock}=row,{land,start}=story.timing(id),age=t-land,after=age>=0
  const visible=true,interactive=live.interactive
  const receipt=live.wrong?(live.graced?'retry':'wrongOnly'):(live.graced?'back':'direct')
  const bonus=o.rewards[z][receipt]
  const pack=after&&!!bonus.packed
  const combo=after?bonus.combo:live.wrong?0:o.hud.combo
  const score=o.hud.score+(after?bonus.score:0)
  const box=story.boxAt(o,id,t,live.graced),goal=place(o,z,stock[z])
  const travel=t/1000*W*940/1080/l.seconds
  const dragging=!interactive&&t>=start&&!after
  let p=live.drag
  if(dragging){
   const u=ease((t-start)/900),a=sin(u*PI),d=mix(box.w,goal.w,ease((t-start-650)/245))
   const w=d*(1+(low?0:.075*a))
   p={x:mix(box.x,goal.x,u),y:mix(box.y,goal.y,u)-(low?0:16*s*a),w,h:w*.891,
    angle:low?0:(z<2?-.066:.066)*a,target:t>start+437?z:-1}
  }
  const step=after?pack?'pack':'land':live.back?live.mistake?'wrong':'back':p?'drag':'ready'
  const info={item,neighbors:[],box,step,age,held:p||null,score,combo,z:visible?z:null,packed:pack,
   particles:0,travel,clock:null,hover:p&&!live.back?p.target:-1,points:after?bonus.score:0,visible}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  plate(false);im.mark('meter')
  const hud=root.MeterFX.draw(g,im,{...o.hud,score,combo,seconds:o.hud.seconds-t/1000,
   packed:o.hud.packed+Number(pack),reduced:low,playback})
  info.pause=hud.pause
im.mark('motion');  root.BeltFX.draw(g,im,{o,travel,reduced:low})
im.mark('scale');  if(o.scale)root.WeighFX.draw(g,im,{rect:o.scale,ms:-1,locked:false,reduced:low})
im.mark('bin');  root.ReturnFX.draw(g,im,{rect:o.bin,ms:-1,reduced:low})
  const stored=(i,j)=>i*4+(j+[1,0,1,0,2,0][i])%4
im.mark('stock');  for(let i=0;i<stock.length;i++){
im.mark('signs');   face(g,im,o,i)
im.mark('stock');   const n=stock[i]
   if(i===z&&pack){
im.mark('pack');    info.particles=root.PackFX.draw(g,im,{ms:age,cells:L.cells[z],boxes:Array.from({length:n+1},(_,j)=>im['parcel'+(j===n?item:stored(z,j))]),boxW:L.boxW,reduced:low,budget:12})
    continue
   }
   for(let j=0;j<n;j++)drawParcel(g,im,place(o,i,j),stored(i,j))
   if(i===info.hover)root.SlotFX.rim(g,L.cells[i][n])
  }
  function neighbor(at,i,lane){
   const x=W*at-(t-start)/1000*W*940/1080/lane.seconds
   if(x<=-lane.boxW/2||x>=W+lane.boxW/2)return
   const other={...box,x,y:lane.cy}
   info.neighbors.push(other)
   drawParcel(g,im,other,lane===l&&i===item?(i^1):i)
  }
im.mark('arrivals');  for(const [at,i]of row.queue)neighbor(at,i,l)
  if(row.other)row.other.forEach((i,j)=>neighbor(.212+.19*j,i,o.lanes[1-row.lane]))
im.mark('placed');  if(after){
   if(!pack){
    const pulse=low||age>=230?0:age<62?ease(age/62):age<152?1-1.34*ease((age-62)/90):-.34*(1-ease((age-152)/78))
    const h=goal.h*(1-.085*pulse)
    drawParcel(g,im,{...goal,y:goal.y+(goal.h-h)/2,w:goal.w*(1+.06*pulse),h},item)
    if(age<380){
     g.save();g.globalAlpha*=1-ease((age-235)/145)
     const d=min(18*s,goal.w*.4)
     center(g,im.check,goal.x+goal.w*.348,goal.y-goal.h*.286,d)
     g.restore()
    }
   }
   const [x,y,w]=L.cells[z].at(-1),tw=pack?max(78,w+7):w
im.mark('receipt');   info.receipt=root.TicketFX.draw(g,im,{ms:age,x:x+(w-tw)/2,y,w:tw,h:56*s,points:bonus.score,packed:pack,chain:1,multiplier:1,reduced:low})
  }else{
im.mark('parcel');   const a=p||(live.touch&&!low?{...box,y:box.y+1.5*s,h:box.h-2*s}:box)
   g.save();g.globalAlpha*=a.alpha??1
   if(!p)center(g,im.contact,box.x,l.foot,box.w*1.16,box.w*.13)
   else center(g,im.hover,a.x,a.y+a.h*.49,a.w*1.26,a.w*.28)
   drawParcel(g,im,a,item,false)
   if(interactive&&!p)corners(g,a,s)
   if(live.touch&&low)root.SlotFX.rim(g,[a.x-a.w*.52,a.y-a.h*.54,a.w*1.04,a.h*1.08])
   if(p)high(g,o,im,plate,p)
   g.restore()
   if(live.message&&live.bad>=0){
    const [x,y,w,h]=L.cells[live.bad][stock[live.bad]]
    center(g,im.error,x+w/2,y+h/2,min(24*s,h*.71))
   }
  }
  g.restore()
  return info
 }
 const api={...story,unpack,render,place}
 root.FreshFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
DispatchEngines.fresh=globalThis.FreshFX
})({},DispatchGallery.data.fresh)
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
;(function(root){
 // Coordinates here refer to the selected frame at the moment of pickup.
 const rows={
  open:{level:61,item:10,lane:1,progress:.32,stock:[2,1,2,3,1,2],queue:[[.154,22],[.315,3],[.486,-1]],other:[7,16,12,9],name:'普通盲盒',title:'盲盒上架',tip:'下带白角标出本次试件。掀盖盒上印着小熊，可以直接拖动。旁边的问号是待扫码件。'},
  scan:{level:70,item:10,lane:0,progress:.32,stock:[2,3,5,2,1,2],queue:[[.154,4],[.315,15],[.486,10]],other:[2,8,17,21],name:'扫码揭示',title:'问号里装着什么',tip:'轻点上带白角内的问号。贴纸揭开后，按看到的单品找类别。只有问号需要扫码。'},
  rush:{level:80,item:23,lane:1,progress:.32,stock:[4,2,3,4,3,3],queue:[[.154,11],[.315,0],[.486,21]],other:[5,18,19,17],name:'临界警报',title:'夜市收摊前',tip:'看下带的圆形唱片和带盒影碟。试试灰阶，观察灯串、倒计时与红色警报能否分清。'}
 }
 const timing=()=>({scan:320,reveal:920,start:1260,land:2160,duration:3600})
 const marks=id=>id==='scan'?[[320,'扫码'],[919,'揭开前'],[920,'显形'],[1650,'拖起'],[2410,'回执']]:
  [[480,'来件'],[1260,'拿取'],[1840,'对位'],[2160,'落位'],[2460,'回执']]
 const hit=([x,y,w,h],a,b)=>a>=x&&b>=y&&a<x+w&&b<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(a=>hit(a,x,y))
 function boxAt(o,id,t,graced){
  const {start}=timing(id),lane=o.lanes[rows[id].lane],span=o.W*940/1080
  const x=o.hero.x+span*(Math.max(0,start-t)/1000/lane.seconds+(graced?.2:0))
  return {...o.hero,x}
 }
 const api={rows,timing,marks,hit,target,boxAt,files:{}}
 root.NightStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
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
// Composition for B06c. The inputs are review timings, not live gameplay.
;(function(root){
 const story=root.NightStory
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,p)=>a+(b-a)*p
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function unpack(im,atlas,make){
  for(const [k,[x,y,w,h]] of Object.entries(atlas.sprites)){
   if(!/^(symbol|plaque|parcel)/.test(k))continue
   const c=make(w,h)
   c.getContext('2d').drawImage(im.atlas,x,y,w,h,0,0,w,h)
   im[k]=c
   if(k.startsWith('parcel'))im['scanZone'+k.slice(6)]=c
  }
 }
 function place(o,z,r){
  const [x,y,w,h]=o.layout.cells[z][r],d=o.layout.boxW
  return {x:x+w*.5,y:y+h-.4455*d-.65,w:d,h:d*.891}
 }
 function drawParcel(g,im,p,i,base=true){
  const {x,y,w,h,angle=0}=p
  if(base)center(g,im.contact,x,y+h/2,w*1.12,w*.14)
  g.save();g.translate(x,y);g.rotate(angle)
  center(g,im['parcel'+i],0,0,w,h)
  g.restore()
 }
 function face(g,im,o,i){
  root.FreshSign.draw(g,im,o.layout.heads[i],i,o.rack.labels[i])
 }
 function high(g,o,im,plate,p){
  root.SlotFX.foreground(g,plate,o,p.y,p.h*.56)
  if(!im.hide.signs)for(const [i,[,y,,h]]of o.layout.heads.entries()){
   if(p.y+p.h*.56>y&&p.y-p.h*.56<y+h)face(g,im,o,i)
  }
 }
 function corners(g,p,s){
  g.save();g.translate(p.x,p.y)
  for(let i=0;i<4;i++){
   g.save();g.scale(i&1?-1:1,i&2?-1:1)
   const x=p.w/2+2*s,y=p.h/2+1.7*s
   g.beginPath();g.moveTo(x,y-8*s);g.quadraticCurveTo(x,y,x-5*s,y);g.lineTo(x-8*s,y)
   g.lineCap='round';g.strokeStyle='#66361ebb';g.lineWidth=4*s;g.stroke()
   g.strokeStyle='#fffef0';g.lineWidth=2.25*s;g.stroke();g.restore()
  }
  g.restore()
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {W,H,s,layout:L}=o,plate=im[o.plate],row=story.rows[id],l=o.lanes[row.lane]
  const item=live.item??row.item,z=item>>2,{stock}=row,{land,start}=story.timing(id),age=t-land,after=age>=0
  const times=story.timing(),scan=id==='scan',interactive=live.interactive
  const waiting=scan&&(t<times.scan||(interactive&&!live.scanning&&t===times.scan))
  const visible=!scan||t>=times.reveal
  const scanAge=waiting?-1:t-times.scan
  const receipt=live.wrong?(live.graced?'retry':'wrongOnly'):(live.graced?'back':'direct')
  const bonus=o.rewards[z][receipt]
  const pack=after&&!!bonus.packed
  const combo=after?bonus.combo:live.wrong?0:o.hud.combo
  const score=o.hud.score+(after?bonus.score:0)
  const box=story.boxAt(o,id,t,live.graced),goal=place(o,z,stock[z])
  const travel=t/1000*W*940/1080/l.seconds
  const dragging=!interactive&&t>=start&&!after
  let p=live.drag
  if(dragging){
   const u=ease((t-start)/900),a=sin(u*PI),d=mix(box.w,goal.w,ease((t-start-650)/245))
   const w=d*(1+(low?0:.075*a))
   p={x:mix(box.x,goal.x,u),y:mix(box.y,goal.y,u)-(low?0:16*s*a),w,h:w*.891,
    angle:low?0:(z<2?-.066:.066)*a,target:t>start+437?z:-1}
  }
  const step=after?pack?'pack':'land':live.back?live.mistake?'wrong':'back':p?'drag':waiting?'hidden':!visible?'scan':'ready'
  const info={item:visible?item:null,neighbors:[],box,step,age,held:p||null,score,combo,z:visible?z:null,packed:pack,
   particles:0,travel,clock:null,hover:p&&!live.back?p.target:-1,points:after?bonus.score:0,visible}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  plate(false);im.mark('meter')
  const hud=root.MeterFX.draw(g,im,{...o.hud,score,combo,seconds:o.hud.seconds-t/1000,
   packed:o.hud.packed+Number(pack),reduced:low,playback})
  info.pause=hud.pause;info.danger=hud.danger;info.urgent=hud.urgent
im.mark('motion');  root.BeltFX.draw(g,im,{o,travel,reduced:low})
im.mark('scale');  if(o.scale)root.WeighFX.draw(g,im,{rect:o.scale,ms:-1,locked:false,reduced:low})
im.mark('bin');  root.ReturnFX.draw(g,im,{rect:o.bin,ms:-1,reduced:low})
  const stored=(i,j)=>i*4+(j+[1,0,1,0,2,0][i])%4
im.mark('stock');  for(let i=0;i<stock.length;i++){
im.mark('signs');   face(g,im,o,i)
im.mark('stock');   const n=stock[i]
   if(i===z&&pack){
im.mark('pack');    info.particles=root.PackFX.draw(g,im,{ms:age,cells:L.cells[z],boxes:Array.from({length:n+1},(_,j)=>im['parcel'+(j===n?item:stored(z,j))]),boxW:L.boxW,reduced:low,budget:12})
    continue
   }
   for(let j=0;j<n;j++)drawParcel(g,im,place(o,i,j),stored(i,j))
   if(i===info.hover)root.SlotFX.rim(g,L.cells[i][n])
  }
  function neighbor(at,i,lane){
   const x=W*at-(t-start)/1000*W*940/1080/lane.seconds
   if(x<=-lane.boxW/2||x>=W+lane.boxW/2)return
   const other={...box,x,y:lane.cy}
   info.neighbors.push(other)
   if(i===-1){
    center(g,im.contact,x,lane.foot,other.w*1.12,other.w*.14)
    root.ScanFX.draw(g,im,{...other,ms:-1,reduced:low})
   }else drawParcel(g,im,other,i)
  }
im.mark('arrivals');  for(const [at,i]of row.queue)neighbor(at,i,l)
  if(row.other)row.other.forEach((i,j)=>neighbor(.147+.19*j,i,o.lanes[1-row.lane]))
im.mark('placed');  if(after){
   if(!pack){
    const pulse=low||age>=230?0:age<62?ease(age/62):age<152?1-1.34*ease((age-62)/90):-.34*(1-ease((age-152)/78))
    const h=goal.h*(1-.085*pulse)
    drawParcel(g,im,{...goal,y:goal.y+(goal.h-h)/2,w:goal.w*(1+.06*pulse),h},item)
    if(age<380){
     g.save();g.globalAlpha*=1-ease((age-235)/145)
     const d=min(18*s,goal.w*.4)
     center(g,im.check,goal.x+goal.w*.348,goal.y-goal.h*.286,d)
     g.restore()
    }
   }
   const [x,y,w]=L.cells[z].at(-1),tw=pack?max(78,w+7):w
im.mark('receipt');   info.receipt=root.TicketFX.draw(g,im,{ms:age,x:x+(w-tw)/2,y,w:tw,h:56*s,points:bonus.score,packed:pack,chain:1,multiplier:1,reduced:low})
  }else{
im.mark('parcel');   const a=p||(live.touch&&!low?{...box,y:box.y+1.5*s,h:box.h-2*s}:box)
   g.save();g.globalAlpha*=a.alpha??1
   if(!p)center(g,im.contact,box.x,l.foot,box.w*1.16,box.w*.13)
   else center(g,im.hover,a.x,a.y+a.h*.49,a.w*1.26,a.w*.28)
   if(scan)root.ScanFX.draw(g,im,{...a,zone:item,ms:scanAge,reduced:low})
   else drawParcel(g,im,a,item,false)
   if(interactive&&!p)corners(g,a,s)
   if(live.touch&&low)root.SlotFX.rim(g,[a.x-a.w*.52,a.y-a.h*.54,a.w*1.04,a.h*1.08])
   if(p)high(g,o,im,plate,p)
   g.restore()
   if(live.message&&live.bad>=0){
    const [x,y,w,h]=L.cells[live.bad][stock[live.bad]]
    center(g,im.error,x+w/2,y+h/2,min(24*s,h*.71))
   }
  }
  g.restore()
  return info
 }
 const api={...story,unpack,render,place}
 root.NightFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
DispatchEngines.night=globalThis.NightFX
})({},DispatchGallery.data.night)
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
;(function(root){
 // Coordinates here refer to the selected frame at the moment of pickup.
 const rows={
  arrival:{level:81,item:7,lane:1,progress:.32,stock:[2,2,3,1,3,2],queue:[[.154,12],[.315,20],[.49,17]],other:[6,19,1,23],name:'云仓来件',title:'奶茶送哪一列',tip:'拖动下带白角内的奶茶。看柜头的类别，试试你在鲜活驿站记住的归类是否还适用。'},
  finale:{level:99,item:10,lane:0,progress:.32,stock:[3,4,5,2,3,3],queue:[[.154,13],[.315,16],[.49,22]],other:[14,18,2,21],name:'六列发货',title:'手柄到了末关',tip:'从上带取手柄，按云仓的分类补满最后一格。注意头顶取货臂、警报和包装的前后层次。'},
  brisk:{level:0,item:4,lane:0,progress:.32,stock:[2,1,2],queue:[[.145,0],[.31,11],[.48,7]],name:'轻快解压',title:'三列慢慢收',tip:'这里只有美妆、美食和数码。把单带上的汉堡放进柜格，比较单件汉堡和柜头的整盘图案。'}
 }
 const timing=()=>({start:860,land:1760,duration:3200})
 const marks=()=>[[350,'来件'],[860,'拿取'],[1440,'对位'],[1760,'落位'],[2060,'回执']]
 const hit=([x,y,w,h],a,b)=>a>=x&&b>=y&&a<x+w&&b<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(a=>hit(a,x,y))
 function boxAt(o,id,t,graced){
  const {start}=timing(id),lane=o.lanes[rows[id].lane],span=o.W*940/1080
  const x=o.hero.x+span*(Math.max(0,start-t)/1000/lane.seconds+(graced?.2:0))
  return {...o.hero,x}
 }
 const api={rows,timing,marks,hit,target,boxAt,files:{}}
 root.MegaStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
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
// Composition for B06d. The inputs are review timings, not live gameplay.
;(function(root){
 const story=root.MegaStory
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,p)=>a+(b-a)*p
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function unpack(im,atlas,make){
  for(const [k,[x,y,w,h]] of Object.entries(atlas.sprites)){
   if(!/^(symbol|plaque|parcel)/.test(k))continue
   const c=make(w,h)
   c.getContext('2d').drawImage(im.atlas,x,y,w,h,0,0,w,h)
   im[k]=c
  }
 }
 function place(o,z,r){
  const [x,y,w,h]=o.layout.cells[z][r],d=o.layout.boxW
  return {x:x+w*.5,y:y+h-.4455*d-.65,w:d,h:d*.891}
 }
 function drawParcel(g,im,p,i,base=true){
  const {x,y,w,h,angle=0}=p
  if(base)center(g,im.contact,x,y+h/2,w*1.12,w*.14)
  g.save();g.translate(x,y);g.rotate(angle)
  center(g,im['parcel'+i],0,0,w,h)
  g.restore()
 }
 function face(g,im,o,i){
  root.FreshSign.draw(g,im,o.layout.heads[i],i,o.rack.labels[i])
 }
 function high(g,o,im,plate,p){
  root.SlotFX.foreground(g,plate,o,p.y,p.h*.56)
  if(!im.hide.signs)for(const [i,[,y,,h]]of o.layout.heads.entries()){
   if(p.y+p.h*.56>y&&p.y-p.h*.56<y+h)face(g,im,o,i)
  }
 }
 function corners(g,p,s){
  g.save();g.translate(p.x,p.y)
  for(let i=0;i<4;i++){
   g.save();g.scale(i&1?-1:1,i&2?-1:1)
   const x=p.w/2+2*s,y=p.h/2+1.7*s
   g.beginPath();g.moveTo(x,y-8*s);g.quadraticCurveTo(x,y,x-5*s,y);g.lineTo(x-8*s,y)
   g.lineCap='round';g.strokeStyle='#66361ebb';g.lineWidth=4*s;g.stroke()
   g.strokeStyle='#fffef0';g.lineWidth=2.25*s;g.stroke();g.restore()
  }
  g.restore()
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {W,H,s,layout:L}=o,plate=im[o.plate],row=story.rows[id],l=o.lanes[row.lane]
  const item=live.item??row.item,z=item>>2,{stock}=row,{land,start}=story.timing(id),age=t-land,after=age>=0
  const visible=true,interactive=live.interactive
  const receipt=live.wrong?(live.graced?'retry':'wrongOnly'):(live.graced?'back':'direct')
  const bonus=o.rewards[z][receipt]
  const pack=after&&!!bonus.packed
  const combo=after?bonus.combo:live.wrong?0:o.hud.combo
  const score=o.hud.score+(after?bonus.score:0)
  const box=story.boxAt(o,id,t,live.graced),goal=place(o,z,stock[z])
  const travel=t/1000*W*940/1080/l.seconds
  const dragging=!interactive&&t>=start&&!after
  let p=live.drag
  if(dragging){
   const u=ease((t-start)/900),a=sin(u*PI),d=mix(box.w,goal.w,ease((t-start-650)/245))
   const w=d*(1+(low?0:.075*a))
   p={x:mix(box.x,goal.x,u),y:mix(box.y,goal.y,u)-(low?0:16*s*a),w,h:w*.891,
    angle:low?0:(z<2?-.066:.066)*a,target:t>start+437?z:-1}
  }
  const step=after?pack?'pack':'land':live.back?live.mistake?'wrong':'back':p?'drag':'ready'
  const info={item,neighbors:[],box,step,age,held:p||null,score,combo,z:visible?z:null,packed:pack,
   particles:0,travel,clock:null,hover:p&&!live.back?p.target:-1,points:after?bonus.score:0,visible}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  plate(false);im.mark('meter')
  const hud=root.MeterFX.draw(g,im,{...o.hud,score,combo,seconds:o.hud.seconds-t/1000,
   packed:o.hud.packed+Number(pack),reduced:low,playback})
  info.pause=hud.pause;info.danger=hud.danger;info.urgent=hud.urgent
im.mark('motion');  root.BeltFX.draw(g,im,{o,travel,reduced:low})
im.mark('scale');  if(o.scale)root.WeighFX.draw(g,im,{rect:o.scale,ms:-1,locked:false,reduced:low})
im.mark('bin');  if(o.bin)root.ReturnFX.draw(g,im,{rect:o.bin,ms:-1,reduced:low})
  const stored=(i,j)=>i*4+(j+[1,1,3,1,2,1][i])%4
im.mark('stock');  for(let i=0;i<stock.length;i++){
im.mark('signs');   face(g,im,o,i)
im.mark('stock');   const n=stock[i]
   if(i===z&&pack){
im.mark('pack');    info.particles=root.PackFX.draw(g,im,{ms:age,cells:L.cells[z],boxes:Array.from({length:n+1},(_,j)=>im['parcel'+(j===n?item:stored(z,j))]),boxW:L.boxW,reduced:low,budget:12})
    continue
   }
   for(let j=0;j<n;j++)drawParcel(g,im,place(o,i,j),stored(i,j))
   if(i===info.hover)root.SlotFX.rim(g,L.cells[i][n])
  }
  function neighbor(at,i,lane){
   const x=W*at-(t-start)/1000*W*940/1080/lane.seconds
   if(x<=-lane.boxW/2||x>=W+lane.boxW/2)return
   const other={...box,x,y:lane.cy}
   info.neighbors.push(other)
   drawParcel(g,im,other,lane===l&&i===item?(i^1):i)
  }
im.mark('arrivals');  for(const [at,i]of row.queue)neighbor(at,i,l)
  if(row.other)row.other.forEach((i,j)=>neighbor(.146+.19*j,i,o.lanes[1-row.lane]))
im.mark('placed');  if(after){
   if(!pack){
    const pulse=low||age>=230?0:age<62?ease(age/62):age<152?1-1.34*ease((age-62)/90):-.34*(1-ease((age-152)/78))
    const h=goal.h*(1-.085*pulse)
    drawParcel(g,im,{...goal,y:goal.y+(goal.h-h)/2,w:goal.w*(1+.06*pulse),h},item)
    if(age<380){
     g.save();g.globalAlpha*=1-ease((age-235)/145)
     const d=min(18*s,goal.w*.4)
     center(g,im.check,goal.x+goal.w*.348,goal.y-goal.h*.286,d)
     g.restore()
    }
   }
   const [x,y,w]=L.cells[z].at(-1),tw=pack?max(78,w+7):w
im.mark('receipt');   info.receipt=root.TicketFX.draw(g,im,{ms:age,x:x+(w-tw)/2,y,w:tw,h:56*s,points:bonus.score,packed:pack,chain:1,multiplier:1,reduced:low})
  }else{
im.mark('parcel');   const a=p||(live.touch&&!low?{...box,y:box.y+1.5*s,h:box.h-2*s}:box)
   g.save();g.globalAlpha*=a.alpha??1
   if(!p)center(g,im.contact,box.x,l.foot,box.w*1.16,box.w*.13)
   else center(g,im.hover,a.x,a.y+a.h*.49,a.w*1.26,a.w*.28)
   drawParcel(g,im,a,item,false)
   if(interactive&&!p)corners(g,a,s)
   if(live.touch&&low)root.SlotFX.rim(g,[a.x-a.w*.52,a.y-a.h*.54,a.w*1.04,a.h*1.08])
   if(p)high(g,o,im,plate,p)
   g.restore()
   if(live.message&&live.bad>=0){
    const [x,y,w,h]=L.cells[live.bad][stock[live.bad]]
    center(g,im.error,x+w/2,y+h/2,min(24*s,h*.71))
   }
  }
  g.restore()
  return info
 }
 const api={...story,unpack,render,place}
 root.MegaFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
'use strict'
// Draw the genuine packaging from the source batch alongside the new shelf binding.
;(function(root){
 function draw(canvas,im,list){
  const g=canvas.getContext('2d')
  g.setTransform(canvas.width/338,0,0,canvas.height/328,0,0)
  g.imageSmoothingQuality='high';g.fillStyle='#12293a';g.fillRect(0,0,338,328)
  const label=(t,x,y,d=14,col='#f3fbff')=>{
   g.fillStyle=col;g.font='bold '+d+'px "Microsoft YaHei","PingFang SC",sans-serif'
   g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)
  }
  for(const [n,x]of [['商品',25],['来源',67],['原主题',141],['超级云仓',270]])label(n,x,17,13,'#a5e5e3')
  const order=[7,10,5,8,9,0]
  for(const [j,i]of order.entries()){
   const a=list.find(v=>v.i===i),y=56+j*49
   g.fillStyle=j%2?'#1c384b':'#233f52'
   g.fillRect(0,y-24,338,48)
   label(a.name,25,y);label(a.from,67,y,13,'#c9dbe4')
   g.drawImage(im['earlier'+i],86,y-17,38,34)
   g.drawImage(im['heading'+i],128,y-12.5,60,25)
   label('→',201,y,17,a.old!==a.now?'#ffcf72':'#b6d0dc')
   root.FreshSign.draw(g,im,[214,y-12.5,60,25],a.target,a.now)
   g.drawImage(im['parcel'+i],286,y-17,38,34)
  }
 }
 root.MegaCompare={draw}
 if(typeof module==='object'&&module.exports)module.exports=root.MegaCompare
})(globalThis)

})();
DispatchEngines.mega=globalThis.MegaFX
})({},DispatchGallery.data.mega)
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

})();
(function(){
'use strict'
// ENV-06. The caller supplies the theme badge and the daily ID. Neither date,
// seed, scores nor any game interaction belongs to this art component.
;(function(root){
 const base='../../../../../B01/v0.0.1/foundation/png/'
 const files={
  dayWood:base+'plaque.png',dayPaper:base+'paper.png',
  dayView:'../mobile/windows.webp',dayProps:'../mobile/props.webp'
 }
 const cards={
  night_rush:['星夜双十一潮','promo',0,'大件常占两格，易碎件上架后点货架加固'],
  scan_mystery:['盲盒潮玩夜市','night',1,'只点带问号的包裹，扫码后按商品归类'],
  heavy_express:['超级云仓年货潮','mega',2,'把超重件拖到磅秤上，急件要尽快送达'],
  return_storm:['电商售后退货潮','promo',3,'看到退货袋，直接拖进异常箱'],
  dual_turbo:['双带鲜活狂飙夜','fresh',4,'看好上下两条传送带，按商品类别入柜']
 }
 // Texture coordinates use the two-pixel guard around each independently baked part.
 const parts={large:[4,4,180,161],fragile:[192,4,180,161],blindbox:[380,4,180,161],question:[568,4,180,161],
  heavy:[4,173,180,161],mail:[192,173,180,161],scale:[380,173,372,124],bin:[4,342,372,124],
  belt:[384,342,360,61],fish:[384,411,90,80],tea:[482,411,90,80],rose:[580,411,90,80],capsule:[678,411,90,80]}
 const slices={windows:Object.values(cards).map(([, ,i])=>[4,i*146+4,556,138]),props:Object.values(parts)}
 function nine(g,p,x,y,w,h,n,r,sourceW,sourceH){
  const tx=g.getTransform(),axis=(q,d,a,t)=>[q,q+r,q+d-r,q+d].map(v=>a?(Math.round(v*a+t)-t)/a:v)
  const px=n*p.width/sourceW,py=n*p.height/sourceH
  const u=[0,px,p.width-px,p.width],v=[0,py,p.height-py,p.height]
  const a=axis(x,w,tx.a,tx.e),b=axis(y,h,tx.d,tx.f)
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
   g.drawImage(p,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],a[i],b[j],a[i+1]-a[i],b[j+1]-b[j])
 }
 function type(g,text,x,y,size,limit,bold=false,align='center'){
  g.save()
  g.textAlign=align;g.textBaseline='alphabetic';g.lineJoin='round'
  g.font=(bold?'800 ':'600 ')+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
  g.fillStyle=g.strokeStyle=bold?'#43291e':'#402c21'
  const m=g.measureText(text),dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
  g.lineWidth=(bold?.025:.010)*size
  g.strokeText(text,x,y+dy,limit)
  g.fillText(text,x,y+dy,limit)
  g.restore()
  return m.width
 }
 function draw(g,im,{x=0,y=0,w=312,id,layer}){
  if(!Object.prototype.hasOwnProperty.call(cards,id))throw Error('Unknown daily theme '+id)
  const [title,badge,index,hint]=cards[id]
  const active=n=>!layer||layer===n
  const info={title,badge,id,device:index===2?'scale':index===3?'bin':null,icons:[],x,y,w,h:w*180/312}
  g.save()
  g.translate(x,y);g.scale(w/312,w/312)
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  const s=g.getTransform().a
  function relief(shade,fn){
   g.save()
   g.shadowColor=shade;g.shadowBlur=2.4*s;g.shadowOffsetY=1.6*s;g.shadowOffsetX=.5*s
   fn()
   g.restore()
  }
  function icon(name,cx,bottom,width,angle=0){
   const [sx,sy,sw,sh]=parts[name],height=width*sh/sw
   info.icons.push(name)
   g.save()
   g.translate(cx,bottom-height/2);g.rotate(angle)
   relief('#41211475',()=>g.drawImage(im.dayProps,sx,sy,sw,sh,-width/2,-height/2,width,height))
   g.restore()
  }
  function arrow(){
   g.save()
   g.beginPath();g.moveTo(96,94);g.lineTo(108,94)
   g.moveTo(103,88);g.lineTo(110,94);g.lineTo(103,100)
   g.lineCap=g.lineJoin='round'
   g.strokeStyle='#82432f';g.lineWidth=7;g.stroke()
   g.strokeStyle='#ffedaf';g.lineWidth=3.1;g.stroke()
   g.restore()
  }
  if(active('wood'))nine(g,im.dayWood,0,0,312,180,48,19.2,640,158)
  if(active('paper'))nine(g,im.dayPaper,7,7,298,161,66,14.52,540,390)
  if(active('window')){
   g.save()
   g.beginPath();g.roundRect(17,62,278,69,10)
   g.clip()
   g.drawImage(im.dayView,...slices.windows[index],17,62,278,69)
   g.strokeStyle='#76452566';g.lineWidth=2.2;g.stroke()
   g.restore()
  }
  if(active('props')){
   if(index===0){
    icon('large',113,123,64,-.055)
    icon('fragile',194,122,62,.04)
   }else if(index===1){
    icon('blindbox',112,122,62,-.04)
    icon('question',196,122,62,.04)
   }else if(index===2){
    icon('heavy',58,122,60)
    arrow()
    icon('scale',199,122,150)
   }else if(index===3){
    icon('mail',58,122,60,-.045)
    arrow()
    icon('bin',199,122,150)
   }else{
    icon('belt',175,98,120)
    icon('fish',149,90,29)
    icon('tea',201,90,29)
    icon('belt',137,130,120)
    icon('rose',111,122,29)
    icon('capsule',163,122,29)
   }
  }
  if(active('device')){
   if(index===2)info.deviceWidth=type(g,'磅秤',241.5,94.6,17.7,46,true)
   if(index===3){
    info.deviceWidth=type(g,'异常箱',178,107.1,16.4,64,true)
    info.mailWidth=type(g,'退',58.5,103,24,31,true)
   }
  }
  if(active('badge'))relief('#80401647',()=>g.drawImage(im['badge_'+badge],240,10,49,49))
  if(active('title'))info.titleWidth=type(g,title,24,35,26,208,true,'left')
  if(active('hint'))info.hintWidth=type(g,hint,156,147,14.5,274)
  g.restore()
  return info
 }
 const api={files,draw,slices}
 root.DailyCard=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
'use strict'
// ENV-07. Shared Node / browser painter. Text stays editable and the host
// supplies one of the three ENV-05 badges. No touch target or clock here.
;(function(root){
 const base='../../../../../B01/v0.0.1/foundation/png/'
 const files={pace_easy:'../mobile/easy.png',pace_mild:'../mobile/mild.png',pace_brisk:'../mobile/brisk.png',
  pace_wood:base+'plaque.png',pace_paper:base+'paper.png'}
 const tiers={
  easy:['悠闲','一件一件，慢慢来','社区片区','region',2,3],
  mild:['舒缓','节奏适中，偶尔有大件','电商大促','promo',3,4],
  brisk:['轻快','来件快些，轻拿轻放','超级云仓','mega',3,4]
 }
 // Snap shared slice edges to the same device pixel after caller translation.
 function nine(g,pic,x,y,w,h,pad,rate,originalWidth,originalHeight){
  const t=g.getTransform()
  const axis=(a,w,m,c)=>[a,a+pad*rate,a+w-pad*rate,a+w].map(v=>m?(Math.round(v*m+c)-c)/m:v)
  const X=axis(x,w,t.a,t.e),Y=axis(y,h,t.d,t.f)
  const l=pic.width*pad/originalWidth,r=pic.height*pad/originalHeight
  const sx=[0,l,pic.width-l,pic.width],sy=[0,r,pic.height-r,pic.height]
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
   g.drawImage(pic,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j])
 }
 function text(g,word,x,y,size,color,align='left',weight=700){
  g.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
  g.textAlign=align;g.textBaseline='alphabetic';g.fillStyle=color
  const m=g.measureText(word)
  const baseline=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  if(size>=28){
   g.lineJoin='round';g.strokeStyle=color;g.lineWidth=.55;g.strokeText(word,x,baseline)
  }
  g.fillText(word,x,baseline)
 }
 function shelf(g,cols,rows){
  const w=cols*7+2,h=rows*5+2
  g.save();g.translate(36-w/2,141-h/2)
  g.fillStyle='#694838';g.beginPath();g.roundRect(0,0,w,h,3);g.fill()
  g.fillStyle='#fff3dd'
  for(let a=0;a<cols;a++)for(let b=0;b<rows;b++)g.fillRect(2+a*7,2+b*5,5,3)
  g.restore()
 }
 function draw(g,im,{x=0,y=0,w=312,id}){
  const [name,description,theme,badge,cols,rows]=tiers[id]
  g.save();g.translate(x,y);g.scale(w/312,w/312)
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  nine(g,im.pace_wood,0,0,312,180,48,.4,640,158)
  nine(g,im.pace_paper,7,7,298,161,66,.22,540,390)
  const shadow=g.createRadialGradient(0,0,0,0,0,1)
  shadow.addColorStop(0,'#96521855');shadow.addColorStop(1,'#96521800')
  g.save();g.translate(244,105);g.scale(47,8);g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore()
  g.drawImage(im['badge_'+badge],199,19,90,90)
  g.drawImage(im['pace_'+id],22,25,49,49)
  text(g,name,80,50,32,'#35251f')
  text(g,description,25,94,16,'#694838','left',500)
  g.beginPath();g.setLineDash([4,4]);g.moveTo(25,117);g.lineTo(287,117)
  g.strokeStyle='#b78450';g.lineWidth=1;g.stroke()
  shelf(g,cols,rows)
  text(g,cols+' 列，每列 '+rows+' 格',56,141,16,'#694838')
  text(g,theme,287,141,17,'#35251f','right')
  g.restore()
 }
 const api={files,draw,nine}
 root.RelaxCard=api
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
// B06e illustration timeline. Actions here are review controls, not game inputs.
;(function(root){
 const {min,max,sin,PI}=Math
 const unit=t=>min(1,max(0,t)),ease=t=>(t=unit(t),t*t*(3-2*t)),mix=(a,b,k)=>a+(b-a)*k
 const center=(g,p,x,y,w,h=w)=>g.drawImage(p,x-w/2,y-h/2,w,h)
 function label(g,word,x,y,size,width,ink='#35251f'){
  g.font='bold '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
  g.textAlign='center';g.textBaseline='alphabetic'
  const m=g.measureText(word)
  g.fillStyle=ink;g.fillText(word,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,width)
 }
 function shape(g,x,y,w,h,r,color){
  g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function prepare(im,make){
  // Fit a B06 food label into the flexible middle panel of B05 large parcels.
  const paper=make(264,220),g=paper.getContext('2d')
  g.drawImage(im.foodPaper,0,0,264,220)
  center(g,im.promoSymbol1,132,107,183)
  im.bigFace1=paper
  im.scanZone2=im.nightParcel10
  im.fragZone0=im.promoParcel0
  im.fragZone2=im.megaParcel9
  for(const theme of ['promo','night','mega','fresh']){
   const set=im[theme+'Signs']={}
   for(let i=0;i<4;i++){
    set['plaque'+i]=im[theme+'Plaque'+i]
    set['symbol'+i]=im[theme+'Symbol'+i]
   }
  }
 }
 function cardLayout(o,stage){
  const {W,H,s,inset,bottom,sample:d}=o,relax=d.mode==='relax'
  const w=312*s,h=180*s,x=(W-w)/2,paused=stage==='pause'
  const span=(paused?453:318)*s,top=(inset+43+H-bottom-span)/2
  const y=top+41*s
  const buttons=[]
  function add(act,text,dy,bw,bh,style){
   buttons.push({act,text,style,rect:[(W-bw*s)/2,y+h+dy*s,bw*s,bh*s]})
  }
  if(stage==='play'){
   const h=Math.max(48,Math.round(o.hud.h*.61))
   buttons.push({act:'pause',text:'暂停',rect:[W-53,o.hud.y+Math.round(h/2)-24,48,48]})
  }else if(paused){
   add('resume','继续分拣',14,252,60,'main')
   add('restart',relax?'换到'+d.nextTitle:'重新挑战',82,236,50,'mint')
   add('leave',relax?'结束整理':'返回每日主题',172,188,48,'quiet')
  }else add('start',stage==='end'?'再整理一轮':'开始分拣',20,252,60,'main')
  const board=[x-7*s,y-26*s,w+14*s,h+(paused?272:156)*s]
  const plaque=[W/2-94*s,top-3*s,188*s,46*s]
  return {x,y,w,h,top,buttons,board,plaque}
 }
 function drawButton(g,im,b,s,live,low,d){
  const [x,y,w,h]=b.rect,press=live.press===b.act?live.push||0:0,p=low?0:press
  const main=b.style==='main',mint=b.style==='mint',quiet=!main&&!mint
  g.save();g.translate(x+w/2,y+h/2+p*1.8*s);g.scale(1-.018*p,1-.035*p)
  const shadow=()=>{g.shadowColor='#77371957';g.shadowBlur=4*s;g.shadowOffsetY=2*s}
  g.save();shadow()
  if(main)center(g,im.mainButton,0,0,w*1.045,h*1.35)
  else if(mint)center(g,p>.57?im.downButton:im.altButton,0,0,w,h)
  else center(g,im.board_toast,0,0,w,h)
  g.restore()
  const ink=main?'#35251f':mint?'#234637':'#694838',off=(quiet?-1.5:-2.5)*s,offset=mint&&p>.57?2*s:0
  const thumb=main?im.play:mint?(d.next?im['pace_'+d.next]:im.retry):im.back
  const size=(main?23:mint?20:17)*s
  center(g,thumb,-.5*b.text.length*size-4*s,off+offset,(main?25:mint?32:22)*s)
  label(g,b.text,(quiet?13:main?15:18)*s,off+offset,size,w*.71,ink)
  if(press&&low){
   g.strokeStyle='#643520';g.lineWidth=3*s
   g.beginPath();g.roundRect(-w/2+6*s,-h/2+3*s,w-12*s,h-6*s,h/2);g.stroke()
  }
  g.restore()
 }
 function overlay(g,im,o,stage,live,low,box){
  const {W,H,s,sample:d}=o,{x,y,w,h,buttons,board,plaque}=box
  const relax=d.mode==='relax',pause=stage==='pause'
  g.save()
  // Same single veil, mint back and paper insert as the B01 pause board.
  g.drawImage(im.board_scrim,0,0,W,H)
  im.mark('board');const [bx,by,bw,bh]=board
  g.save()
  g.shadowColor='#391a1177';g.shadowOffsetY=6*s;g.shadowBlur=10*s
  shape(g,bx+3*s,by+4*s,bw-6*s,bh-5*s,24*s,'#49301d')
  g.restore()
  const nine=root.RelaxCard.nine
  nine(g,im.board_frame,bx,by,bw,bh,104,.26*s,606,420)
  nine(g,im.pace_paper,x,by+7*s,w,bh-17*s,78,.26*s,540,390)
  g.save()
  g.shadowColor='#67350e5e';g.shadowOffsetY=3*s;g.shadowBlur=5*s
  shape(g,x+3*s,y+4*s,w-6*s,h-6*s,19*s,'#91522d');g.restore()
  const card=relax?root.RelaxCard:root.DailyCard
  im.mark('card');card.draw(g,im,{x,y,w,id:d.id});im.mark('heading')
  const title=pause?'分拣暂停':stage==='end'?'已结束整理':relax?'解压模式':'每日挑战'
  const cy=plaque[1]+21*s
  g.save()
  g.shadowColor='#69351b5c';g.shadowOffsetY=2*s;g.shadowBlur=4*s
  g.drawImage(im.pace_wood,...plaque)
  for(const side of [-1,1])center(g,im.board_rivet,W/2+side*76*s,cy,11*s)
  g.restore()
  label(g,title,W/2,cy,23*s,126*s)
  im.mark('buttons');for(const b of buttons)drawButton(g,im,b,s,live,low,d)
  im.mark('hint');const hint=pause?(relax?'切换后重新开始':'重开保留当日题目和种子'):
   relax?'不计时，可随时结束整理':d.dateKey.replaceAll('-','.')+'   ·   '+d.seedTag
  const ty=y+h+(pause?149:96)*s
  label(g,hint,W/2,ty,14*s,W*.76,'#694838')
  g.restore()
 }
 function place(o,z,r,big=false){
  const [x,y,w,h]=o.layout.cells[z][r],d=o.layout.boxW
  const height=big?y+h-o.layout.cells[z][r+1][1]-3:d*.891
  return {x:x+w/2,y:y+h-.65-height/2,w:d,h:height}
 }
 function drawParcel(g,im,pic,q,shadow=true){
  const {x,y,w,h,angle=0}=q
  if(shadow)center(g,im.contact,x,y+h/2,w*1.12,w*.14)
  g.save();g.translate(x,y);g.rotate(angle);center(g,pic,0,0,w,h);g.restore()
 }
 function render(g,im,o,id,t,low=false,live={}){
  const {W,H,s,sample:d,layout:L}=o,{z,stock,theme,kind,bonus}=d
  const relax=d.mode==='relax',stage=live.stage||'play',card=cardLayout(o,stage)
  const l=o.lanes[d.lane],plate=im[o.plate],land=1750,age=t-land,drag=t>=1000&&age<0
  const scale=d.scale,bin=d.bin,fragile=kind==='fragile',big=kind==='large',scan=kind==='obscured'
  const done=age>=(scale?800:0),since=age-(scale?800:0)
  const pack=done&&bonus.packed===1
  const seconds=relax?0:d.elapsed+t/1000,score=o.hud.score+(done?bonus.points:0)
  const info={stage,theme,kind,card,seconds,score,pack,done,wrap:fragile&&age>=750,particles:0,
    visible:scan?t>=900:scale?done:true,bin,scale,signs:[],targets:card.buttons}
  const field=theme==='promo'||theme==='region'
  const pic=(i,k=0)=>im[theme+'Parcel'+(field?i:i*4+(k+4)%4)]
  const hero=pic(z,scan?2:fragile?1:scale?3:0)
  const stored=(i,j)=>pic(i,j+[1,0,2,1][i])
  const face=i=>root.FreshSign.draw(g,im[theme+'Signs'],L.heads[i],i,d.labels[i])
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  plate(false);im.mark('meter')
  const meter=root.MeterFX.draw(g,im,{...o.hud,score,combo:done?bonus.combo:o.hud.combo,seconds,
   packed:o.hud.packed+Number(pack),waveAge:t-1000,reduced:low,playback:{press:live.press==='pause'?live.push:0}})
  Object.assign(info,meter)
  const panelH=max(48,Math.round(o.hud.h*.61)),cy=o.hud.y+panelH+3+(o.hud.h-panelH-5)/2
  // The left window jamb stays outside both platform capsules. Keep risk text unoccupied.
  const edge=min(46*s,o.hud.y-o.inset-2)
  info.badge=[9*s,o.hud.y-edge-1,edge,edge]
im.mark('badge');  g.drawImage(im['badge_'+theme],...info.badge)
  if(relax){
   const b=min(31*s,o.hud.h-panelH-1)
   center(g,im['pace_'+id],W*.67+18*s,cy,b)
  }
  const speed=W*940/1080/l.seconds
im.mark('motion');  root.BeltFX.draw(g,im,{o,travel:t/1000*speed,reduced:low})
  const deviceOpts={ms:age,hover:drag&&t>=1450,reduced:low}
im.mark('bin');  if(bin)root.ReturnFX.draw(g,im,{...deviceOpts,rect:o.bin,count:done?2:1})
im.mark('scale');  if(scale)root.WeighFX.draw(g,im,{...deviceOpts,rect:o.scale,locked:false})
im.mark('stock');  for(let i=0;i<stock.length;i++){
im.mark('signs');   if(theme!=='region')info.signs.push(face(i))
im.mark('stock');   const n=stock[i]
   if(i===z&&pack){
im.mark('pack');    info.particles=root.PackFX.draw(g,im,{ms:since,cells:L.cells[z],boxes:Array.from({length:n+1},(_,j)=>j===n?hero:stored(z,j)),boxW:L.boxW,reduced:low,budget:12})
    continue
   }
   for(let j=0;j<n;j++)drawParcel(g,im,stored(i,j),place(o,i,j))
   if(i===z&&drag&&!bin&&!scale&&t>1350){
    root.SlotFX.rim(g,L.cells[i][n])
    if(big)root.SlotFX.rim(g,L.cells[i][n+1])
   }
  }
  function neighbor(at,i,j,lane=l,urgent=false){
   const x=W*at-(t-1000)/1000*speed,w=lane.boxW
   if(x<=-w/2||x>=W+w/2)return
   const p={x,y:lane.cy,w,h:w*.891}
   if(urgent){
    const total=l.seconds*d.urgentRatio,left=total-(1010/1080-x/W)*W/speed
    if(left<=0)return
    center(g,im.contact,x,lane.foot,w*1.12,w*.14)
    root.UrgentFX.draw(g,im,{...p,o,pic:pic(i,j),left,total,reduced:low})
   }else drawParcel(g,im,pic(i,j),p)
  }
im.mark('arrivals');  const delta=relax?.282:.248
  neighbor(.5-delta,1,2);neighbor(.5+delta,d.cols-1,2,l,!!d.mix.urgent&&!o.twin)
  if(!relax){neighbor(.5+2*delta,0,0);neighbor(.5+3*delta,2,3)}
  if(o.twin)for(let i=0;i<7;i++)neighbor(.075+i*.202,(i+1)%4,i%4,o.lanes[0])
im.mark('parcel');  const shelf=place(o,z,stock[z],big)
  const goal=bin?root.ReturnFX.anchor(o.bin):scale?root.WeighFX.anchor(o.scale):shelf
  if(age<0){
   const u=ease((t-1000)/750),a=low?0:sin(PI*u),w=mix(l.boxW,goal.w,ease((u-.58)/.42))*(1+.055*a)
   const q={x:mix(W/2+max(0,1000-t)/1000*speed,goal.x,u),y:mix(l.cy,goal.y,u)-s*14*a,w,
    h:mix(w*.891,goal.h,ease((u-.68)/.32)),angle:a*(z<2?-.07:.07)}
   if(!drag)center(g,im.contact,q.x,l.foot,w*1.12,w*.14)
   else center(g,im.hover,q.x,q.y+q.h*.49,w*1.3,w*.24)
   if(bin)root.ReturnFX.parcel(g,im,q)
   else if(scale)root.WeighFX.parcel(g,im,q)
   else if(scan)root.ScanFX.draw(g,im,{...q,zone:z,ms:t-300,reduced:low})
   else if(big)root.LargeFX.draw(g,im,{...q,zone:z})
   else if(fragile)root.FragileFX.draw(g,im,{...q,zone:z,reduced:low})
   else drawParcel(g,im,hero,q,false)
   if(drag){
    root.SlotFX.foreground(g,plate,o,q.y,q.h*.57)
    if(!im.hide.signs&&theme!=='region')for(const [i,[,y,,h]]of L.heads.entries())if(q.y+q.h*.57>=y&&q.y-q.h*.57<=y+h)face(i)
   }
  }else if(done){
im.mark('placed');   if(!pack&&!bin){
    const depth=low||since>220?0:sin(PI*since/220)*sin(1.7*PI*since/220)
    const h=shelf.h*(1-.08*depth),p={...shelf,y:shelf.y+(shelf.h-h)/2,w:shelf.w*(1+.055*depth),h}
    if(big)root.LargeFX.draw(g,im,{...p,zone:z})
    else if(fragile){
     const progress=unit((age-350)/400)
     info.particles=root.FragileFX.draw(g,im,{...p,zone:z,progress,done:info.wrap,age:age-750,reduced:low})
     if(age<980){
      const [x,y,w,h]=L.cells[z][0],ty=L.cells[z].at(-1)[1],b=min(23*s,w*.29)
      if(!info.wrap){
       shape(g,x+w-5,ty+1,5,y+h-ty-2,2,'#2c5e70')
       const fill=(y+h-ty-4)*progress
       if(fill>0)shape(g,x+w-4,y+h-2-fill,3,fill,1,'#fff6bf')
      }
      shape(g,x+1,ty+1,b,b,6,info.wrap?'#187452':'#aaddf9')
      center(g,info.wrap?im.check_cream:im.lock,x+1+b/2,ty+1+b/2,b*.86)
     }
    }else drawParcel(g,im,hero,p)
    if(since<300&&!fragile)center(g,im.check,p.x+p.w*.335,p.y-p.h*.28,min(19*s,p.w*.46))
   }
   const [x,y,w]=L.cells[z].at(-1),tw=pack?max(78,w+4):w
   const ticket=fragile?[x+w*.29,y,w*.62,47*s]:bin?[o.bin[0]+o.bin[2]/2-38,o.bin[1]-43*s,76,47*s]:
     [x+(w-tw)/2,y,tw,56*s]
im.mark('receipt');   root.TicketFX.draw(g,im,{ms:since,x:ticket[0],y:ticket[1],w:ticket[2],h:ticket[3],points:bonus.points,packed:pack,chain:1,multiplier:1,reduced:low})
  }
im.mark('shade');  if(stage!=='play')overlay(g,im,o,stage,live,low,card)
  g.restore()
  return info
 }
 const api={prepare,render,place,cardLayout}
 root.ModesFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)


})();
DispatchEngines.modes=globalThis.ModesFX
})({},DispatchGallery.data.modes)
;(function(globalThis){
// Shared only by the three B12 art studies and their comparison page. All times in ms.
;(function(root){
 'use strict'
 const period=10800,drop=180,restore=760,urgentScale=.45
 const waits=Object.freeze({contact:160,cancel:180,wrong:660,land:360,pack:620,daily:750})
 const clamp=n=>Math.min(1,Math.max(0,n))
 const ease=n=>.5-.5*Math.cos(Math.PI*clamp(n))
 const quietFor=event=>waits[event.packed?'pack':event.points?'land':event.kind==='wrong'?'wrong':'cancel']
 const danger=h=>h.mode!=='relax'&&(h.overflow>=h.limit-1||h.mode==='challenge'&&Math.ceil(h.seconds)<=10)
 function envelope(now,first,through){
  return 1-ease((now-first)/drop)+ease((now-Math.max(through,first+drop))/restore)
 }
 function level(amount,low,alarm,urgent=false){
  return low||alarm?0:clamp(amount)*(urgent?urgentScale:1)
 }
 function focus(){
  let start=-Infinity,from=1,held=false,quiet=-Infinity
  function sample(now){
   const fall=from*(1-ease((now-start)/drop))
   return held?fall:fall+(1-fall)*ease((now-quiet)/restore)
  }
  function press(now){
   from=sample(now);held=true;start=now
  }
  function release(now,delay){
   if(!held)return
   // Picking up and cancelling another parcel must not cut short a stamp or warning.
   quiet=Math.max(quiet,now+delay,start+drop);held=false
  }
  return {sample,press,release,active:now=>held||now<quiet+restore}
 }
 root.ShopFocus=Object.freeze({focus,drop,restore,ease,period,waits,quietFor,level,envelope,danger,urgentScale})
})(globalThis)

// ENV-01 and ENV-02. Distances in the original B06 prop coordinate systems.
// Only the small exposed region is repainted. The opaque plate stays at rest.
;(function(root){
 'use strict'
 const {min,max,sin,cos,PI}=Math,period=root.ShopFocus.period
 const ease=x=>.5-.5*cos(PI*min(1,max(0,x)))
 const arc=(t,a,b,c)=>ease((t-a)/(b-a))*ease((c-t)/(c-b))
 function sample(theme,ms,amount=1){
  const t=(ms%period+period)%period,k=min(1,max(0,amount))
  if(theme==='promo'){
   // The tip catches first. The bend propagates back along the strip and
   // unrolls onto the sill before the short second lift.
   const tip=x=>arc(x,840,1780,2720)+.14*arc(x,2510,2870,3410)+.46*arc(x,6870,7720,8620)
   return {tip:tip(t)*k,curl:tip(t-157)*k}
  }
  // The two broad overlapping hems are read together. Keep the follow-up
  // gust quieter than the narrower tape while retaining the stitched edge.
  const lift=x=>.42*(arc(x,1230,2590,4040)-.115*arc(x,3910,4320,4990)+
   .32*arc(x,7120,8060,9110)-.035*arc(x,9030,9420,10000))
  // The neighboring hem takes up the slack a little later.
  return {first:k*lift(t),next:k*.79*lift(t-263)}
 }
 function gradient(g,x,y,u,v,colors){
  const grad=g.createLinearGradient(x,y,u,v)
  colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color))
  return grad
 }
 function stroke(g,color,w){
  g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=color;g.stroke()
 }
 function loose(g,{tip:a,curl:b}){
  // Same tangent and glued end as afternoon/source/props.cjs::reels.
  const u=37.4-2.7*a*a-.4*b,v=30.3-7.65*a,heel=30.1-2.65*b
  const upper=()=>{
   g.moveTo(6.9,23);g.bezierCurveTo(12,31,16,28,21,27.1)
   g.quadraticCurveTo(29-1.25*b,25.7-.36*b,35-3.7*a*a,28.9-8.5*a)
   g.lineTo(u,v)
  }
  const lower=()=>{
   g.quadraticCurveTo(32.7-.88*b,29.2-5*b,28.8-.64*b,heel)
   g.quadraticCurveTo(18.4,32.9,14,30)
  }
  g.save()
  // Short contact remains under the roll. The shadow of the raised end
  // becomes lighter, further right and broader across the wooden ledge.
  g.translate(28+2.1*a,30.5+.38*a);g.scale(12+.96*a,1.25+1.02*a)
  const dark=g.createRadialGradient(0,0,0,0,0,1)
  dark.addColorStop(0,'rgba(117,56,22,'+(.45-.26*a)+')')
  dark.addColorStop(1,'rgba(117,56,22,0)')
  g.fillStyle=dark;g.fillRect(-1,-1,2,2);g.restore()
  g.save()
  g.beginPath();upper();lower();g.closePath()
  g.shadowColor='rgba(111,54,17,.36)';g.shadowOffsetX=1.2*a;g.shadowOffsetY=2.4+3*a;g.shadowBlur=2.6+2*a
  g.fillStyle=gradient(g,23,26,24+2*b,32,['#ffda82','#ffeab6','#e9ad5d']);g.fill()
  g.restore()
  g.save();g.clip()
  const fold=gradient(g,22,27,36-a,28,['#fff5bd00','#ebae5d','#d18137','#ffe39b','#fff6cb'])
  g.fillStyle=fold;g.globalAlpha=.87*b;g.fillRect(19,14,20,21);g.restore()
  g.beginPath();g.moveTo(u,v);lower();stroke(g,'#a85f2e',.55)
  g.beginPath();g.moveTo(14.3,28.1);g.quadraticCurveTo(17.8,27.8,21,27.33)
  g.quadraticCurveTo(29-1.25*b,25.95-.36*b,35-3.7*a*a,29.12-8.5*a)
  stroke(g,'#fff5c4',.72)
  g.beginPath();g.moveTo(35-3.7*a*a,28.9-8.5*a);g.lineTo(u,v)
  stroke(g,'#ffefad',.73)
 }
 function hems(g,{first,next}){
  // The two top seams and the shared stitch do not separate. Only the hanging
  // lobes roll up. Redraw the static third panel in front to preserve the overlap.
  const colors=[['#d9f8e7','#7bdcc3','#3cac96','#237266'],['#ffffed','#cbf1d2','#9ddfc0','#45a184']]
  for(let i=8;i<=10;i++){
   const n=i===8?first:i===9?next:0
   const h=14+(i-5)*1.46,sk=(i-5)*.81
   const a=h-6-(i===8?0:2.25*(i===9?first:next))
   const b=h-6-2.25*n,dx=1.65*n
   g.save();g.translate(31*i+7,0)
   g.beginPath();g.moveTo(sk,-3);g.lineTo(32+sk,-3);g.lineTo(32,b)
   g.bezierCurveTo(32+dx,h+8-8.65*n,dx,h+9-7.7*n,0,a);g.closePath()
   g.shadowOffsetY=2+2.8*n;g.shadowOffsetX=1.5*n;g.shadowBlur=1.8+3.2*n
   g.shadowColor='#324c4366'
   g.fillStyle=gradient(g,0,-5,0,h+5-6*n,colors[i%2]);g.fill()
   g.shadowColor='transparent'
   g.save();g.clip()
   // A reflected strip of mint on the rolled underside, lit from upper left.
   if(n>0){
    g.beginPath();g.moveTo(0,a)
    g.bezierCurveTo(dx,h+8-10*n,32+dx,h+8-11*n,32,b)
    g.lineTo(32,h+10);g.lineTo(0,h+10);g.closePath()
    g.globalAlpha=.61*n
    g.fillStyle=gradient(g,0,0,32,0,['#3c977b','#bef5d5','#66c7ac','#297962']);g.fill()
   }
   g.restore()
   g.beginPath();g.moveTo(2+sk,0);g.lineTo(2,a)
   g.quadraticCurveTo(2+dx,h+2-6.3*n,13+dx,h+2-6.38*n)
   stroke(g,'#edfff581',1.1)
   g.restore()
  }
 }
 function alphaMask(g,theme,w,h){
  g.globalCompositeOperation='destination-in'
  for(const axis of [0,1]){
   const span=axis?h:w,fade=axis?(theme==='fresh'?15:8):13
   const grad=g.createLinearGradient(0,0,axis?0:w,axis?h:0)
   grad.addColorStop(0,'#0000');grad.addColorStop(fade/span,'#000')
   grad.addColorStop(1-8/span,'#000');grad.addColorStop(1,'#0000')
   g.fillStyle=grad;g.fillRect(0,0,w,h)
  }
 }
 function layer(theme,layout,img,make){
  const [x,y,w,h]=layout.box,[ox,oy,s]=layout.origin
  const c=make(w*3,h*3),g=c.getContext('2d')
  function draw(screen,ms,amount){
   const pose=sample(theme,ms,amount)
   const amplitude=max(...Object.values(pose).map(Math.abs))
   if(amplitude<.001)return false
   g.save();g.clearRect(0,0,c.width,c.height);g.drawImage(img,0,0)
   g.save();g.scale(3,3);g.translate(ox-x,oy-y);g.scale(s,s)
   if(theme==='promo')loose(g,pose)
   else hems(g,pose)
   g.restore()
   alphaMask(g,theme,c.width,c.height);g.restore()
   screen.save()
   screen.globalAlpha*=ease(amplitude*5)
   screen.drawImage(c,x,y,w,h)
   screen.restore()
   return true
  }
  return {draw,box:layout.box}
 }
 root.ShopWind={sample,layer,period}
})(globalThis)

DispatchEngines.wind2=globalThis
})({})
;(function(globalThis){
// Shared only by the three B12 art studies and their comparison page. All times in ms.
;(function(root){
 'use strict'
 const period=10800,drop=180,restore=760,urgentScale=.45
 const waits=Object.freeze({contact:160,cancel:180,wrong:660,land:360,pack:620,daily:750})
 const clamp=n=>Math.min(1,Math.max(0,n))
 const ease=n=>.5-.5*Math.cos(Math.PI*clamp(n))
 const quietFor=event=>waits[event.packed?'pack':event.points?'land':event.kind==='wrong'?'wrong':'cancel']
 const danger=h=>h.mode!=='relax'&&(h.overflow>=h.limit-1||h.mode==='challenge'&&Math.ceil(h.seconds)<=10)
 function envelope(now,first,through){
  return 1-ease((now-first)/drop)+ease((now-Math.max(through,first+drop))/restore)
 }
 function level(amount,low,alarm,urgent=false){
  return low||alarm?0:clamp(amount)*(urgent?urgentScale:1)
 }
 function focus(){
  let start=-Infinity,from=1,held=false,quiet=-Infinity
  function sample(now){
   const fall=from*(1-ease((now-start)/drop))
   return held?fall:fall+(1-fall)*ease((now-quiet)/restore)
  }
  function press(now){
   from=sample(now);held=true;start=now
  }
  function release(now,delay){
   if(!held)return
   // Picking up and cancelling another parcel must not cut short a stamp or warning.
   quiet=Math.max(quiet,now+delay,start+drop);held=false
  }
  return {sample,press,release,active:now=>held||now<quiet+restore}
 }
 root.ShopFocus=Object.freeze({focus,drop,restore,ease,period,waits,quietFor,level,envelope,danger,urgentScale})
})(globalThis)

// ENV-03 / ENV-04. A fixed cord with two pendant sockets, or a telescopic clamp.
// The three-times local surface is allocated once per scene. No full-screen filter.
;(function(root){
 'use strict'
 const {min,max,abs,cos,PI}=Math,period=root.ShopFocus.period
 const ease=x=>.5-.5*cos(PI*min(1,max(0,x)))
 const arc=(t,a,b,c)=>ease((t-a)/(b-a))*ease((c-t)/(c-b))
 function sample(theme,ms,amount=1){
  const t=(ms%period+period)%period,k=min(1,max(0,amount))
  if(theme==='night'){
   // A soft gust travels left to right. Angles are radians. The emitter and its
   // diffuse pool are one physical piece, with no gain, tint or blink track.
   const gust=x=>arc(x,660,1520,2190)-.42*arc(x,2190,2790,3370)+
    .14*arc(x,3370,3920,4510)-.40*arc(x,6840,7550,8180)+.12*arc(x,8180,8780,9420)
   return {a:-.222*k*gust(t),b:-.168*k*gust(t-184)}
  }
  // One unhurried seating stroke in 10.8 s. The two jaws first take the load.
  // Keep the upper U and its axle rigid. Distances use the 256-unit picker mould.
  const stroke=(x)=>ease((x-1110)/1250)*ease((4440-x)/1440)
  return {jaw:10.5*k*stroke(t),load:10.5*k*stroke(t-52)}
 }
 function lampPair(g,{origin,s},im,{a,b}){
  for(const [i,[x,y]]of origin.entries()){
   g.save();g.translate(x,y-10*s);g.rotate(i?b:a)
   g.drawImage(im['lamp'+i],-18*s,-8*s,36*s,36*s)
   g.restore()
  }
 }
 function enamel(g,img,x,y,w,h,mist){
  // Transparent glass tint from the B06d window painter.
  g.save();g.clearRect(0,0,g.canvas.width,g.canvas.height)
  g.drawImage(img,x,y,w,h)
  g.globalCompositeOperation='source-atop';g.fillStyle=mist
  g.fillRect(0,0,g.canvas.width,g.canvas.height);g.restore()
 }
 function layer(theme,geom,im,make){
  const [x,y,w,h]=geom.box,W=3*w,H=3*h
  const c=make(W,H),g=c.getContext('2d')
  const part=theme==='mega'?make(W,H):null,p=part?.getContext('2d')
  let fog
  if(p){
   fog=p.createLinearGradient(0,-3*y,0,3*(geom.ceiling-y))
   ;['#e5ffff0d','#eefdfd27','#c4edfa30'].forEach((v,i)=>fog.addColorStop(i/2,v))
  }
  const fades=[W,H].map((n,i)=>{
   const f=g.createLinearGradient(0,0,i?0:W,i?H:0),span=theme==='night'?12:6
   f.addColorStop(0,'#0000');f.addColorStop(span/n,'#000')
   f.addColorStop(1-span/n,'#000');f.addColorStop(1,'#0000')
   return f
  })
  function picker({jaw,load}){
   const [u,v,d]=geom.origin,k=3*d/256,left=3*(u-x)+138*k,top=3*(v-y)+168*k
   g.save()
   // The bed shadow contracts as the tote approaches the shelf. It never covers
   // the rail, which stays in the static B06 plate.
   g.translate(left+56*k,3*(v-y+.938*d));g.scale((56-.48*load)*k,7*k)
   const contact=g.createRadialGradient(0,0,0,0,0,1)
   contact.addColorStop(0,'rgba(32,78,104,'+(.10+.009*load)+')')
   contact.addColorStop(1,'#204e6800');g.fillStyle=contact;g.fillRect(-1,-1,2,2);g.restore()
   enamel(p,im.tote,left,top+load*k,112*k,74*k,fog)
   g.save();g.shadowColor='#2252754d';g.shadowBlur=3;g.shadowOffsetY=3
   g.drawImage(part,0,0);g.restore()
   enamel(p,im.grip,left,top+jaw*k,112*k,74*k,fog)
   g.drawImage(part,0,0)
  }
  function draw(screen,ms,amount){
   const pose=sample(theme,ms,amount)
   const travel=theme==='night'?10*max(abs(pose.a),abs(pose.b)):max(pose.jaw,pose.load)*geom.origin[2]/256
   if(travel<.001)return false
   g.save();g.clearRect(0,0,W,H);g.drawImage(im.background,0,0)
   if(theme==='night'){
    g.save();g.scale(3,3);g.translate(-x,-y);lampPair(g,geom,im,pose);g.restore()
   }else picker(pose)
   g.globalCompositeOperation='destination-in'
   for(const f of fades){g.fillStyle=f;g.fillRect(0,0,W,H)}
   g.restore()
   // Cross the small lossless-to-compressed seam only while the displacement
   // is subpixel. Rest and accessibility modes always use the original plate.
   screen.save();screen.globalAlpha*=ease(travel/.55)
   screen.drawImage(c,x,y,w,h);screen.restore()
   return true
  }
  return {draw,box:geom.box}
 }
 root.ShopWind={sample,layer,period}
})(globalThis)

DispatchEngines.wind3=globalThis
})({})
globalThis.StationEngines=DispatchEngines
