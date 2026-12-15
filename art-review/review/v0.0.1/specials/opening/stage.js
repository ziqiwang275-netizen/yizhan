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
