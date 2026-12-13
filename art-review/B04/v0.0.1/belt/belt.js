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
