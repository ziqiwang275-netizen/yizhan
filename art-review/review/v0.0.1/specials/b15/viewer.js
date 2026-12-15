'use strict'
;(()=>{
 const $=id=>document.getElementById(id),p=$('phone'),g=p.getContext('2d'),M=SortMotion
 const size=$('size'),time=$('time'),low=$('low'),play=$('play'),pref=matchMedia('(prefers-reduced-motion: reduce)')
 const isLow=()=>low.ariaPressed==='true',make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 let v,scene,seq=0,frame,manual,held,back,press,playing=false,poster=true,last=0,shown=-1,at=0,raf=0
 const activate=()=>{if(!raf)raf=requestAnimationFrame(tick)}
 const home=()=>{if(innerWidth<=820)p.scrollIntoView({block:'start'})}
 function reset(){
  held=manual=back=press=null;playing=false;play.textContent='播放'
 }
 function cancel(){
  if(held&&manual)end(null)
  press=null
 }
 function jump(ms,start=false){
  reset();poster=start;at=ms;paint()
 }
 function run(){
  if(!v)return
  if(playing){playing=false;play.textContent='继续';paint();return}
  if(poster||at>=scene.end)at=0
  reset();poster=false;playing=true;play.textContent='暂停';last=performance.now();shown=-1;home();activate()
 }
 function tick(now){
  raf=0
  if(!v)return
  if(playing){
   at=Math.min(scene.end,at+Math.max(0,now-last)*Number($('speed').value));last=now
   if(at===scene.end){playing=false;play.textContent='重播'}
  }
  if(!playing||now-shown>=1000/Number($('fps').value)-1){
   paint(now);shown=now
  }
  if(held||back||playing)activate()
 }
 function paint(now=performance.now()){
  if(!v)return
  frame=manual||M.frame(v,Math.round(at),isLow())
  frame.paused=!playing
  if(held)held.b.pos=M.lift(v.o,held.b,held,now,isLow())
  if(back){
   const b=back.b
   b.pos=M.tuck(v.o,b,back,now,isLow())
   if(now-back.born>=back.duration)frame.back=back=null
  }
  const stats=SortPaint.draw(g,v,frame,$('finger').ariaPressed==='true',1000*Number($('speed').value)/Number($('fps').value))
  const small=p.classList.contains('small'),y=v.o.inset+2
  StageArt.plaque(g,5,y+1,62,35,['#276459','#123c36'])
  StageArt.label(g,small?'还原':'缩览',36,y+18,15,'#fff6d9',52)
  if(manual&&manual.result){
   const w=138,x=(v.o.W-w)/2
   StageArt.plaque(g,x,y+2,w,32,['#225f53','#113e37']);StageArt.label(g,manual.result,x+w/2,y+18,15,'#fff4d8',w-10)
  }
  const text=manual?(held?'试拖中':back?'正在回带':'定格试手'):playing?'回放中':'定格'
  if($('result').textContent!==text)$('result').textContent=text
  time.value=Math.round(at);$('clock').textContent=(at/1000).toFixed(2)+' s'
  Object.assign(p.dataset,{at:Math.round(at),zone:frame.hand?.zone??-1,score:frame.score,receipt:stats.ticket?.sum||0,
   held:held?.b.id??'',returning:back?.b.id??'',returnX:back?.b.pos.x??'',returnY:back?.b.pos.y??'',outcome:manual?.result||''})
 }
 async function open(id){
  const token=++seq;reset();v=null;scene=M.scenes.find(s=>s.id===id)||M.scenes[0]
  p.dataset.ready='';$('result').textContent='正在备货'
  const cfg=M.prepare(scene.id,+size.value),files={}
  const {W,H}=cfg.o
  p.width=W*2;p.height=H*2;p.style.setProperty('--w',W+'px');g.setTransform(2,0,0,2,0,0)
  $('title').textContent='第 '+scene.id+' 关 · '+scene.title;$('hint').textContent=scene.hint
  for(const b of $('list').children)b.ariaPressed=String(+b.dataset.id===scene.id)
  time.max=scene.end;$('marks').replaceChildren()
  for(const ms of scene.marks){
   const b=document.createElement('button');b.textContent=(ms/1000).toFixed(2);b.onclick=()=>{jump(ms);home()};$('marks').append(b)
  }
  try{
   await Promise.all(cfg.paths.map(async src=>{const im=new Image();im.src='../../../../../'+src;await im.decode();files[src]=im}))
   if(token!==seq)return
   v=M.bind(cfg,files,make);jump(scene.poster,true)
   p.dataset.ready=scene.id+'_'+size.value;history.replaceState(null,'','#L'+scene.id)
  }catch(err){if(token===seq){$('result').textContent='载入失败';console.error(err)}}
 }
 function point(e){
  const r=p.getBoundingClientRect()
  return [(e.clientX-r.left)*v.o.W/r.width,(e.clientY-r.top)*v.o.H/r.height]
 }
 function control(x,y){
  const {W,inset,hud}=v.o
  return M.hit([4,inset-2,64,44],x,y)?'fit':M.hit([W-53,hud.y+Math.round(Math.max(48,hud.h*.61)/2)-24,48,48],x,y)?'play':''
 }
 function start(e){
  if(!v||held||press||!e.isPrimary||e.button!==0)return
  const [x,y]=point(e),cmd=control(x,y)
  if(cmd){press={id:e.pointerId,cmd};p.setPointerCapture(e.pointerId);return}
  const reach=v.o.W*94/1080
  let dist=reach,b
  for(const box of frame.boxes){
   const d=Math.hypot(x-box.pos.x,y-box.pos.y)
   if(d<dist&&box.pos.alpha!==0){dist=d;b=box}
  }
  if(!b)return
  playing=false;play.textContent='继续';poster=false
  if(back&&back.b!==b)back.b.pos=M.belt(v.o,back.b)
  manual=frame;manual.result='';manual.intro=false
  if(manual.hand&&manual.hand.b!==b)manual.hand.b.pos=M.belt(v.o,manual.hand.b)
  if(manual.back&&manual.back.b!==b)manual.back.b.pos=M.belt(v.o,manual.back.b)
  manual.back=back=null
  const now=performance.now()
  held=manual.hand={b,x,y,x0:x,y0:y,dx:0,born:now,moved:now,caught:b.pos,token:e.pointerId,zone:M.target(v.o,x,y)}
  p.setPointerCapture(e.pointerId);paint(now);activate()
 }
 function move(e){
  if(!v)return
  if(press&&press.id===e.pointerId&&[...(e.getCoalescedEvents?.()||[]),e].some(a=>control(...point(a))!==press.cmd))press=null
  if(!held||held.token!==e.pointerId)return
  const [x,y]=point(e)
  Object.assign(held,{dx:x-held.x,x,y,zone:M.target(v.o,x,y),moved:performance.now()})
  paint()
 }
 function end(e){
  if(!v)return
  if(e)move(e)
  if(e&&press?.id===e.pointerId){
   const cmd=press.cmd;press=null
   if(cmd==='play')run()
   else {p.classList.toggle('small');paint();home()}
   return
  }
  if(!held||(e&&held.token!==e.pointerId))return
  const {b}=held,z=e?held.zone:-1,now=performance.now(),lock=z>=0&&manual.lock?.z===z
  const full=z>=0&&manual.stock[z].length>=v.o.layout.cells[z].length
  const ok=!lock&&!full&&z!==-1&&(b.kind==='vip'?z>=0:b.z===z)
  manual.hand=held=null
  if(ok){
   manual.boxes=manual.boxes.filter(a=>a!==b)
   manual.result=z===-2?'✓ 送入异常箱':'✓ '+v.r.labels[z]+' 落位'
   if(z>=0){manual.stock[z].push(b.kind==='vip'?manual.stock[z][0]??(v.r.subItemMode?4*z:z):b.face);manual.land={z,at:manual.t,probe:true}}
   else manual.land={z,at:manual.t-170,probe:true}
  }else{
   if(z===-1&&!b.grace){b.grace=true;b.p=Math.max(0,b.p-v.s.grace)}
   manual.result=z===-1?'已取消 · 回带':lock?'正在加固':full?'已满 · 回带':'放错了 · 回带'
   back=manual.back={z,b,pos:b.pos,born:now,start:manual.t,duration:isLow()?125:z===-1?130:190}
  }
  paint(now);activate()
 }
 p.onpointerdown=start;p.onpointermove=move;p.onpointerup=end
 p.onlostpointercapture=p.onpointercancel=e=>{if(e.pointerId===held?.token||e.pointerId===press?.id)cancel()}
 for(const name of ['blur','resize','pagehide'])addEventListener(name,cancel)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();if(playing)run()}})
 function motion(value){cancel();low.ariaPressed=String(value);jump(at,poster)}
 low.ariaPressed=String(pref.matches);low.onclick=()=>motion(!isLow());pref.addEventListener('change',()=>motion(pref.matches))
 for(const name of ['gray','finger'])$(name).onclick=()=>{cancel();$(name).ariaPressed=String($(name).ariaPressed!=='true');p.style.filter=$('gray').ariaPressed==='true'?'grayscale(1)':'';paint()}
 time.oninput=()=>jump(+time.value);play.onclick=run;$('reset').onclick=()=>{jump(0);home()}
 OpeningData.windows.forEach((s,i)=>size.add(new Option(s.replace('x',' × '),i)))
 const index=OpeningData.windows.indexOf(innerWidth+'x'+innerHeight)
 size.value=String(index<0?1:index);size.onchange=()=>open(scene.id)
 for(const s of M.scenes){
  const b=document.createElement('button');b.textContent=s.id+'  '+s.title.split(' · ')[0];b.dataset.id=s.id
  b.onclick=()=>{open(s.id);home()};$('list').append(b)
 }
 open(Number(location.hash.slice(2)))
})()
