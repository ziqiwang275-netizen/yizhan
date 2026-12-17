'use strict'
// B35 的三个绘制层。保留 B02 / B04 / B07 原分件的遮罩和铰点，表演统一由 motion.js 取样。
globalThis.Rig35={}
Rig35.home=(()=>{
  const rad = Math.PI / 180
  const ease = v => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, v)))) / 2
  function rotate(g,x,y,degrees) {
    g.translate(x,y)
    g.rotate(degrees*rad)
    g.translate(-x,-y)
  }
  function eye(g, image, x, y, blink) {
    g.save()
    g.translate(x,y)
    g.rotate(-.14)
    // Occlude the eye rather than compressing its highlight. Both lids meet
    // along the same arc and the pupil never doubles with the closed pose.
    const close=ease((blink-.55)/.30)
    if (blink>0) {
      const gap=Math.max(5,46*(1-blink)),half=44-16*close
      const rim=15-12.5*close,bend=-27+12.5*close,round=1.9*close*gap
      g.beginPath()
      g.moveTo(-half,rim-gap)
      g.quadraticCurveTo(0,bend-gap,half,rim-gap)
      g.quadraticCurveTo(half+round,rim,half,rim+gap)
      g.quadraticCurveTo(0,bend+gap,-half,rim+gap)
      g.quadraticCurveTo(-half-round,rim,-half,rim-gap)
      g.closePath()
      g.clip()
    }
    g.rotate(.14)
    if (close<1) g.drawImage(image,-49,-45)
    if (close>0) {
      g.globalAlpha *= close
      g.fillStyle='#4b2d1c'
      g.fillRect(-49,-45,98,90)
    }
    g.restore()
  }
  function coat(g,a,dy,tail) {
    const body = () => g.drawImage(a.torso,198,570,812,460)
    // Tail in the rear, apron between the curl and the bent arms.
    g.save()
    if (tail) rotate(g,365,943,6*tail)
    g.beginPath()
    g.rect(182,746,194,276)
    g.clip()
    body()
    g.restore()
    g.save()
    g.beginPath()
    // Pin the hem to the counter while the shoulders rise.
    g.translate(0,-29-dy)
    g.moveTo(375,818)
    g.bezierCurveTo(358,847,354,944,365,990)
    g.quadraticCurveTo(371,1039,415,1039)
    g.lineTo(853,1039)
    g.quadraticCurveTo(883,1039,884,987)
    g.quadraticCurveTo(886,900,872,818)
    g.closePath()
    g.clip()
    g.drawImage(a.torso,296,235,222,85,325,814,314,230)
    g.drawImage(a.torso,294,235,222,85,638,814,285,230)
    const shade=g.createLinearGradient(342,0,892,0)
    shade.addColorStop(0,'rgba(39,25,11,.29)')
    shade.addColorStop(.08,'rgba(40,25,11,.13)')
    shade.addColorStop(.19,'rgba(40,25,11,.44)')
    shade.addColorStop(.78,'rgba(40,25,11,.42)')
    shade.addColorStop(.94,'rgba(40,25,11,.18)')
    shade.addColorStop(1,'rgba(40,25,11,.36)')
    g.fillStyle=shade
    g.fillRect(310,802,630,250)
    g.restore()
    // Leave the upper sleeves in place and hide the original hanging paws.
    g.save()
    g.beginPath()
    g.moveTo(310,574)
    g.lineTo(972,574)
    g.lineTo(972,730)
    g.lineTo(900,804)
    g.lineTo(864,830)
    g.lineTo(373,830)
    g.lineTo(327,743)
    g.lineTo(310,739)
    g.closePath()
    g.clip()
    body()
    // Keep the short span of bib above the parcel free of a cropped badge.
    for (const x of [620,673]) g.drawImage(a.torso,456,123,32,39,x,716,54,46)
    g.restore()
  }
  function cuffs(g,a) {
    g.save()
    g.beginPath()
    g.moveTo(305,664)
    g.lineTo(487,664)
    g.quadraticCurveTo(490,738,477,765)
    g.quadraticCurveTo(467,786,458,777)
    g.bezierCurveTo(434,745,340,704,327,745)
    g.lineTo(305,728)
    g.closePath()
    g.moveTo(797,665)
    g.lineTo(966,655)
    g.lineTo(966,732)
    g.lineTo(949,738)
    g.quadraticCurveTo(936,706,861,769)
    g.quadraticCurveTo(846,783,833,759)
    g.quadraticCurveTo(807,707,797,665)
    g.closePath()
    g.clip()
    g.drawImage(a.torso,198,570,812,460)
    g.restore()
  }
  function draw(ctx, images, x, y, width, pose) {
    const g=ctx, a=images
    const {breath:b, blink, flick, grip, tilt, headDip:dip, look, settle, tail}=pose
    g.save()
    g.translate(x,y)
    g.scale(width/1000,width/1000)
    // Anchors for the mascot layers are in the original 1254px master.
    g.save()
    g.translate(-15,0)
    g.scale(1000/1254,1000/1254)
    const dy=-29-6*b+2*dip+3*settle
    g.save()
    g.globalAlpha*=.65
    g.drawImage(a.shadow,279,990,686,38)
    g.restore()
    g.save()
    g.translate(0,dy)
    coat(g,a,dy,tail)
    g.restore()
    // Rotate the ear behind the cap, independently of the nod about the neck.
    g.save()
    g.translate(0,-14*b+9*dip)
    rotate(g,630,607,-.6*b+2.5*dip)
    g.save()
    rotate(g,818,190,6*flick)
    g.drawImage(a.ear,702,21)
    g.restore()
    g.drawImage(a.head,294,22)
    eye(g,a.eye_l,540+2*look,381+6*look,blink)
    eye(g,a.eye_r,786-2*look,345+6*look,blink)
    g.restore()
    g.restore()
    // A small rock around the loaded lower-left corner, then true bottom contact.
    g.save()
    // A single contact shadow tightens at the loaded left corner as the
    // right edge rises. Its centre stays on the wood when the box lands.
    g.globalAlpha *= 1-.10*tilt
    g.drawImage(a.shadow,292-5*tilt,826-1.5*tilt+2*settle,416-126*tilt,43+3*tilt-4*settle)
    g.restore()
    g.save()
    rotate(g,360,850,-3.4*tilt)
    g.drawImage(a.parcel,316,522,368,368)
    // The shadows are clipped to the front panel, behind each curved wrist.
    g.beginPath()
    g.rect(338,605,324,204)
    g.clip()
    const wristY=(dy+29)*1000/1254
    for (const [cx,cy] of [[350+5*grip+9*tilt,690+wristY],[648-8*grip+9*tilt,695+wristY]]) {
      const falloff = g.createRadialGradient(cx,cy,38,cx,cy,75)
      falloff.addColorStop(0,'rgba(103,45,15,.36)')
      falloff.addColorStop(1,'rgba(103,45,15,0)')
      g.fillStyle=falloff
      g.fillRect(cx-75,cy-75,150,150)
    }
    g.restore()
    g.save()
    g.translate(-15,0)
    g.scale(1000/1254,1000/1254)
    g.save()
    // Bend the arms inwards under the cuffs without obscuring the barcode.
    g.translate(8+3*grip,dy-2*tilt)
    rotate(g,392,766,-31-3*grip)
    g.drawImage(a.paw_l,299,698,156,278)
    g.restore()
    g.save()
    g.beginPath()
    g.moveTo(828,678)
    g.lineTo(943,678)
    g.quadraticCurveTo(961,731,948,762)
    g.lineTo(981,970)
    g.lineTo(583,1000)
    g.closePath()
    g.clip()
    g.translate(-16-4*grip,dy-19*tilt)
    rotate(g,894,763,34+4*grip)
    g.drawImage(a.paw_r,847,694,149,278)
    g.restore()
    g.translate(0,dy)
    cuffs(g,a)
    g.restore()
    g.restore()
  }

