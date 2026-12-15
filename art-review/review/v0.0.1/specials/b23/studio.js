'use strict'
;((root)=>{
 const scenes=[
  ['首页','home','hug','树荫下的木柜台，暖光落在怀里的纸箱上。'],
  ['街坊','selected','send','晨光穿过枝叶，货架下沿接住暖色反光。',8],
  ['大促','selected','chain','棚布投下斜影，珊瑚色反光沿箱角收边。',25],
  ['生鲜','selected','look','薄荷色天光，冷柜上方保留透亮的水纹。',56],
  ['夜市','selected','alarm','灯串照亮上沿，靛蓝环境光压低远景和木格暗部。',72],
  ['总仓','selected','look','天窗斜光落在远处，传送带和挂牌保持清晰。',99],
  ['通关','win','win','抬爪举单，回执在高处停一下，再缓缓放松。'],
  ['失利','loss','loss','先扶稳纸箱，再抬爪正帽。'],
  ['收工','done','rest','闭眼伸展，双爪缓落。']
 ]
 // Warm key, reflected rim, occlusion. Alpha is specific to each material.
 const light={
  region:['#ffdf88','#87ddac','#89452b'],
  promo:['#ffd495','#ff916a','#902d46'],
  fresh:['#dcffff','#4bdbbd','#185c72'],
  night:['#ffbb51','#82baff','#201955'],
  mega:['#edffff','#8ccff2','#204573']
 }
 function blend(g,x,y,u,v,stops){
  const a=g.createLinearGradient(x,y,u,v)
  for(const [pos,color] of stops)a.addColorStop(pos,color)
  return a
 }
 function pool(g,x,y,w,h,ink){
  g.save();g.translate(x,y);g.scale(w,h)
  const a=g.createRadialGradient(0,0,0,0,0,1)
  a.addColorStop(0,ink);a.addColorStop(1,ink.slice(0,7)+'00')
  g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()
 }
 function ray(g,x,y,w,h,dx,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w+dx,y+h);g.lineTo(x+dx,y+h);g.closePath()
  g.fillStyle=c;g.fill()
 }
 function leaves(g,w,h){
  for(const [x,y,r,a] of [[.04,.21,.18,-.4],[.09,.38,.12,.7],[.19,.07,.084,.5],[.028,.61,.09,-.3],[.25,.19,.06,-.7]]){
   g.save();g.translate(x*w,y*h);g.rotate(a)
   pool(g,0,0,r*w,r*w*.54,'#40684052');g.restore()
  }
 }
 function sky(g,k,w,h){
  const [key,rim,dark]=light[k]
  g.fillStyle=blend(g,0,0,w,h,[[0,key+'42'],[.54,key+'03'],[1,dark+'44']])
  g.fillRect(0,0,w,h)
  if(k==='region')leaves(g,w,h)
  if(k==='promo')for(let i=0;i<6;i++)ray(g,i*w*.22,0,w*.092,h,-.17*w,'#9e313e19')
  if(k==='night'){
   g.fillStyle='#1d175c59';g.fillRect(0,0,w,h)
   for(const x of [.08,.28,.78,.94])pool(g,x*w,.16*h,.115*w,.72*h,'#ffb24760')
  }
  if(k==='fresh'){
   pool(g,w*.68,h*.39,w*.65,h*.93,rim+'55')
   for(let j=0;j<3;j++){
    g.beginPath();g.moveTo(w*.35,h*(.27+.06*j))
    g.bezierCurveTo(w*.56,h*.6,w*.72,h*(.15+.08*j),w*1.15,h*.52)
    g.strokeStyle='#e2ffff41';g.lineWidth=1+j;g.stroke()
   }
  }
  if(k==='mega')for(const x of [.35,.48,.78])ray(g,x*w,0,w*.078,h,-.37*w,'#edffff45')
 }
 function surface(g,k,role,w,h,o,top){
  const [key,rim,dark]=light[k],night=k==='night'
  if(role==='window'||role==='transom')return sky(g,k,w,h)
  const shelf=role==='shelves',belt=role.endsWith('Rail')
  const strength=night?'4a':'28'
  g.fillStyle=blend(g,0,0,w,h*.75,[[0,key+'30'],[.48,rim+'0b'],[1,dark+strength]])
  g.fillRect(0,0,w,h)
  if(shelf){
   for(const col of o.layout.cells)for(const [x,y,a,b] of col){
    const t=y-top
    g.save();g.beginPath();g.roundRect(x,t,a,b,2);g.clip()
    g.fillStyle=blend(g,x,t,x,t+b,[[0,dark+'80'],[.24,dark+'20'],[.75,dark+'06'],[1,key+'62']])
    g.fillRect(x,t,a,b)
    pool(g,x+a,t,a*.38,b*.87,dark+'43')
    pool(g,x+a*.24,t+b,a*.62,b*.34,key+'63')
    g.restore()
    // Short strokes follow the bevel. Do not draw over the flat labels.
    g.fillStyle='#fff1bc96';g.fillRect(x+1,t+b,a*.62,.72)
   }
  }else if(belt||role==='worktop'||role==='base'){
   g.fillStyle=blend(g,0,0,0,h,[[0,dark+'67'],[.21,dark+'00'],[.8,rim+'08'],[1,dark+'47']])
   g.fillRect(0,0,w,h)
   if(belt){
    pool(g,w*.25,h*.74,w*.42,h*.28,rim+'67')
    g.fillStyle=key+'80';g.fillRect(w*.064,h*.808,w*.49,1)
   }else if(role==='worktop'){
    pool(g,w*.23,h*.32,w*.48,h*.3,key+'5b')
    if(o.actor)pool(g,o.actor.x,o.actor.bottom-top-1,o.actor.w*.42,4,'#77380b83')
   }
  }else{
   pool(g,w*.25,2,w*.51,h*.33,'#fff6d574')
   pool(g,w*.78,h,w*.6,h*.27,dark+'59')
  }
 }
 function finish(pic,make,paint){
  const c=make(pic.width,pic.height),g=c.getContext('2d')
  g.drawImage(pic,0,0);g.globalCompositeOperation='source-atop'
  paint(g,c.width,c.height)
  return c
 }
 function carton(pic,make,k){
  return finish(pic,make,(g,w,h)=>{
   g.scale(w/360,h/321)
   const [key,rim,dark]=light[k]
   g.beginPath();g.rect(0,0,360,321);g.roundRect(59,101,242,194,24);g.clip('evenodd')
   g.fillStyle=blend(g,0,0,360,270,[[0,key+'56'],[.38,key+'00'],[.84,dark+'22'],[1,dark+'73']])
   g.fillRect(0,0,360,321)
   pool(g,5,174,44,175,rim+'8b')
   pool(g,175,310,168,15,dark+'72')
   g.fillStyle=blend(g,0,28,0,99,[[0,'#fffde900'],[.4,'#fffdea92'],[.52,'#fff2a032'],[1,'#99451141']])
   g.beginPath();g.roundRect(139,13,82,84,6);g.fill()
   g.fillStyle='#99502247'
   for(let y=15;y<94;y+=11)g.fillRect(207,y,2,6)
   g.fillStyle='#ffffd896';g.fillRect(146,15,3,72)
   // Paper thickness is outside the printed mask.
   g.strokeStyle='#71351351';g.lineWidth=3
   g.beginPath();g.roundRect(58,102,244,195,27);g.stroke()
  })
 }
 function prepare(v){
  v.ui20?.cancel()
  const {make,art}=v,k=art?.r.topic||'region'
  const parts={...v.parts}
  for(const key of ['oat','cream','sky','coral','mint','paper','apricot','biscuit','jade','wine','brass','vermilion']){
   if(parts[key])parts[key]=finish(parts[key],make,(g,w,h)=>surface(g,k,'tile',w,h))
  }
  const next={...v,parts,targets:[]}
  if(v.home){
   const review={light(g,[x,y,w]){
    g.save()
    const h=y+w*.85
    leaves(g,v.o.W,h)
    pool(g,x+w*.85,y+w*.18,w*.92,w*.65,'#ffe4a452')
    pool(g,x+w*.47,h,w*.55,w*.05,'#79381170')
    g.restore()
   }}
   next.home={...v.home,draw:(...args)=>v.home.draw(...args,review)}
   next.review=review
  }
  if(art){
   const {e}=art,files={...art.files},im={...art.im}
   const layers=e.parts.map((p,i)=>{
    if(!/^(window|transom|shelves|upperRail|lowerRail|worktop|base|dock\d+)$/.test(p.role))return p
    const [,y,w,h]=p.dst,file='light23_'+i,c=make(Math.round(w*2),Math.round(h*2)),g=c.getContext('2d')
    g.scale(c.width/w,c.height/h)
    g.drawImage(files[p.file],...p.src,0,0,w,h)
    g.globalCompositeOperation='source-atop'
    surface(g,k,p.role,w,h,e.o,y)
    files[file]=c
    return {...p,file,src:[0,0,c.width,c.height]}
   })
   for(const key in im)if(/^(region\d+|[a-z]+_parcel\d+)$/.test(key))im[key]=carton(im[key],make,k)
   const o={...e.o}
   if(o.actor)o.actor={...o.actor}
   next.art={...art,im,files,e:{...e,o,parts:layers}}
   next.game={...v.game,art:next.art,materials:parts}
  }
  return {prev:v,next}
 }
 function paint(g,pair,after,kind,t,low=false,look=.82){
  const v=after?pair.next:pair.prev
  v.low=low
  if(v.home){
   v.time=t
   if(after)v.review.pose=Actor24.lobby(kind,t,low)
  }else if(v.art){
   const a=v.art.e.o.actor
   if(a&&after)a.pose24=Actor24.counter(kind,t,low,look)
  }else{
   const a=v.base.a
   const old=a.live
   a.live={...old,low,actorTime:after?Actor24.resultTime(kind,t,low):t}
   try{return UI17.paint(g,v)}finally{a.live=old}
  }
  return UI17.paint(g,v)
 }
 function request(i){
  const [,id,,,n]=scenes[i],u=Routes17.preset(id)
  if(n){u.level=n;u.chapter=Math.ceil(n/10)}
  return {id,u}
 }
 root.Studio23={scenes,request,prepare,paint,carton}
})(globalThis)
