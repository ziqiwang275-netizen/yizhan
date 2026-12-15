'use strict'
;(()=>{
 const T=Tour26,U=UI17,$=id=>document.getElementById(id)
 const canvas=$('screen'),stage=$('stage'),ctx=canvas.getContext('2d')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 const read=async src=>{const img=new Image();img.src=src;await img.decode();return img}
 const on=id=>$(id).getAttribute('aria-pressed')==='true'
 let v,gesture,hand,serial=0,raf=0,last=0,until=0,lastKeys='',primary
 function message(text){if($('status').textContent!==text)$('status').textContent=text}
 function sidebar(){
  const {id,kind,u,page,practice:c}=v
  $('name').textContent=page.title
  let note=page.note
  primary=null
  const action=(label,fn)=>{primary=fn;$('primary').textContent=label}
  const tap=(key,title)=>action(title,()=>confirm(key))
  const jump=(id,title)=>action(title,()=>open(id,u))
  if(kind==='home'){
   note={challenge:'点「选关分拣」，选择第 1 关。沿十站路线完成分拣，最后查看自己的练习回执。',daily:'进入今日榜，试按今日挑战。局内为开场样本，可另看每日成绩。',relax:'查看解压分拣。暂停可换档或结束整理，收工单为示例。'}[u.mode]
   tap('start',{challenge:'进入选关',daily:'查看今日榜',relax:'开始解压'}[u.mode])
  }else if(kind==='levels'){
   note='选择第一关开始练习。练习路线会跳到有新操作的关卡，不改变关卡解锁状态。'
   jump('L1','开始第 1 关')
  }else if(v.paused)tap('resume','继续分拣')
  else if(c){
   if(c.s.phase==='done')tap('nextDrill',v.nextLabel)
   else tap('pause','暂停练习')
  }else if(kind==='slip')tap('restartTour','再练一轮')
  else if(v.expanded)tap('closeStats','收起明细')
  else if(kind==='results')tap('stats','查看明细')
  else if(v.trial?.modal||v.trial?.pick)action('取消操作',()=>confirm(v.trial.pick?'outside':'cancel'))
  else if(u.rehearsal&&id==='props')tap('returnDrill','返回练习')
  else if(id==='tournament')jump('ranking','每日成绩样本')
  else if(id==='relax')jump('done','收工样本')
  else if(id==='daily')tap('challenge','今日挑战')
  else if(kind==='game')tap('pause','分拣暂停')
  else jump('L1','试试分拣')
  $('note').textContent=note
  $('primary').disabled=!!v.pending
  $('win').disabled=!!v.pending
  $('slip').disabled=!u.visits.length
  $('progress').textContent=u.visits.length+' / 10 站'
  for(const b of $('journey').children){
   const done=u.visits.some(x=>x.id===b.dataset.id)
   b.classList.toggle('done',done)
   b.setAttribute('aria-current',String(b.dataset.id===id))
   b.lastChild.textContent=b.dataset.title+(done?' ✓':'')
  }
 }
 function draw(){
  if(!v)return
  v.low=on('low');v.showHot=on('hot')
  v.depths=gesture.frame(v.clock,v.low)
  T.paint(ctx,v)
  const c=v.practice,info=c?.info()
  const key=v.targets.map(t=>t.id+t.label+t.enabled).join('|')+v.paused+v.u.mode+v.pending+v.expanded+c?.s.phase
  if(key!==lastKeys){
   lastKeys=key;sidebar()
   $('keys').replaceChildren(...v.targets.map(t=>{
    const b=document.createElement('button');b.textContent=t.label;b.disabled=!t.enabled
    b.dataset.key=t.id;b.onclick=()=>{if(!hand)confirm(t.id)};return b
   }))
  }
  for(const b of $('keys').children)b.dataset.rect=v.targets.find(t=>t.id===b.dataset.key).rect.join(',')
  canvas.classList.toggle('drag',!!c&&!v.paused)
  Object.assign(stage.dataset,{page:v.id,phase:info?.phase||'',step:info?.step??'',paused:!!v.paused,
   goal:info?.goal||'',touch:info?.touch||'',held:!!info?.held,outcome:info?.outcome||'',returning:!!info?.returning,
   packed:info?.packed??'',score:info?.score??'',now:c?.s.now??'',ticket:c?.stats?.ticket?.sum??'',visits:v.u.visits.length})
  message(v.pending?'处理中…':v.paused?'已暂停，练习时间和动画同时停住':v.hint||v.message||c?.line||
   (v.kind==='slip'?'练习结束，回到首页可重新选择模式':v.kind==='home'?'可直接点击画面内的按钮':'当前为独立样本'))
 }
 function wake(){
  if(!raf&&v&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}
 }
 function loop(now){
  raf=0
  if(!v||document.hidden)return
  const dt=Math.max(0,Math.min(80,now-last));last=now
  const next=T.advance(v,dt)
  if(next){open(next,v.u);return}
  draw()
  if(hand||v.depths.size||v.clock<until||T.awake(v))raf=requestAnimationFrame(loop)
 }
 function cancel(redraw=true){
  const prev=hand;hand=null
  if(!v)return
  if(prev?.manual)v.practice.cancel()
  gesture.cancel(v.clock,v.low,true)
  if(prev&&canvas.hasPointerCapture(prev.token))canvas.releasePointerCapture(prev.token)
  if(redraw){draw();wake()}
 }
 async function open(id,u=T.preset(id),keep){
  cancel(false);cancelAnimationFrame(raf);raf=0;until=0
  const k=++serial
  v=null;primary=null;lastKeys='';stage.dataset.page=''
  $('keys').replaceChildren();$('loading').hidden=false;$('loading').textContent='正在准备驿站…'
  $('win').disabled=true
  try{
   const model=await T.load(id,+$('win').value,read,make,structuredClone(u),keep)
   if(k!==serial)return
   v=model
   const {W,H}=v.o
   stage.style.setProperty('--width',W+'px');stage.style.setProperty('--ratio',W/H)
   canvas.width=W*2;canvas.height=H*2;ctx.setTransform(2,0,0,2,0,0)
   gesture=B11Contact.create({targets:()=>v?.targets||[],confirm})
   $('loading').hidden=true
   draw();wake()
   history.replaceState(null,'','#'+(id==='selected'?'levels':id==='slip'?'home':id))
   if(innerWidth<=790)stage.scrollIntoView({block:'start'})
  }catch(e){
   if(k!==serial)return
   $('loading').hidden=false;$('loading').textContent='无法载入此页，请切换练习或重新打开。'
   console.error(e)
  }
 }
 function confirm(k){
  if(!v||v.pending)return
  const model=v,next=T.perform(v,k)
  if(next){queueMicrotask(()=>{if(v===model)open(next,model.u)});return}
  until=v.clock+300;draw();wake()
 }
 function point(e){
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left)*v.o.W/r.width,(e.clientY-r.top)*v.o.H/r.height]
 }
 canvas.onpointerdown=e=>{
  if(!v||hand||v.pending||!e.isPrimary||e.button!==0)return
  if(v.ui20.active){v.ui20.cancel();draw()}
  const p=point(e),t=U.hit(v,...p)
  if(v.practice&&!v.paused&&v.practice.begin(p))hand={token:e.pointerId,manual:true}
  else if(t?.id==='outside')hand={token:e.pointerId,outside:true}
  else if(t&&gesture.begin(e.pointerId,t.id,v.clock,v.low))hand={token:e.pointerId,key:t.id}
  if(!hand)return
  canvas.setPointerCapture(e.pointerId);draw();wake()
 }
 canvas.onpointermove=canvas.onpointerup=e=>{
  if(!v||hand?.token!==e.pointerId)return
  const up=e.type==='pointerup',trail=[...(e.getCoalescedEvents?.()||[]),e].map(point)
  if(hand.manual){
   for(const p of trail)v.practice.move(p)
   if(up){hand=null;v.practice.end()}
  }else if(hand.outside){
   if(up){hand=null;confirm('outside')}
  }else{
   const ok=trail.every(p=>U.hit(v,...p)?.id===hand.key)
   if(!ok||up){hand=null;gesture.end(e.pointerId,v.clock,v.low,ok)}
  }
  draw();wake()
 }
 canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(hand?.token===e.pointerId)cancel()}
 window.addEventListener('blur',()=>cancel())
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancel();cancelAnimationFrame(raf);raf=0}
  else wake()
 })
 window.addEventListener('keydown',e=>{
  if(!v||e.key!=='Escape'||e.repeat)return
  if(hand){cancel();return}
  const k=['closeStats','cancel','resume','pause','back'].find(id=>v.targets.some(a=>a.id===id))
  if(k)confirm(k)
 })
 for(const {id,n,title}of T.steps){
  const b=document.createElement('button')
  b.dataset.id=id;b.dataset.title=title
  const badge=document.createElement('b');badge.textContent=n
  b.append(badge,document.createTextNode(title));b.onclick=()=>open(id,v?.u)
  $('journey').append(b)
 }
 for(const p of Routes17.pages.filter(p=>!p.n&&!['lesson','rush','rack'].includes(p.id))){
  $('visit').add(new Option(p.group+' · '+p.title,p.id))
 }
 $('visit').onchange=e=>{const id=e.target.value;if(id)open(id);e.target.value=''}
 $('primary').onclick=()=>{if(!hand)primary?.()}
 $('home').onclick=()=>{
  if(!v)return open('home')
  const u={...v.u};delete u.rehearsal
  open('home',u)
 }
 $('slip').onclick=()=>{if(v?.u.visits.length)open('slip',v.u)}
 $('restart').onclick=()=>open('L1')
 $('win').onchange=()=>{if(v&&!v.pending)open(v.id,v.u,v)}
 for(const key of ['hot','low'])$(key).onclick=()=>{cancel(false);$(key).setAttribute('aria-pressed',!on(key));draw();wake()}
 reduced.onchange=()=>{$('low').setAttribute('aria-pressed',reduced.matches);cancel()}
 async function init(){
  $('low').setAttribute('aria-pressed',reduced.matches)
  const ratio=innerWidth/innerHeight
  const wins=OpeningData.windows
  wins.forEach((sz,i)=>$('win').add(new Option(sz.replace('x',' × '),i)))
  const exact=wins.indexOf(innerWidth+'x'+innerHeight)
  $('win').value=String(exact>=0?exact:innerWidth>790?1:ratio>.51?0:ratio<.45?3:1)
  await document.fonts.load('700 16px "Yizhan Round"')
  const id=location.hash.slice(1)
  open(Object.hasOwn(Routes17.pagesById,id)&&id!=='selected'?id:'home')
 }
 init().catch(e=>{console.error(e);$('loading').textContent='未能读取本地字库。'})
})()
