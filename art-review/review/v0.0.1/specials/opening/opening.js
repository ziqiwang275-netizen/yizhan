'use strict'
;((root)=>{
 const clamp=x=>Math.min(1,Math.max(0,x))
 const smooth=x=>.5-.5*Math.cos(Math.PI*clamp(x))
 const types={fragile:FragileFX,large:LargeFX,obscured:ScanFX,urgent:UrgentFX}
 const key=(r,n)=>r.topic==='region'?'region'+n:r.topic+'_parcel'+n
 function eventCase(r,c){
  if(!c)return r
  if(c.kind==='repeat')return {...r,lesson:null,tutorial:null,tip:!r.intro&&r.topic!=='region',belt:c.belt,study:c}
  const sample={...r,lesson:null,tutorial:null,intro:null,tip:false,belt:[]}
  if(c.kind==='peak'||c.kind==='vip')return {...sample,study:c}
  return {...sample,stock:c.stock,event:c}
 }
 function names(r,e){
  const set=new Set(['contact'])
  const take=api=>Object.keys(api.files).filter(k=>!/^scanZone|^fragZone|^bigFace|^bigClasp|^rtnError|^rtnCheck|^weighCross|^weighLock/.test(k)).forEach(k=>set.add(k))
  take(MeterFX);take(BeltFX)
  if(e.dock.length){take(PackFX);take(CrewFX)}
  if(r.intro||r.study?.kind==='vip')set.add('crVIP')
  if(r.type==='rush'&&r.mode==='challenge')set.add('rushBolt')
  if(r.study?.kind==='peak')set.add(key(r,r.stock[0][0]))
  if(r.event){
   const c=r.event
   if(c.kind==='urge')set.add('crBell').add('crArrows')
   if(c.kind==='stall')for(const k of ['crVan','crWheels','crService'])set.add(k)
   if(c.lock){take(FragileFX);set.add('lock')}
   if(c.gain)take(PackFX)
  }
  if(e.o.actor)take(ShiftFX)
  if(r.scale)take(WeighFX)
  if(r.bin)take(ReturnFX)
  if(r.tip||e.modeCard)set.add('badge_'+r.topic)
  if(!e.printed)for(let j=0;j<r.cols;j++){
   set.add(r.topic+'_symbol'+j);set.add(r.topic+'_plaque'+j)
  }
  for(const k of r.stock.flat())set.add(key(r,k))
  for(const p of r.belt){
   if(p.face!=null)set.add(key(r,p.face))
   if(types[p.kind])take(types[p.kind])
  }
  return [...set]
 }
 function paths(m,r,e){
  const list=names(r,e).map(k=>{
   const v=m.library[k];if(!v)throw Error('missing '+k)
   return v.page||v
  })
  return [...new Set(list.concat(e.parts.map(p=>p.file)))]
 }
 function bind(m,r,e,files,make){
  const im={},signs={}
  for(const k of names(r,e)){
   const ref=m.library[k]
   if(ref.crop){
    const [x,y,w,h]=ref.crop,c=make(w,h)
    c.getContext('2d').drawImage(files[ref.page],x,y,w,h,0,0,w,h)
    im[k]=c
   }else im[k]=files[ref]
   if(!im[k])throw Error(k)
   if(k.startsWith(r.topic+'_'))signs[k.slice(r.topic.length+1)]=im[k]
  }
  for(const p of r.belt)if(p.kind==='large'){
   // Keep the same face as the ordinary parcel. Only the outer carton gets the oversize strap.
   const pic=im[key(r,p.face)],tag=make(264,220),g=tag.getContext('2d')
   g.drawImage(pic,pic.width*.132,pic.height*.269,pic.width*.736,pic.height*.702,0,0,264,220)
   im['bigFace'+p.face]=tag
  }
  return {m,r,e,im,files,signs}
 }
 function box(g,x,y,w,h,r,c){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function coat(g,y,h,...colors){
  const a=g.createLinearGradient(0,y,0,y+h)
  colors.forEach((c,j)=>a.addColorStop(j/(colors.length-1),c))
  return a
 }
 function word(g,str,x,y,px,color,max){
  g.font='800 '+px+'px "Microsoft YaHei","Noto Sans SC","PingFang SC",sans-serif'
  g.textBaseline='alphabetic';g.textAlign='center';g.fillStyle=color
  const t=g.measureText(str)
  if(t.width>max+1)throw Error(str+' overflows '+max+' at '+px)
  g.fillText(str,x,y+(t.actualBoundingBoxAscent-t.actualBoundingBoxDescent)/2)
 }
 // The teaching pause and the opening sort reminder are mutually exclusive.
 function copy(r){
  if(r.tip)return [r.title,r.subItemMode?'单品放入对应大类':'按图标分拣']
  if(!r.lesson)return null
  const z=r.labels[r.lesson.zone],dest='拖到'+z
  switch(r.tutorial){
   case 'drag':return ['第一次分拣',dest]
   case 'pack':return [dest,'满列自动发货']
   case 'large':return [r.stock[r.lesson.zone].length===r.rows-1?'剩一格也能放':'大件占两格',dest]
   case 'fragile':return ['易碎件先上架',dest+'再加固']
   case 'obscured':return ['先点问号件','扫码后再分拣']
   case 'overweight':return ['超重件先称重','拖到左下磅秤']
   case 'urgent':return ['优先处理急件','倒计时内'+dest]
   case 'return':return ['退货件不上架','拖到右下异常箱']
   case 'dual_belt':return ['双带交替来件','下带包裹'+dest]
  }
 }
 function pose(r,e,ms,opt={}){
  const words=copy(r)
  if(!words||opt.hideTip||opt.held||opt.alarm||opt.modal)return null
  const teach=!!r.lesson
  const age=ms-(teach?r.lesson.ms:0)
  if(age<0||!teach&&age>=2200)return null
  const {o}=e,c=o.layout.cells
  const left=c[1][0][0]+4,right=c.at(-1)[0][0]+c.at(-1)[0][2]-4
  const top=c[1].at(-1)[1],bottom=c[1][0][1]+c[1][0][3]
  const w=Math.min(right-left,(teach?204:230)*o.s),h=Math.min(68,58*o.s)
  const alpha=(opt.low?1:smooth(age/95))*(teach?1:clamp((2200-age)/500))
  const fall=opt.low?0:-6*(1-smooth(age/150))+1.2*(smooth((age-115)/62)-smooth((age-177)/75))
  return {x:(left+right-w)/2,y:(top+bottom-h)/2+fall-(teach&&r.rows===3?10:0),w,h,alpha,teach,words}
 }
 function notice(g,r,e,im,p){
  const {x,y,w,h,alpha,teach,words}=p
  g.save();g.globalAlpha*=alpha;g.translate(x,y)
  const band=teach?'#185f53':'#125e50'
  box(g,0,5,w,h,15,'#68361555')
  box(g,0,3,w,h,15,'#834821')
  box(g,0,0,w,h+1,15,coat(g,0,h,'#ffe29b','#ffd68a','#df9349'))
  box(g,2,2,w-4,h-5,13,coat(g,2,h,'#fffff1','#fff4d9','#ffe7bd'))
  box(g,12,2,w-24,1.6,.8,'#fffef5')
  for(const xx of [9,w-9]){
   box(g,xx-2.7,8,5.4,5.9,2.7,'#c07c46')
   box(g,xx-2.7,7,5.4,5.4,2.7,coat(g,7,5,'#fffbd1','#ffbc4b'))
  }
  if(!teach){
   const size=h*.84
   box(g,6,5,h-10,h-10,12,coat(g,5,h,'#eec98e','#fff3d4'))
   g.drawImage(im['badge_'+r.topic],6+(h-10-size)/2,(h-size)/2-1,size,size)
  }
  const mid=teach?w*.5:(w+h)/2,limit=w-(teach?12:h+10)
  word(g,words[0],mid,h*.30,Math.min(19,16*e.o.s),band,limit)
  word(g,words[1],mid,h*.695,Math.min(17,14*e.o.s),'#482b1b',limit)
  g.restore()
 }
 function shift(a,id,low){
  if(low)return 0
  if(a.depths)return (a.depths.get(id)||0)*1.7
  if(a.press===id)return 2
  const t=a.clock-a.release
  return a.pressed===id&&t<145?-1.3*Math.sin(Math.PI*t/145):0
 }
 function ground(g,e,files,state,low){
  for(const p of e.parts){
   if(p.clip){g.save();g.beginPath();g.rect(...p.clip);g.clip()}
   const d=e.dock.find((_,i)=>p.role==='dock'+i)
   const offset=d?shift(state,d.id,low):0
   g.drawImage(files[p.file],...p.src,...p.dst.map((n,i)=>i===1?n+offset:n))
   if(p.clip)g.restore()
  }
  g.save();g.lineJoin=g.lineCap='round';g.textBaseline='alphabetic';g.textAlign='left'
  for(const d of e.dock)for(const a of e.labels.filter(t=>t.key===d.id)){
   if(a.amount)continue
   const str=d.name
   g.font=a.font;g.strokeStyle=g.fillStyle=a.color;g.lineWidth=a.line
   const y=a.y+shift(state,d.id,low)
   g.strokeText(str,a.x,y);g.fillText(str,a.x,y)
  }
  g.restore()
 }
 const centre=(g,img,x,y,w,h)=>g.drawImage(img,x-w/2,y-h/2,w,h)
 function ring(g,x,y,w,h,age,low){
  const d=low?2:2+1.2*(1-smooth(age/180))
  g.save()
  g.beginPath();g.roundRect(x-d,y-d,w+2*d,h+2*d,8)
  g.lineWidth=4;g.strokeStyle='#85471c';g.stroke()
  g.lineWidth=2.4;g.strokeStyle='#fff392';g.setLineDash([6,3]);g.stroke()
  g.restore()
 }
 // A single event uses one quiet HUD slot. Empty and locked group orders produce no success art.
 function eventPose(c,t,o,opt){
  if(!c)return null
  const age=t-600,z=c.z,live=age>=0,stopped=c.kind==='stall'&&live&&age<3000
  const packed=!!c.gain&&live
  const n=Math.min(39,Math.floor(t/100)),p=c.curve[n]+(c.curve[n+1]-c.curve[n])*(t/100-n)
  const locked=c.lock&&age<c.delay
  let title=''
  if(live&&!opt.alarm&&!opt.modal){
   if(c.kind==='urge')title=c.title+'催件 '+Math.ceil((10000-age)/1000)+'s'
   if(c.kind==='stall')title=stopped?'停带 '+Math.ceil((3000-age)/1000)+'s':'恢复走带'
   if(packed&&age<1200)title='团购 +'+c.gain
  }
  const {h,y}=o.hud,H=Math.max(48,Math.round(h*.61)),bh=Math.min(26,h-H-6),w=o.W*.36-14
  const rect=[o.W-8-w,y+H+3+(h-H-5-bh)/2,w,bh]
  return {age,z,p,stopped,packed,locked,title,rect}
 }
 function eventMark(g,im,c,a,o,low){
  const {age,title,rect,z}=a
  if(a.locked){
   const col=o.layout.cells[z],[x,y,w,h]=col.at(-1),foot=col[0][1]+col[0][3],d=Math.min(28*o.s,h-5)
   g.save()
   g.beginPath();g.roundRect(x-1,y-1,w+2,foot-y+2,6)
   g.lineWidth=3.2;g.strokeStyle='#235575';g.stroke()
   g.lineWidth=1.65;g.strokeStyle='#bceeff';g.stroke()
   box(g,x+w/2-d/2,y+3,d,d,d/2,'#bef0ff')
   centre(g,im.lock,x+w/2,y+3+d/2,d*.9,d*.9)
   g.restore()
  }
  if(age<0)return
  if(c.kind==='urge'){
   const [x,y,w,h]=o.layout.cells[z][2]
   CrownFX.bell(g,im,{x:x+w/2,y:y+h/2,w:Math.min(34*o.s,h*.89),ms:age,reduced:low,locked:a.locked})
  }
  if(c.kind==='stall'){
   const l=o.lanes[0]
   CrownFX.van(g,im,{x:o.W*(.90-a.p*.87),y:l.cy,w:Math.min(53*o.s,l.beltH*1.17),ms:age,reduced:low})
  }
  if(!title)return
  const [x,y,w,h]=rect,dy=low?0:2.5*(1-smooth(age/120))
  const tone=c.kind==='stall'&&age<3000?'#205571':a.packed?'#116248':'#853e22'
  g.save();g.translate(x,y+dy)
  box(g,0,1.5,w,h,10,'#63371e');box(g,0,0,w,h,10,'#ffe09f')
  box(g,1.5,1.5,w-3,h-3,9,tone)
  word(g,title,w/2,h/2,14,'#fff9e6',w-7)
  g.restore()
 }
 function render(g,v,ms,opt={}){
  const {e,r,im,m,files,signs}=v,{o}=e,{W,layout:L}=o
  const demoBelt=opt.trial&&!opt.preserveBelt
  const paused=!demoBelt&&r.lesson&&ms>=r.lesson.ms,t=paused?r.lesson.ms:ms,low=!!opt.low
  const trial=opt.trial,props=trial||PropArt.make(v),banner=StageArt.banner(v,ms,opt),cue=StageArt.cue(r,t)
  if(!trial&&opt.dockDepths)props.depths=opt.dockDepths
  const note=trial?null:pose(r,e,ms,opt),q={...o.hud,level:r.level,mode:r.mode,goal:r.goal,limit:r.limit,tier:r.name,
   seconds:r.mode==='challenge'?r.seconds-t/1000:t/1000,reduced:low}
  if(r.mode==='challenge'&&['rush','boss'].includes(r.type))q.stageTitle=(r.type==='rush'?'冲分 ':r.level===99?'总决战 ':'Boss ')+r.level
  if(cue){
   if(cue.combo)q.combo=cue.combo
   if(r.study.sec)q.seconds=r.seconds-r.study.sec-cue.age/1000
  }
  if(trial){
   q.packed=props.cleared.length;q.score=props.score;q.flowLeft=props.flow/1000
   q.seconds+= (r.mode==='challenge'?-1:1)*(props.elapsed||0)/1000
  }
  const c=r.event,event=eventPose(c,t,o,opt)
  if(event){
   q.seconds=r.seconds-c.sec-event.age/1000
   q.score=event.packed?c.gain:0;q.packed=+event.packed
  }
  const [right,left]=m.beltX,speed=W*(right-left)/r.travel
  let meter=null,modes=[]
  if(!opt.probe){
  g.save();g.imageSmoothingQuality='high'
  ground(g,e,files,props,low)
  meter=MeterFX.draw(g,im,q)
  if(e.modeCard){
   const edge=Math.min(46*o.s,o.hud.y-o.inset-2)
   g.drawImage(im['badge_'+r.topic],9*o.s,o.hud.y-edge-1,edge,edge)
  }
  BeltFX.draw(g,im,{o,travel:cue?cue.p*W*(right-left):event?event.p*W*(right-left):(demoBelt?trial.move:t)/1000*speed,stopped:!!paused||!!event?.stopped||!!cue?.stopped||props.stall>0,reduced:low})
  if(o.scale)WeighFX.draw(g,im,{rect:o.scale,ms:-1,reduced:low})
  if(o.bin)ReturnFX.draw(g,im,{rect:o.bin,ms:-1,count:0,reduced:low})
  if(o.actor)ShiftFX.draw(g,im,{...o.actor,t,look:.42,reduced:low})
  }
  const stock=[],boxes=[];let target=null
  for(let i=0;i<r.cols;i++){
   if(!opt.probe&&!e.printed)FreshSign.draw(g,signs,L.heads[i],i,r.labels[i])
   if(trial&&!PropArt.available(trial,v,i))continue
   if(event?.packed&&i===c.z){
    if(!opt.probe)PackFX.draw(g,im,{cells:L.cells[i],boxes:r.stock[i].map(n=>im[key(r,n)]),ms:event.age,boxW:L.boxW,reduced:low,budget:12})
    continue
   }
   for(const [j,n]of r.stock[i].entries()){
    const [a,b,c,d]=L.cells[i][j],w=L.boxW,h=w*.891,x=a+c/2,y=b+d-h/2-1
    stock.push([x-w/2,y-h/2,w,h])
    if(opt.probe)continue
    centre(g,im.contact,x,y+h/2,w*1.12,w*.14)
    if(c?.lock&&i===c.z&&j===1){
     im['fragZone'+n]=im[key(r,n)]
     FragileFX.draw(g,im,{x,y,w,h,zone:n,progress:clamp(event.age/c.delay),done:!event.locked,age:event.age-c.delay,reduced:low})
    }else centre(g,im[key(r,n)],x,y,w,h)
   }
  }
  for(const p of r.belt){
   if(demoBelt||t<p.birth)continue
   const l=o.lanes[p.lane],age=(t-p.birth+10)/1000
   // Keep a package within its natural pitch. Match the 11.6% wide B05 single-lane lesson.
   const w=o.twin||opt.oldPitch?l.boxW:Math.min(l.boxW,W*.116),h=w*.891
   const x=W*right-speed*age,y=l.foot-h/2
   const item={x,y,w,h,zone:p.face,reduced:low}
   const row={id:p.id,lane:p.lane,kind:p.kind,rect:[x-w/2,y-h/2,w,h]}
   boxes.push(row)
   if(opt.probe&&p.kind!=='urgent')continue
   centre(g,im.contact,x,l.foot,w*1.12,w*.14)
   if(p.kind==='obscured')ScanFX.draw(g,im,{...item,ms:-1})
   if(p.kind==='overweight')WeighFX.parcel(g,im,item)
   if(p.kind==='return')ReturnFX.parcel(g,im,item)
   if(p.kind==='large')LargeFX.draw(g,im,item)
   if(p.kind==='normal')centre(g,im[key(r,p.face)],x,y,w,h)
   if(p.kind==='fragile'){
    im['fragZone'+p.face]=im[key(r,p.face)]
    FragileFX.draw(g,im,item)
   }
   if(p.kind==='urgent'){
    const a=UrgentFX.draw(g,im,{...item,o,pic:im[key(r,p.face)],total:p.urgent,left:p.urgent-age})
    row.badge=a.badge;row.seconds=a.seconds
   }
  }
  if(demoBelt&&!trial.empty){
   const p=(trial.move/(1000*r.travel)+.33)%1,l=o.lanes[0],w=Math.min(l.boxW,W*.116)
   centre(g,im[key(r,r.stock[0][0])],W*(right-(right-left)*p),l.foot-w*.4455,w,w*.891)
  }
  if(paused&&note){
   const lesson=r.lesson,age=ms-t
   const pkg=boxes.find(p=>p.id===lesson.id)
   if(!opt.probe)ring(g,...pkg.rect,age,low)
   target=lesson.station==='scale'?o.scale:lesson.station==='return_bin'?o.bin:
    lesson.mode==='drag'?L.cells[lesson.zone][r.stock[lesson.zone].length]:null
   if(target&&!opt.probe)ring(g,...target,age,low)
  }
  if(!opt.probe&&event)eventMark(g,im,c,event,o,low)
  if(!opt.probe&&note)notice(g,r,e,im,note)
  if(!opt.probe){
   if(cue)StageArt.drawCue(g,v,cue,low,opt.alarm||opt.modal)
   if(banner)StageArt.paintBanner(g,v,banner)
   if(trial){
    const line=trial.pick?'请选发货列':trial.helper?'帮手 '+trial.helper+' 件':trial.stall?'停带 '+Math.ceil(trial.stall/1000)+'s':''
    if(line&&!q.flowLeft)StageArt.strip(g,o,line,['#28778b','#134b63'])
    const x=W/2,y=o.layout.cells[0].at(-1)[1]+o.layout.cells[0][0][3]*.52
    if(trial.helper&&!trial.pick){
     CrewFX.drone(g,im,{x:W*.81,y:y+3,w:62*o.s,ms:trial.clock,reduced:low})
     if(q.flowLeft)StageArt.label(g,'余 '+trial.helper+' 件',W*.81,y+35,14,'#fffbe4',68,'#59321a')
    }
    const msg=trial.pick?'选有货列 · 点空处取消':trial.clock-trial.last<1150?trial.notice:trial.stall?'停带还剩 '+Math.ceil(trial.stall/1000)+' 秒':''
    if(msg){
     const [x,y,w,h]=PropArt.noticeRect(v)
     StageArt.plaque(g,x,y,w,h,['#197364','#10473f'])
     StageArt.label(g,msg,x+w/2,y+h/2-1,15,'#fffbe3',w-13)
    }
   }
   modes=PropArt.paint(g,v,props,low)
   g.restore()
  }
  return {t,paused:!!paused,stock,boxes,meter,note,target,event,banner,cue,modes}
 }
 root.Opening={paths,bind,render,pose,eventCase,eventPose,ground}
})(globalThis)
