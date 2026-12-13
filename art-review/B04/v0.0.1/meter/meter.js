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

