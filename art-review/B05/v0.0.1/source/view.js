'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),g=stage.getContext('2d')
 const {imgs,layouts,tracks}=DATA,im={},fx=WrapFX
 const descriptions={
  try:['自己试试','把带蓝色护角的东区箱拖到东区，再点一下货架。等锁扣变成勾，可以立刻接下一件东区箱。'],
  teach:['两步教学','观察两次时停。东区放满后先得上架分，点对货架才恢复计时。'],
  manual:['手动加固','满列仍要等。点东区开始缠绕，400 毫秒后解锁，随后只盖一次章。'],
  partial:['未满列','易碎件进西区后还剩三格。加固后保留气泡套和西区面单，货架继续收件。'],
  flow:['狂热加速','预置 11 连击，放入第 12 件触发狂热。对照手动加固，缠绕时间从 400 缩至 200 毫秒。'],
  auto:['自动加固','全程不点货架，观察蓝色锁扣与倒计时。上架后 3.49 秒自动解锁发货。'],
  late:['临界点按','只剩 150 毫秒时才点。自动加固先完成，手动计时随即撤销，发货只算一次。'],
  blocked:['锁列重试','锁住时再放一件，箱子回带，连击保留。缠绕中再点一次，进度不重置。']
 }
 const systemMotion=matchMedia('(prefers-reduced-motion:reduce)')
 const match=()=>layouts.find(a=>a.W===innerWidth&&a.H===innerHeight)
 const flags={full:!!match(),low:systemMotion.matches,gray:false,hits:false,wx:false,dy:false}
 const boxButtons=(id,items,fn)=>{
  $(id).replaceChildren(...items.map(([key,title])=>{
   const b=document.createElement('button');b.textContent=title;b.dataset.key=key;b.onclick=()=>fn(key);return b
  }))
 }
 const mark=(id,key)=>{for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.key===String(key))}
 const noop=()=>({t:0,from:0,to:0})
 let o=innerWidth>780?layouts[1]:layouts.reduce((a,b)=>Math.hypot(b.W-innerWidth,b.H-innerHeight)<Math.hypot(a.W-innerWidth,a.H-innerHeight)?b:a),q=tracks.clips.teach,t=0,now=0,last=0,mode='try',paused=false,info,
  cursor=null,back=null,retry=false,guide=0,push=noop(),pausePush=noop(),extra=null,yielded=false
 let failed=null,broken=false,offset=0,graced=false,compactId=null,ui=0
 const trial=()=>mode==='try',sample=()=>fx.read(q,t)
 const follow=b=>b.id===4&&offset?{...b,p:Math.max(0,b.p-offset)}:b
 const beltState=()=>({...sample(),boxes:sample().boxes.map(follow)})
 const control=(k,args)=>$(k).setAttribute('aria-pressed',String(args))
 const project=(a,b,x)=>a+(b-a)*x
 function fit(){
  const small=innerWidth<=780
  const w=small?innerWidth:Math.min(innerWidth*.49,510)
  const h=small?innerHeight*.61:innerHeight-40
  const scale=flags.full?Math.min(1,w/o.W):Math.min(1,h/o.H,w/o.W)
  stage.style.width=o.W*scale+'px';stage.style.height=o.H*scale+'px'
  stage.style.filter=flags.gray?'grayscale(1)':''
  $('ratio').textContent=Math.round(scale*100)+'% · '+(scale===1?'原大':'缩览')
  $('compact').style.setProperty('--left',Math.max(8,(innerWidth-o.W*scale)/2+10)+'px')
  $('compact').style.setProperty('--top',o.inset*scale+'px')
  $('full').textContent=flags.full?'缩览':'原大'
  document.body.classList.toggle('full',flags.full)
  mark('sizes',o.id)
 }
 function select(layout){
  resetTouch()
  o=layout;stage.width=o.W*2;stage.height=o.H*2;g.setTransform(2,0,0,2,0,0)
  fit();draw()
 }
 function resetTouch(){
  clearCompact()
  const id=cursor?.id
  cursor=null;back=null;push=noop();pausePush=noop()
  if(id!=null&&stage.hasPointerCapture(id))stage.releasePointerCapture(id)
 }
 function start(id){
  resetTouch();mode=id;q=tracks.clips[trial()?'teach':mode]
  failed=null;broken=graced=false;offset=0
  t=guide=now=ui=0;last=performance.now();retry=yielded=false;extra=null
  paused=!trial()&&flags.low
  if(flags.full&&innerWidth<=780)window.scrollTo(0,0)
  mark('modes',id);$('seek').max=q.duration
  $('seek').disabled=$('speed').disabled=trial()
  $('marks').hidden=trial();$('marks').style.display=trial()?'none':'grid'
  const at=kind=>q.events.find(e=>e.kind===kind)?.t
  const start=at('wrap')??at('unlock')-400,finish=at('unlock')
  const marks=[[at('land')+170,'锁列'],[mode==='blocked'?2440:start+Math.min(100,(finish-start)/2),mode==='blocked'?'拒收':'缠绕'],
    [finish,'解锁'],[finish+300,at('pack')?'落章':'留架']]
  boxButtons('marks',marks,jump)
  draw()
 }
 function jump(ms){
  if(trial())return
  paused=true;t=Math.max(0,Math.min(q.duration,Number(ms)));draw()
 }
 function toggle(){
  if(cursor)resetTouch()
  if(!trial()&&t>=q.duration){t=0;paused=false}else paused=!paused
  last=performance.now();draw()
 }
 function guides(s){
  if(flags.hits){
   g.save();g.lineWidth=1.6;g.strokeStyle='#3a083b';g.setLineDash([4,2])
   const shelves=trial()&&!paused&&!extra&&!s.wrapping?(s.tutorial?[o.layout.targets[q.zone]]:o.layout.targets):[]
   for(const r of [info.pause,...shelves])g.strokeRect(...r)
   for(const b of s.boxes.map(follow)){
    if(!trial()||paused||extra||b.drag||b.id!==(s.tutorial==='drag'?q.pkg:s.packed?4:-1))continue
    const tutorial=s.tutorial==='drag'&&b.id===q.pkg
    g.beginPath();g.arc(fx.px(o,b.p),o.lanes[0].cy,o.W*(tutorial?118:94)/1080,0,Math.PI*2);g.stroke()
   }
   g.restore()
  }
  for(const k of ['wx','dy'])if(flags[k]){
   const [x,y,w,h]=o[k]
   g.save();g.fillStyle='#152823bb';g.beginPath();g.roundRect(x,y,w,h,h/2);g.fill()
   g.font='bold 12px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='white'
   g.fillText((k==='wx'?'微信':'抖音')+'  ···  ◉',x+w/2,y+h/2);g.restore()
  }
 }
 function pose(p){
  const clamp=x=>Math.max(0,Math.min(1,x)),l=o.lanes[0]
  const elapsed=now-p.born,travel=Math.hypot(p.x-p.x0,p.y-p.y0)
  const lift=flags.low?1:Math.max(clamp((elapsed-60)/100),clamp(travel/12))
  const w=project(l.boxW,Math.min(o.layout.boxW,l.boxW*1.07),lift)
  const h=w*.891*(flags.low?1:1-.055*Math.sin(Math.PI*clamp(elapsed/60))*(1-lift))
  const free=SlotFX.lift(o,p.y,p.y-40,h*.55,p.box.id===q.pkg,clamp((now-p.moved)/90))
  const x=Math.max(w*.54,Math.min(o.W-w*.54,project(fx.px(o,p.box.p),p.x,lift)))
  const target=o.layout.targets.findIndex(a=>fx.hit(a,p.x,p.y))
  const angle=flags.low?0:(p.turn||0)*(1-clamp((now-p.moved)/80))
  return {id:p.box.id,x,y:project(l.cy,free,lift),w,h,target,angle,entered:now-p.entered}
 }
 function held(){
  if(cursor?.kind==='grab')return pose(cursor)
  if(!back)return
  const p=Math.min(1,(now-back.born)/back.duration),u=flags.low?1:1-(1-p)**3
  const dest=fx.position(o,beltState().boxes.find(b=>b.id===back.from.id))
  const b={id:back.from.id,target:-1,alpha:flags.low?p:1}
  for(const k of ['x','y','w','h'])b[k]=project(back.from[k],dest[k],u)
  return b
 }
 function write(id,text){if($(id).textContent!==text)$(id).textContent=text}
 function draw(){
  const drag=held()
  const live=trial()?{drag,offset,broken,wrong:failed&&{zone:failed.zone,age:now-failed.at},
    guideTime:guide,retry,press:ButtonFX.value(push,now),yielded,
    refill:extra&&{...extra,age:now-extra.born}}:{}
  const {s,stats}=fx.render(g,im,o,q,t,flags.low,live,{paused,press:ButtonFX.value(pausePush,ui)})
  info=stats;guides(s)
  const points=s.score+(extra?.points||0),combo=(broken?0:s.combo)+(extra?1:0)
  const state=extra?'续放成功':failed?'请放东区':s.tutorial?'教学时停':s.locked?s.wrapping?'缠绕中':'锁列':s.packed?'已发货':s.counts[q.zone]!==tracks.level.prefill[q.zone]?'留在货架':'分拣中'
  write('status',paused?'已暂停':state)
  write('facts',points+' 分　·　'+combo+' 连击　·　已打包 '+s.packed+'　·　'+o.rack.labels[q.zone]+' '+(s.counts[q.zone]+(extra?1:0))+'/4')
  write('hint',extra?'续放得到 '+extra.points+' 分。按「重来」再试，或切换到旁边的片段看自动加固和锁列重试。':
    trial()&&s.packed?'现在就能抓东区普通件，放进腾空的东区。取件时机决定这次续放得 10 分还是 13 分。':descriptions[mode][1])
  write('clock',(t/1000).toFixed(2)+' / '+(q.duration/1000).toFixed(2)+' s')
  $('seek').value=t
  write('play',paused?(!trial()&&t>=q.duration?'重播':'继续'):'暂停')
  stage.dataset.phase=state;stage.dataset.score=points;stage.dataset.held=stats.held??''
  stage.dataset.stamp=Number(stats.stamp);stage.dataset.paused=Number(paused);stage.dataset.time=Math.floor(t)
 }
 function advance(time){
  const dt=Math.min(80,Math.max(0,time-last));last=time
  const anim=ButtonFX.running(pausePush,ui)||!paused&&ButtonFX.running(push,now)
  const returning=!!back
  if(!paused||anim){
   ui+=dt
   if(!paused){
    now+=dt
    if(failed&&now-failed.at>1120)failed=null
    if(back&&now>=back.born+back.duration)back=null
    if(trial()){
     guide+=dt
     if(t>=1450&&t<2650)t=Math.min(2440,t+dt)
     if(t>=2650)t=Math.min(q.duration,t+dt)
    }else{
     t=Math.min(q.duration,t+dt*Number($('speed').value))
     if(t===q.duration)paused=true
    }
   }
   const teaching=trial()&&t<2650
   if(anim||!trial()||cursor||failed||stage.dataset.phase==='请放东区'||returning||teaching&&!flags.low||t>0&&t<2440||t>=2650&&t<q.duration||
      extra&&now-extra.born<850||Math.floor(t)!==Number(stage.dataset.time))draw()
  }
  requestAnimationFrame(advance)
 }
 function point(e){
  const r=stage.getBoundingClientRect()
  return {x:(e.clientX-r.left)*o.W/r.width,y:(e.clientY-r.top)*o.H/r.height}
 }
 function fail(){retry=true;guide=0;draw()}
 stage.onpointerdown=e=>{
  if(cursor||compactId!=null||e.button!==0||!e.isPrimary)return
  const p=point(e),s=sample(),base={id:e.pointerId,...p,moved:now}
  if(fx.hit(info.pause,p.x,p.y)){
   cursor={...base,kind:'pause',rect:info.pause};pausePush=ButtonFX.retarget(pausePush,true,ui)
  }else if(!trial()||paused||extra)return
  else if(s.tutorial==='tap_shelf'){
   const rect=o.layout.targets[q.zone]
   if(!fx.hit(rect,p.x,p.y))return fail()
   cursor={...base,kind:'tap',rect};push=ButtonFX.retarget(push,true,now)
  }else if(s.tutorial==='drag'||s.packed){
   let box
   if(s.tutorial==='drag'){
    const b=s.boxes.find(b=>b.id===q.pkg)
    if(Math.hypot(fx.px(o,b.p)-p.x,o.lanes[0].cy-p.y)<=118*o.W/1080)box=b
   }else box=fx.pick(o,beltState(),p.x,p.y)
   if(!box||box.id!==(s.packed?4:q.pkg))return fail()
   if(s.packed)yielded=true
   failed=back=null;retry=false;cursor={...base,kind:'grab',box,x0:p.x,y0:p.y,born:now,entered:now}
  }else return
  stage.setPointerCapture(e.pointerId);draw()
 }
 stage.onpointermove=e=>{
  if(cursor?.id!==e.pointerId)return
  const p=point(e),turn=Math.min(1,Math.max(-1,(p.x-cursor.x)/15))*Math.PI/45
  const target=o.layout.targets.findIndex(a=>fx.hit(a,p.x,p.y))
  if(target!==cursor.target)Object.assign(cursor,{target,entered:now})
  Object.assign(cursor,p,{moved:now,turn})
  if(cursor.rect&&!cursor.left&&!fx.hit(cursor.rect,cursor.x,cursor.y)){
   cursor.left=true
   if(cursor.kind==='tap')push=ButtonFX.retarget(push,false,now)
   else pausePush=ButtonFX.retarget(pausePush,false,ui)
  }
  draw()
 }
 function end(e,cancel=false){
  if(cursor?.id!==e.pointerId)return
  const c=cursor;cursor=null
  if(!cancel)Object.assign(c,point(e))
  const ok=!cancel&&!c.left&&fx.hit(c.rect||o.layout.targets[q.zone],c.x,c.y)
  if(c.kind==='pause'){
   pausePush=ButtonFX.retarget(pausePush,false,ui,ok)
   if(ok)toggle()
  }else if(c.kind==='tap'){
   push=ButtonFX.retarget(push,false,now,ok)
   if(ok){t=2650;retry=false;guide=0}else if(!cancel)fail()
  }else if(ok){
   if(c.box.id===q.pkg){t=1450;guide=0;retry=false}
   else extra={points:c.box.p>0&&c.box.p<=.38?13:10,born:now}
  }else{
   const from=pose(c),ordinary=c.box.id===4,wrong=ordinary&&!cancel&&from.target>=0
   if(ordinary){
    // One optional follow-up only. Progress froze on pickup. Only the first
    // cancellation rolls it back. A wrong-zone release clears the combo.
    const grace=!graced&&!wrong ? .2 : 0
    offset=sample().boxes.find(b=>b.id===4).p-Math.max(0,c.box.p-grace)
    if(wrong){failed={zone:from.target,at:now};broken=true}
    else graced=true
   }
   back={from,born:now,duration:flags.low?125:wrong?190:cancel||ordinary?130:145}
   if(!cancel&&!ordinary)fail()
  }
  draw()
 }
 stage.onpointerup=e=>end(e)
 stage.onpointercancel=stage.onlostpointercapture=e=>end(e,true)
 stage.oncontextmenu=e=>e.preventDefault()
 stage.onkeydown=e=>{
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();jump(t+(e.code==='ArrowLeft'?-10:10))}
 }
 const compact=$('compact')
 function clearCompact(){
  const id=compactId
  compactId=null;delete compact.dataset.down
  if(id!=null&&compact.hasPointerCapture(id))compact.releasePointerCapture(id)
 }
 function overCompact(e){
  const r=compact.getBoundingClientRect()
  return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
 }
 compact.onpointerdown=e=>{
  if(!e.isPrimary||cursor||compactId!=null||e.button!==0)return
  compactId=e.pointerId;compact.dataset.down='1';compact.setPointerCapture(compactId)
 }
 compact.onpointermove=e=>{if(e.pointerId===compactId&&!overCompact(e))delete compact.dataset.down}
 compact.onpointerup=e=>{
  if(e.pointerId!==compactId)return
  const ok=compact.dataset.down&&overCompact(e)
  clearCompact();if(ok)$('full').click()
 }
 compact.onpointercancel=compact.onlostpointercapture=e=>{if(e.pointerId===compactId)clearCompact()}
 compact.onclick=e=>{if(!e.detail&&!cursor&&flags.full)$('full').click()}
 window.onblur=()=>{clearCompact();if(cursor)end({pointerId:cursor.id},true)}
 document.onvisibilitychange=()=>{if(document.hidden){resetTouch();paused=true;draw()}}
 await Promise.all(Object.entries(imgs).map(async([key,url])=>{const img=new Image();img.src=url;await img.decode();im[key]=img}))
 boxButtons('modes',Object.entries(descriptions).map(([id,d])=>[id,d[0]]),start)
 boxButtons('sizes',layouts.map(a=>[a.id,a.id.replace('x','×')]),id=>select(layouts.find(a=>a.id===id)))
 for(const k of Object.keys(flags)){
  control(k,flags[k]);$(k).onclick=()=>{
   resetTouch()
   flags[k]=!flags[k]
   if(k==='wx'||k==='dy')flags[k==='wx'?'dy':'wx']=false
   for(const [id,v]of Object.entries(flags))control(id,v)
   fit();draw()
   if(k==='full'&&flags.full)window.scrollTo(0,0)
  }
 }
 $('seek').oninput=e=>jump(e.target.value)
 $('play').onclick=toggle;$('again').onclick=()=>start(mode)
 window.onresize=()=>{
  resetTouch()
  const same=match()
  if(same&&flags.full)select(same)
  else{fit();draw()}
 }
 systemMotion.onchange=e=>{
  resetTouch();flags.low=e.matches;control('low',flags.low);draw()
 }
 select(o);start('try');$('loading').hidden=true
 document.body.dataset.ready='1';requestAnimationFrame(advance)
})().catch(e=>{document.getElementById('loading').textContent='校样未能载入，请用支持 WebP 的浏览器打开。';console.error(e)})
