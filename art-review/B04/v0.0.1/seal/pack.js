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
