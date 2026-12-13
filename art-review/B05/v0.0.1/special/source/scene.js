'use strict'
// Art samples only. Times below stage the gestures and the visual responses.
// The review player never reads or changes live level state.
;(function(root){
 const {min,max,sin,PI}=Math,clamp=x=>min(1,max(0,x))
 const ease=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,p)=>a+(b-a)*p
 const family=id=>id==='scan'||id==='auto'?'scan':'large'
 function timing(id){
  const start=id==='scan'?2200:800,land=start+820
  return {tap:800,ready:1400,start,land,duration:land+1150}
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
 function spot(g,o,z,box){
  const target=o.layout.targets[z]
  g.save();g.beginPath();g.rect(0,o.work,o.W,o.shelfEnd-o.work)
  if(target){const [x,y,w,h]=target;g.roundRect(x+1,y+1,w-2,h-2,11)}
  if(box)g.roundRect(box.x-box.w*.5-2,box.y-box.h*.5-4,box.w+4,box.h+8,9)
  g.fillStyle='#2f283f66';g.fill('evenodd');g.restore()
 }
 function note(g,o,text,ok,progress,auto){
  const s=o.s,cx=o.W*.472,y=o.shelfEnd+o.deskH*.48,w=141*s,h=min(o.deskH-12,(auto?43:35)*s)
  const x=cx-w/2,top=y-h/2
  shape(g,x,top+2*s,w,h,11*s,'#95593093')
  shape(g,x,top,w,h,11*s,ok?'#206553':'#23587c','#fff2c8',1.9*s)
  type(g,text,cx,y+(auto?-7.5:0)*s,16*s,'#fffce3',w-10*s)
  if(auto)type(g,auto,cx,y+9.5*s,13*s,'#e0f6ff',w-12*s)
  if(progress>0&&progress<1)shape(g,x+9*s,top+h-5*s,(w-18*s)*progress,2.5*s,1,'#b9f3ff')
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

 function destination(o,id,z){
  const col=o.layout.cells[z]
  if(id==='last')return col[3]
  if(id!=='large')return col[0]
  const [x,y,w,h]=col[0],top=col[1][1]
  return [x,top,w,y+h-top]
 }
 function move(o,box,cell,ms,reduced){
  const [x,y,w,h]=cell,u=ease((ms-55)/725),v=ease((ms-40)/120)
  const width=mix(box.w,o.layout.boxW,v),height=width*.891*(reduced?1:1-.044*sin(PI*clamp(ms/60)))
  return {x:mix(box.x,x+w*.5,u),y:mix(box.y,y+h-height*.5-1,u)-(reduced?0:(v-u)*25*o.s),
   w:width,h:height,angle:reduced?0:-sin(PI*u)*PI/45}
 }
 function render(g,im,o,id,t,reduced=false,live={},playback){
  const {W,H,layout:L}=o,l=o.lanes[0],kind=family(id),plate=im[kind+o.id]
  const {SlotFX,MeterFX,BeltFX,PackFX,TicketFX,MarkFX,ShiftFX,ScanFX,LargeFX}=root
  const {tap,ready,start,land}=timing(id),age=t-land,settled=age>=0
  const z=id==='last'?0:1,scan=id==='scan',auto=id==='auto',big=kind==='large'
  const ms=scan?t-tap:-1,hidden=scan&&t<ready,busy=hidden&&ms>=0
  const guide=settled||busy?null:id==='large'?'large':scan?hidden?'scan':'reveal':null
  // Never infer a destination from the invisible parcel, including in review overlays.
  const zone=hidden?null:z,cell=hidden?null:destination(o,id,z)
  // Non-lesson comparisons hold the opening pose until pickup. During the
  // scripted drag the other parcels move independently of the held one.
  const run=id!=='large'&&!scan&&!live.interactive
  const seconds=(scan?clamp(ms/600)*.6:0)+max(0,run?t-start:age)/1000
  const elapsed=l.seconds*(2/7+(1010-1080*l.positions[1])/940)
  const travel=seconds*W*940/1080/l.seconds
  const box={x:W*l.positions[1]-(run?0:travel),y:l.cy,w:l.boxW,h:l.boxW*.891}
  const held=live.drag||(!live.interactive&&t>=start&&!settled?move(o,box,cell,t-start,reduced):null)
  const packed=settled&&id==='last',slots=id==='large'||id==='last'?2:1
  const press=live.press??(scan&&!live.interactive?ease((ms+70)/70)*(1-ease(ms/110)):0)
  const hero=p=>big?LargeFX.draw(g,im,{...p,zone:z,shrunk:id==='shrink'&&settled,reduced}):
   ScanFX.draw(g,im,{...p,zone:z,ms,auto,reduced})
  const status={zone,cell,box,guide,busy,settled,held,slots,travel,stamp:false,particles:0}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(plate,0,0,W,H)
  const hud=MeterFX.draw(g,im,{...o.hud,seconds:o.hud.seconds-elapsed-seconds,score:packed?146:settled?13:0,
    combo:+settled,packed:+packed,reduced,playback})
  status.pause=hud.pause
  BeltFX.draw(g,im,{o,reduced,travel,stopped:!!guide})
  l.order.forEach((region,i)=>{
   if(i===1&&(held||settled))return
   const x=l.positions[i]*W-travel
   bed(g,im,x,l.foot,box.w)
   if(i!==1)center(g,im['scanZone'+region],x,box.y,box.w,box.h)
   else {
    const down=reduced?0:press
    hero({...box,y:box.y+down*1.2*o.s,h:box.h*(1-.065*down)})
   }
  })
  if(!guide){
   g.drawImage(im['desk'+o.id],0,o.shelfEnd,W,o.deskH)
   ShiftFX.draw(g,im,{...o.actor,t,ms:packed?age:-1,reduced,look:hidden?0:z-1,dragging:!!held})
   const before={last:'剩一格也能放',shrink:'入柜时缩格',auto:'已自动显形',scan:'扫码中'}
   const after={large:'大件占两格',last:'满列发货',shrink:'打包台缩为一格',auto:'已放入西区',scan:'已放入西区'}
   note(g,o,settled?after[id]:live.retry&&!busy?'再试试，拖到'+o.rack.labels[z]:before[id],settled,busy?ms/600:0)
  }
  if(!packed)for(const [x,y,w,h] of L.cells[0].slice(0,3)){
   bed(g,im,x+w/2,y+h-1,L.boxW)
   center(g,im.scanZone0,x+w/2,y+h-1-L.boxW*.4455,L.boxW,L.boxW*.891)
  }
  if(packed){
   const cells=L.cells[0],boxes=[im.scanZone0,im.scanZone0,im.scanZone0,im.bigEast]
   status.particles=PackFX.draw(g,im,{cells,boxes,ms:age,reduced,boxW:L.boxW})
   status.stamp=PackFX.pose(age,reduced,true).stamp
   const [x,y,w]=cells.at(-1)
   TicketFX.draw(g,im,{ms:age,x,y,w,h:65*o.s,points:146,chain:1,multiplier:1,packed:true,reduced})
  }else if(settled){
   const [x,y,w,h]=cell,cx=x+w/2,base=y+h-1,width=L.boxW
   const extend=reduced?1:ease(age/180)
   const fall=reduced?0:age<70?ease(age/70):age<150?1-1.4*ease((age-70)/80):-.4*(1-ease((age-150)/130))
   const height=min(h-1,mix(width*.891,slots===2?min(1.9*width,h-3):width*.891,extend)*(1-.1*fall))
   bed(g,im,cx,base,width)
   hero({x:cx,y:base-height*.5,w:width*(1+.08*fall),h:height})
   landing(g,cx,base,width,height,age,true,reduced)
  }
  if(guide)spot(g,o,zone,held?null:box)
  if(!settled&&cell){
   if(guide)SlotFX.rim(g,cell)
   else if(held&&held.target>=0){
    const hover=held.target===z?cell:L.cells[held.target][held.target===0?3:0]
    SlotFX.rim(g,hover,reduced?1:.55+.45*ease(held.entered/70))
   }else if(!live.interactive&&held&&hit(L.targets[z],held.x,held.y))SlotFX.rim(g,cell)
  }
  if(press>0){
   g.save();g.globalAlpha*=min(1,press*3)
   shape(g,box.x-box.w/2-1,box.y-box.h/2-2,box.w+2,box.h+4,8,null,'#fff4aa',2)
   g.restore()
  }
  if(held){
   const p=held
   g.save();g.globalAlpha*=p.alpha??1
   center(g,im.hover,p.x,p.y+p.h*.45,p.w*1.2,p.h*.3)
   hero(p);g.restore()
   SlotFX.foreground(g,plate,o,p.y,p.h*.56)
   const [,lip,,height]=L.heads[0]
   if(guide&&p.y+p.h*.56>lip&&p.y-p.h*.56<lip+height){
    g.save();g.beginPath()
    for(const [x,y,w,h]of L.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
    g.clip();spot(g,o,z,null);g.restore()
   }
  }
  if(settled&&age<650&&!packed){
   const [x,y,w,h]=cell
   TicketFX.draw(g,im,{ms:age,x:x+w*.723,y:y+4,w:w*.298,h:min(h*.78,46*o.s),points:13,reduced})
  }
  if(guide)MarkFX.draw(g,im,{o,step:guide,t:live.guideTime??(guide==='reveal'?t-ready:t),
    zone,box,cell,dragging:!!held||press>0,reduced,retry:!!live.retry})
  g.restore()
  return status
 }
 const api={family,timing,hit,render}
 root.SpecialFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
