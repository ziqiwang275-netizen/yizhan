'use strict'
// Staged gestures. One chosen normal draw per case, with actual prefill, number
// of slots, item progress and opening HUD. This module imports no game code.
;(function(root){
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,p)=>a+(b-a)*p
 const family=id=>['first','full'].includes(id)?'first':['pack','south'].includes(id)?'pack':'dual'
 const timing=id=>({start:800,land:1620,duration:id==='lower'?2280:2600})
 const hit=([x,y,w,h],X,Y)=>X>=x&&X<x+w&&Y>=y&&Y<y+h
 const at=(o,p)=>o.layout.targets.findIndex(a=>hit(a,p.x,p.y))
 const modes={
   first:{zones:[1,1],name:'首关 · 西区',title:'第一件在西区',hint:'按住亮圈里的西区包裹，拖到西区任意一格。东区已经有两件，放对第一件也可能暂时不发货。'},
   full:{zones:[0,1],name:'首关 · 东区',title:'差一件就能发货',hint:'这一局先来的是东区件。把它拖到东区，看看最后一格放满时怎样封箱盖章。'},
   pack:{zones:[0,2],name:'第 2 关 · 满列',title:'第三件，刚好满列',hint:'先拿亮圈中的东区包裹。整列都能接收，发货时看同一张签上的总分。'},
   south:{zones:[2,1],name:'第 2 关 · 未满',title:'同一关，换个来件',hint:'这次先到南区件。按面单拖到南区，观察上架后哪一列保留了原来的两件。'},
   lower:{zones:[3,1,2,3,4],name:'第 51 关 · 下带',title:'先看下带的奶茶',hint:'两条传送带交替进件。先把下带的奶茶拖到饮品列，时停结束后可切到上带继续练习。'},
   upper:{zones:[3,1,2,3,4],name:'接上带练习',title:'接着分拣上带鲜花',hint:'接前一段下带教学结束后 0.66 秒。拖左侧上带的郁金香到鲜花列。这是独立定格练习，放错会断连。'}
 }
 const center=(g,p,x,y,w,h)=>g.drawImage(p,x-w*.5,y-h*.5,w,h)
 function shape(g,x,y,w,h,r,fill,edge,line=1){
  g.beginPath();g.roundRect(x,y,w,h,r)
  if(fill){g.fillStyle=fill;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=line;g.stroke()}
 }
 function type(g,word,x,y,size,color,width){
  g.font='bold '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
  g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
  g.fillText(word,x,y,width)
 }
 function bed(g,im,x,y,w){
  center(g,im.contact,x,y,w*1.09,w*.118)
 }
 function landing(g,cx,base,w,h,ms,fast,reduced){
  if(reduced||!fast||ms<0||ms>=160)return
  const u=ms/160
  g.save();g.globalAlpha*=1-ease((u-.45)/.55)
  g.translate(cx-w*.48,base-h*.56)
  g.beginPath();g.moveTo(-2,10);g.quadraticCurveTo(-7,1,-2,-h*.27)
  g.lineWidth=2;g.strokeStyle='#fff5a0';g.stroke()
  g.translate(-2,-h*.27-3*u);g.scale(1-.38*u,1-.38*u)
  g.beginPath()
  for(let n=0;n<8;n++){
   const a=n*PI/4,r=n%2?2:5
   g.lineTo(Math.cos(a)*r,sin(a)*r)
  }
  g.closePath();g.fillStyle='#fffad6';g.strokeStyle='#c1791d';g.lineWidth=1;g.stroke();g.fill();g.restore()
 }

 const path=(a,b,u,arc=0)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-sin(PI*u)*arc,w:mix(a.w,b.w,u),h:mix(a.h,b.h,u)})
 function move(o,box,goal,ms,low){
  const u=ease((ms-45)/751),v=ease(ms/110),end=ease((ms-612)/188)
  const w=mix(box.w*(1+(low?0:.07*v)),goal.w,end),h=mix(box.h*(1+(low?0:.07*v)),goal.h,end)
  const pos=path(box,goal,u,low?0:18*o.s)
  return {...pos,w,h,angle:low?0:-.067*sin(PI*u)}
 }
 function render(g,im,o,id,t,low=false,live={},playback){
   const {SlotFX,MeterFX,BeltFX,TicketFX,PackFX,ShiftFX,LessonGuide,WeighFX,ReturnFX}=root
   const {W,H,s,layout:L,twin}=o
   const {start,land}=timing(id),ms=t-land,after=ms>=0
   const upper=id==='upper',guide=!upper&&!after
   const index=id==='lower'?1:0,order=modes[id].zones,zone=order[index]
   const row=o.rack.counts[zone],cell=L.cells[zone][row],focus=L.targets[zone]
   const full=row+1===o.rack.rows,packed=after&&full
   const beltTime=o.lanes[0].seconds
   const progress=(1010-1080*.795)/940
   const opening=(progress+(twin?2:1)/7)*beltTime
   const passed=(upper?.66:0)+max(0,ms)/1000
   const travel=passed*W*940/1080/beltTime
   const p0=progress+(twin?1/7:0)
   const pos=i=>{
     const lane=twin?i%2:0,l=o.lanes[lane]
     const progress=p0-i/7+passed/beltTime-(i===index&&live.grace?.2:0)
     return {x:(1010-940*progress)*W/1080,y:l.cy,w:l.boxW,h:l.boxW*.891,progress,lane}
   }
   const box=pos(index)
   // Progress is frozen in hand. Score against the grab point, including the
   // one-time release grace in the optional upper-lane practice.
   const grabProgress=p0-index/7+(upper?.66/beltTime:0)-(live.grace?.2:0)
   const fast=grabProgress>0&&grabProgress<=.38
   const points=after?Math.round(10*(fast?1.25:1))+(packed?100:0):0
   const score=(upper?13:0)+points,combo=(upper&&!live.broken?1:0)+Number(after)
   const [cx,cy,cw,ch]=cell
   const dest={x:cx+cw/2,y:cy+ch-L.boxW*.4455-1,w:L.boxW,h:L.boxW*.891}
   const held=live.drag||(!live.interactive&&t>=start&&!after?move(o,box,dest,t-start,low):null)
   const phase=after?packed?'packed':'placed':held?'drag':'ready'
   const seconds=o.hud.seconds-opening-passed
   const state={box,cell,focus,zone,full,after,held,phase,points,combo,score,packed,guide,seconds,fast,visible:[]}
   const pic=z=>im[(twin?'fresh':'region')+z]
   const plate=im[o.key]
   g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   g.drawImage(plate,0,0,W,H)
   state.pause=MeterFX.draw(g,im,{...o.hud,score,combo,packed:+packed,seconds,reduced:low,playback}).pause
   BeltFX.draw(g,im,{o,reduced:low,travel,stopped:guide})
   if(held){
     g.save();g.globalAlpha=.58;bed(g,im,box.x,o.lanes[box.lane].foot,box.w*1.15);g.restore()
   }
   for(const [i,z] of order.entries()){
     if(upper&&i===1||i===index&&(held||after))continue
     const p=pos(i)
     if(p.progress<0)continue
     // A one-time release grace moves the selected flower back toward its
     // neighbour. Separate the adjacent art in this frozen study.
     if(upper&&live.grace&&i===2)p.x+=max(0,box.x+box.w+2*s-p.x)*(1-ease(ms/240))
     state.visible.push({...p,i,z})
     bed(g,im,p.x,o.lanes[p.lane].foot,p.w)
     center(g,pic(z),p.x,p.y,p.w,p.h)
   }
   if(twin){
     WeighFX.draw(g,im,{rect:o.scale,ms:-1,locked:false,reduced:low})
     ReturnFX.draw(g,im,{rect:o.bin,ms:-1,count:0,reduced:low})
   }else{
     ShiftFX.draw(g,im,{...o.actor,t:guide?0:t,ms:packed?ms:-1,reduced:low,look:zone===0?-.2:.8,dragging:!!held})
   }
   const placedBox=(z,r,age=-1)=>{
     const [x,y,w,h]=L.cells[z][r],cx=x+w/2,base=y+h-1
     const fall=low||age<0?0:age<70?ease(age/70):age<150?1-1.4*ease((age-70)/80):-.4*(1-ease((age-150)/130))
     const width=L.boxW*(1+.08*fall),height=min(h,L.boxW*.891*(1-.1*fall))
     bed(g,im,cx,base,width)
     center(g,pic(z),cx,base-height*.5,width,height)
     if(age>=0)landing(g,cx,base,width,height,age,fast,low)
   }
   if(!packed)for(let r=0;r<o.rack.counts[0];r++)placedBox(0,r)
   if(upper)placedBox(1,0)
   if(after){
     if(packed)PackFX.draw(g,im,{cells:L.cells[zone],boxes:Array(row+1).fill(pic(zone)),ms,reduced:low,boxW:L.boxW})
     else{
       placedBox(zone,row,ms)
       if(ms<420){
         const d=min(22*s,ch*.42),x=cx+cw-d*.5-2,y=cy+d*.5+2
         g.save();g.globalAlpha*=1-ease((ms-300)/120)
         shape(g,x-d*.5,y-d*.5,d,d,d*.5,'#fffbe2','#278369',1)
         center(g,im.markCheck,x,y,d*.92,d*.92)
         g.restore()
       }
     }
     const [x,y,w,h]=packed?cell:L.cells[zone][row+1]
     TicketFX.draw(g,im,{ms,x,y,w,h:packed?max(h,54*s):h,points,packed,reduced:low})
   }
   if(guide){
     LessonGuide.draw(g,im,{o,box,zone,cell,t:live.guideTime??t,held,low,retry:live.retry,packed:full})
     SlotFX.rim(g,cell)
   }else if(!after&&held){
     const z=held.target??at(o,held)
     if(z>=0)SlotFX.rim(g,L.cells[z][z===0?4:z===1?1:0],low?1:.6+.4*ease((held.entered??80)/80))
   }
   if(upper&&!after&&live.fault&&live.fault.age<1120){
     const {z,age}=live.fault
     const [x,y,w,h]=L.cells[z].at(-1),width=min(70*s,w)
     const centerX=x+w/2,mid=y+h/2,hh=min(40*s,h-1)
     g.save();g.globalAlpha*=1-ease((age-948)/172)
     shape(g,centerX-width*.5,mid-hh*.5,width,hh,8,'#9e3324','#fff1bd',1.3)
     const d=hh*.46,top=mid-hh*.23
     shape(g,centerX-d*.5,top-d*.5,d,d,d*.5,'#fff7df')
     center(g,im.rtnError,centerX,top,d*.92,d*.92)
     type(g,'请放鲜花',centerX,mid+hh*.222,14*s,'#fff',width-4)
     g.restore()
   }
   if(held){
     g.save();g.globalAlpha*=held.alpha??1
     center(g,im.hover,held.x,held.y+held.h*.46,held.w*1.17,held.h*.31)
     g.translate(held.x,held.y);g.rotate(held.angle||0)
     center(g,pic(zone),0,0,held.w,held.h);g.restore()
     SlotFX.foreground(g,plate,o,held.y,held.h*.59)
     const [,lip,,height]=L.heads[0]
     if(guide&&held.y+held.h*.59>lip&&held.y-held.h*.59<lip+height){
       g.save();g.fillStyle='#30273f66'
       for(const [i,r] of L.heads.entries())if(i!==zone)shape(g,...r,7*s,'#30273f66')
       g.restore()
     }
   }
   g.restore()
   return state
 }
 const api={render,modes,at,timing,family}
 if(typeof module==='object'&&module.exports)module.exports=api
 root.LessonFX=api
})(globalThis)
