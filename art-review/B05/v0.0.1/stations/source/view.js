'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),g=stage.getContext('2d'),fx=StationFX
 const {imgs,layouts}=DATA,im={}
 await Promise.all(Object.entries(imgs).map(async([key,url])=>{
  const pic=new Image();pic.src=url;await pic.decode();im[key]=pic
 }))
 const modes={
  weigh:['称重','先上秤，再入柜','拖动中间的超重件到左下磅秤。上秤时分数不变，称完才显示去向和放置分。'],
  lock:['等解锁','称完先留在秤上','把超重件放上左下磅秤。观察锁住的货架和秤上的包裹，解锁后再看它飞入哪一格。'],
  busy:['秤忙','磅秤还在使用','把中间的超重件拖到已占用的磅秤。原件继续等解锁，新件回到传送带。'],
  need:['未称误投','先称重的提示','试着把超重件直接拖到任一列。注意包裹怎样回到带上，连击是否保留。'],
  rush:['急件','先送带闪电的急件','把中间带闪电的汉堡送到食品列。教学时读秒冻结，落位时只看这次放置得分。'],
  delay:['停带超时','拿在手里也会超时','拖住急件。中途停带 0.9 秒，随后继续读秒。试着在超时前送进食品列，或一直按住看扣分。'],
  returns:['退货','退货袋送进异常箱','把紫色邮袋拖到右下方的异常箱。看翻盖合拢、件数加一，留意顶部的已打包数。'],
  reject:['拒收','设备拒收普通件','把中间的奶茶包裹拖到右下异常箱。再重试一次，改投左下磅秤，比较两种提示和连击。']
 }
 const distance=a=>Math.hypot(a.W-innerWidth,a.H-innerHeight)
 const sizes=layouts.weigh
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
 const routes={weigh:'scale',lock:'scale',busy:'scale',need:1,rush:1,delay:1,returns:'bin',reject:'bin'}
 let id='weigh',o,q,info,t=0,guideTime=0,now=0,last=performance.now(),trial=true,paused=false,
  cursor=null,back=null,retry=false,destination=null,origin=null,delivered=null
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
   if(!info.after)for(const r of id==='need'?o.layout.targets:id==='reject'?[o.bin,o.scale]:[info.focus])g.strokeRect(...r)
   if(!info.after){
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
  if(cursor)return pose(cursor)
  if(!back)return
  const u=ease((now-back.born)/back.duration),box=info.box
  if(u>=1){back=null;return}
  if(flags.low)return {...box,alpha:u}
  const p={};for(const k of ['x','y','w','h','angle'])p[k]=mix(back.pos[k],box[k]||0,u)
  return p
 }
 function draw(){
  const live=trial?{interactive:true,drag:drag(),guideTime,retry,destination,origin,delivered}:{}
  info=fx.render(g,im,o,id,t,flags.low,live,{paused,press:pause.depth(flags.low)})
  pause.place(o,info.pause);inspect()
  const finished=t>=q.duration
  $('pause').setAttribute('aria-label',finished?'重来':paused?'继续':'暂停')
  $('play').textContent=trial?'看回放':finished?'重播':paused?'继续':'暂停'
  $('again').textContent=trial?'重新试手':'自己试试'
  $('seek').value=Math.round(t);$('clock').textContent=(t/1000).toFixed(3)+' s'
  $('status').textContent=finished?'演示结束':paused?'已暂停':trial?'自己试试':'回放中'
  const step=back?'back':info.phase
  const fact={ready:retry?'再试一次 · 拖动中间件':info.guide?'教学时停 · 拖动中间件':'拖动中间件试试',
   drag:id==='delay'?(info.stopped?'停带冻结':'拖动计时')+' · 剩余 '+info.left.toFixed(2)+' 秒':'拖动中 · 指尖决定落点',
   back:'回到传送带',weighing:'称重中 · '+Math.floor(t-q.land)+' / 800 毫秒',locked:'称重已完成 · 货架仍锁定',
   flying:'解锁后转入 · +10 分',placed:'入柜 · +'+info.points+' 分',received:'退货 +10 分 · 已打包 0',
   expired:'超时 −50 分 · 连击清零 · 溢出 1',refused:(id==='reject'&&info.drop==='bin'?'拒收 · 连击清零':'退回 · 保留连击')}
  if(step==='flying'&&id==='weigh')fact.flying='自动转入 · +10 分'
  $('facts').textContent=fact[step]
  Object.assign(stage.dataset,{step,mode:id,trial:String(trial),paused:String(paused),retry:String(retry),
   score:info.score,combo:info.combo,overflow:info.overflow,zone:info.zone??'',stopped:String(info.stopped),drop:info.drop})
 }
 function clearOwner(){
  const p=cursor;cursor=null
  if(p&&stage.hasPointerCapture(p.id))stage.releasePointerCapture(p.id)
 }
 function resetTouch(){
  clearOwner();pause.reset();compact.reset();back=null
 }
 function start(interactive=true,at=0,stop=false){
  resetTouch();origin=null;delivered=null;destination=null;trial=interactive;t=at;guideTime=0;retry=false;paused=stop;last=performance.now();draw()
 }
 function toggle(){
  if(cursor)return
  if(t>=q.duration)return start(trial)
  paused=!paused;last=performance.now();draw()
 }
 function seek(at){start(false,Math.min(q.duration,Math.max(0,at)),true)}
 function select(key){
  id=key;o=layouts[fx.family(id)][index];q=fx.timing(id)
  stage.width=o.W*2;stage.height=o.H*2;g.setTransform(2,0,0,2,0,0)
  $('level').textContent='第 '+o.hud.level+' 关'
  $('title').textContent=modes[id][1];$('hint').textContent=modes[id][2]
  $('seek').max=q.duration
  const marks=id==='delay'?[[800,'抓起'],[1490,'停带'],[2107,'临界'],[3710,'超时']]:
    id==='lock'?[[q.land,'上秤'],[2420,'等解锁'],[3450,'转入'],[3750,'落格']]:
    id==='weigh'?[[q.land,'上秤'],[2020,'指针'],[2550,'转入'],[2850,'落格']]:
    id==='returns'?[[0,'退货袋'],[q.land,'入筐'],[1838,'合盖'],[2090,'回位']]:
    [[0,'来件'],[1230,'拿起'],[q.land,id==='rush'?'落位':'拒收'],[1920,id==='rush'?'计分':'退回']]
  buttons('marks',marks,seek);mark('modes',id)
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
 function target(p){return fx.at(o,p)}
 function finish(e,cancel=false){
  const p=cursor
  if(!p||e&&p.id!==e.pointerId)return
  const at=cancel?p:point(e),z=target(at)
  const ok=id==='need'?Number.isInteger(z)&&z>=0:id==='reject'?z==='scale'||z==='bin':z===routes[id]
  clearOwner()
  if(!cancel&&ok){
   destination=z
   if(id==='delay')delivered=t
   else t=q.land
   retry=false;last=performance.now()
  }else{
   back={born:now,pos:pose(p),duration:flags.low?125:cancel?130:145}
   retry=!cancel;guideTime=0
  }
  draw()
 }
 stage.onpointerdown=e=>{
  if(!trial||paused||cursor||back||!e.isPrimary||e.button!==0||info.after||pause.busy()||compact.busy())return
  e.preventDefault()
  const p=point(e)
  if(!near(p)){retry=true;draw();return}
  stage.setPointerCapture(e.pointerId)
  cursor={...p,x0:p.x,y0:p.y,id:e.pointerId,turn:0,born:now,moved:now,entered:now,target:-1}
  retry=false
  if(id==='delay'&&t<q.start){t=q.start;last=performance.now()}
  draw()
 }
 stage.onpointermove=e=>{
  if(cursor?.id!==e.pointerId)return
  const p=point(e)
  const z=target(p)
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
  if(![stage,document.body].includes(e.target)||cursor)return
  if(e.key===' '){e.preventDefault();if(!e.repeat)toggle()}
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();seek(Math.round(t)+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?1:16))
  }
 })
 buttons('modes',Object.entries(modes).map(([k,[text]])=>[k,text]),select)
 buttons('sizes',sizes.map(({W,H},i)=>[i,W+'×'+H]),i=>{index=i;select(id)})
 for(const k of Object.keys(flags))$(k).onclick=()=>option(k)
 systemMotion.onchange=e=>option('low',e.matches)
 $('play').onclick=()=>trial||t>=q.duration?start(false):toggle()
 $('again').onclick=()=>start()
 $('seek').oninput=()=>seek(+$('seek').value)
 function advance(stamp){
  const dt=Math.max(0,stamp-last);last=stamp
  if(!paused&&!document.hidden&&t<q.duration){
   now+=dt;guideTime+=dt
   if(!trial||t>=q.land||id==='delay'&&t>=q.start){
    t=Math.min(q.duration,t+dt*(trial?1:+$('speed').value))
    if(id==='delay'&&t>=q.land&&!info.after){
     origin=cursor?pose(cursor):info.box
     clearOwner();back=null
    }
   }
   if(!trial&&t>=q.duration)paused=true
   draw()
  }
  requestAnimationFrame(advance)
 }
 select(id);$('loading').hidden=true;document.body.dataset.ready='1';requestAnimationFrame(advance)
})().catch(e=>{document.getElementById('loading').textContent='校样未能载入，请用支持 WebP 的浏览器打开。';console.error(e)})
