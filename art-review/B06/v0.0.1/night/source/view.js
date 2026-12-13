'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),g=stage.getContext('2d'),fx=NightFX
 const {imgs,layouts}=DATA,im={}
 await Promise.all(Object.entries(imgs).map(async([key,url])=>{
  const pic=new Image();pic.src=url;await pic.decode();im[key]=pic
 }))

 fx.unpack(im,DATA.atlas,(width,height)=>Object.assign(document.createElement('canvas'),{width,height}))
 const modes=fx.rows
 const distance=a=>Math.hypot(a.W-innerWidth,a.H-innerHeight)
 const sizes=layouts.open
 let index=innerWidth>780?1:sizes.indexOf(sizes.reduce((a,b)=>distance(a)<distance(b)?a:b))
 const systemMotion=matchMedia('(prefers-reduced-motion:reduce)')
 const flags={full:!distance(sizes[index]),low:systemMotion.matches,
   hits:false,gray:false,wx:false,dy:false}
 const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,v)=>a+(b-a)*v
 const ease=x=>(x=clamp(x),x*x*(3-2*x))
 const mark=(id,val)=>{for(const b of $(id).children)b.setAttribute('aria-pressed',b.dataset.key===String(val))}
 function buttons(id,items,fn){
  $(id).replaceChildren(...items.map(([key,text])=>{
   const b=document.createElement('button');b.textContent=text;b.dataset.key=key
   b.onclick=()=>fn(key);return b
  }))
 }


 let id=Object.hasOwn(modes,location.hash.slice(1))?location.hash.slice(1):'open'
 let item,o,q,info,t,now=0,last=0,trial,paused,cursor,back,live
 const pause=bindPreviewKey($('pause'),()=>!cursor&&!compact.busy(),toggle,draw)
 const compact=bindPreviewKey($('compact'),()=>!cursor&&!pause.busy(),()=>option('full'))
 function fit(){
  const small=innerWidth<=780,w=small?innerWidth:Math.min(innerWidth*.49,510)
  const h=small?innerHeight*.54:Math.max(260,innerHeight-40)
  const scale=Math.min(1,w/o.W,flags.full?1:h/o.H)
  stage.style.width=o.W*scale+'px';stage.style.height=o.H*scale+'px'
  stage.style.filter=flags.gray?'grayscale(1)':''
  $('compact').style.setProperty('--top',o.inset*scale+'px')
  $('ratio').textContent=Math.floor(scale*100)+'% · '+(scale===1?'原大':'缩览')
  $('full').textContent=flags.full?'缩览':'原大'
  document.body.classList.toggle('full',flags.full)
  for(const [key,v]of Object.entries(flags))$(key).setAttribute('aria-pressed',v)
  mark('sizes',index)
 }
 function option(k){
  if(k==='low')return motionChanged(!flags.low)
  resetTouch()
  flags[k]=!flags[k]
  if(k==='wx'||k==='dy')flags[k==='wx'?'dy':'wx']=false
  fit();draw()
  if(k==='full')window.scrollTo(0,0)
 }
 function inspect(){
  if(flags.hits){
   g.save();g.lineWidth=2;g.strokeStyle='#142d38'
   g.setLineDash([5,4]);g.strokeRect(...info.pause)
   if(t<q.land){
    if(info.visible)for(const r of o.layout.targets)g.strokeRect(...r)
    const {x,y}=info.box,r=o.W*94/1080,d=o.W*940/1080/14
    g.beginPath();g.rect(x-d,y-r,d*2,r*2);g.clip()
    for(const b of info.neighbors){
     const a=Math.atan2(b.y-y,b.x-x),q=Math.hypot(x-b.x,y-b.y)/2
     if(q>=r)continue
     g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.rect(-r,-r,r+q,2*r);g.restore();g.clip()
    }
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke()
    g.fillStyle='#0c655e35';g.fill()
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
  const box=info.box,age=now-p.born,travel=Math.hypot(p.x-p.x0,p.y-p.y0)
  const lift=flags.low?1:Math.max(clamp((age-60)/100),clamp(travel/12))
  const w=mix(box.w,box.w*(flags.low?1:1.07),lift)
  const h=w*.891*(flags.low?1:1-.055*Math.sin(Math.PI*clamp(age/60))*(1-lift))
  const x=Math.max(w*.54,Math.min(o.W-w*.54,mix(box.x,p.x,lift)))
  const free=SlotFX.lift(o,p.y,p.y-40,h*.55,p.target>=0&&o.rack.counts[p.target]===o.rack.rows-1,clamp((now-p.moved)/90))
  const angle=flags.low?0:p.turn*(1-clamp((now-p.moved)/80))
  return {x,y:mix(box.y,free,lift),w,h,angle,target:p.target,entered:now-p.entered}
 }
 function drag(){
  if(cursor&&!cursor.tap)return pose(cursor)
  if(!back)return
  const u=ease((now-back.born)/back.duration),box=fx.boxAt(o,id,t,live.graced)
  if(u>=1){back=null;return}
  if(flags.low)return {...box,alpha:u}
  const p={}
  for(const k of ['x','y','w','h','angle'])p[k]=mix(back.pos[k],box[k]||0,u)
  return p
 }
 function draw(){
  const p=trial?drag():null
  const view=trial?{...live,item,interactive:true,touch:cursor?.tap&&!cursor.lost,drag:p,back:!!back,mistake:back?.mistake,message:live.until>now}:{item}
  info=fx.render(g,im,o,id,t,flags.low,view,{paused,press:pause.depth(flags.low)})
  pause.place(o,info.pause);inspect()
  const finished=t>=q.duration
  $('pause').setAttribute('aria-label',finished?'重来':paused?'继续':'暂停')
  $('play').textContent=trial?'看回放':finished?'重播':paused?'继续':'暂停'
  $('again').textContent=trial?'重新试手':'自己试试'
  $('seek').value=Math.round(t);$('clock').textContent=(t/1000).toFixed(3)+' s'
  $('status').textContent=finished?'演示结束':paused?'已暂停':trial?'自己试试':'回放中'
  const step=info.step
  if(id==='scan'){
   const val=info.visible?String(item):''
   if($('goods').value!==val||$('goods').length!==1){
    $('goods').replaceChildren(new Option(info.visible?'揭开后　'+DATA.items[item].name:'待扫码包裹',val))
   }
  }
  const facts={
    hidden:'点一下白角内的问号',scan:'正在扫码 · 600 毫秒后揭开面单',
    ready:(live.until>now?'再试一次 · ':'')+'拖动'+DATA.items[item].name+' · '+o.rack.cols+' 列 × '+o.rack.rows+' 格',
    drag:'按商品找类别 · 松手确认',wrong:'错列 · 连击中断，可再试',back:'回到传送带 · 连击保留',
    land:'入柜 +'+info.points+' 分 · '+info.combo+' 连击',pack:'满列发货 · 合计 +'+info.points+' 分'}
  $('facts').textContent=facts[step]
  Object.assign(stage.dataset,{item:info.item??"",step,mode:id,trial,paused,score:info.score,combo:info.combo,zone:info.z??'',graced:!!live.graced,x:info.box.x})
 }
 function clearOwner(){
  const p=cursor;cursor=null
  if(p&&stage.hasPointerCapture(p.id))stage.releasePointerCapture(p.id)
 }

 function resetTouch(){
  clearOwner();pause.reset();compact.reset();back=null
 }
 function start(interactive=true,at=0,stop=false){
  resetTouch();live={};trial=interactive
  t=trial?(id==='scan'?q.scan:q.start):at
  paused=stop;last=performance.now();draw()
 }
 function toggle(){
  if(cursor)return
  if(t>=q.duration)return start(trial)
  paused=!paused;last=performance.now();draw()
 }
 function seek(at){start(false,Math.min(q.duration,Math.max(0,at)),true)}
 function select(key,keep=false){
  id=key;o=layouts[id][index];q=fx.timing(id)
  if(!keep)item=modes[id].item
  $('goods').disabled=id==='scan'
  if(id==='scan')$('goods').replaceChildren(new Option('待扫码包裹',''))
  else{
   $('goods').replaceChildren(...DATA.items.map(({name},i)=>new Option('试件　'+name,i)))
   $('goods').value=item
  }
  stage.width=o.W*2;stage.height=o.H*2;g.setTransform(2,0,0,2,0,0)
  const {level,title,tip}=modes[id]
  $('level').textContent='第 '+level+' 关'
  $('title').textContent=title;$('hint').textContent=tip
  stage.setAttribute('aria-label',title+'。'+tip+'空格暂停，左右键慢看。')
  $('seek').max=q.duration
  buttons('marks',fx.marks(id),seek);mark('modes',id)
  fit();start()
 }
 function point(e){
  const r=stage.getBoundingClientRect()
  return {x:(e.clientX-r.left)*o.W/r.width,y:(e.clientY-r.top)*o.H/r.height}
 }
 function near({x,y}){
  const dx=x-info.box.x
  const d=Math.hypot(dx,y-info.box.y)
  return Math.abs(dx)<=o.W*940/1080/14&&d<=o.W*94/1080&&info.neighbors.every(b=>d<Math.hypot(x-b.x,y-b.y))
 }

 function finish(e,cancel=false){
  const p=cursor
  if(!p||e&&p.id!==e.pointerId)return
  const at=cancel?p:point(e),z=fx.target(o,at.x,at.y)
  clearOwner()
  if(p.tap){
   if(!cancel&&!p.lost&&near(at))live.scanning=true
  }else if(!cancel&&z===info.z){
   t=q.land
  }else{
   const mistake=!cancel&&z>=0
   back={born:now,pos:pose(p),duration:flags.low?125:mistake?170:135,mistake}
   // Only releaseToBelt consumes the first cancellation. A wrong zone
   // breaks the combo at the current belt position, even on a second miss.
   if(mistake){live.wrong=true;live.until=now+660;live.bad=z}
   else live.graced=true
  }
  last=performance.now();draw()
 }
 stage.onpointerdown=e=>{
  if(!trial||paused||cursor||back||!e.isPrimary||e.button!==0||pause.busy()||compact.busy())return
  if(!['hidden','ready'].includes(info.step))return
  const p=point(e)
  if(!near(p))return
  e.preventDefault()
  stage.setPointerCapture(e.pointerId)
  if(info.visible)live.scanning=false
  cursor={...p,tap:info.step==='hidden',x0:p.x,y0:p.y,id:e.pointerId,turn:0,born:now,moved:now,entered:now,target:-1}
  live.until=0;draw()
 }
 stage.onpointermove=e=>{
  if(cursor?.id!==e.pointerId)return
  const p=point(e),z=fx.target(o,p.x,p.y)
  if(cursor.tap&&!near(p))cursor.lost=true
  if(z!==cursor.target)cursor.entered=now
  const turn=Math.max(-.07,Math.min(.07,(p.x-cursor.x)*.008))
  Object.assign(cursor,p,{target:z,turn,moved:now});draw()
 }
 stage.onpointerup=e=>finish(e)
 stage.onlostpointercapture=stage.onpointercancel=e=>finish(e,true)
 stage.oncontextmenu=e=>e.preventDefault()
 function interrupt(){
  finish(null,true);pause.reset();compact.reset();draw()
 }
 function motionChanged(low){
  flags.low=low;interrupt();fit()
 }
 systemMotion.onchange=e=>motionChanged(e.matches)
 addEventListener('blur',interrupt)
 document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden)interrupt()})
 addEventListener('resize',()=>{interrupt();fit()})
 addEventListener('keydown',e=>{
  if(e.key==='Escape'&&cursor){e.preventDefault();finish(null,true);return}
  if(![stage,document.body].includes(e.target)||cursor)return
  if(e.key===' '){e.preventDefault();if(!e.repeat)toggle()}
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();seek(Math.round(t)+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?1:16))
  }
 })
 buttons('modes',Object.entries(modes).map(([k,row])=>[k,row.name]),select)
 buttons('sizes',sizes.map(({W,H},i)=>[i,W+'×'+H]),i=>{index=i;select(id,true)})
 for(const k of Object.keys(flags))$(k).onclick=()=>option(k)
 $('goods').onchange=()=>{item=+$('goods').value;start()}
 $('play').onclick=()=>trial||t>=q.duration?start(false):toggle()
 $('again').onclick=()=>start()
 $('seek').oninput=()=>seek(+$('seek').value)

 function advance(stamp){
  const dt=Math.max(0,stamp-last);last=stamp
  if(!paused&&!document.hidden&&t<q.duration){
   now+=dt
   const running=!trial||t>=q.land
   const scanning=live.scanning
   if(scanning){
    t=Math.min(q.start,t+dt)
    if(t>=q.start)live.scanning=false
   }else if(running){
    t=Math.min(q.duration,t+dt*(trial?1:+$('speed').value))
    if(t>=q.duration)paused=true
   }
   if(running||scanning||cursor||back||live.until>now-dt)draw()
  }
  requestAnimationFrame(advance)
 }
 select(id);$('loading').hidden=true;document.body.dataset.ready='1';requestAnimationFrame(advance)
})().catch(e=>{document.getElementById('loading').textContent='校样未能载入，请用支持 WebP 的浏览器打开。';console.error(e)})
