'use strict'
;((root)=>{
 const {clamp,mid,key,belt}=SortMotion
 const {label,box,plaque}=StageArt
 const bounds=({x,y,w,h})=>[x-w/2,y-h/2,w,h]
 const overlaps=([x,y,w,h],[a,b,c,d])=>x<a+c+2&&x+w>a-2&&y<b+d+2&&y+h>b-2
 function rim(g,rect,color,outline,dash=false){
  g.save();g.beginPath();g.roundRect(...rect,6)
  g.strokeStyle=outline;g.lineWidth=4;g.stroke()
  g.strokeStyle=color;g.lineWidth=2.2;if(dash)g.setLineDash([6,4]);g.stroke();g.restore()
 }
 function measure(v,f){
  const {o}=v,stats={leads:0,particles:0,ticket:null,avoid:[],clocks:[],faces:[]}
  if(f.hand)stats.avoid.push([f.hand.x-22,f.hand.y-22,44,44],bounds(f.hand.b.pos))
  if(f.back)stats.avoid.push(bounds(f.back.b.pos))
  for(const b of f.boxes){
   const rect=bounds(b.pos)
   stats.faces.push(rect)
   if(b.kind!=='urgent')continue
   const {x,y,w,h}=b.pos,sw=33,sh=21
   const options=[[x-sw/2,y-h/2-sh-3],[x+w/2+3,y-h/2],[x-w/2-sw-3,y-h/2],[x+w/2+3,y+h/2-sh],[x-w/2-sw-3,y+h/2-sh],[x-sw/2,y+h/2+3]]
   const blocked=[...o.layout.heads,...stats.clocks,...f.boxes.filter(a=>a!==b).map(a=>bounds(a.pos))]
   if(f.hand)blocked.push(stats.avoid[0])
   if(f.lock)blocked.push(o.layout.cells[f.lock.z].at(-1))
   const candidates=options.map(([l,t])=>[clamp(l,1,o.W-sw-1),clamp(t,o.work+1,o.shelfEnd-sh-1),sw,sh])
   const safe=a=>!overlaps(a,rect)&&!blocked.some(r=>overlaps(a,r))
   let chosen=candidates.find(safe)
   if(!chosen){
    search:for(const dx of [w/2+6,-w/2-sw-6,w/2+23,-w/2-sw-23,-sw/2,4,-36,10,-41,46,-79]){
     for(const dy of [-10,-35,14,32,48,-60,65]){
      const a=[clamp(x+dx,1,o.W-sw-1),clamp(y+dy,o.work+1,o.shelfEnd-sh-1),sw,sh]
      if(safe(a)){chosen=a;break search}
     }
    }
   }
   if(!chosen||Math.hypot(chosen[0]+16-x,chosen[1]+10-y)>63){
    // Short screens can fit a compact 14px dial beside a passing glove.
    for(const dy of [-h/2,0,h/2-18,-h/2-21,h/2+3]){
     for(const dx of [w/2+3,-w/2-30,-13.5,w/2+10,-w/2-37]){
      const a=[clamp(x+dx,1,o.W-28),clamp(y+dy,o.work+1,o.shelfEnd-19),27,18]
      if(safe(a)&&(!chosen||Math.hypot(a[0]+13.5-x,a[1]+9-y)<Math.hypot(chosen[0]+16-x,chosen[1]+10-y)))chosen=a
     }
    }
   }
   if(!chosen||Math.hypot(chosen[0]+chosen[2]/2-x,chosen[1]+chosen[3]/2-y)>64){
    for(const dx of [-w/2-24,w/2+3,-10.5])for(const dy of [-h/2,-9,h/2-18,-h/2-21,h/2+3]){
     const a=[clamp(x+dx,1,o.W-22),clamp(y+dy,o.work+1,o.shelfEnd-19),21,18]
     if(safe(a))chosen=a
    }
   }
   if(!chosen||Math.hypot(chosen[0]+chosen[2]/2-x,chosen[1]+chosen[3]/2-y)>64){
    // Dense twin belts: search the nearest clear corner of the surrounding parcels.
    const edges=blocked.concat([rect])
    const xs=edges.flatMap(([l,,w])=>[l-23,l+w+2]).concat([1,o.W-22])
    const ys=edges.flatMap(([,u,,h])=>[u-20,u+h+2]).concat([o.work+1,y-9])
    let best=chosen?Math.hypot(chosen[0]+chosen[2]/2-x,chosen[1]+chosen[3]/2-y):Infinity
    for(const l of xs)for(const u of ys){
     const a=[l,u,21,18],d=Math.hypot(l+10.5-x,u+9-y)
     if(d<best&&l>=1&&l+21<o.W&&u>o.work&&u+18<o.shelfEnd&&safe(a)){chosen=a;best=d}
    }
   }
   chosen??=candidates[0]
   b.clock=chosen;stats.clocks.push(chosen);stats.avoid.push(chosen)
  }
  return stats
 }
 // A 20 Hz frame may fall just beyond the 40 ms stamp hold. Sample the
 // contact pose on that first frame only, without delaying scores or input.
 function stampTime(age,step){
  return age>=340&&age<300+step?339:age
 }
 // The painted labels are part of the background on some themes. Punch out
 // their text band only on moving pieces, without a second scene render.
 function behindSigns(g,o,x,y,w,h,held){
  const [,top,,height]=o.layout.heads[0]
  if(y+h/2+8<=top||y-h/2-4>=top+height)return
  if(held){
   const opacity=clamp(1-Math.abs(y-top-height/2)/(height*.5+h*.5))
   g.save();g.globalAlpha*=opacity;g.lineWidth=2;g.strokeStyle='#fff0a1'
   g.beginPath();g.roundRect(x-w/2-2,y-h/2-2,w+4,h+4,9);g.stroke();g.restore()
  }
  g.beginPath();g.rect(0,0,o.W,o.H)
  for(const [l,u,a,d] of o.layout.heads)g.roundRect(l+2,u+3,a-4,d-6,5)
  g.clip('evenodd')
 }
 function draw(g,v,f,finger=true,step=0){
  const {o,r,im,e,files,signs,props,id}=v,{W,layout:L}=o,{cells,boxW}=L,{low,t,hand,back}=f
  const stats=measure(v,f),danger=f.overflow>=(f.limit??r.limit)-1,first=f.receipt?.first??f.packs[0],age=first?t-first.at:-1
  const free=rect=>!stats.avoid.some(a=>overlaps(rect,a))
  const pic=n=>im[key(r,n)]
  const center=(image,x,y,w,h)=>g.drawImage(image,x-w/2,y-h/2,w,h)
  g.save();g.imageSmoothingQuality='high'
  const cached=v.scenery&&!props.depths?.size
  if(cached)g.drawImage(v.scenery,0,0,W,o.H)
  else Opening.ground(g,e,files,props,low)
  MeterFX.draw(g,im,{...o.hud,level:id,mode:r.mode,goal:r.goal,limit:r.limit,seconds:f.seconds,
   score:f.score,combo:f.combo,overflow:f.overflow,packed:f.packed,chain:f.chain,flowLeft:f.flowLeft,reduced:low,
   stageTitle:id===99?'总决战 99':id===4?'冲分 4':undefined,playback:f.paused})
  if(!danger){
   const text=f.stopped?'停带 '+Math.ceil((3600-t)/1000)+'s':f.boost?first?'团购 +'+first.points:'爆单 3/3':f.lock?.waiting?'点击加固':f.lock?'加固中':null
   if(text)StageArt.strip(g,o,text,f.stopped||f.lock?['#276c89','#163c57']:first?['#258069','#10473f']:['#b84c30','#76282b'])
  }
  BeltFX.draw(g,im,{o,travel:f.travel*W*(v.m.beltX[0]-v.m.beltX[1]),stopped:f.stopped,reduced:low,boost:f.rush??(f.boost||id===56),warning:danger})
  if(o.scale)WeighFX.draw(g,im,{rect:o.scale,ms:f.weigh??-1,hover:hand?.zone===-3,reduced:low})
  if(o.bin)ReturnFX.draw(g,im,{rect:o.bin,ms:f.land?.z===-2?t-f.land.at:-1,count:f.returns??+(f.land?.z===-2),hover:hand?.zone===-2,reduced:low})
  if(o.actor)ShiftFX.draw(g,im,{...o.actor,t,ms:age,look:hand?hand.x/W*2-1:.3,dragging:!!hand,reduced:low})
  PropArt.paint(g,v,props,low)
  for(const [z,col]of cells.entries()){
   if(!cached&&!e.printed)FreshSign.draw(g,signs,L.heads[z],z,r.labels[z])
   const filling=f.filling?.[z],a=filling?.stock??f.stock[z]
   const lock=f.locks?.[z]??(f.lock?.z===z?f.lock:null),land=f.land?.z===z?t-f.land.at:-1
   for(const [j,n]of a.entries()){
    if(n===null)continue
    const large=a[j+1]===null
    const [l,y,w,h]=col[j],x=l+w/2,bottom=y+h-1
    const arrival=!low&&(filling?.arrivals??f.arrivals?.[z])?.[j]
    const from=arrival?.from,duration=arrival?.duration
    const age=arrival?t-arrival.at-duration:land
    const bend=low||age<0||age>280?0:age<70?age/70:age<150?1-1.4*(age-70)/80:-.4*(280-age)/130
    let press=bend*(j===a.length-1?1:.3)
    if(f.live){
     press=0
     if(arrival&&age>=0&&age<180)press=Math.sin(Math.PI*age/86)*(1-age/180)**2*(arrival.fast?1.6:1.25)
    }
    const bw=boxW*(1+.08*press),bh=boxW*.891*(1-.1*press)
    // Score and occupancy have already changed. Only bridge the illustrated
    // carton from the last visible grip to this slot, before the contact squash.
    if(from&&age<0){
     const k=clamp(-age/duration),weight=k*k*(2-k),cy=bottom-(large?h:bh/2)
     const arc=4*k*(1-k)*Math.min(9,Math.abs(from.x-x)*.12+2)
     const cx=x+(from.x-x)*weight,py=cy+(from.y-cy)*weight-arc
     const width=large?Math.min(w-4,bw*1.32):bw,height=large?h*1.86:bh
     g.save();behindSigns(g,o,cx,py,width,height,false)
     g.translate(cx,py);g.rotate((from.angle||0)*weight)
     g.scale(1+(from.w/width-1)*weight,1+(from.h/height-1)*weight);g.translate(-x,-cy)
    }
    center(im.contact,x,bottom,bw*1.12,bw*.14)
    if(lock&&j===a.length-1){
     im['fragZone'+n]=pic(n)
     FragileFX.draw(g,im,{x,y:bottom-bh/2,w:bw,h:bh,zone:n,progress:clamp(1-(lock.until-t)/lock.duration),reduced:low})
    }else if(large)LargeFX.draw(g,im,{x,y:bottom-h,w:Math.min(w-4,bw*1.32),h:h*1.86,angle:0,zone:n,reduced:low})
    else center(pic(n),x,bottom-bh/2,bw,bh)
    if(from&&age<0)g.restore()
   }
   if(lock){
    const [x,y,w,h]=col.at(-1)
    rim(g,[x,y,w,col[0][1]+col[0][3]-y],'#b5f4ff','#215578')
    const size=Math.min(26,h-5)
    const slot=col.slice(2).reverse().find(rect=>free(rect))||col.at(-1)
    center(im.lock,...mid(slot),size,size)
   }
   if(hand?.zone===z&&!lock){
    const [x,y,w,h]=col[Math.min(f.stock[z].length,col.length-1)]
    rim(g,[x+1,y+1,w-2,h-2],'#ffef95','#945920',true)
   }
   if(land>=0&&land<490&&a.length&&!lock&&hand?.zone!==z){
    const [x,y,w,h]=col[Math.min(a.length,col.length-1)],rect=[x+1,y+3,w-2,Math.min(24,h-5)]
    if(free(rect)){
     plaque(g,...rect,['#22735e','#14533f'])
     const gain=f.land.gain??(id===56?t<3180?60:40:v.s.gain)
     label(g,f.live?'+'+gain:f.land.probe?'✓':'✓ +'+gain,x+w/2,rect[1]+rect[3]/2,14,'#ffffed',w-6)
    }
   }
  }
  for(const p of f.packs){
   const col=cells[p.z],lead=p===first,ms=t-p.at
   if(p.retired||ms>=(low?140:620)||f.filling?.[p.z]||hand?.zone===p.z||f.stock[p.z].length)continue
   const [x,y,w,h]=col[0]
   if(!free([x,col[2][1],w,y+h-col[2][1]]))continue
   if(lead)stats.leads++
   stats.particles+=PackFX.draw(g,im,{cells:col,boxes:p.images??p.stock.map(pic),lead,chain:f.chain,ms:lead&&!low?stampTime(ms,step):ms,boxW,reduced:low,budget:danger?6:10})
  }
  if(first&&age<620){
   const count=f.receipt?.count??f.packs.length,sum=f.receipt?.sum??f.packs.reduce((a,p)=>a+p.points,0)
   const double=count>1
   for(const p of f.packs){
    if(p.retired||f.receipt&&p.batch!==first.at)continue
    const z=p.z,col=cells[z],last=cells[z+(double?1:0)]
    if(!last||f.stock[z].length||f.filling?.[z]||(double&&(f.stock[z+1].length||f.filling?.[z+1])))continue
    const [x,y]=col.at(-1),w=last[0][0]+last[0][2]-x,rect=[x,y+3,w,double?57:Math.min(42,col.at(-1)[3]-3)]
    if(!free(rect)||hand?.zone===z||(double&&hand?.zone===z+1))continue
    stats.ticket={rect,sum}
    const [l,u,b,h]=rect,cx=l+b/2
    g.save();g.globalAlpha=clamp((620-age)/85)
    const kick=low?0:Math.sin(Math.PI*clamp((age-255)/105))
    g.translate(cx,u+h/2);g.scale(1+.035*kick,1+.075*kick)
    plaque(g,-b/2,-h/2,b,h,['#fffce6','#ffe7ad'])
    label(g,'+'+sum,0,double?-15:-1,Math.min(21,b*.35),'#114f42',b-4)
    if(double){
     label(g,count+' 连包',0,3,14,'#6f371b',b-8)
     label(g,f.packNote??'危急 ×2',0,18,13,'#932e1c',b-8)
    }
    g.restore();break
   }
  }
  const crewZone=f.live?cells.findLast((col,z)=>!f.locks?.[z]&&hand?.zone!==z&&
   !f.packs.some(p=>p.z===z)&&col.length-f.stock[z].length>=2):cells[4]
  if(f.crew&&crewZone){
   const zone=crewZone,x=mid(zone[0])[0],y=zone.at(-1)[1]+14
   if(free([x-25,y-14,50,50])){
    CrewFX.drone(g,im,{x,y,w:46,ms:t,grip:age>0&&age<300?1:0,reduced:low})
    label(g,'余 '+f.crew,x,y+24,13,'#ffffed',42,'#61341d')
   }
  }
  if(f.intro){const banner=StageArt.banner(v,t,{low});if(banner)StageArt.paintBanner(g,v,banner)}
  if(back&&back.z>=0&&!f.locks?.[back.z]&&f.lock?.z!==back.z){
   const [x,y]=mid(cells[back.z].findLast(rect=>free(rect))||cells[back.z][0])
   box(g,x-12,y-12,24,24,12,['#a62e29']);label(g,'×',x,y,20,'#fff9e7',22)
  }
  if(hand){
   const a=belt(o,hand.b)
   center(im.contact,a.x,a.y+a.h/2,a.w*1.17,a.w*.19)
  }
  for(const b of f.boxes.filter(b=>b!==hand?.b).concat(hand?[hand.b]:[])){
   const {x,y,w,h,angle,alpha}=b.pos
   g.save();g.globalAlpha=alpha??1
   if(f.live&&(b===hand?.b||b.returning))behindSigns(g,o,x,y,w,h,b===hand?.b)
   if(hand?.b===b){g.shadowColor='#552e2160';g.shadowBlur=9;g.shadowOffsetY=5}
   if(b.kind==='large')LargeFX.draw(g,im,{...b.pos,zone:b.face,reduced:low})
   else if(b.kind==='overweight')WeighFX.parcel(g,im,{...b.pos,reduced:low})
   else if(b.kind==='obscured')ScanFX.draw(g,im,{...b.pos,ms:b.scan??-1,zone:b.face,reduced:low})
   else if(b.kind==='vip')CrownFX.parcel(g,im,{x,y,w,h,ms:t,reduced:low})
   else if(b.kind==='return')ReturnFX.parcel(g,im,b.pos)
   else if(b.kind==='fragile'){
    im['fragZone'+b.face]=pic(b.face);FragileFX.draw(g,im,{...b.pos,zone:b.face,reduced:low})
   }else{
    g.translate(x,y);g.rotate(angle);center(pic(b.face),0,0,w,h)
    if(b.clock)center(im.rushBolt,w*.34,-h*.37,w*.31,h*.35)
   }
   g.restore()
   if(b.clock){
    const [l,u,a,d]=b.clock
    box(g,l,u,a,d,7,b.left<b.total*.35?['#bc3736','#861e21']:['#a75614','#693008'])
    label(g,Math.ceil(b.left)+'s',l+a/2,u+(d-3)/2,d<20?14:15,'#fff',a-2)
    box(g,l+3,u+d-4,(a-6)*clamp(b.left/b.total),2.5,1,['#ffdb65'])
   }
  }
  if(hand&&finger){
   const {x,y}=hand
   g.save();g.beginPath();g.arc(x,y,20,0,Math.PI*2);g.fillStyle='#fff3d060';g.fill()
   g.strokeStyle='#65351cb8';g.lineWidth=3;g.stroke();g.strokeStyle='#fff6db';g.lineWidth=1.6;g.stroke()
   g.restore()
  }
  g.restore()
  return stats
 }
 root.SortPaint={draw,measure,bounds,overlaps,stampTime}
})(globalThis)
