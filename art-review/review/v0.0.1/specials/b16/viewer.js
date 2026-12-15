'use strict'
;(()=>{
 const $=id=>document.getElementById(id),win=$('win'),time=$('time'),bench=$('bench'),pref=matchMedia('(prefers-reduced-motion:reduce)'),mobile=matchMedia('(max-width:980px)')
 const surfaces=[$('old'),$('art')],make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 const pressed=k=>$(k).ariaPressed==='true'
 let v,s,serial=0,raf=0,play=false,at=0,poster=true,last=0,mode,ui,gesture,contact,live=false,now=0,until=0
 function stop(){cancelAnimationFrame(raf);raf=0;play=false;$('play').textContent='回放'}
 function scrollTop(){if(mobile.matches)bench.scrollIntoView({block:'start'})}
 function scale(){
  const c=$('right').hidden?surfaces[0]:surfaces[1]
  const pct=Math.round(c.getBoundingClientRect().width*200/c.width)
  $('scale').textContent=pct+'%';bench.dataset.scale=pct
 }
 function paint(){
  if(!v)return
  const low=pressed('low')
  const depths=live?gesture.frame(now,low):null
  if(live&&ui.a)ui.a.depths=depths
  const state=live?{a:ui.a,depths}:null
  for(const [i,c]of surfaces.entries()){
   if(c.parentElement.hidden)continue
   const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height)
   const a=B16.draw(g,v,at,low,!!i,state)
   c.dataset.mode=a.modal||a.home||(a.pick?'pick':'board')
   c.dataset.score=a.score??0
  }
  time.value=at;$('clock').textContent=(at/1000).toFixed(2)+' s'
  const a=ui.a
  const status=live?(!v.r?v.art.status().note:
   a.modal?'选择获取方式 · 仅供试按':a.pick?'点击有货的列，再核对发货回执':
   (a.notice||'请选择道具')+'　·　模拟余额 '+a.ads+' 次'):play?'正在回放':'定格 · '+(s.trial||!v.r?'可以试按':'点画面回放')
  if($('status').textContent!==status)$('status').textContent=status
  Object.assign(bench.dataset,{at,live,modal:a?.modal||'',stock:a?.stock??'',ads:a?.ads??'',pick:a?.pick||false,confirm:gesture.confirmed})
 }
 function frame(t){
  raf=0
  if(!v)return
  const dt=Math.max(0,t-last);last=t
  if(play){at=Math.min(at+dt,s.end);if(at===s.end)stop()}
  if(live){now+=dt;if(ui.a)PropArt.tick(ui.a,dt)}
  paint()
  if(play||live&&(contact||now<until||ui.a&&!ui.a.modal&&(ui.a.stall>0||ui.a.helper)))schedule()
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(frame)}
 function interrupt(){
  if(!contact)return
  const {c,id}=contact;contact=null
  gesture.cancel(now,pressed('low'),true)
  if(c.hasPointerCapture(id))c.releasePointerCapture(id)
  paint()
 }
 function init(){
  ui=B16.model(v);now=0;until=0
  if(s.id==='props')Object.assign(ui.a,PropArt.make(v.art,$('preset').value))
  gesture=B11Contact.create(ui)
 }
 function seek(t,isPoster=false){
  if(!v)return
  interrupt();stop();at=t;poster=isPoster;live=false;init();paint()
 }
 function run(){
  if(!v)return
  if(play){stop();paint();return}
  seek(poster||at>=s.end||live?0:at)
  play=true;last=performance.now();$('play').textContent='暂停';scrollTop();schedule()
 }
 function layout(k){
  interrupt();mode=k
  bench.className=k==='pair'?'pair':'single'
  for(const name of ['single','base','pair'])$(name).ariaPressed=String(k===name)
  $('left').hidden=k==='single';$('right').hidden=k==='base'
  scale();paint()
 }
 async function open(id){
  interrupt();stop();v=null
  const token=++serial,i=+win.value,[w,h]=OpeningData.windows[i].split('x').map(Number)
  s=B16.scenes.find(q=>q.id===id)||B16.scenes.find(q=>q.id==='final')
  bench.dataset.ready='';$('status').textContent='准备分件…'
  $('title').textContent=s.title;$('hint').textContent=s.hint;time.max=s.end
  $('preset').hidden=s.id!=='props';$('preset').value='stock'
  for(const b of $('tiles').children)b.ariaPressed=String(b.dataset.id===s.id)
  bench.style.setProperty('--width',w+'px');bench.style.setProperty('--ratio',w/h)
  for(const c of surfaces){c.width=w*2;c.height=h*2;c.getContext('2d').setTransform(2,0,0,2,0,0)}
  try{
   const model=await B16.load(s,i,async src=>{const img=new Image();img.src=src;await img.decode();return img},make)
   if(serial!==token)return
   v=model;seek(s.poster,true);scale()
   bench.dataset.ready=s.id+'_'+i;history.replaceState(null,'','#'+s.id)
  }catch(err){if(token===serial){$('status').textContent='载入失败';console.error(err)}}
 }
 function hit(c,e){
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/(2*r.width),y=(e.clientY-r.top)*c.height/(2*r.height)
  return ui.targets().find(b=>SortMotion.hit(b.rect,x,y))?.id
 }
 for(const c of surfaces){
  c.onclick=()=>{if(v&&v.r&&!s.trial)run()}
  c.onpointerdown=e=>{
   if(!v||contact||e.button!==0||!e.isPrimary||v.r&&!s.trial)return
   if(!live){
    const snapshot=B16.demo(v,at,pressed('low'))
    stop();init()
    if(ui.a&&$('preset').value==='stock')Object.assign(ui.a,snapshot.a)
    live=true
   }
   const key=hit(c,e)
   if(!key||!gesture.begin(e.pointerId,key,now,pressed('low')))return
   c.setPointerCapture(e.pointerId);contact={c,id:e.pointerId,key}
   last=performance.now();paint();schedule()
  }
  c.onpointermove=c.onpointerup=e=>{
   if(contact?.id!==e.pointerId||contact.c!==c)return
   const ok=[...(e.getCoalescedEvents?.()||[]),e].every(a=>hit(c,a)===contact.key)
   if(!ok||e.type==='pointerup'){
    contact=null;gesture.end(e.pointerId,now,pressed('low'),ok);until=now+850
    paint();schedule()
   }
  }
  c.onpointercancel=c.onlostpointercapture=e=>{if(contact?.id===e.pointerId)interrupt()}
 }
 for(const k of ['single','base','pair'])$(k).onclick=()=>{layout(k);scrollTop()}
 for(const s of B16.scenes){
  const b=document.createElement('button');b.textContent=s.title;b.dataset.id=s.id
  b.onclick=()=>{open(s.id);scrollTop()};$('tiles').append(b)
 }
 function motion(low){interrupt();$('low').ariaPressed=String(low);paint()}
 $('low').onclick=()=>motion(!pressed('low'));pref.addEventListener('change',()=>motion(pref.matches))
 $('gray').onclick=()=>{interrupt();$('gray').ariaPressed=String(!pressed('gray'));bench.style.filter=pressed('gray')?'grayscale(1)':''}
 $('play').onclick=run;time.oninput=()=>seek(+time.value)
 $('reset').onclick=()=>{open(s.id);scrollTop()}
 $('preset').onchange=()=>{if(v){seek(0);live=true;paint();scrollTop()}}
 for(const k of ['blur','pagehide'])addEventListener(k,interrupt)
 addEventListener('resize',()=>{interrupt();scale()})
 mobile.addEventListener('change',()=>layout(mobile.matches?'single':'pair'))
 document.addEventListener('visibilitychange',()=>{if(document.hidden){interrupt();stop()}else{last=performance.now();if(live)schedule()}})
 OpeningData.windows.forEach((name,i)=>win.add(new Option(name.replace('x',' × '),i)))
 const i=OpeningData.windows.indexOf(innerWidth+'x'+innerHeight)
 win.value=String(i<0?1:i);win.onchange=()=>{open(s.id);scrollTop()}
 motion(pref.matches);layout(mobile.matches?'single':'pair');open(location.hash.slice(1))
})()
