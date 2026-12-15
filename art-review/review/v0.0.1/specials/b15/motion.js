'use strict'
;((root)=>{
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t
 const ease=ShopFocus.ease
 const scenes=[
  [56,'高峰三连包',3520,1540,[0,850,1210,1410,1510,1660,2170,3180],'看上带急件。前三列连续发货，鲜花列同时加固。警报优先，合签给急件让路。'],
  [99,'终章 · 三波与团购',14000,12880,[0,600,3520,3600,3980,11900,12600,12900],'从局内 116.4 秒连续回放。停带后复驶，第三波加速，129 秒团购时重抓右侧包裹。'],
  [1,'首件 · 取消与重抓',3200,950,[0,780,850,1130,1560,1660,2160],'同一件西区箱取消两次，第一次回退，第二次保留原进度。'],
  [2,'错列 · 途中接回',2700,930,[0,840,900,980,1540,1840],'错投西区后 60 毫秒重抓，改投东区。松手前不提示正误。'],
  [4,'冲分 · 加固与回弹',7000,5720,[660,1550,2150,3300,5640,5940],'先亮冲分牌。易碎件满列后自动加固，第二件从右侧经过，检查锁列及落章。'],
  [33,'急件 · 跨越列牌',2800,1060,[0,640,960,1340,1640],'秒牌随急件移动，经过挂牌时向内收，落位后撤去。'],
  [42,'退货 · 异常箱',2600,1140,[0,720,1140,1380,1560],'把紫色退货袋送到右下角，另一件急件继续读秒。'],
  [47,'三枚秒牌',2800,1120,[0,620,1120,1450,1820],'三件各带一枚秒牌，中间一件送至最右列。'],
  [51,'双带 · 远列复投',3000,1280,[0,740,810,1150,1740,2040],'从下带拿起，取消后沿原位置重抓，再投到最左列。'],
  [73,'团购 · 锁列跳过',3450,1120,[0,600,920,1440,2780,3210],'74.25 秒团购遇锁跳过。急件掠过锁扣，加固完成后不补发。'],
  [80,'夜市 · 临界复驶',6000,3840,[0,600,1800,3600,3940,4620],'77 秒抛锚，临界提示优先。停带时读秒冻结，80 秒复驶。']
 ].map(([id,title,end,poster,marks,hint])=>({id,title,end,poster,marks,hint}))
 const face=(r,z,k=0)=>r.subItemMode?4*z+k%4:z
 const key=(r,f)=>r.topic==='region'?'region'+f:r.topic+'_parcel'+f
 const mid=([x,y,w,h])=>[x+w/2,y+h/2]
 const hit=([x,y,w,h],a,b)=>a>=x&&a<x+w&&b>=y&&b<y+h
 function prepare(id,i){
  const m=OpeningData,r=m.cases['L'+id],e=m.frames[r.cards[i]],o=e.o
  const stock=r.labels.map((_,z)=>Array.from({length:r.subItemMode?4:1},(_,k)=>face(r,z,k)))
  const request={...r,stock,intro:r.intro||{},belt:[{kind:'urgent'},{kind:'fragile'}],event:{lock:true}}
  const paths=Opening.paths(m,request,e)
  if(id===42)paths.push(m.library.rtnCheck)
  return {m,r,e,o,id,s:B15Samples[id],scene:scenes.find(c=>c.id===id),request,paths}
 }
 function bind(cfg,files,make){
  const v=Opening.bind(cfg.m,cfg.request,cfg.e,files,make)
  if(cfg.id===42)v.im.rtnCheck=files[cfg.m.library.rtnCheck]
  return {...v,...cfg,props:PropArt.make(v)}
 }
 function target(o,x,y){
  if(o.bin&&hit(o.bin,x,y))return -2
  return o.layout.targets.findIndex(r=>hit(r,x,y))
 }
 function belt(o,b){
  const l=o.lanes[b.lane],w=o.twin?l.boxW:Math.min(l.boxW,o.W*.116)
  return {x:o.W*mix(...OpeningData.beltX,b.p),y:l.foot-w*.4455,w,h:w*.891,angle:0}
 }
 function lift(o,b,hand,now,low){
  const u=low?1:ease((now-hand.born)/125),l=o.lanes[b.lane]
  const w=Math.min(l.boxW,o.W*.116)*(low?1:1+.07*u),h=w*.891
  const [ ,y,,a]=o.layout.heads[0]
  const x=clamp(hand.x,w/2+3,o.W-w/2-3)
  let cy=clamp(hand.y-(h/2+24)*u,o.work+h/2+2,o.shelfEnd-h/2)
  if(cy+h/2>=y-2&&cy-h/2<=y+a+2)cy=hand.y<y+a+h+24?y-h/2-3:y+a+h/2+3
  const angle=low?0:clamp((hand.dx||0)/34,-1,1)*.064*(1-ease((now-hand.moved)/80))
  const pos=ShopReturn.carry({x,y:cy,w,h,angle},hand,now,low)
  return clearSigns(o,pos)
 }
 function clearSigns(o,pos){
  const [,top,,height]=o.layout.heads[0],half=pos.h/2
  if(pos.y+half>top-3&&pos.y-half<top+height+3)
   pos.y=pos.y<top+height/2?top-half-3:top+height+half+3
  return pos
 }
 function tuck(o,b,back,now,low){
  return clearSigns(o,ShopReturn.paint(back,belt(o,b),now,low)||belt(o,b))
 }
 function frame(v,t,low){
  const {id:n,r,s,o}=v,{cells}=o.layout
  const f={t,travel:t/1000/r.travel,seconds:r.seconds-t/1000,score:0,combo:0,overflow:0,packed:0,chain:0,flowLeft:0,
   stock:r.stock.map(a=>a.slice()),boxes:[],packs:[],lock:null,hand:null,back:null,land:null,stopped:false,low}
  const box=(lane,z,p,kind='normal',left,total=s.urgent,k=0)=>{
   const b={lane,z,p,kind,left,total,face:face(r,Math.max(0,z),k),id:f.boxes.length}
   b.pos=belt(o,b);f.boxes.push(b);return b
  }
  function destination(z,row=1){
   return z===-2?mid(o.bin):z===-1?[o.W*.48,o.sy-18]:mid(cells[z][Math.min(row,cells[z].length-1)])
  }
  function move(b,start,end,z,from=b.pos,row=1){
   const q=ease((t-start)/(end-start)),[x,y]=destination(z,row)
   const origin=from.origin||from
   const h={born:start,x:mix(origin.x,x,q),y:mix(origin.y,y,q),x0:origin.x,y0:origin.y,dx:(x-origin.x)*.2*Math.sin(Math.PI*q),moved:t,caught:from}
   b.pos=lift(o,b,h,t,low);f.hand={b,...h,zone:target(o,h.x,h.y)}
  }
  function release(b,start,z,duration,from){
   b.pos=tuck(o,b,{pos:from,born:start,duration:low?125:duration},t,low)
   if(t-start<(low?125:duration))f.back={b,z,start}
  }
  function drag(b,acts){
   let from=b.pos
   for(const [start,end,z,kind]of acts){
    if(t<start)break
    if(t<end){move(b,start,end,z,from);return}
    const [x,y]=destination(z),p=lift(o,b,{born:start,moved:end,x,y},end,low)
    if(kind==='cancel'&&!b.grace){b.p=Math.max(0,b.p-s.grace);b.grace=true}
    if(kind==='wrong'||kind==='cancel'){
     const duration=kind==='cancel'?130:190
     const next=acts.find(a=>a[0]>start)
     if(!next||t<next[0]){release(b,end,z,duration,p);return}
     const prior=lift(o,b,{born:start,moved:end,x,y},end,false)
     from=tuck(o,b,{born:end,duration,pos:prior},next[0],false)
     // Re-grab at the visible parcel, then follow the same path after pickup.
     if(low)from={...tuck(o,b,{born:end,duration:125,pos:p},next[0],true),origin:from}
    }else{
     f.boxes=f.boxes.filter(x=>x!==b);f.combo=1;f.score=s.gain
     f.land={z,at:end,face:b.face}
     if(z<0)return
     f.stock[z].push(b.face)
     if(n===4&&t<end+s.wrap){f.lock={z,until:end+s.wrap,duration:s.wrap};return}
     if(s.packGain){
      const at=end+(n===4?s.wrap:0)
      f.score+=s.packGain;f.packed=f.chain=1
      f.packs.push({z,at,points:f.score,stock:f.stock[z]});f.stock[z]=[]
     }
     return
    }
   }
  }
  if(n===56){
   const {frames,events,motions}=s.track,a=frames.findLast(a=>a.t<=t),dt=(t-a.t)/1000
   Object.assign(f,{score:a.score,combo:a.combo,overflow:a.overflow,packed:a.packed,chain:a.chain,flowLeft:Math.max(0,a.flowLeft-dt),seconds:a.seconds-dt,travel:a.travel+dt/a.beltTime})
   f.stock=a.counts.map((k,z)=>Array.from({length:k},(_,j)=>face(r,z,j)))
   f.stock[3]=s.flowers.slice()
   if(t<s.wrap)f.lock={z:3,until:s.wrap,duration:s.wrap}
   for(const x of a.boxes){
    const b=box(x.l,x.col,x.p+(x.drag?0:dt/a.beltTime),x.urgent?'urgent':x.col<0?'vip':'normal',x.urgent?x.urgent-dt:null,x.urgentTotal)
    b.id=x.id
    const m=motions.find(y=>y.id===x.id&&y.start<=t&&t<y.end)
    if(m)move(b,m.start,m.end,m.zone,b.pos,m.row)
   }
   for(const e of events.filter(e=>e.t<=t)){
    if(e.pack)f.packs.push({z:e.zone,at:e.t,stock:Array.from({length:e.pack.count},(_,k)=>face(r,e.zone,k)),points:e.points})
    if(e.kind==='land')f.land={z:e.zone,at:e.t,face:face(r,e.zone)}
   }
   f.crew=5-f.packs.filter(p=>p.z>0).length
  }else if(n===99||n===80){
   const start=n===99?116.4:76.4
   f.seconds=r.seconds-start-t/1000
   f.travel=s.speeds.reduce((sum,[ms,speed],i)=>sum+speed*Math.max(0,Math.min(t,s.speeds[i+1]?.[0]??t)-ms)/1000,0)
   f.stopped=t>=600&&t<3600
   f.boost=n===99&&t>=3600
   if(n===80)f.overflow=r.limit-1
   const walking=t-Math.min(3000,Math.max(0,t-600))
   for(let j=0;j<6;j++){
    // The last upper-lane pet parcel reaches the hand at 11.20 s.
    // Let earlier neighbours leave at the belt edge, never cut the lane mid-frame.
    const upper=n===99&&j%2===0,offset=upper?.54-(.6*s.speeds[0][1]+7.6*s.speeds[2][1])+2:.04
    const pos=offset+j/3+(j%2)*.13+f.travel,p=pos%1
    if(upper&&(j===0?t>=11200:pos>=(j===2?3:4)))continue
    if(n===80&&j%2===1)continue
    box(j%2,upper&&j===0?5:j,p)
   }
   if(n===99){
    const ev=r.events.find(e=>e.gain),at=Math.round((ev.sec-start)*1000)
    f.stock[0]=ev.stock[0].slice()
    if(t>=at){f.packed=f.chain=1;f.score=ev.gain;f.packs.push({at,z:ev.z,stock:f.stock[0],points:ev.gain});f.stock[0]=[]}
    if(t>=11200)drag(box(0,5,.54),[[11200,11900,3,'wrong'],[11960,12850,-1,'cancel']])
   }else{
    const b=box(1,5,.42,'urgent',s.urgent-walking/1000)
    drag(b,[[850,1820,-1,'cancel'],[1890,4100,3,'wrong']])
   }
  }else if(n===73){
   const ev=r.events.find(e=>e.kind==='group'&&e.lock)
   f.stock=ev.stock.map(a=>a.slice());f.seconds=r.seconds-ev.sec-(t-600)/1000
   if(t<600+ev.delay)f.lock={z:ev.z,until:600+ev.delay,duration:ev.delay}
   const b=box(0,5,.47,'urgent',s.urgent-t/1000)
   if(b.left<=0)f.boxes=[];else drag(b,[[220,920,3,'wrong'],[1000,1800,-1,'cancel']])
   box(1,0,.72)
  }else if(n===4){
   f.intro=t<1550
   if(t>=1550)drag(box(0,0,.52,'fragile'),[[1600,2150,0]])
   if(t>3500)drag(box(0,2,.51),[[4900,5640,-1,'cancel'],[5710,6200,1,'wrong']])
  }else{
   const z=n===1?1:n===47?4:n===42?-2:0
   const kind=n===42?'return':[33,47].includes(n)?'urgent':'normal'
   const b=box(n===51?1:0,z,n===51?.29:.52,kind,s.urgent-t/1000)
   if(n===47){box(0,0,.83,'urgent',s.urgent-.82-t/1000);box(0,1,.16,'urgent',s.urgent-.1-t/1000)}
   if(n===42)box(0,2,.18,'urgent',s.urgent-t/1000)
   if(n===51)box(0,3,.65)
   drag(b,n===1?[[200,780,-1,'cancel'],[850,1560,-1,'cancel'],[1660,2160,1]]:
    n===2?[[240,840,1,'wrong'],[900,1540,0]]:
    n===51?[[180,740,-1,'cancel'],[810,1740,0]]:
    [[250,n===42?1380:n===47?1450:1340,z]])
  }
  return f
 }
 root.SortMotion={scenes,prepare,bind,frame,clamp,mix,mid,hit,key,target,belt,lift,tuck}
})(globalThis)