return draw
})()
Rig35.desk=(()=>{
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
  const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t))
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
    const p=opt.pose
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
    const lift=p.breath+29*p.tense+7*p.joy-12*p.dip
    g.translate(0,808);g.scale(1,1+lift/282)
    g.drawImage(a.shirt,312,-282,680,282)
    g.restore()
    g.save()
    g.translate(552+p.turn-30*p.tense,604-p.breath+34*p.tense+15*p.dip-23*p.joy)
    g.scale(1.09,.95)
    g.rotate(-.14+p.roll+.19*p.tense-.035*p.joy+.03*p.dip)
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
    const dx=12*p.gaze,dy=p.gazeY-10-3*p.joy-5*p.tense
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
      // 将压缩原点移到肉垫底边，按压时前爪不穿过柜沿。
      const foot=side<0?54:62
      g.translate(px-side*(19*p.tense+6*p.grip),py+foot-17*p.grip)
      g.scale(1+.55*squeeze,1-squeeze)
      g.translate(0,-foot)
      g.rotate(rad-side*.06*p.tense)
      g.scale(sx,sy)
      g.drawImage(side<0?a.paw_l:a.paw_r,ox,oy,158,140)
      g.restore()
    }
    g.restore()
  }

return draw
})()
Rig35.result=(()=>{
 const ease=v=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,v)))
 const step=(t,a,b)=>ease((t-a)/(b-a))
 const beat=(t,a,b,c,d)=>step(t,a,b)-step(t,c,d)
 function pivot(g,x,y,r){g.translate(x,y);g.rotate(r);g.translate(-x,-y)}
 function eye(g,im,x,y,p){
  const {blink}=p,close=step(blink,.45,.86)
  g.save();g.translate(x+p.gazeX*(1-blink),y+p.gazeY*(1-blink));g.rotate(-.13)
  const opacity=g.globalAlpha
  if(close<1){
   g.globalAlpha=opacity*(1-close)
   g.drawImage(im.eye,-49,-45*(1-blink),98,90*(1-blink))
  }
  if(close>0){
   g.globalAlpha=opacity*close;g.strokeStyle='#502a19';g.lineWidth=12;g.lineCap='round'
   g.beginPath();g.moveTo(-33,4);g.quadraticCurveTo(-3,p.loss?10:-28,31,1);g.stroke()
  }
  g.restore()
 }
 function shadow(g,x,y,w,h,opacity){
  g.save();g.translate(x,y);g.scale(w,h)
  const f=g.createRadialGradient(0,0,0,0,0,1)
  f.addColorStop(0,'rgba(105,56,33,'+opacity+')');f.addColorStop(1,'rgba(105,56,33,0)')
  g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
 }
 function arm(g,sx,sy,tx,ty,bend){
  const f=g.createLinearGradient(sx,sy,tx,ty)
  f.addColorStop(0,'#d47a26');f.addColorStop(.67,'#fcab51');f.addColorStop(1,'#f5b46d')
  g.save();g.lineCap='round'
  function muscle(dx,dy,w,ink){
   g.beginPath();g.moveTo(sx+dx,sy+dy);g.quadraticCurveTo((sx+tx)/2+bend+dx,(sy+ty)/2+54+dy,tx+dx,ty+dy)
   g.lineWidth=w;g.strokeStyle=ink;g.stroke()
  }
  muscle(0,4,109,'#ba662e')
  muscle(0,0,108,f)
  for(let i=0;i<9;i++)muscle(-1.3*i,-1.6*i,101-8*i,'#ffdf9430')
  g.restore()
 }
 function paw(g,p,x,y,r){
  g.save();g.translate(x,y);g.rotate(r)
  g.drawImage(p,-81,-72,162,144);g.restore()
 }
 function draw(g,im,kind,p,x,y,width){
  const {steady,reach,stretch,loss}=p
  const {handL,handR}=p
  g.save();g.translate(x,y);g.scale(width/1160,width/1160);g.translate(-86,71)
  shadow(g,650,821,448,36,.26)
  g.save();pivot(g,353,719,.34*p.wag);g.drawImage(im.tail,192,568,194,280);g.restore()
  g.save();g.translate(0,p.dy*.47)
  g.beginPath();g.moveTo(307,505);g.lineTo(991,505);g.lineTo(991,677);g.lineTo(890,714);g.lineTo(846,854);g.lineTo(393,854);g.lineTo(367,706);g.lineTo(307,680);g.closePath();g.clip()
  g.drawImage(im.shirt,312,532,680,282-p.dy*.47);g.restore()
  arm(g,410,683,...handL,-74)
  if(!loss)arm(g,872,683,...handR,82)
  g.save();g.translate(0,p.dy);pivot(g,624,566,p.tilt)
  g.save();pivot(g,410,235,.099*p.ear-.19*stretch);g.drawImage(im.ear_l,294,22,205,356);g.restore()
  g.save();pivot(g,832,236,-.118*p.ear+.181*stretch);g.drawImage(im.ear_r,702,21,235,285);g.restore()
  g.drawImage(im.head,294,22,699,629)
  if(loss)g.drawImage(im.muzzle,555,413,258,210)
  eye(g,im,542+(loss?4:-4),381+(loss?6:-4),p)
  eye(g,im,786+(loss?4:-4),345+(loss?6:-4),p)
  g.save();pivot(g,594,215,p.cap);g.drawImage(im.cap,404,22-11*Math.abs(p.cap),458,250);g.restore()
  g.restore()
  if(loss){
   const {theta,hinge}=p.box
   shadow(g,488+158*steady,841,95+183*steady,17,.34)
   g.save();pivot(g,hinge,850,theta);g.drawImage(im.parcel,431,524,432,365);g.restore()
   arm(g,879,684-4*reach,...handR,92+56*reach)
  }
  if(kind==='win'){
   const {x,y,angle}=p.slip
   g.save();g.translate(x,y);g.rotate(angle)
   g.drawImage(im.dispatch,-148,-175,296,350);g.restore()
  }
  if(loss||kind==='win')shadow(g,handR[0]+13,handR[1]+21,85,58,.32)
  paw(g,im.paw_l,...handL,-.13-.62*stretch)
  paw(g,im.paw_r,...handR,.15+.63*stretch-.72*reach)
  g.restore()
  return p
 }

return draw
})()
