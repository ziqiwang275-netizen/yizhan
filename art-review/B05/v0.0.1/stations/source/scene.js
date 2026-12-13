'use strict'
// Single-gesture review clips. These poses never consume gameplay events or saves.
;(function(root){
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,p)=>a+(b-a)*p
 const family=id=>['rush','delay'].includes(id)?'rush':['returns','reject'].includes(id)?'returns':'weigh'
 const tutorial=id=>['weigh','rush','returns'].includes(id)
 const rejected=id=>['busy','need','reject'].includes(id)
 function timing(id){
  const start=800,land=id==='delay'?3700:1620
  const release=land+800+(id==='lock'?900:0)
  const duration=(['weigh','lock'].includes(id)?release+280:land)+1180
  return {start,land,release,duration}
 }
 const hit=([x,y,w,h],X,Y)=>X>=x&&X<x+w&&Y>=y&&Y<y+h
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


 const at=(o,p)=>fxHit(o.scale,p)?'scale':o.bin&&fxHit(o.bin,p)?'bin':o.layout.targets.findIndex(a=>fxHit(a,p))
 const fxHit=(rect,p)=>hit(rect,p.x,p.y)
 function dock(o,id,route){
  if(route==='scale')return root.WeighFX.anchor(o.scale)
  if(route==='bin')return root.ReturnFX.anchor(o.bin)
  const row=route===0?o.rack.rows-1:0
  const [x,y,w,h]=o.layout.cells[route][row],width=o.layout.boxW
  return {x:x+w/2,y:y+h-width*.4455-1,w:width,h:width*.891}
 }
 const path=(a,b,u,arc=0)=>({x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-sin(PI*u)*arc,w:mix(a.w,b.w,u),h:mix(a.h,b.h,u)})
 function move(o,box,goal,ms,low){
  const u=ease((ms-45)/751),v=ease(ms/110),end=ease((ms-612)/188)
  const w=mix(box.w*(1+(low?0:.07*v)),goal.w,end),h=mix(box.h*(1+(low?0:.07*v)),goal.h,end)
  const pos=path(box,goal,u,low?0:18*o.s)
  return {...pos,w,h,angle:low?0:-.067*sin(PI*u)}
 }
 function notice(g,o,word,color='#245d72'){
  const [x,y,w,h]=o.scale,s=o.s,cx=o.W*.739,cy=y+h*.48
  const width=146*s,height=34*s
  shape(g,cx-width*.5,cy-height*.5+2,width,height,11*s,'#9c522b99')
  shape(g,cx-width*.5,cy-height*.5,width,height,11*s,color,'#fff4d0',1.7*s)
  type(g,word,cx,cy,15.5*s,'#fffced',width-10*s)
 }
 function lock(g,im,o,zone,unseal){
  const [x,y,w,h]=o.layout.cells[zone].at(-1)
  const d=min(28*o.s,h-4)
  if(unseal>=0)return
  const cells=o.layout.cells[zone],hd=cells[0][1]+cells[0][3]-y
  shape(g,x-1,y-1,w+2,hd+2,6,null,'#235575',3.2)
  shape(g,x-1,y-1,w+2,hd+2,6,null,'#bceeff',1.65)
  shape(g,x+w/2-d/2,y+3,d,d,d/2,'#bef0ff','#377594',1.3)
  center(g,im.weighLock,x+w/2,y+3+d/2,d*.9,d*.9)
 }
 function render(g,im,o,id,t,low=false,live={},playback){
  const {SlotFX,MeterFX,BeltFX,TicketFX,StationGuide,WeighFX,ReturnFX,UrgentFX}=root
  const {W,H,layout:L,s}=o,l=o.lanes[0],kind=family(id),plate=im[kind+o.id]
  const {start,land,release}=timing(id),onTime=live.delivered!=null,age=t-(live.delivered??land),after=age>=0
  const running=id==='delay',failed=rejected(id),guide=tutorial(id)&&!after
  const returned=id==='returns',heavy=kind==='weigh',rush=kind==='rush'
  const weighing=id==='weigh'||id==='lock',waiting=id==='lock'&&age>=800&&t<release
  const drop=live.destination??(id==='need'?1:heavy?'scale':rush?1:'bin')
  const target=dock(o,id,drop),dst=dock(o,id,1)
  const reached=weighing?t-release:age,placed=weighing&&reached>=0||id==='rush'&&after||returned&&after||onTime
  const stopped=running&&t>=1150&&t<2050
  const passed=running?max(t-start,0)-min(900,max(t-1150,0)):max(0,age)
  const total=4.552,left=running?max(0,2-passed/1000):3.503
  const expired=running&&after&&!onTime
  const pic=k=>im[(kind==='returns'?'fresh':'promo')+k]
  const elapsed=l.seconds*(2/7+(1010-1080*l.positions[1])/940)
  const scoreBase=running?130:failed?30:0,oldChain=running||failed?3:0
  const points=onTime?15:expired?-50:placed?rush?19:10:0
  const score=scoreBase+points,broken=expired||id==='reject'&&after&&drop==='bin'
  const combo=broken?0:oldChain+Number(placed)
  const travel=passed/1000*W*940/1080/l.seconds
  const spacing=W*940/1080/7,cx=running?W*(1010-940*(total-2)/l.seconds)/1080:l.positions[1]*W
  const box={x:cx-(failed||live.interactive&&running?travel:0),y:l.cy,w:l.boxW,h:l.boxW*.891}
  const focus=heavy?o.scale:rush?L.targets[1]:o.bin
  const showLock=id==='lock'||id==='busy',lockCol=id==='busy'?2:1
  const result={box,score,combo,points,overflow:+expired,guide,stopped,left,total,waiting,placed,after,focus,
   expired,travel,drop,held:null,clock:null,zone:heavy?weighing&&age>=800?1:null:rush?1:null,
   phase:after?expired?'expired':failed?'refused':waiting?'locked':weighing?age<800?'weighing':reached<280?'flying':'placed':returned?'received':'placed':'ready'}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(plate,0,0,W,H)
  const hud=MeterFX.draw(g,im,{...o.hud,seconds:o.hud.seconds-elapsed-(running?max(0,t-start)/1000:passed/1000),
   score,packed:0,combo,overflow:+expired,leakAge:expired?age:-1,reduced:low,playback})
  result.pause=hud.pause
  BeltFX.draw(g,im,{o,reduced:low,travel,stopped:guide||stopped,leakAge:expired?age:-1})
  const motion=move(o,box,target,min(820,t-start),low)
  let held=live.drag
  if(!live.interactive&&!after&&t>=start){
   held=running?move(o,box,{...dst,x:W*.48,y:o.sy+(o.shelfEnd-o.sy)*.56,w:box.w,h:box.h},(t-start)*.57,low):motion
  }
  if(after&&failed&&age<(low?125:190))held=low?{...box,alpha:age/125}:path(target,box,ease(age/190),15*s)
  if(expired)held=null
  if(held&&!after)result.phase='drag'
  result.held=held||null
  const hovered=held&&!after?(held.target??at(o,held)):-1
  const hero=p=>{
   if(heavy)WeighFX.parcel(g,im,{...p,reduced:low})
   else if(returned)ReturnFX.parcel(g,im,{...p,reduced:low})
   else if(rush)result.clock=UrgentFX.draw(g,im,{o,...p,pic:pic(1),left,total,expired:expired?age:-1,stopped,reduced:low,dragging:!!held})
   else {g.save();g.translate(p.x,p.y);g.rotate(p.angle||0);center(g,pic(1),0,0,p.w,p.h);g.restore()}
  }
  for(const i of [0,2]){
   const x=cx+(i-1)*spacing-travel
   bed(g,im,x,l.foot,box.w);center(g,pic(l.order[i]),x,l.cy,box.w,box.h)
  }
  if(!held&&(!after||failed)){
   bed(g,im,box.x,l.foot,box.w);hero(box)
  }
  const placedBox=(zone,row,ms=-1)=>{
   const [x,y,w,h]=L.cells[zone][row],cx=x+w*.5,base=y+h-1
   const fall=low||ms<0?0:ms<70?ease(ms/70):ms<150?1-1.4*ease((ms-70)/80):-.4*(1-ease((ms-150)/130))
   const width=L.boxW*(1+.08*fall),height=min(h,L.boxW*.891*(1-.1*fall))
   bed(g,im,cx,base,width)
   center(g,pic(zone),cx,base-height*.5,width,height)
   landing(g,cx,base,width,height,ms,id==='rush'&&zone===1,low)
  }
  for(let i=0;i<o.rack.rows-1;i++)placedBox(0,i)
  // A second item is already occupying the pan in the busy comparison.
  if(showLock){
   const [x,y,w,h]=L.cells[lockCol][0]
   const d=L.boxW
   bed(g,im,x+w/2,y+h-1,d)
   center(g,pic(lockCol),x+w/2,y+h-1-d*.445,d,d*.89)
   shape(g,x+w/2-d/2,y+h-d*.89-1,d,d*.89,6,null,'#86d4fa',2)
   lock(g,im,o,lockCol,id==='busy'?-1:reached)
  }
  const error=after&&failed
  const panMs=id==='busy'?800:!weighing||!after?-1:min(age,800)+max(0,reached)
  const scaleError=error&&drop==='scale'?(id==='busy'?'磅秤使用中':'只称超重件'):''
  WeighFX.draw(g,im,{rect:o.scale,ms:panMs,locked:waiting||id==='busy',
    label:o.rack.labels[lockCol],pic:panMs>=800?pic(lockCol):null,reduced:low,hover:!guide&&hovered==='scale',error:scaleError})
  if(o.bin)ReturnFX.draw(g,im,{rect:o.bin,ms:age,count:+(returned&&after),reduced:low,
   hover:!guide&&hovered==='bin',error:error&&drop==='bin'?'wrong':''})
  if(!o.bin){
   if(id==='delay')notice(g,o,onTime?'急件已送达':expired?'超时  −50  ·  溢出 1':stopped?'停带中，读秒冻结':t<start?'拖起后继续读秒':'急件计时中',expired?'#a52924':'#245970')
   else if(error&&id==='need')notice(g,o,'先放左下磅秤','#a52924')
   else if(id==='busy'&&!after)notice(g,o,'秤上已有包裹')
   else if(weighing&&after&&!waiting&&age<800)notice(g,o,'称重  '+(Math.ceil((800-age)/100)/10).toFixed(1)+' 秒')
   else if(placed)notice(g,o,rush?'急件已送达':'已称重，转入食品','#206553')
   else {
    const d=min(o.deskH-5,66*s)
    center(g,im.buddy,W*.764,o.tray-5*s-d*.5,d*im.buddy.width/im.buddy.height,d)
   }
  }
  if(guide)StationGuide.draw(g,im,{o,kind,box,focus,t:live.guideTime??t,held,low,retry:live.retry,badge:result.clock?.badge})
  if(guide&&rush)SlotFX.rim(g,L.cells[1][0])
  if(guide&&!rush)SlotFX.rim(g,focus)
  if(!guide&&typeof hovered==='number'&&hovered>=0)SlotFX.rim(g,L.cells[hovered][hovered===0?o.rack.rows-1:0],low?1:.6+.4*ease((held.entered??80)/80))
  if(held){
   g.save();g.globalAlpha*=held.alpha??1
   center(g,im.hover,held.x,held.y+held.h*.46,held.w*1.17,held.h*.31)
   hero(held);g.restore()
   SlotFX.foreground(g,plate,o,held.y,held.h*.59)
   const [,lip,,height]=L.heads[0]
   if(guide&&held.y+held.h*.59>lip&&held.y-held.h*.59<lip+height){
    g.save();g.beginPath()
    for(const [x,y,w,h]of L.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
    g.clip();g.fillStyle='#30273f66'
    for(const [i,r]of L.heads.entries())if(!rush||i!==1)g.fillRect(...r)
    g.restore()
   }
  }
  if(expired)hero(live.origin||{...box,x:W*.48,y:o.sy+(o.shelfEnd-o.sy)*.56})
  if(placed&&!returned){
   const row=id==='lock'?1:0,[x,y,w,h]=L.cells[1][row],arrival=weighing&&!low?280:0
   if(reached<arrival){
    const u=ease(reached/arrival)
    const p=path(WeighFX.anchor(o.scale),{...dst,y:y+h-dst.h*.5-1},u,21*s)
    g.save();g.translate(p.x,p.y);g.rotate(.07*sin(PI*u));center(g,pic(1),0,0,p.w,p.h);g.restore()
   }else placedBox(1,row,reached-arrival)
   const next=L.cells[1][row+1]
   TicketFX.draw(g,im,{ms:reached,x:next[0],y:next[1],w:next[2],h:next[3],points,reduced:low})
  }
  if(returned&&after&&age<690){
   // Keep the credit physically attached to the receiving bin, away from the shelf.
   const [x,y,w]=o.bin,u=low?1:ease(age/130)
   g.save();g.globalAlpha*=1-ease((age-480)/210)
   const cx=x+w*.63,cy=y-(low?9:6+5*u)*s
   shape(g,cx-24*s,cy-11*s,48*s,22*s,9*s,'#18614f','#fff7cd',1.8*s)
   g.beginPath();g.moveTo(cx-5*s,cy+9*s);g.lineTo(cx,cy+15*s);g.lineTo(cx+5*s,cy+9*s)
   g.fillStyle='#18614f';g.fill()
   type(g,'+10',cx,cy,16*s,'#fffde4',42*s);g.restore()
  }
  g.restore()
  return result
 }
 const api={render,family,timing,hit,at,tutorial,rejected,dock}
 root.StationFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
