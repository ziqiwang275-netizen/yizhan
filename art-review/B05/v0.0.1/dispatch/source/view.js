'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),g=stage.getContext('2d'),fx=DispatchFX
 const {imgs,layouts}=DATA,im={}
 await Promise.all(Object.entries(imgs).map(async([key,url])=>{
  const pic=new Image();pic.src=url;await pic.decode();im[key]=pic
 }))

 const modes=fx.rows
 const distance=a=>Math.hypot(a.W-innerWidth,a.H-innerHeight)
 const sizes=layouts.base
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

 const trialMode=id=>!['clerk','stall','group','skip'].includes(id)
 let id=Object.hasOwn(modes,location.hash.slice(1))?location.hash.slice(1):'vip'
 let o,q,info,t,now=0,last=0,trial,paused,cursor,back,live,push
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
 function option(k,value=!flags[k]){
  resetTouch()
  flags[k]=value
  if(k==='wx'||k==='dy')flags[k==='wx'?'dy':'wx']=false
  fit();draw()
  if(k==='full')window.scrollTo(0,0)
 }
 function inspect(){
  if(flags.hits){
   g.save();g.lineWidth=2;g.strokeStyle='#142d38'
   g.setLineDash([5,4]);g.strokeRect(...info.pause)
   for(const r of Object.values(info.panel||{}))g.strokeRect(...r)
   if(info.V&&!info.taken||info.selecting||id==='urge')for(const r of o.layout.targets)g.strokeRect(...r)
   if((info.C||info.H||info.B)&&!live.cancel)g.strokeRect(...o.dock.find(d=>d.id===id).rect)
   if(info.V&&!info.taken){
    const {x,y}=info.box,r=o.W*94/1080,d=o.W*940/1080/14
    g.beginPath();g.rect(x-d,y-r,d*2,r*2);g.clip()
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
  const free=SlotFX.lift(o,p.y,p.y-40,h*.55,false,clamp((now-p.moved)/90))
  const angle=flags.low?0:p.turn*(1-clamp((now-p.moved)/80))
  return {x,y:mix(box.y,free,lift),w,h,angle,target:p.target,entered:now-p.entered}
 }
 function drag(){
  if(cursor?.key==='vip')return pose(cursor)
  if(!back)return
  const u=ease((now-back.born)/back.duration),box=info.box
  if(u>=1){back=null;return}
  if(flags.low)return {...box,alpha:u}
  const p={};for(const k of ['x','y','w','h','angle'])p[k]=mix(back.pos[k],box[k]||0,u)
  return p
 }
 function press(key,down,ok=false){
  push[key]=ButtonFX.retarget(push[key]||{t:now,to:0,from:0},down,now,ok)
 }
 function draw(){
  const depth={}
  for(const [key,anim]of Object.entries(push))depth[key]=ButtonFX.value(anim,now)
  const view=trial?{...live,interactive:true,drag:drag(),push:depth,press:cursor&&!cursor.lost?cursor.key:null}:{}
  info=fx.render(g,im,o,id,t,flags.low,view,{paused,press:pause.depth(flags.low)})
  pause.place(o,info.pause);inspect()
  const finished=t>=q.duration||live.cancel
  $('pause').setAttribute('aria-label',finished?'重来':paused?'继续':'暂停')
  $('play').textContent=trial?'看回放':finished?'重播':paused?'继续':'暂停'
  $('again').textContent=trialMode(id)?trial?'重新试手':'自己试试':'从头回放'
  $('seek').value=Math.round(t);$('clock').textContent=(t/1000).toFixed(3)+' s'
  $('status').textContent=finished?'演示结束':paused?'已暂停':trial?'自己试试':'回放中'
  const step=back?'back':info.step
  const fact={
   ready:live.refused?'南区锁定，换一个空位':info.V?'拖动带上的皇冠礼箱':trial?'点下方「'+modes[id][3]+'」开始':'观察传送带和货架',
   drag:'手指松开的位置决定落点',back:'礼箱回带，保留连击',select:'三列可选，西区正锁住',pack:'打包 1 次 · +'+info.bonus+' 分'+(info.V?'，含赏金 '+DATA.cues.vip[0].bonus+' 分':''),
   stop:'停带 '+info.stop.toFixed(1)+' 秒'+(info.B?'　加倍 '+info.flow.toFixed(1)+' 秒':'　无加倍'),
   fly:'剩余 '+(5-info.hits)+' 件 · 累计 +'+info.bonus+' 分',leave:'五件送达 · 累计 +'+info.bonus+' 分',
   land:info.V?'上架 +'+info.bonus+' 分 · 本列未满':'上架 +10 分 · 连击保持 3',
   hint:'溢出 2 / 3 · 推荐喘息',fail:'溢出 3 / 3 · 传送带定格',ask:'选择模拟复活或放弃',wait:'等待成功 · 保留积压',
   revived:'溢出归零 · 停带 '+info.stop.toFixed(1)+' 秒',resume:'恢复走带',cancel:info.R?'已放弃，未清带':'取消清仓，保留次数',
   skip:'锁列保留 · 无发货',urge:'催件中 · '+(info.locks.length?'可点锁列加固':'两列已加固'),done:'催件结束'
  }
  $('facts').textContent=fact[step]
  Object.assign(stage.dataset,{step,mode:id,trial,paused,score:info.score,combo:info.combo,overflow:info.overflow,
   zone:info.z,stopped:!!info.stop,locked:info.locks.join(','),hits:info.hits,flow:info.flow})
 }
 function clearOwner(){
  const p=cursor;cursor=null
  if(p&&stage.hasPointerCapture(p.id))stage.releasePointerCapture(p.id)
 }

 function resetTouch(){
  clearOwner();pause.reset();compact.reset();back=null;push={}
 }
 function start(interactive=true,at=0,stop=false){
  resetTouch();live={manual:{}};trial=interactive&&trialMode(id)
  t=trial?fx.vip(id)?650:fx.rescue(id)?1300:id==='urge'?800:400:at
  paused=stop;last=performance.now();draw()
 }
 function toggle(){
  if(cursor)return
  if(t>=q.duration||live.cancel)return start(trial)
  paused=!paused;last=performance.now();draw()
 }
 function seek(at){start(false,Math.min(q.duration,Math.max(0,at)),true)}
 function select(key){
  id=key;o=layouts[fx.family(id)][index];q=fx.timing(id)
  stage.width=o.W*2;stage.height=o.H*2;g.setTransform(2,0,0,2,0,0)
  const [,lv,,,title,hint]=modes[id]
  $('level').textContent=lv===900?'每日无尽':'第 '+lv+' 关'
  $('title').textContent=title;$('hint').textContent=hint
  stage.setAttribute('aria-label',title+'。'+hint+'空格暂停，左右键慢看。')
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
  return Math.abs(dx)<=o.W*940/1080/14&&Math.hypot(dx,y-info.box.y)<=o.W*94/1080
 }

 function keyFor(p){
  const zone=fx.target(o,p.x,p.y)
  if(info.R)return Object.keys(info.panel||{}).find(k=>fx.hit(info.panel[k],p.x,p.y))
  if(info.V)return !info.taken&&near(p)?'vip':null
  if(info.step==='urge'&&info.locks.includes(zone)&&live.manual[zone]==null)return 'zone'+zone
  if(info.selecting&&zone>=0)return 'zone'+zone
  if((info.selecting||t<800)&&o.dock.some(b=>b.id===id&&fx.hit(b.rect,p.x,p.y)))return id
 }
 function finish(e,cancel=false){
  const p=cursor
  if(!p||e&&p.id!==e.pointerId)return
  const at=cancel?p:point(e),z=fx.target(o,at.x,at.y),key=p.key
  const ok=!cancel&&!p.lost&&(key==='vip'||keyFor(at)===key)
  clearOwner()
  if(key==='vip'){
   if(ok&&z>=0&&DATA.cues.vip[z].accepted){
    live.zone=z;t=q.land
   }else{
    back={born:now,pos:pose(p),duration:flags.low?125:145}
    live.refused=!cancel&&z===2
   }
  }else{
   press(key,false,ok)
   if(ok){
    if(id==='urge')live.manual[z]=t
    else if(info.R){if(key==='no')live.cancel=true;else t=1800}
    else if(info.selecting){
     if(key==='clear'||!DATA.cues.clear[z]?.ok)live.cancel=true
     else{live.zone=z;t=q.land}
    }else t=info.C?980:800
   }
  }
  last=performance.now();draw()
 }
 stage.onpointerdown=e=>{
  if(!trial||paused||live.cancel||cursor||back||!e.isPrimary||e.button!==0||pause.busy()||compact.busy())return
  e.preventDefault()
  const p=point(e),key=keyFor(p)
  if(!key)return
  stage.setPointerCapture(e.pointerId)
  cursor={...p,key,x0:p.x,y0:p.y,id:e.pointerId,turn:0,born:now,moved:now,entered:now,target:-1}
  live.refused=false
  if(key!=='vip')press(key,true)
  draw()
 }
 stage.onpointermove=e=>{
  if(cursor?.id!==e.pointerId)return
  const p=point(e),z=fx.target(o,p.x,p.y)
  if(cursor.key!=='vip'&&!cursor.lost&&keyFor(p)!==cursor.key){
   cursor.lost=true;press(cursor.key,false)
  }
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
 buttons('modes',Object.entries(modes).map(([k,row])=>[k,row[3]]),select)
 buttons('sizes',sizes.map(({W,H},i)=>[i,W+'×'+H]),i=>{index=i;select(id)})
 for(const k of Object.keys(flags))$(k).onclick=()=>option(k)
 systemMotion.onchange=e=>option('low',e.matches)
 $('play').onclick=()=>trial||t>=q.duration?start(false):toggle()
 $('again').onclick=()=>start()
 $('seek').oninput=()=>seek(+$('seek').value)

 function advance(stamp){
  const dt=Math.max(0,stamp-last);last=stamp
  if(!paused&&!document.hidden&&t<q.duration){
   now+=dt
   const running=!trial||!live.cancel&&(id==='urge'||info.V&&info.taken||info.R&&t>=1800||info.C&&info.packed||(info.H||info.B)&&t>=800)
   if(running){
    t=Math.min(q.duration,t+dt*(trial?1:+$('speed').value))
    if(t>=q.duration)paused=true
   }
   if(running||cursor||back||Object.values(push).some(a=>ButtonFX.running(a,now-dt)))draw()
  }
  requestAnimationFrame(advance)
 }
 select(id);$('loading').hidden=true;document.body.dataset.ready='1';requestAnimationFrame(advance)
})().catch(e=>{document.getElementById('loading').textContent='校样未能载入，请用支持 WebP 的浏览器打开。';console.error(e)})
