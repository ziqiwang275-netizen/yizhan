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
  const [bx,by,bw,bh]=board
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
  card.draw(g,im,{x,y,w,id:d.id})
  const title=pause?'分拣暂停':stage==='end'?'已结束整理':relax?'解压模式':'每日挑战'
  const cy=plaque[1]+21*s
  g.save()
  g.shadowColor='#69351b5c';g.shadowOffsetY=2*s;g.shadowBlur=4*s
  g.drawImage(im.pace_wood,...plaque)
  for(const side of [-1,1])center(g,im.board_rivet,W/2+side*76*s,cy,11*s)
  g.restore()
  label(g,title,W/2,cy,23*s,126*s)
  for(const b of buttons)drawButton(g,im,b,s,live,low,d)
  const hint=pause?(relax?'切换后重新开始':'重开保留当日题目和种子'):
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
  g.drawImage(plate,0,0,W,H)
  const meter=root.MeterFX.draw(g,im,{...o.hud,score,combo:done?bonus.combo:o.hud.combo,seconds,
   packed:o.hud.packed+Number(pack),waveAge:t-1000,reduced:low,playback:{press:live.press==='pause'?live.push:0}})
  Object.assign(info,meter)
  const panelH=max(48,Math.round(o.hud.h*.61)),cy=o.hud.y+panelH+3+(o.hud.h-panelH-5)/2
  // The left window jamb stays outside both platform capsules. Keep risk text unoccupied.
  const edge=min(46*s,o.hud.y-o.inset-2)
  info.badge=[9*s,o.hud.y-edge-1,edge,edge]
  g.drawImage(im['badge_'+theme],...info.badge)
  if(relax){
   const b=min(31*s,o.hud.h-panelH-1)
   center(g,im['pace_'+id],W*.67+18*s,cy,b)
  }
  const speed=W*940/1080/l.seconds
  root.BeltFX.draw(g,im,{o,travel:t/1000*speed,reduced:low})
  const deviceOpts={ms:age,hover:drag&&t>=1450,reduced:low}
  if(bin)root.ReturnFX.draw(g,im,{...deviceOpts,rect:o.bin,count:done?2:1})
  if(scale)root.WeighFX.draw(g,im,{...deviceOpts,rect:o.scale,locked:false})
  for(let i=0;i<stock.length;i++){
   if(theme!=='region')info.signs.push(face(i))
   const n=stock[i]
   if(i===z&&pack){
    info.particles=root.PackFX.draw(g,im,{ms:since,cells:L.cells[z],boxes:Array.from({length:n+1},(_,j)=>j===n?hero:stored(z,j)),boxW:L.boxW,reduced:low,budget:12})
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
  const delta=relax?.282:.248
  neighbor(.5-delta,1,2);neighbor(.5+delta,d.cols-1,2,l,!!d.mix.urgent&&!o.twin)
  if(!relax){neighbor(.5+2*delta,0,0);neighbor(.5+3*delta,2,3)}
  if(o.twin)for(let i=0;i<7;i++)neighbor(.075+i*.202,(i+1)%4,i%4,o.lanes[0])
  const shelf=place(o,z,stock[z],big)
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
    if(theme!=='region')for(const [i,[,y,,h]]of L.heads.entries())if(q.y+q.h*.57>=y&&q.y-q.h*.57<=y+h)face(i)
   }
  }else if(done){
   if(!pack&&!bin){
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
   root.TicketFX.draw(g,im,{ms:since,x:ticket[0],y:ticket[1],w:ticket[2],h:ticket[3],points:bonus.points,packed:pack,chain:1,multiplier:1,reduced:low})
  }
  if(stage!=='play')overlay(g,im,o,stage,live,low,card)
  g.restore()
  return info
 }
 const api={prepare,render,place,cardLayout}
 root.ModesFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

