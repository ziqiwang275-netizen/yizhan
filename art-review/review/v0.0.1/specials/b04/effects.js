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
  g.clip();plate(g,true);g.restore()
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
 const drive=progress(t,275,300)**2
 const recoil=out(progress(t,340,419))
 const pressure=reduced?.04*(span(ms,10,32)-span(ms,32,90))
   :(lead?.10:.045)*(drive-span(ms,340,394))
 const fade=reduced?1-span(ms,95,140):1-span(ms,457,620)
 const travel=progress(t,372,620)
 return {t,pressure,fade,strike,travel:travel*travel,stamp:lead&&!reduced&&ms>=238&&ms<405,
   tape:reduced?1:progress(t,180,265),lift:1-drive+recoil,
   height:1-pressure+(!reduced?(lead?.038:.012)*sin(progress(t,394,480)*PI):0)}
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
 const end=110*(p*p*(2.35-1.35*p)),peel=span(t,180,198)*(1-span(t,240,275))
 g.save();g.beginPath();g.rect(124,-1,116,end+1);g.clip()
 g.fillStyle='#84432062';g.beginPath();g.roundRect(139,5,92,108,13);g.fill()
 g.drawImage(im.seal_tape,134.5,0,91,110)
 const lip=g.createLinearGradient(135,0,225,0)
 lip.addColorStop(0,'#fff9daad');lip.addColorStop(.31,'#fff9da16');lip.addColorStop(.83,'#f5a14c00');lip.addColorStop(1,'#a9511f66')
 g.fillStyle=lip;g.beginPath();g.roundRect(136,3,88,102,10);g.fill()
 g.restore()
 if(peel<.005)return
 g.save();g.translate(180,end);g.rotate(-.12*peel)
 const reach=24*peel,depth=reach*.88
 const shadow=g.createLinearGradient(0,-2,0,depth+2)
 shadow.addColorStop(0,'#713818a3');shadow.addColorStop(1,'#71381800')
 g.fillStyle=shadow;g.beginPath();g.roundRect(-40,-3,94,depth+5,6);g.fill()
 const bend=g.createLinearGradient(0,-reach,0,4)
 for(const [v,c]of [[0,'#e5a240'],[.24,'#fff3a2'],[.43,'#fffce1'],[.67,'#ffdd63'],[.92,'#d38526'],[1,'#a85721']])bend.addColorStop(v,c)
 g.fillStyle=bend;g.beginPath();g.moveTo(-45,-reach)
 g.quadraticCurveTo(-2,-reach*1.24,45,-reach*.83)
 g.quadraticCurveTo(52,1,42,3)
 g.quadraticCurveTo(1,7,-44,2)
 g.quadraticCurveTo(-51,-reach*.36,-45,-reach);g.fill()
 g.restore()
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
 const {t,strike,pressure}=state
 g.drawImage(im.seal_body,-180,-321,360,321)
 g.save();g.translate(-180,-321)
 lid(g,im,1,t);lid(g,im,-1,t);tape(g,im,state.tape,t)
 const on=reduced?1:out(progress(t,126,202))
 if(on>0){
  const squeeze=pressure*10
  g.save();g.translate(180,202);g.scale(on,on)
  g.fillStyle='#7d3e207a'
  g.beginPath();g.roundRect(-113,-76+5*(1-squeeze),237,178,24);g.fill()
  if(strong)goldRim(g,t,lead&&!reduced)
  g.drawImage(im.seal_label,-117,-86,234,181)
  if(strike){
   // A restrained deboss at full contact; the seal settles as the block clears it.
   const rise=reduced||!lead?0:sin(PI*progress(t,343,451))
   const size=(lead?(strong?175:160):134)*(1+.095*rise)
   const inset=g.createLinearGradient(0,-84,0,83)
   inset.addColorStop(0,'rgba(139,70,23,'+(.21*squeeze)+')')
   inset.addColorStop(.55,'rgba(232,159,52,'+(.11*squeeze)+')')
   inset.addColorStop(1,'rgba(255,255,219,'+(.52*squeeze)+')')
   g.fillStyle=inset;g.beginPath();g.roundRect(-104,-75,208,150,21);g.fill()
   // The painted paw receives a narrow contact shadow underneath, never a second ink strike.
   g.save()
   const density=Math.abs(g.getTransform?.().a??.2)
   g.shadowColor=strong?'#9d511aa1':'#ad621882'
   g.shadowOffsetX=1.6*density;g.shadowOffsetY=(3.6+2.8*rise)*density;g.shadowBlur=2.2*density
   g.drawImage(im.seal_ink,-size*.5,-size*.43,size,size*260/300)
   g.restore()
  }
  g.restore()
 }
 g.restore()
}
function ram(g,im,state,bottom){
 const {lift,t}=state
 if(!state.stamp)return
 const load=1-lift,ready=span(t,238,275)*(1-span(t,275,300))
 const angle=-.074*ready+.047*span(t,340,404)
 g.save();g.translate(0,bottom)
 g.globalAlpha*=span(t,238,264)*(1-span(t,351,405))
 g.save()
 g.globalAlpha*=.24+.76*load
 const sw=212+68*lift
 g.drawImage(im.seal_shadow,14*lift-sw/2,-16,sw,37+30*lift)
 g.restore()
 // The stamp compresses where the base meets the soft front, then the handle unloads first.
 g.translate(0,-lift*(232+42*ready));g.rotate(angle)
 const squash=.065*load
 g.scale((1+squash)*.69,(1-squash)*.69)
 g.drawImage(im.seal_block,-147,-208,294,212)
 g.drawImage(im.seal_shadow,-86,-225,180,38)
 g.drawImage(im.seal_handle,-85,-420+16*load,184,234-16*load)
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
  const star=(strong||chain>=2)&&i<2
  const p=age/(star?305:214+(i*37)%106)
  if(p>=1)continue
  const side=i%2?1:-1,weight=(i*13%7)/6
  const radius=max(2.3,w*(star?(strong?.104:.091):.060))
  const r=radius*(.72+.28*out(progress(age,0,31)))*(1-p**3)
  const stop=min(columnWidth*.5-r*1.35,w*(.42+weight*.15))
  const dx=mix((.27+.024*(i%5))*w,stop,out(progress(p,0,.64)))
  const x=side*(dx-w*.035*p*p)
  const y=w*(-.26-.062*(i%4)-(star?3.06:1.82+weight*1.14)*p+2.36*p*p)
  g.save();g.globalAlpha*=1-span(p,.53,1)
  g.translate(x,y);g.rotate(side*(.15+p*(star?1.23:4.3)+i))
  if(!star)g.scale(.36+.64*Math.abs(cos(i*1.7+p*PI*1.75)),1)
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
'use strict'
// All coordinates are phone logical pixels. Rebuild a frame by event time, never by
// setTimeout: scrubbing, pause, speed changes and video use the same renderer.
;(function(root){
const slots=root.SlotFX||require('./slot.js')
const {min,max,PI,sin,cos}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v))
const lerp=(a,b,u)=>a+(b-a)*u,span=(t,a,b)=>clamp((t-a)/(b-a)),ease=u=>u*u*(3-2*u)
const smooth=(t,a,b)=>ease(span(t,a,b))
const names=['东区','西区','南区']
const scenes={
 dispatch:{title:'连续分拣',duration:4800,steps:[[0,'传送带'],[450,'拿起'],[1010,'对准'],[1270,'落位'],[1360,'合盖'],[1430,'拉带'],[1510,'落章'],[1630,'再抓'],[2250,'回弹'],[3720,'二连包']]},
 refill:{title:'同列再放',duration:2800,steps:[[0,'起点'],[1050,'满列'],[1240,'再次抓起'],[1350,'盖章'],[1500,'新件落位'],[1670,'收尾']]},
 many:{title:'三列连发',duration:2400,steps:[[0,'差一件'],[840,'东区'],[940,'西区'],[1040,'南区'],[1140,'合并落章'],[1350,'退场']]},
 wrong:{title:'放错区域',duration:2600},lock:{title:'锁列受阻',duration:2600},cancel:{title:'主动取消',duration:2350},teach:{title:'教学放偏',duration:2600}
}
for(const id of ['wrong','lock','cancel','teach'])scenes[id].steps=[[0,'起点'],[480,'拿起'],[980,'悬停'],[1130,'松手'],[1220,'回带'],[1420,'结果']]
const hit=(o,x,y)=>o.layout.targets.findIndex(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h)
function controls(o,id){
 const flow=id==='dispatch',many=id==='many'
 const boxes=(id==='refill'?[0,1,0]:many?[0,1,2]:[1,2,0]).map((col,i)=>({i,col,start:[.69,.41,.115][i],born:0}))
 if(flow)boxes.push({i:3,col:0,start:0,born:1890})
 const counts=many?[2,2,2]:o.rack.counts.slice()
 return {id,o,boxes,counts,locked:id==='lock'?0:-1,teaching:id==='teach',moving:flow,combo:o.hud.combo,score:o.hud.score,packed:o.hud.packed,chain:0,
         events:[],lastPack:-1e5,leadAt:-1e5,flowUntil:0,drag:null}
}
function belt(m,b,t){
 const o=m.o,l=o.lanes[0],dist=max(0,t-b.born)/(l.seconds*1000)
 const p=clamp(b.start+(m.moving?dist:0))
 return {progress:p,x:clamp(o.W*(1010-940*p)/1080,l.boxW*.52,o.W-l.boxW*.52),y:l.cy}
}
function grab(m,i,t,x,y){
 const b=m.boxes[i]
 if(m.drag||!b||b.used||t<b.born)return
 const pos=belt(m,b,t)
 for(const e of m.events)if(e.i===i&&e.from)e.retired=true
 m.drag={b,start:t,from:pos,x:x??pos.x,y:y??pos.y,angle:0,last:t,target:-1,entered:t}
 return m.drag
}
function move(m,t,x,y){
 const d=m.drag
 if(!d)return
 const next=hit(m.o,x,y)
 if(next!==d.target){d.entered=t;d.target=next;yieldColumn(m,next,t)}
 const v=(x-d.x)/max(8,t-d.last)
 if(x!==d.x||y!==d.y){d.angle=clamp(v*1.6,-1,1)*PI/45;d.last=t}
 d.x=x;d.y=y
}
function held(m,t,reduced=false){
 const {o,drag:d}=m,l=o.lanes[0],dt=t-d.start
 const lift=reduced?1:smooth(dt,58,160)
 const pressure=reduced?0:sin(PI*span(dt+6,0,115))
 const w=l.boxW*(1+lift*.07+pressure*.034),h=w*.891*(1-pressure*.126)
 const x=clamp(d.x,w*.54,o.W-w*.54)
 const free=d.y-lift*clamp(w*.67,35,45)+pressure*3
 const y=slots.lift(o,d.y,free,h*.56,d.target>=0&&m.counts[d.target]===2,reduced?1:smooth(t-d.last,0,80))
 return {x,y,w,h,angle:reduced?0:d.angle*(1-smooth(t-d.last,0,80))}
}
// The pilot is deliberately limited to normal items and an unmodified three-slot shelf.
// A placement only triggers a visual seal if the result includes a pack event.
function resolve(m,zone,progress,t,auto=false){
 const combo=m.combo+1,fast=!auto&&progress>0&&progress<=.38
 const flow=(combo%12===0)?t+7000:m.flowUntil
 const factor=(combo>=20?3:combo>=10?2:combo>=5?1.5:1)*(flow>t?2:1)
 const gain=Math.round(10*(fast?1.25:1)*factor)
 const count=m.counts[zone]+1
 const chain=t-m.lastPack<=6000?m.chain+1:1
 const multiplier=1+.5*(min(chain,5)-1)
 const pack=count===3?{chain,multiplier,gain:Math.round(100*multiplier*factor),count}:null
 return {combo,fast,flow,gain,pack,count}
}
function accept(m,zone,t,r){
 const e={zone,t,kind:'land',combo:r.combo,points:r.gain,fast:r.fast,packed:!!r.pack,row:r.count-1}
 m.combo=r.combo;m.flowUntil=r.flow;m.counts[zone]=r.count
 if(r.pack){
  const p=r.pack
  e.kind='pack';e.points+=p.gain;e.multiplier=p.multiplier;e.chain=p.chain;e.count=p.count
  e.lead=t-m.leadAt>250
  if(e.lead)m.leadAt=t
  e.group=m.leadAt;e.again=t-m.lastPack<620
  m.counts[zone]=0;m.packed++;m.chain=p.chain;m.lastPack=t
 }
 m.score+=e.points;m.events.push(e)
 return e
}
function release(m,t,cancel=false,low=false){
 const d=m.drag
 if(!d)return
 const pose=held(m,t,low),b=d.b,j=d.target
 m.drag=null
 const reason=cancel||j<0?'cancel':m.teaching&&j!==b.col?'teach':j!==b.col?'wrong':m.locked===j?'lock':null
 if(reason){
  const previous=m.combo
  if(reason==='wrong')m.combo=0
  const duration=low?125:reason==='cancel'?130:reason==='teach'?145:190
  if(reason==='cancel'&&!m.teaching&&!b.graced){b.start=max(0,d.from.progress-.2);b.graced=true}
  else b.start=d.from.progress
  b.born=t
  const e={kind:reason,zone:j,t,before:previous,i:b.i,from:pose,duration}
  m.events.push(e)
  return e
 }
 b.used=true
 return accept(m,j,t,resolve(m,j,d.from.progress,t))
}
function snapshot(o,id,t,low=false){
 const m=controls(o,id)
 const route=(i,a,end,j,arc=0)=>{
  if(t<a)return
  const d=grab(m,i,a),n=m.counts[j]
  const [x,y,w,h]=o.layout.cells[j][n]
  const tx=x+w*.5,ty=y+h*.65+(n===2?h*.26:0)
  const u=smooth(t,a+(end-a<500?110:155),end-(end-a<500?45:131))
  const px=lerp(d.from.x,tx,u)+arc*sin(PI*u),py=lerp(d.from.y,ty,u)
  move(m,t,px,py)
  d.angle=PI/45*Math.sign(tx-d.from.x)*sin(u*PI)
  d.entered=end-290
  if(t>=end)release(m,end,id==='cancel',low)
 }
 if(id==='dispatch'){
  route(2,360,1200,0,-3);route(0,1440,2180,1,5);route(1,2570,3410,2,3)
 }else if(id==='refill'){
  route(2,350,1050,0);route(0,1100,1500,0)
 }else if(id==='many'){
  // Three independent outcomes, a single principal beat. The last two model
  // simultaneous system placements, not extra fingers or duplicate touches.
  route(0,225,840,0)
  for(const [i,at] of [[1,940],[2,1040]]){
   if(t>=at){m.boxes[i].used=true;accept(m,i,at,resolve(m,i,0,at,true))}
  }
 }else route(2,310,1130,id==='lock'||id==='cancel'?0:1)
 return m
}

function round(g,x,y,w,h,r,fill){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
}
function line(g,x,y,w,h,r,stroke,thick,dash=[]){
 g.save();g.lineWidth=thick;g.strokeStyle=stroke;g.lineCap='round';g.setLineDash(dash)
 g.beginPath();g.roundRect(x,y,w,h,r);g.stroke();g.restore()
}
function grad(g,y,h,...colors){
 const f=g.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f
}
function put(g,p,x,y,w,h=w*p.height/p.width){g.drawImage(p,x-w*.5,y-h*.5,w,h)}
function type(g,v,x,y,size,maxWidth,c='#392719'){
 g.save();g.fillStyle=c;g.textAlign='center';g.textBaseline='alphabetic'
 g.font='700 '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
 const measure=g.measureText(String(v))
 g.fillText(String(v),x,y+(measure.actualBoundingBoxAscent-measure.actualBoundingBoxDescent)/2,maxWidth)
 g.restore()
}
function badge(g,cx,y,w,h,bg,edge){
 round(g,cx-w/2,y-h/2+1.6,w,h,h*.44,edge)
 round(g,cx-w/2,y-h/2,w,h,h*.44,bg)
}
function counter(g,im,m,t,low,lead){
 const {o}=m,{W,hud,info}=o,{H0:H,a,b,cc,d,clock,tw,ty,sh}=info
 const cy=hud.y+H*.47,x=(a+b)/2,w=b-a-10,h=min(30,H*.48),top=cy-h*.16
 const last=m.events.at(-1),age=last?t-last.t:1e5,flow=m.flowUntil>t
 // A grouped score follows the first stamp, even when later columns close.
 
 const beat=lead?t-lead.t:-1
 const punch=!low&&last?.points?smooth(beat,265,300)-smooth(beat,300,392):0
 const scoreSize=m.score>9999?20:min(25,H*.425)
 type(g,m.score,(a+9)/2,cy-H*.12,scoreSize*(1+.09*punch),a-15)
 const seconds=m.moving?Math.ceil(28-t/1000):28
 type(g,seconds+'s',(cc+clock+d+1)/2,cy,19,d-cc-clock-11)
 const broken=last?.kind==='wrong'&&last.before>0
 const anim=!!(broken||last?.points&&!lead&&!last.packed)&&root.TicketFX.milestone(g,im,{x:a+4,y:top-15,w:w+2,h:30,ms:age,combo:broken?last.before:m.combo,broken,reduced:low})
 if(!anim){
  const icon=m.combo?min(w*.31,h*.98):0
  if(m.combo){
   badge(g,x+icon*.12,top,w-icon*.23,h,grad(g,top-h/2,h,'#fff9b7','#ffcd63','#ffb247'),'#cc782d')
   put(g,im.flame,x-w/2+icon*.5,top-1,icon)
  }
  type(g,m.combo?m.combo+' 连击':'连击',x+icon*.44,top-.5,m.combo>=10?15:16,w-icon-6)
 }
 const y=top+h/2+2,f=flow?(m.flowUntil-t)/7000:m.combo%12/12
 round(g,x-w/2+3.5,y,w-7,4.6,2,'#c69569')
 if(f>0)round(g,x-w/2+4,y,(w-8)*f,3.5,1.75,flow?'#f49f13':'#1b9267')
 const chain=m.chain>1&&t-m.lastPack<=6000
 const tw1=chain?tw:78
 badge(g,8+tw1/2,ty+sh/2,tw1,sh,grad(g,ty,sh,'#fffdf0','#fff3d6'),'#c88d53')
 type(g,chain?'已打包'+m.packed+' · '+m.chain+'连包':'已打包 '+m.packed,8+tw1/2,ty+sh*.49,chain?14:13,tw1-9,'#68472e')
 if(flow){
  badge(g,W-60,ty+sh/2,104,sh,'#ffdf82','#b06732')
  type(g,'狂热 ×2 '+Math.ceil((m.flowUntil-t)/1000)+'s',W-60,ty+sh*.5,13,97)
 }
}
function parcel(g,im,j,x,y,w,h=w*.891,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);put(g,im['pkg'+j],0,0,w,h);g.restore()
}
function runBelt(g,im,m,t,low){
 const {W,s,lanes}=m.o,l=lanes[0],w=l.boxW,h=l.beltH,y=l.foot-h*.44
 const dx=m.moving?(W*940/1080)*t/(l.seconds*1000):0
 if(!im.hide.motion&&m.moving&&!low){
  const a=14*s,step=h*.69
  g.save();g.beginPath();g.roundRect(a,y+h*.164,W-2*a,h*.28,3);g.clip()
  for(let rx=a-dx%step;rx<W-a;rx+=step)g.drawImage(im.tread,rx,y+h*.164,step+.45,h*.28)
  g.restore()
  for(const x of [4*s+h*.314,W-4*s-h*.314]){
   g.save();g.translate(x,y+h*.722);g.rotate(-dx/(h*.19));put(g,im.wheel,0,0,h*.392,h*.392);g.restore()
  }
  const shine=.5+.5*cos(dx*.16)
  g.save();g.globalAlpha=.25*shine;put(g,im.arrow,W*.426,y+h*.7,h*.46,h*.40);g.restore()
 }
 for(const b of m.boxes){
  if(im.hide.arrivals||b.used||t<b.born)continue
  const drag=m.drag?.b===b,r=m.events.findLast(e=>e.i===b.i&&!e.retired&&t-e.t<e.duration)
  const p=drag?m.drag.from:belt(m,b,t)
  g.save()
  if(b.i>=3)g.globalAlpha*=smooth(t,b.born,b.born+180)
  put(g,drag||r?im.hover:im.contact,p.x,l.foot,w*(drag?1.18:1.08),w*(drag?.16:.113))
  if(!drag&&!r){
   if(m.id==='many'&&b.i>0&&!low){
    const at=840+b.i*100,u=smooth(t,at-210,at)
    const [x,a,c,hc]=m.o.layout.cells[b.col][2]
    parcel(g,im,b.col,lerp(p.x,x+c/2,u),lerp(p.y,a+hc*.54,u)-sin(PI*u)*14,lerp(w,m.o.layout.boxW,u))
   }else parcel(g,im,b.col,p.x,p.y,w)
  }
  g.restore()
 }
}
function stock(g,im,m,t,low,j){
 const {o,counts,drag,locked}=m,{cells,boxW:w}=o.layout,slot=cells[j],n=counts[j]
 // Each occupied row keeps its own 280 ms spring. A second landing must not
 // teleport the first parcel from its compressed pose back to rest.
 const recent=[],limit=420
 for(let k=m.events.length-1;k>=0;k--){
  const a=m.events[k]
  if(a.zone!==j||a.t>t)continue
  if(a.packed||a.kind==='pack'||t-a.t>=limit)break
  if(a.kind==='land')recent.push(a)
 }
 const l=recent[0],age=l?t-l.t:1e5
 if(n===2&&locked!==j&&!drag&&!m.teaching){
  const latest=l||m.events.findLast(e=>e.zone===j&&e.kind==='land'&&e.t<=t)
  const [x,y,b,h]=slot[2],pulse=low?0:sin(PI*span(latest?t-latest.t:t,0,1400))
  g.save();g.globalAlpha=.6+.35*pulse
  round(g,x+4,y+h-4,b-8,3,1.5,'#ffeb84')
  if(pulse>0){g.globalAlpha=pulse*.65;line(g,x+2,y+2,b-4,h-4,7,'#ffe674',1.9)}
  g.restore()
 }
 for(let i=0;i<n;i++){
  const [x,y,b,h]=slot[i],cx=x+b*.5,bottom=y+h
  let squash=0,rebound=0
  if(!low)for(const e of recent){
   if(e.row<i||t-e.t>=280)continue
   const a=t-e.t,weight=e.row===i?1:.3
   squash=1-(1-squash)*(1-weight*(smooth(a,0,70)-smooth(a,70,150)))
   rebound=1-(1-rebound)*(1-weight*(smooth(a,70,150)-smooth(a,150,280)))
  }
  const bw=w*(1+.08*squash-.035*rebound),bh=w*.891*(1-.10*squash+.04*rebound)
  // The foot is the pivot. Wider umbra and reflected light stay on the wood.
  put(g,im.contact,cx,bottom,bw*(1.12+.08*squash),w*(.112+.03*squash-.015*rebound))
  if(squash>0){
   g.save();g.globalAlpha=.64*squash
   put(g,im.contact,cx,bottom,bw*.97,w*.093)
   const half=min(.5*b-4,bw*.62),lineY=bottom+1.1
   const glint=g.createLinearGradient(cx-half,lineY,cx+half,lineY)
   glint.addColorStop(0,'#ffedaa00');glint.addColorStop(.22,'#ffde85')
   glint.addColorStop(.46,'#fff7c8');glint.addColorStop(1,'#ffc96500')
   round(g,cx-half,lineY,2*half,1.55,1,glint);g.restore()
  }
  parcel(g,im,j,cx,bottom-bh*.5,bw,bh)
 }
 if(locked===j){
  const [x,y,b,h]=slot[max(0,n-1)],cx=x+b-10,cy=y+12
  const e=m.events.findLast(a=>a.kind==='lock'),q=e?span(t-e.t,0,226):1
  g.save();g.translate(cx,cy);g.rotate(low?0:sin(4*PI*q)*(1-q)*.29)
  badge(g,0,0,26,26,'#c4efff','#498daf');put(g,im.lock,0,0,22);g.restore()
 }
 // Only the newest completed placement may show a check. Never mark a target
 // under the finger, or show an old result through a newer refusal or lock.
 if(!l||l.yielded||!n||n-1!==l.row||drag?.target===j||locked===j||
    m.events.some(e=>e.zone===j&&e.t>l.t&&e.t<=t&&e.from))return 0
 const [x,y,b,h]=slot[n-1],r=clamp(h*.176,10,14),cx=x+b-r-3,cy=y+r+2
 const press=low?0:1-smooth(age,0,70)
 g.save();g.globalAlpha=1-smooth(age,300,420)
 g.translate(cx,cy);g.scale(1-.16*press,1-.16*press)
 badge(g,0,0,r*2,r*2,grad(g,-r,r*2,'#219465','#086746'),'#104936')
 g.beginPath();g.strokeStyle='#a9efc5';g.lineWidth=1.05;g.lineCap='round'
 g.arc(0,0,r-1.45,-2.55,-1.23);g.stroke()
 put(g,im.check_cream,0,0,r*1.48)
 g.restore()
 if(!low&&l.fast&&age<160){
  const u=span(age,0,160),lift=1-(1-u)**2
  const sx=x+b*.127,sy=y+h*(.66-.23*lift)
  g.save();g.globalAlpha=1-smooth(age,100,160)
  root.PackFX.particle(g,'arc',sx+2,sy,r*.98,2.67,'#ffe276')
  root.PackFX.particle(g,'star',sx+lift*2,sy-r*1.18,r*.72,.48*lift,'#ffe075')
  g.restore();return 2
 }
 return 0
}
function rim(g,cell,alpha){slots.rim(g,cell,alpha)}
function rejection(g,im,m,t,e,low){
 const {o}=m,age=t-e.t
 const j=e.kind==='teach'?0:e.zone
 if(e.kind==='cancel'||j<0||age>1120||m.drag?.target===j||m.drag?.b.i===e.i)return
 const [x,y,b,h]=o.layout.cells[j][2],cx=x+b/2,cy=y+h*.52
 const wrong=e.kind==='wrong',locked=e.kind==='lock'
 const label=wrong?'请放'+names[m.boxes[e.i].col]:locked?'点货架加固':'拖到东区'
 const df=wrong?'#a12f26':locked?'#285880':'#00614b'
 g.save();g.globalAlpha=1-smooth(age,948,1120)
 const width=min(b-2,locked?103:93)
 const off=low?0:sin(span(age,0,185)*PI*2)*2
 badge(g,cx+off,cy,width,30,df,'#60351c')
 if(locked||wrong){
  const iconX=cx+off-width/2+14
  round(g,iconX-10,cy-10,20,20,10,'#fff8e6')
  put(g,locked?im.lock:im.error,iconX,cy,16)
 }else type(g,'↓',cx-width/2+14,cy,15,18,'#ffea74')
 type(g,label,cx+off+10,cy,13,width-28,'#fff')
 g.restore()
}
function dragLayer(g,im,m,t,low){
 const d=m.drag,o=m.o,{cells}=o.layout
 for(const e of m.events){
  if(e.retired||!e.from||t-e.t>=e.duration||d?.b.i===e.i)continue
  const b=m.boxes[e.i],p=returnPose(m,b,e,t,low)
  g.save();g.globalAlpha=p.alpha;parcel(g,im,b.col,p.x,p.y,p.w,p.h,p.angle)
  slots.foreground(g,im[o.id],o,p.y,p.h*.56);g.restore()
 }
 if(m.teaching){
  const cell=cells[0][m.counts[0]]
  if(cell){
   rim(g,cell,.92)
   const [x,y,b,h]=cell,sx=o.W*.485,sy=y+h*.41,tx=x+b-26,ty=y+h*.49
   g.save();g.strokeStyle='#fff7bb';g.lineWidth=2.4;g.lineCap='round';g.setLineDash([6,5])
   g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo(sx,ty,tx+32,ty);g.stroke()
   g.setLineDash([]);g.beginPath();g.moveTo(tx+41,ty-7);g.lineTo(tx+32,ty);g.lineTo(tx+41,ty+7);g.stroke();g.restore()
  }
 }
 if(!d)return
 const p=held(m,t,low),j=d.target
 if(!low){
  const alpha=smooth(t-d.start,35,150)
  g.save();g.globalAlpha=alpha*.82
  put(g,im.hover,p.x,p.y+p.h*.55,p.w*1.15,p.w*.21);g.restore()
 }
 parcel(g,im,d.b.col,p.x,p.y,p.w,p.h,p.angle)
 slots.foreground(g,im[o.id],o,p.y,p.h*.56)
 if(!m.teaching&&j>=0&&j!==m.locked){
  const cell=cells[j][m.counts[j]]
  rim(g,cell,low?1:.55+.45*smooth(t-d.entered,0,70))
 }
}
// Part of the B04 drawing closure. No alternative scoring or spawn logic.
function returning(m,b,t){
 return m.events.findLast(e=>e.i===b.i&&e.from&&!e.retired&&t>=e.t&&t-e.t<e.duration)
}
function returnPose(m,b,e,t,low){
 const q=span(t-e.t,0,e.duration),u=1-(1-q)**3,p=belt(m,b,t),w=m.o.lanes[0].boxW
 if(low)return {x:p.x,y:p.y,w,h:w*.891,alpha:q,angle:0}
 return {x:lerp(e.from.x,p.x,u),y:lerp(e.from.y,p.y,u)-sin(PI*q)*11,
  w:lerp(e.from.w,w,u),h:lerp(e.from.h,w*.891,u),alpha:1,angle:-.069*sin(PI*q)}
}
function pick(m,t,x,y,low=false){
 if(m.drag)return -1
 let nearest=m.o.W*94/1080,which=-1
 for(const b of m.boxes){
  if(b.used||t<b.born)continue
  const e=returning(m,b,t),p=e?returnPose(m,b,e,t,low):belt(m,b,t)
  if(p.alpha===0)continue
  const distance=Math.hypot(p.x-x,p.y-y)
  if(distance<=nearest){nearest=distance;which=b.i}
 }
 return which
}
// As soon as a new touch enters the column, retire older drawings for good.
// Record the hand-off on the preview object, never on a shared asset or track.
function yieldColumn(m,zone,t){
 if(zone<0)return
 for(const e of m.events){
  if(e.zone!==zone||t<e.t)continue
  if(e.from)e.dismissed=true
  if(e.points)e.yielded=true
 }
}
function visibleBatches(m,t,low){
 const slots=new Map(),packs=new Map()
 // A placement belongs only to its individual landing. A receipt combines
 // dispatch events sharing the exact lead ID, including their own landing.
 for(const e of m.events){
  if(t<e.t)continue
  if(e.points||e.from)slots.set(e.zone,e)
  if(e.packed&&t-e.group<620){
   const group=packs.get(e.group)||[]
   group.push(e);packs.set(e.group,group)
  }
 }
 const free=e=>slots.get(e.zone)===e&&!e.yielded&&m.drag?.target!==e.zone
 const boxes=[],tickets=[],leads=[]
 for(const members of packs.values()){
  const first=members[0],last=members.at(-1)
  for(const e of members){
   if(!free(e)||m.counts[e.zone]||t-e.t>=(low?140:620))continue
   boxes.push({...e,chain:e.lead?last.chain:e.chain})
   if(e.lead)leads.push(e)
  }
  if(!free(first)||m.counts[first.zone])continue
  tickets.push({...first,chain:last.chain,points:members.reduce((a,b)=>a+b.points,0),grouped:members.length>1})
 }
 for(const e of slots.values())if(e.kind==='land'&&free(e)&&t-e.t<490)tickets.push(e)
 return {boxes,leads,tickets:tickets.sort((a,b)=>b.t-a.t)}
}
function drawResponses(g,im,m,t,low,layout,telemetry){
 const {cells,boxW}=m.o.layout
 const budget=30
 if(!im.hide.receipt)for(const e of layout.boxes){
  const age=t-e.t
  if(e.lead)telemetry.main++
  if(e.lead&&!low&&age>=275&&age<350)telemetry.stamps++
  if(e.lead&&age>=(low?32:300)&&age<(low?140:340))telemetry.impacts++
  telemetry.zones.push(e.zone)
  telemetry.particles+=root.PackFX.draw(g,im,{ms:age,cells:cells[e.zone],
   boxes:Array(e.count).fill(im['pkg'+e.zone]),boxW,reduced:low,lead:e.lead,chain:e.chain,budget:max(0,budget-telemetry.particles)})
 }
 if(!im.hide.stock)for(let j=0;j<3;j++)telemetry.particles+=stock(g,im,m,t,low,j)
 const palm=m.drag?held(m,t,low):null
 if(!im.hide.receipt)for(const e of layout.tickets){
  if(telemetry.tickets>=2)break
  const [x,y,w,h]=cells[e.zone][2],height=min(h-2,e.packed?82:59)
  if(palm&&palm.x+palm.w*.54>x&&palm.x-palm.w*.54<x+w&&palm.y+palm.h*.56>y&&palm.y-palm.h*.56<y+height)continue
  if(!root.TicketFX.draw(g,im,{...e,ms:t-e.t,x,y:y+1,w,h:height,reduced:low}))continue
  telemetry.tickets++
  telemetry.receipts.push({zone:e.zone,gain:e.points,chain:e.chain||0,grouped:!!e.grouped})
 }
}
function render(g,im,m,t,low=false){
 const {o}=m,layout=visibleBatches(m,t,low)
 const leader=layout.leads.find(e=>!e.again&&t-e.t<555)||layout.leads.at(-1)
 const telemetry={particles:0,tickets:0,main:0,stamps:0,impacts:0,zones:[],receipts:[],
  points:m.score,counts:m.counts.slice(),combo:m.combo}
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 im[o.id](g,false)
 if(!im.hide.meter)counter(g,im,m,t,low,leader);runBelt(g,im,m,t,low)
 const focus=m.drag?m.drag.x/o.W*2-1:leader?(leader.zone-1)*.9:.55
 if(!im.hide.actor)root.ShiftFX.draw(g,im,{...o.actor,t,ms:leader?t-leader.t:-1,look:focus,dragging:!!m.drag,
  alarm:false,again:leader?.again??false,release:-1,reduced:low})
 drawResponses(g,im,m,t,low,layout,telemetry)
 const latest=m.events.at(-1)
 if(!im.hide.notice&&latest?.from&&!latest.dismissed&&!latest.retired)rejection(g,im,m,t,latest,low)
 if(!im.hide.held)dragLayer(g,im,m,t,low)
 g.restore()
 return telemetry
}

