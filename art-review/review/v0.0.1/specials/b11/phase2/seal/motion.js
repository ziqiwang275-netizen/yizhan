// Weight builds in the final fraction of the fall; leave a true 40 ms at rest.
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
// Lay the adhesive behind a rolling front. The soft brown underside is occluded as the roll flattens.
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
// A short wind-up precedes contact. The handle and wood foot share one pivot over the paper.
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
// Specks start just outside the stamp. Paper twists and descends, stars hold their silhouette.
// The budget belongs to the caller; once the shelf fills again no historical effect is replayed.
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
// A pressed paper label flexes under the handle. The ink remains single and readable.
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
