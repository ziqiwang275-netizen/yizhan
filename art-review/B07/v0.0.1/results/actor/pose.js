'use strict'
// FLOW-13. Seekable poses for a 1160 × 960 rig. Elbows pivot behind the head.
// Sheet and box have their own contacts; neither texture is part of the face.
;(function(root){
 const ease=v=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,v)))
 const step=(t,a,b)=>ease((t-a)/(b-a))
 const beat=(t,a,b,c,d)=>step(t,a,b)-step(t,c,d)
 function turn([x,y],cx,cy,a){
  const c=Math.cos(a),s=Math.sin(a),u=x-cx,v=y-cy
  return [cx+c*u-s*v,cy+s*u+c*v]
 }
 function sample(kind,ms,low=false){
  const t=low?1500:Math.max(0,ms),win=kind==='win',loss=kind==='loss',rest=kind==='rest'
  const lift=win?step(t,108,445)+.13*beat(t,288,429,434,580):0
  const steady=loss?step(t,60,421)+.04*beat(t,295,425,440,545):1
  const reach=loss?beat(t,449,710,969,1210):0
  const cap=loss?.22*(1-step(t,730,890))-.03*beat(t,790,890,891,960):0
  const stretch=rest?beat(t,72,522,826,1380):0
  const gaze=win?beat(t,0,82,279,525):loss?beat(t,0,52,293,401):0
  const lookUp=loss?beat(t,380,450,795,1020):0
  const relax=rest?beat(t,18,94,242,403):0
  const gazeX=win?14*gaze:loss?-9*gaze+9*lookUp:0
  const gazeY=win?11*gaze:loss?13*gaze-9*lookUp:-11*relax
  const ear=win?beat(t,72,191,258,487):loss?beat(t,410,610,907,1150):beat(t,56,414,863,1360)
  const wag=win?beat(t,187,368,374,531)-.58*beat(t,518,629,640,812):
   rest?.56*beat(t,221,603,910,1430):-.32*beat(t,201,403,454,773)
  const dy=loss?42*(1-steady)+58*beat(t,438,703,939,1180):win?17*beat(t,82,147,148,241)-57*beat(t,155,391,409,631):-57*stretch
  const tilt=loss?.155*(1-steady)+.12*beat(t,428,715,892,1165):win?-.071*lift:-.094*stretch
  const blink=win?beat(t,215,365,465,610):rest?beat(t,183,430,904,1220):beat(t,719,778,829,920)
  const p={lift,steady,reach,cap,stretch,blink,loss,dy,tilt,wag,ear,gazeX,gazeY}
  if(loss){
   // Let the right paw release the box only after the left has braced it.
   // Use the lower outside corner on the supporting side as the hinge.
   const theta=-.33*(1-steady),hinge=theta<=0?458:836
   const boxPoint=point=>turn(point,hinge,850,theta)
   const grip=boxPoint([851,777])
   const capEdge=turn([815,208-11*Math.abs(cap)],594,215,cap)
   const brim=turn(capEdge,624,566,tilt);brim[1]+=dy
   const arc=Math.sin(reach*Math.PI)
   p.box={theta,hinge}
   p.brim=brim
   p.handL=boxPoint([443,774])
   p.handR=[grip[0]+(brim[0]+47-grip[0])*reach+106*arc,
    grip[1]+(brim[1]+7-grip[1])*reach]
  }else if(win){
   // Grip the lower left corner. The red paw stamp stays uncovered.
   const x=990+21*lift,y=627-230*lift,angle=.16+.065*lift
   const [dx,dy]=turn([-102,131],0,0,angle)
   p.slip={x,y,angle}
   p.handL=[401,782-28*lift]
   p.handR=[x+dx,y+dy]
  }else{
   const follow=beat(t,110,563,864,1418)
   p.handL=[401-145*stretch,782-382*stretch]
   p.handR=[911+154*follow,782-373*follow]
  }
  return p
 }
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
 function draw(g,im,kind,ms,x,y,width,low=false){
  const p=sample(kind,ms,low),{steady,reach,stretch,loss}=p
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
 const api={sample,draw}
 root.AchaiResult=api
 if(typeof module==='object')module.exports=api
})(globalThis)
