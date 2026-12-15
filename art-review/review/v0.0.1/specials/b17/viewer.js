'use strict'
;(()=>{
 const $=k=>document.getElementById(k),screen=$('screen'),stage=$('stage'),group=$('group'),win=$('win')
 const mobile=matchMedia('(max-width:995px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 const read=async f=>{const a=new Image();a.src=f;await a.decode();return a}
 const mark=(k,p)=>$(k).setAttribute('aria-pressed',String(p))
 const on=k=>$(k).getAttribute('aria-pressed')==='true'
 const {pages,pagesById,load,preset}=Routes17
 let v,serial=0,raf=0,last=0,finger,gesture,keyList='',wake=0,current='home',entry
 function transition(duration){
  entry?.cancel()
  if(v.ui20||v.low||document.hidden||!screen.animate)return
  entry=screen.animate([{opacity:.82},{opacity:1}],{duration,easing:'ease-out'})
 }
 function menu(){
  const name=group.value
  $('scenes').replaceChildren(...pages.filter(p=>p.group===name).map(p=>{
   const b=document.createElement('button');b.textContent=p.title;b.dataset.id=p.id
   b.setAttribute('aria-pressed',String(current===p.id));b.onclick=()=>open(p.id)
   return b
  }))
 }
 function paint(){
  if(!v)return
  v.showHot=on('hot');v.low=on('low');v.compact=mobile.matches&&!on('pair')
  if(!v.pending)v.depths=gesture.frame(v.clock,v.low)
  else v.depths=new Map()
  if(on('pair'))UI17.paint($('original').getContext('2d'),v,true)
  UI17.paint(screen.getContext('2d'),v)
  if(v.ui20)stage.dataset.fx=v.ui20.active?v.ui20.name:''
  if(v.trial?.pick&&!v.paused)v.targets.push({id:'outside',rect:[0,0,v.o.W,v.o.H],enabled:true,label:'取消选列'})
  const keys=v.targets.map(t=>[t.id,t.label,t.enabled,t.rect].join()).join('|')
  if(keys!==keyList){
   keyList=keys
   $('keys').replaceChildren(...v.targets.map(t=>{
    const b=document.createElement('button');b.textContent=t.label;b.disabled=!t.enabled
    b.onclick=()=>{if(v)confirm(t.id)};b.dataset.key=t.id;b.dataset.rect=t.rect.join(',')
    return b
   }))
  }
  screen.classList.toggle('drag',v.practice?!v.paused:v.compact&&v.targets.some(t=>t.id==='parcel'))
  const trial=v.trial
  const line=v.pending?'处理中，请稍候':v.hint||v.message||(v.paused?'分拣已暂停':v.landed?'放对了，西区纸箱已落位':v.miss?'没有放对，试着把「西」放到西区':trial?.pick?'选择有货列，点空白处取消':trial?.modal?'试按领取单上的操作':v.expanded?'完整统计 · 可合上返回':v.play?'正在回放':v.kind==='home'?'当前选择 · '+{challenge:'挑战模式',daily:'每日无尽',relax:'解压模式'}[v.u.mode]:v.targets.length?'点击精修画面试按':'当前为反馈定格')
  const status=v.practice&&!v.paused?v.practice.line:line
  if($('status').textContent!==status)$('status').textContent=status
  Object.assign(stage.dataset,{at:v.time,mode:v.u.mode,cash:v.u.cash,praise:v.u.praise,expanded:!!v.expanded,pending:v.pending||'',paused:!!v.paused,stock:trial?.stock??'',ads:trial?.ads??'',pick:!!trial?.pick,landed:!!v.landed,miss:!!v.miss,modal:trial?.modal||'',chapter:v.u.chapter,detail:!!v.u.detail,selected:v.u.selected||'',signed:v.u.signed})
  win.disabled=!!v.pending
  $('time').value=v.time;$('stamp').value=(v.time/1000).toFixed(2)+' s';$('play').textContent=v.play?'停住':v.started&&v.time<+$('time').max?'继续':'回放'
  $('timeline').hidden=!!v.practice||!(v.kind==='home'||(v.kind==='game'&&!trial&&!v.paused))
  if(v.practice)Object.assign(stage.dataset,v.practice.info())
 }
 function schedule(from=performance.now()){
  if(!raf&&!document.hidden&&v){
   last=from;raf=requestAnimationFrame(loop)
  }
 }
 function loop(t){
  raf=0
  if(!v||document.hidden)return
  const dt=Math.max(0,t-last)
  const dest=UI17.advance(v,dt)
  if(dest){open(dest,v.u);return}
  if(v.play){
   v.time=Math.min(+$('time').max,v.time+dt)
   if(v.time>=+$('time').max)v.play=false
  }
  paint()
  const a=v.trial
  if(v.ui20?.active||v.play||v.clock<wake||v.until||v.pending||finger||v.depths.size||(!v.paused&&(v.practice?.moving()||a&&!a.modal&&(a.stall||a.pack&&a.clock-a.pack.time<1300))))schedule(t)
 }
 function scroll(){if(mobile.matches)stage.scrollIntoView({block:'start'})}
 function resize(){
  stage.classList.toggle('pair',on('pair'));$('before').hidden=!on('pair')
  $('ratio').textContent=Math.round(200*screen.getBoundingClientRect().width/screen.width)+'%'
 }
 function interrupt(redraw=true){
  entry?.cancel()
  if(!v)return
  const f=finger;finger=null;v.drag=null;v.correct=false
  v.ui20?.cancel()
  if(f?.manual){v.practice.cancel();schedule()}
  gesture.cancel(v.clock,v.low,true)
  if(f&&screen.hasPointerCapture(f.token))screen.releasePointerCapture(f.token)
  if(redraw!==false)paint()
 }
 async function open(id,u=preset(id),keep=null,restart=false){
  if(!Object.hasOwn(pagesById,id)||id==='selected'&&!u.level){id='home';u=preset(id)}
  interrupt(!v?.ui20);cancelAnimationFrame(raf);raf=0;wake=0;v=null
  const i=+win.value,key=id+'_'+i,k=++serial
  keyList='';$('keys').replaceChildren();$('timeline').hidden=true;win.disabled=true
  current=id;stage.dataset.ready='';$('status').textContent='正在准备画面…'
  for(const name of ['phase','step','outcome','touch','goal','held','returning','score','packed'])delete stage.dataset[name]
  const page=pagesById[id]
  group.value=page.group;menu()
  try{
   const view=await load(id,i,read,make,u,keep)
   if(serial!==k)return
   v=view
   if(keep){
    for(const prop of ['clock','time','started','play','paused','restart','landed','miss','trial','expanded','resumed','message','hint','warn','until'])v[prop]=keep[prop]
   }else if(restart&&v.kind==='game'&&!v.trial&&!v.practice){
    v.time=0;v.started=true;v.play=true
   }
   const {W,H}=v.o
   $('name').textContent=id==='selected'?'第 '+u.level+' 关':id==='levels'?'第 '+u.chapter+' 章 · 选关':page.title
   $('note').textContent=page.note
   $('source').textContent=({home:'B16',station:'B08',catalog:'B08',levels:'B07',dialogs:'B07',results:'B07'})[v.kind]||(v.game.scene?'B16':'开场')
   $('time').max=v.scene?.end||4500
   if(v.ui20)$('source').textContent='B18 + B19'
   stage.style.setProperty('--w',W+'px');stage.style.setProperty('--aspect',W/H)
   for(const c of [screen,$('original')]){c.width=2*W;c.height=2*H;c.getContext('2d').setTransform(2,0,0,2,0,0)}
   gesture=B11Contact.create({targets:()=>v?.targets||[],confirm})
   resize();paint();stage.dataset.ready=key
   if(!keep&&k>1)transition(165)
   if(keep||v.play||v.practice||v.ui20?.active)schedule()
   history.replaceState(null,'','#'+(id==='selected'?'levels':id));scroll()
  }catch(e){if(serial===k){win.disabled=false;$('status').textContent='无法载入画面 · '+e.message;console.error(e)}}
 }
 function confirm(k){
  if(k==='parcel'&&!v.drag)v.correct=true
  if(k==='overview'){mark('pair',true);resize();paint();scroll();return}
  const model=v
  const next=UI17.perform(model,k)
  if(next){queueMicrotask(()=>{if(v===model)open(next,model.u,null,k==='retry'||k==='switch'||k==='again')});return}
  if(['stats','closeStats','pause','resume','cancel'].includes(k)||model.trial?.modal)transition(120)
  wake=model.clock+850;paint();schedule()
 }
 const coords=e=>{
  const r=screen.getBoundingClientRect()
  return [(e.clientX-r.left)*v.o.W/r.width,(e.clientY-r.top)*v.o.H/r.height]
 }
 screen.onpointerdown=e=>{
  if(!v||finger||v.pending||!e.isPrimary||e.button!==0)return
  entry?.cancel()
  const p=coords(e),hit=UI17.hit(v,...p)
  if(v.ui20?.active){v.ui20.cancel();paint()}
  if(v.practice&&!v.paused&&v.practice.begin(p)){
   finger={token:e.pointerId,manual:true}
   screen.setPointerCapture(e.pointerId);paint();schedule();return
  }
  if(!hit)return
  if(!gesture.begin(e.pointerId,hit.id,v.clock,v.low))return
  finger={token:e.pointerId,id:hit.id}
  if(hit.id==='parcel'){v.drag=p;v.play=false}
  screen.setPointerCapture(e.pointerId);paint();schedule()
 }
 screen.onpointerup=screen.onpointermove=e=>{
  if(finger?.token!==e.pointerId||!v)return
  const p=coords(e),k=finger.id
  if(finger.manual){
   for(const a of e.getCoalescedEvents?.()||[])v.practice.move(coords(a))
   v.practice.move(p)
   if(e.type==='pointerup'){finger=null;v.practice.end()}
   paint();schedule();return
  }
  if(k==='parcel'){
   v.drag=p;v.correct=UI17.contains(v.goal,...p)
   if(e.type==='pointermove'){paint();return}
  }
  const ok=k==='parcel'||[...(e.getCoalescedEvents?.()||[]),e].every(a=>UI17.hit(v,...coords(a))?.id===k)
  if(!ok||e.type==='pointerup'){
   finger=null
   gesture.end(e.pointerId,v.clock,v.low,ok);wake=v.clock+850
   paint();schedule()
  }
 }
 screen.onpointercancel=screen.onlostpointercapture=e=>{if(finger?.token===e.pointerId)interrupt()}
 function play(){
  if(!v||v.paused||v.trial)return
  interrupt()
  if(!v.play&&(!v.started||v.time>=+$('time').max)){v.landed=false;v.miss=false;v.time=0}
  v.started=true
  v.play=!v.play;paint();schedule()
 }
 $('time').oninput=e=>{
  if(!v||v.trial||v.paused)return
  const at=e.target.valueAsNumber
  interrupt();v.landed=false;v.miss=false;v.play=false;v.started=true;v.time=at;paint()
 }
 $('play').onclick=()=>{play();scroll()}
 $('reset').onclick=()=>open(current==='selected'?'levels':current)
 for(const b of document.querySelectorAll('[data-jump]'))b.onclick=()=>open(b.dataset.jump)
 $('home').onclick=()=>open('home',v?.u)
 $('pair').onclick=()=>{interrupt();mark('pair',!on('pair'));resize();paint();scroll()}
 for(const k of ['low','hot'])$(k).onclick=()=>{interrupt();mark(k,!on(k));paint();scroll()}
 group.onchange=()=>{open(pages.find(p=>p.group===group.value).id)}
 win.onchange=()=>{if(v&&!v.pending)open(current,v.u,v)}
 addEventListener('blur',interrupt)
 addEventListener('resize',()=>{interrupt();resize()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){interrupt();cancelAnimationFrame(raf);raf=0}else schedule()})
 mobile.addEventListener('change',()=>{mark('pair',!mobile.matches);resize();paint()})
 reduced.addEventListener('change',()=>{interrupt();mark('low',reduced.matches);paint()})
 async function init(){
  const stream=new Blob([Uint8Array.from(atob(B17Face.bytes),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))
  const face=new FontFace('Yizhan Round',await new Response(stream).arrayBuffer(),{weight:'700'})
  document.fonts.add(await face.load())
  for(const s of new Set(pages.map(p=>p.group)))group.add(new Option(s,s))
  OpeningData.windows.forEach((w,i)=>win.add(new Option(w.replace('x',' × '),i)))
  const i=OpeningData.windows.indexOf(innerWidth+'x'+innerHeight)
  win.value=String(i<0?1:i)
  mark('pair',!mobile.matches);mark('low',reduced.matches);mark('hot',false)
  await open(location.hash.slice(1)||'home')
 }
 init().catch(e=>{$('status').textContent='字库初始化失败 · '+e.message;console.error(e)})
})()
