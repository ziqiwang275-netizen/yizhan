'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),c=stage.querySelector('canvas'),g=c.getContext('2d')
 const fx=ResultSheet,motion=ButtonFX,{images,screens,data}=DATA,im={}
 await Promise.all(Object.entries(images).map(async([k,url])=>{
  const pic=new Image();pic.src=url;await pic.decode();im[k]=pic
 }))
 const sample=$('sample'),size=$('size'),low=$('low'),mq=matchMedia('(prefers-reduced-motion: reduce)')
 low.checked=mq.matches
 const small=()=>innerWidth<=780,dist=o=>Math.hypot(o.W-innerWidth,o.H-innerHeight)
 for(const [i,o]of screens.entries())size.add(new Option(o.W+' × '+o.H,String(i)))
 size.value=small()?screens.indexOf(screens.reduce((a,b)=>dist(a)<=dist(b)?a:b)):1
 for(const d of Object.values(data))sample.add(new Option(d.label,d.id))
 sample.value=Object.hasOwn(data,location.hash.slice(1))?location.hash.slice(1):'win'
 const sessions=new Map(),keys=new Map(),now=()=>performance.now()
 let o,d,s,started=0,skipped=false,credit=-1e5,leave=-1e5,destination='',ticket=0,serial=0,owner=null,frameId=0,flip=-1e5,press=''
 let animation={from:0,to:0,t:0},view,pending=0
 const progress=()=>low.checked||skipped?1550:now()-started
 const status=()=>{
  const state=s.claim
  if(destination)return destination+' · 仅示意去向'
  if(state==='pending')return '模拟等待中，暂未加发钞票'
  if(state==='claimed')return '模拟双倍已到账，额外获得 '+d.cash+' 钞票'
  if(state==='error'||state==='cancelled')return (state==='error'?'模拟未能播放':'模拟已取消')+'，钞票未增加，可以重试'
  if(d.mode==='daily')return '今日最佳决定榜上名次，本局得分决定段位'
  if(d.mode==='relax')return '主动收工，保留累计整理量'
  if(d.gap)return '还缺 '+d.gap+' 颗星章，重玩可提高成绩'
  if(d.last)return '通关全部 99 关，可以查看每日榜'
  return '第 '+d.level+' 关 · '+(d.s.cleared?'已获 '+d.s.stars+' 枚星章':d.s.failed?'爆仓失利':'时间到，未达 B 线')
 }
 function draw(){
  cancelAnimationFrame(frameId)
  const t=now(),push=low.checked?Number(!!press&&motion.running(animation,t)||animation.to===1):motion.value(animation,t)
  const elapsed=progress()
  view=fx.render(g,im,o,d,{low:low.checked,skip:skipped,t:elapsed,press,push,claim:s.claim,destination,
   closeMs:t-leave,creditAge:t-credit,flipMs:t-flip})
  for(const [id,color]of [['wx','#ffd040'],['dy','#45ecff']])if($(id).checked){
   g.save();g.fillStyle='#43262e56';g.fillRect(0,0,o.W,o.inset);g.fillRect(0,o.H-o.bottom,o.W,o.bottom)
   g.beginPath();g.roundRect(...o[id],18);g.strokeStyle=color;g.lineWidth=2;g.fillStyle=color+'65';g.fill();g.stroke();g.restore()
  }
  stage.classList.toggle('show',$('hits').checked);c.style.filter=$('mono').checked?'grayscale(1)':''
  Object.assign(stage.dataset,{id:d.id,mode:d.mode,serial,claim:s.claim,stars:view.stars,cash:view.reward.amount,
   total:view.reward.total,low:low.checked,press:push>0?press:'',skip:skipped,done:elapsed>=1450,
   destination,rows:view.rows,credits:s.credits,ticket,pose:view.pose})
  for(const b of view.targets){
   const el=keys.get(b.act)
   if(el){el.disabled=!b.enabled||!!destination;el.setAttribute('aria-label',b.caption)}
  }
  const note=status()
  if($('notice').textContent!==note)$('notice').textContent=note
  if((!low.checked&&(elapsed<1450||t-credit<340||t-leave<200||t-flip<226))||motion.running(animation,t))frameId=requestAnimationFrame(draw)
 }
 function cancel(reset=false){
  const rec=owner;owner=null
  if(rec?.el.hasPointerCapture(rec.pid))rec.el.releasePointerCapture(rec.pid)
  animation=reset?{from:0,to:0,t:0}:motion.retarget(animation,false,now())
  if(reset)press=''
 }
 function flush(){
  clearTimeout(pending)
  if(s?.claim==='pending')s.claim='cancelled'
  pending=0;cancel(true);destination='';leave=credit=flip=-1e5
 }
 function mount(fresh=false,turn=false){
  flush()
  o=screens[+size.value];d=data[sample.value]
  if(fresh)sessions.delete(d.id)
  skipped=sessions.has(d.id)||low.checked
  if(!sessions.has(d.id)){ticket++;sessions.set(d.id,{claim:'ready',credits:0})}
  s=sessions.get(d.id)
  stage.querySelectorAll('button').forEach(el=>el.remove());keys.clear()
  const k=small()?Math.min(1,innerWidth/o.W):Math.min(1,innerWidth*.47/o.W,(Math.max(420,innerHeight)-36)/o.H)
  stage.style.width=o.W*k+'px';stage.style.height=o.H*k+'px'
  c.width=o.W*2;c.height=o.H*2;g.setTransform(2,0,0,2,0,0)
  started=now()
  if(turn)flip=started
  draw()
  for(const t of view.targets){
   const el=document.createElement('button'),[x,y,w,h]=t.rect
   el.dataset.act=t.act;el.setAttribute('aria-label',t.caption)
   Object.assign(el.style,{left:x/o.W*100+'%',top:y/o.H*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
   keys.set(t.act,el);stage.append(el)
   el.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||owner||el.disabled||destination)return
    e.preventDefault();el.setPointerCapture(e.pointerId)
    owner={pid:e.pointerId,el}
    if(press!==t.act)animation={from:0,to:0,t:0}
    press=t.act;animation=motion.retarget(animation,true,now());skipped=true;flip=-1e5;draw()
   })
   const inside=e=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom}
   const abort=e=>{if(owner?.pid!==e.pointerId)return;cancel();draw()}
   el.addEventListener('pointermove',e=>{if(!inside(e))abort(e)})
   el.addEventListener('pointercancel',abort)
   el.addEventListener('lostpointercapture',abort)
   el.addEventListener('pointerup',e=>{
    if(e.pointerId!==owner?.pid)return
    if(!inside(e)){abort(e);return}
    owner=null;animation=motion.retarget(animation,false,now(),true)
    confirm(t)
   })
   el.addEventListener('click',e=>{
    if(e.detail||owner||el.disabled)return
    press=t.act;animation={from:1,to:0,t:now()};confirm(t)
   })
  }
  draw()
 }
 function confirm(b){
  if(destination||keys.get(b.act).disabled)return
  skipped=true;flip=-1e5
  if(b.act==='double'){
   if(!d.offer||['pending','claimed'].includes(s.claim))return
   serial++;s.claim='pending'
   const outcome=$('outcome').value,rec=s
   pending=setTimeout(()=>{
    if(s!==rec||rec.claim!=='pending')return
    rec.claim=outcome
    if(outcome==='claimed'){rec.credits++;credit=now()}
    draw()
   },1080)
  }else{
   serial++;flush();destination=b.caption;leave=now()
  }
  draw()
 }
 function recall(){
  flush();skipped=true;draw()
 }
 c.addEventListener('pointerdown',e=>{if(e.isPrimary&&!owner){if(destination)recall();else{skipped=true;flip=-1e5;draw()}}})
 sample.onchange=()=>{mount(false,true);history.replaceState(null,'','#'+sample.value);if(small())scrollTo(0,0)}
 size.onchange=()=>{mount();if(small())scrollTo(0,0)}
 $('reset').onclick=()=>{mount(true);if(small())scrollTo(0,0)}
 $('back').onclick=recall
 $('skip').onclick=()=>{skipped=true;flip=-1e5;draw()}
 for(const k of ['mono','hits','wx','dy'])$(k).onchange=draw
 low.onchange=()=>{cancel(true);skipped=true;draw()}
 mq.addEventListener('change',()=>{low.checked=mq.matches;low.onchange()})
 addEventListener('resize',()=>mount())
 addEventListener('blur',()=>{cancel(true);draw()})
 addEventListener('keydown',e=>{if(e.key==='Escape')recall()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel(true);skipped=true;draw()}})
 mount();document.body.dataset.ready='1'
})().catch(e=>{document.body.dataset.ready='error';console.error(e)})