const api={returnPose,returning,visibleBatches,scenes,names,controls,snapshot,render,hit,grab,move,release,pick,belt,accept,resolve,held}
root.SortFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
;(function(root){
 'use strict'
 const f=root.SortFX
 const scenes={
  dispatch:{...f.scenes.dispatch,title:'首次发货与二连包',steps:[[360,'拿起'],[1200,'触底'],[1350,'合盖'],[1420,'拉带'],[1500,'压章'],[2180,'再放'],[3710,'二连包']]},
  relay:{title:'同列快速补位',duration:2220,steps:[[760,'打包'],[925,'新件进入'],[980,'补位'],[1050,'受力'],[1160,'再放'],[1230,'压实'],[1440,'归稳']]},
  many:{...f.scenes.many,title:'三列合签',steps:[[840,'东区'],[940,'西区'],[1040,'南区'],[1140,'主章'],[1300,'退场']]},
  rush:{title:'六列双带高峰',steps:[],duration:3200},
  retry:{title:'错放与回带重抓',duration:2300,steps:[[580,'对准'],[700,'放错'],[766,'回带'],[790,'重抓'],[1220,'改投'],[1520,'压章']]},
  cancel:{...f.scenes.cancel,title:'中断与回位'}
 }
 function sample(o,key,t,low){
  if(key!=='relay'&&key!=='retry')return f.snapshot(o,key,t,low)
  const m=f.controls(o,'manual')
  // Fixed preview inputs. Leave all placement, combo, speed and pack amounts to B04.
  if(key==='relay')m.boxes.forEach(b=>{b.col=0})
  function route(i,start,end,zone,again=false){
   if(t<start)return
   const s=Math.min(t,end)
   const b=m.boxes[i],e=f.returning(m,b,start)
   const from=again?f.returnPose(m,b,e,start,low):f.belt(m,b,start)
   const d=f.grab(m,i,start,from.x,from.y)
   const [x,y,w,h]=o.layout.cells[zone][m.counts[zone]]
   const k=Math.max(0,Math.min(1,(s-start)/(end-start))),u=k*k*(3-2*k)
   const tx=x+.5*w,ty=y+h*(m.counts[zone]===2?.88:.73)
   f.move(m,s,from.x+(tx-from.x)*u,from.y+(ty-from.y)*u)
   d.angle=.066*Math.sign(tx-from.x)*Math.sin(Math.PI*u)
   if(d.target>=0)d.entered=start+(end-start)*.36
   if(t>=end)f.release(m,end,false,low)
  }
  if(key==='relay'){
   route(2,220,760,0);route(0,800,980,0);route(1,1000,1160,0)
  }else{
   route(2,180,700,1);route(2,790,1220,0,true)
  }
  return m
 }
 function practice(o,same){
  const m=f.controls(o,'manual')
  for(const b of m.boxes){
   if(same)b.col=0
   b.start=[.84,.445,.05][b.i]
  }
  return m
 }
 function release(m,t,cancel,low){
  if(!m.drag)return
  const b=m.drag.b,result=f.release(m,t,cancel,low)
  if(result.points)m.boxes[b.i]={i:b.i,col:b.col,born:t+65,start:[.84,.445,.05][b.i]}
  // Preserve indices of active columns and the latest HUD state, discard expired drawings.
  if(m.events.length>32)m.events=m.events.filter((e,i,a)=>i===a.length-1||t-e.t<=1800)
  return result
 }
 async function open({layouts,imgs},win,load){
  const o=layouts.find(o=>o.id===win),im={}
  await Promise.all(Object.entries(imgs).filter(([id])=>!layouts.some(s=>s.id===id)||id===win)
   .map(async([id,url])=>{im[id]=await load(url)}))
  return {o,im,render(g,key,t,low,trial=null){
   const m=trial||sample(o,key,t,low)
   return {m,stats:f.render(g,im,m,t,low)}
  }}
 }
 root.B11Sort={scenes,sample,practice,release,open}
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
'use strict'
// Random access player for recorded core decisions. The UI never awards points.
;(function(root){
const slots=root.SlotFX||require('../../source/slot.js')
const breath=root.BreathFX||require('../../../../B03/v0.0.1/source/breath.js')
const {min,max,PI,sin}=Math
const clamp=(u,a=0,b=1)=>min(b,max(a,u)),mix=(a,b,u)=>a+(b-a)*u
const span=(v,a,b)=>clamp((v-a)/(b-a))
function smooth(t,a,b){const u=span(t,a,b);return u*u*(3-2*u)}
const age=(t,start)=>start==null?-1:t-start
const fix=n=>Math.round(n*1e5)/1e5
function read(q,t){
 t=clamp(t,0,q.duration)
 const a=q.frames.findLast(f=>f.t<=t),dt=a.failed?0:(t-a.t)/1000
 const move=a.stopped?0:dt
 const s={...a,t,travel:a.travel+move/a.beltTime,mode:q.mode,level:q.level,limit:q.limit,goal:q.goal,
  seconds:fix(a.seconds+(q.mode==='daily'?dt:-dt)),flowLeft:max(0,fix(a.flowLeft-dt)),pauseLeft:max(0,fix(a.pauseLeft-dt)),
  boxes:a.boxes.map(b=>({...b,p:b.p+(b.drag?0:move/a.beltTime),urgent:b.urgent===undefined?null:max(0,fix(b.urgent-move))})),
  events:q.events.filter(e=>e.t<=t),motion:q.motions.find(p=>p.start<=t&&p.end>t)}
 for(const k of ['clock','wave','leak','clear','flow','flowEnd','warning','boost'])s[k+'Age']=age(t,s[k+'At'])
 return s
}
const px=(o,p)=>o.W*(1010-940*clamp(p))/1080
function plate(g,x,y,w,h,r,fill){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
}
function text(g,label,x,y,size,maxW,color='#fff'){
 g.save();g.fillStyle=color;g.textAlign='center';g.textBaseline='alphabetic'
 g.font='bold '+size+'px "Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif'
 const mm=g.measureText(label)
 g.fillText(label,x,y+(mm.actualBoundingBoxAscent-mm.actualBoundingBoxDescent)/2,maxW);g.restore()
}
function center(g,img,x,y,w,h=w*img.height/img.width){g.drawImage(img,x-w/2,y-h/2,w,h)}
function badge(g,x,y,w,h,fill,label,size=13,color){
 plate(g,x-w/2,y-h/2+1.4,w,h,h*.37,'#5c2e1e8a')
 plate(g,x-w/2,y-h/2,w,h,h*.37,fill)
 text(g,label,x,y-.3,size,w-6,color)
}
function gradient(g,y,h,top,bottom){
 const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,top);f.addColorStop(1,bottom);return f
}
const src=(o,im,col)=>col<0?im.vip:im[(o.twin?'fresh':'region')+col]
function drawItem(g,im,o,b,x,y,w,angle=0,clock=true){
 g.save();g.translate(x,y);g.rotate(angle)
 center(g,src(o,im,b.col),0,0,w)
 // Keep the B05 lid markings attached to the rotating box even when the
 // double lane timer is drawn separately, above the restored shelf header.
 if(b.urgent!=null){
  g.scale(w/360,w/360);g.translate(-180,-160.5)
  g.drawImage(im.rushLeft,5,2,120,80)
  g.drawImage(im.rushRight,126,2,120,80)
  g.drawImage(im.rushBolt,254,-1,98,88)
 }
 g.restore()
 if(clock&&b.urgent!=null)urgent(g,o,b,x,y,w,false)
}
function deadline(b){
 const ratio=clamp(b.urgent/b.urgentTotal)
 return {ratio,late:b.urgent*100<b.urgentTotal*35}
}
function urgent(g,o,b,x,y,w,held){
 const {ratio,late}=deadline(b)
 // Reserve a fixed text height. Side padding, not the digits, yields on a crowded belt.
 const seconds=max(1,Math.ceil(b.urgent)),size=16,ww=seconds<10?32:38,h=20.75
 // Anchor to the pickup side for the whole drag. Flip only at a screen edge.
 const inset=w*.338+ww+1
 const dir=x<inset?1:x>o.W-inset?-1:held&&px(o,b.p)<o.W/2?-1:1
 const u=clamp(x+dir*(w*.338+ww*.5),ww/2+1,o.W-ww/2-1)
 const head=o.layout.heads[0]
 let v=max(o.work+h*.5+1,y-w*.327)
 if(held){
  // A lower-lane lift can put the clock on a passing upper-lane label.
  const upper=o.lanes[0]
  if(b.l===1&&y>upper.cy+upper.boxW*.36)
   v=max(v,upper.cy+upper.boxW*.36+h*.5+1)
  const lower=o.lanes[1]
  if(b.l===0&&lower){
   // Ease the trailing badge into the gap below the second row of labels.
   const clear=lower.cy+lower.boxW*.35+h*.5+1.08
   v=mix(v,max(v,clear),smooth(y,lower.cy-w*.75,lower.cy+w*.15))
  }
  const ceiling=head[1]-h*.5-2.3
  if(v>ceiling&&v-h*.5<head[1]+head[3]+1)v=ceiling
 }
 const left=u-ww*.5,top=v-h*.5
 if(!g)return [left,top,ww,h+1.25]
 const rim=late?'#74221a':'#713a11'
 plate(g,left,top+1.25,ww,h,h*.34,rim)
 plate(g,left,top,ww,h,h*.34,gradient(g,top,h,late?'#c03b2d':'#a6530b',late?'#94221c':'#7a370d'))
 plate(g,left+3,top+.4,ww-6,1.25,.6,late?'#ff9980':'#ffca77')
 text(g,seconds+'s',u,v-1.6,size,ww-5)
 const a=left+4,width=ww-8,base=top+h-3.8
 plate(g,a,base,width,2.8,1.4,'#471912')
 plate(g,a,base,max(1.3,width*ratio),2.8,1.4,'#ffea83')
 if(late)for(const k of [.35,.66]){
   plate(g,a+width*k-.65,base-.65,1.3,4,0.6,'#fff5d3')
 }
}
function activeItems(g,im,o,q,s,low,drag){
 for(const b of s.boxes){
  const l=o.lanes[b.l],w=l.boxW,x=clamp(px(o,b.p),w*.51,o.W-w*.51),y=l.cy
  const lifted=drag?drag.id===b.id:b.drag
  center(g,lifted?im.hover:im.contact,x,l.foot,w*1.14,w*(lifted?.184:.105))
  if(lifted)continue
  const auto=q.events.find(e=>e.id===b.id&&e.auto&&s.t<e.t&&e.t-s.t<195)
  if(!drag&&auto&&!low){
   const [cx,cy,cw,ch]=o.layout.cells[auto.zone][auto.row],u=smooth(s.t,auto.t-195,auto.t)
   drawItem(g,im,o,b,mix(x,cx+cw/2,u),mix(y,cy+ch/2,u)-sin(PI*u)*13,mix(w,o.layout.boxW,u))
   continue
  }
  if(b.p>.90&&!low){
   const u=smooth(b.p,.90,1)
   g.save();g.translate(x,y);g.rotate(-.17*u)
   g.globalAlpha=1-.32*u
   drawItem(g,im,o,b,-1.5*u,3.6*u,w*(1-.07*u),0,false);g.restore()
   if(b.urgent!=null)urgent(g,o,b,x,y,w,false)
  }else drawItem(g,im,o,b,x,y,w)
 }
}
function grip(g,im,o,s,low,drag){
 const motion=s.motion
 if(!drag&&!motion)return
 const b=s.boxes.find(b=>b.id===(drag?.id??motion.id))
 if(!b)return
 const lane=o.lanes[b.l],z=drag?drag.zone:motion.zone
 const slot=z>=0?o.layout.cells[z][s.counts[z]]:null
 const [tx,ty,tw,th]=slot||[0,0,0,0]
 const start=drag?.start??motion.start,age=s.t-start
 const u=drag?1:smooth(s.t,start+125,motion.end-(motion.expired?10:120))
 const lift=low?1:smooth(age,25,148)
 const w=lane.boxW*(1+.066*lift),pad=w*.53
 const x0=px(o,b.p)
 const x=clamp(drag?drag.x:mix(x0,tx+tw*.5,u),pad,o.W-pad)
 const liftY=min(44,max(35,w*.79))
 const aim=ty+th*.5
 const first=z>=0&&s.counts[z]===o.rack.rows-1
 const y=drag?slots.lift(o,drag.y,drag.y-liftY,pad,first,drag.settle)
   :clamp(mix(lane.cy-min(liftY*.65,lane.cy-o.work-pad)*lift,aim,u),o.work+pad,o.shelfEnd-pad)

 const size=first&&(drag||u>.54)?mix(w,min(w,th*.89),drag?1:smooth(u,.54,1)):w
 if(!g)return {id:b.id,x,y,z,size,rect:[x-size*.56,y-size*.51,size*1.12,size*1.1],clock:b.urgent!=null?urgent(null,o,b,x,y,size,true):null}
 if(!low)center(g,im.hover,x,y+w*.55,w,w*.158)
 drawItem(g,im,o,b,x,y,size,low?0:drag?(drag.angle??0):Math.sign(x-x0)*.069*sin(PI*u),false)
 slots.foreground(g,im[o.key],o,y,size*.55)
 if(slot&&(drag||u>.56))slots.rim(g,slot)
 if(b.urgent!=null)urgent(g,o,b,x,y,size,true)
 return {id:b.id,x,y,z}
}
function stock(g,im,o,s,low){
 const {cells,boxW:w}=o.layout
 for(let j=0;j<cells.length;j++){
  const n=s.counts[j],land=s.events.findLast(e=>e.kind==='land'&&e.zone===j)
  const dt=land?s.t-land.t:1e4
  for(let r=0;r<n;r++){
   const [x,y,width,height]=cells[j][r],cx=x+width/2,foot=y+height
   const f=low?0:(smooth(dt,0,70)-1.4*smooth(dt,70,150)+.4*smooth(dt,150,280))*(r===n-1?1:.28)
   const h=w*.891*(1-.10*f)
   center(g,im.contact,cx,foot,w*1.09,w*.107)
   center(g,src(o,im,j),cx,foot-h/2,w*(1+.08*f),h)
   if(dt<375&&r===n-1){
    const d=min(22,height*.48),tx=x+width-d*.34,ty=y+d*.43
    g.save();g.globalAlpha=1-smooth(dt,275,375)
    plate(g,tx-d*.5,ty-d*.5,d,d,d*.5,'#147b54')
    center(g,im.check,tx,ty,d*.68)
    g.restore()
   }
  }
 }
}
function groupPacks(events){
 const groups=[]
 for(const e of events.filter(e=>e.pack)){
  const head=groups.at(-1)
  if(!head||e.t-head.t>250)groups.push({t:e.t,members:[e]})
  else head.members.push(e)
 }
 return groups
}
function replaced(events,e){
 return events.some(n=>n.zone===e.zone&&n.t>e.t&&(n.kind==='land'||n.pack||n.kind==='timeout'))
}
// Injected into the B04 pressure painter's private scope by bundle.cjs.
// A gap between two columns is never a drop target. The held parcel can still
// obscure a receipt in that gap, so use its actual screen footprint as well.
function rewards(g,im,o,s,low,drag,stats){
 const {cells,boxW}=o.layout
 const hand=grip(null,null,o,s,low,drag)
 const occupied=[hand?.rect,hand?.clock].filter(Boolean)
 const conflicts=([x,y,w,h])=>occupied.some(([l,t,a,b])=>x<l+a+2&&x+w>l-2&&y<t+b+2&&y+h>t-2)
 stats.paper=[];stats.released=[];stats.hand=hand
 const blocked=z=>z===drag?.zone||(!drag&&z===s.motion?.zone)
 for(const group of groupPacks(s.events)){
  const ms=s.t-group.t,all=group.members
  if(ms>=620+250)continue
  const lead=all[0],latest=all.at(-1),vip=all.some(e=>e.pack.vipBonus>0)
  const stale=a=>s.counts[a.zone]>0||replaced(s.events,a)
  for(const a of all){
   const age=s.t-a.t,main=a===lead
   if(age>=(low?140:620)||stale(a)||blocked(a.zone))continue
   const cellsHere=cells[a.zone],foot=cellsHere[0],base=cellsHere[2]
   if(conflicts([base[0],base[1],base[2],foot[1]+foot[3]-base[1]]))continue
   const boxes=Array(a.pack.count).fill(src(o,im,a.zone))
   if(a.pack.vipBonus)boxes[boxes.length-1]=im.vip
   const strong=main?vip:!!a.pack.vipBonus,chain=main?latest.pack.chain:a.pack.chain
   stats.particles+=root.PackFX.draw(g,im,{cells:cellsHere,boxW,boxes,ms:age,strong,chain,lead:main,reduced:low,budget:max(0,(s.alarm?6:36)-stats.particles)})
   stats.released.push(a.zone)
   if(main&&!low&&age>=275&&age<350)stats.main++
  }
  if(ms>=620||stats.tickets>=2||all.some(stale))continue
  const points=all.reduce((sum,e)=>sum+e.points,0)
  // Anchor to the first two freed columns. If the next hand path needs that
  // space, try the second pair, then leave the score to the fixed HUD.
  const free=new Set(all.filter(e=>!blocked(e.zone)&&(low||s.t-e.t>=110)).map(e=>e.zone))
  const candidates=[]
  for(const z of free){
   if(!free.has(z+1))continue
   const [x,y,,h]=cells[z].at(-1),[rx,,rw]=cells[z+1].at(-1)
   const edge=z===lead.zone?-3:1
   candidates.push([x+edge,y+2,rx+rw-x-2*edge,min(h*2.8,88)])
  }
  // Before a second column is free, reduced motion can show the confirmed
  // first value in its own cell without using a still-occupied neighbor.
  if(low&&all.length===1&&free.has(lead.zone)&&ms>=32)candidates.push(cells[lead.zone].at(-1))
  const rect=candidates.find(r=>!conflicts(r))
  if(!rect)continue
  const [x,y,w,h]=rect
  if(root.TicketFX.draw(g,im,{ms,x,y,w,h,packed:true,points,chain:latest.pack.chain,multiplier:latest.pack.multipliers.chain,vip,grouped:all.length>1,urgent:all.every(e=>e.pack.multipliers.alert===2),reduced:low})){
   stats.tickets++;stats.ticketSum+=points
   stats.paper.push({rect,points,chain:latest.pack.chain,vip})
  }
 }
 for(const e of s.events.filter(e=>e.kind==='land'&&s.t-e.t<490)){
  if(stats.tickets>=2||blocked(e.zone))continue
  const rect=cells[e.zone][min(o.rack.rows-1,e.row+1)]
  if(e.row===o.rack.rows-1||s.counts[e.zone]!==e.row+1||replaced(s.events,e)||conflicts(rect))continue
  const [x,y,w,h]=rect
  if(root.TicketFX.draw(g,im,{ms:s.t-e.t,x,y,w,h,points:e.points,reduced:low}))stats.tickets++
 }
}

function dock(g,im,o,s){
 if(s.inventory===2)return
 breath.draw(g,{icon:im.breath,clay:im.breathClay},o.dock[0].rect,o.s,
  {seconds:s.stopped&&!s.revived?s.pauseLeft:0,amount:s.inventory})
}
function info(g,o,s,low){
 const timeout=s.events.findLast(e=>e.kind==='timeout')
 if(s.failed&&timeout){
  const age=s.t-timeout.t
  if(age<180&&!low){
   const [x,y,w,h]=o.layout.cells[timeout.zone][s.counts[timeout.zone]]
   const d=12+age*.075
   g.save();g.globalAlpha=1-age/180
   g.lineWidth=3;g.strokeStyle='#aa3223';g.beginPath();g.arc(x+w*.5,y+h*.5,d,0,2*PI);g.stroke();g.restore()
  }
  badge(g,o.W*.5,o.sy+o.rack.h*.36,138,30,'#992c24','急件超时  −'+timeout.cost,15)
 }
 if(s.revived&&s.stopped){
  const l=o.lanes[0]
  badge(g,o.W*.5,l.cy,154,25,'#146258','复活后停带  '+Math.ceil(s.pauseLeft)+'s',14)
 }
}
function render(g,im,o,q,t,reduced=false,probe=null,playback=null){
 const s=read(q,t),stats={particles:0,tickets:0,ticketSum:0,main:0}
 const drag=probe?{...probe,start:t-210,zone:target(o,probe.x,probe.y)}:null
 g.save();g.imageSmoothingQuality='high'
 im[o.key](g,false)
 const freeze=s.stopped||s.failed
 if(!im.hide.motion)root.BeltFX.draw(g,im,{...s,o,reduced,travel:o.W*940/1080*s.travel,stopped:freeze,leakAge:s.events.at(-1)?.kind==='timeout'?-1:s.leakAge})
 if(!im.hide.arrivals)activeItems(g,im,o,q,s,reduced,drag)
 const head=im.hide.meter?{}:root.MeterFX.draw(g,im,{...o.hud,...s,reduced,playback})
 stats.pause=head.pause
 stats.danger=head.danger;stats.flow=head.flow
 if(!im.hide.stock)stock(g,im,o,s,reduced)
 if(!im.hide.receipt)rewards(g,im,o,s,reduced,drag,stats)
 if(!im.hide.dock0)dock(g,im,o,s)
 if(o.actor){
  const leads=groupPacks(s.events)
  const first=leads.findLastIndex((p,i)=>s.t-p.t<555&&(!i||p.t-leads[i-1].members.at(-1).t>=620))
  const packed=first>=0?leads[first]:leads.at(-1)
  const again=first<0&&leads.length>1&&packed.t-leads.at(-2).members.at(-1).t<620
  if(!im.hide.actor)root.ShiftFX.draw(g,im,{...o.actor,t,reduced,alarm:s.alarm,release:s.clearAge,look:s.motion?s.motion.zone/(o.rack.cols-1)*2-1:.56,ms:packed?t-packed.t:-1,again,dragging:!!(drag||s.motion)})
 }
 if(!im.hide.notice)info(g,o,s,reduced)
 stats.held=!im.hide.held&&grip(g,im,o,s,reduced,drag)
 g.restore()
 return {s,stats}
}
function target(o,x,y){
 return o.layout.targets.findIndex(([l,a,w,h])=>x>=l&&x<l+w&&y>=a&&y<a+h)
}
function pick(o,s,x,y){
 let nearest=o.W*94/1080,p=null
 if(s.failed)return null
 if(s.motion){
  const held=grip(null,null,o,s,false,null)
  if(held&&Math.hypot(x-held.x,y-held.y)<nearest)return s.boxes.find(b=>b.id===held.id)
 }
 for(const b of s.boxes){
  if(b.drag)continue
  const d=Math.hypot(px(o,b.p)-x,o.lanes[b.l].cy-y)
  if(d<=nearest){p=b;nearest=d}
 }
 return p
}
const api={deadline,read,render,px,target,pick,groupPacks}
root.B11PressureFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

})();
(function(){
'use strict'
globalThis.B11Pressure=async function({layouts,track,imgs},win,load){
 const fx=globalThis.B11PressureFX,o=layouts.find(r=>r.id===win)
 if(!o)throw Error('Unknown screen '+win)
 const im={}
 await Promise.all(Object.entries(imgs).map(async([k,url])=>{
  if(!k.startsWith('six-')||k===o.key)im[k]=await load(url)
 }))
 return {
  o,duration:track.duration,steps:[[900,'警报'],[1210,'首列'],[1410,'三列'],[1510,'落章'],[1610,'避让'],[1690,'跨带'],[2170,'上架'],[3180,'再放']],
  render:(g,t,low,probe=null,playback=null)=>fx.render(g,im,o,track,t,low,probe,playback),
  target:(x,y)=>fx.target(o,x,y),pick:(s,x,y)=>fx.pick(o,s,x,y),px:p=>fx.px(o,p)
 }
}

})();
(function(){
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

})();