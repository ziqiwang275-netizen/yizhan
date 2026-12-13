'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),g=stage.getContext('2d'),fx=LessonFX
 const {imgs,layouts}=DATA,im={}
 await Promise.all(Object.entries(imgs).map(async([key,url])=>{
  const pic=new Image();pic.src=url;await pic.decode();im[key]=pic
 }))
 const modes=fx.modes
 const distance=a=>Math.hypot(a.W-innerWidth,a.H-innerHeight)
 const sizes=layouts.first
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
 const initial=location.hash.slice(1)
 let id=Object.hasOwn(modes,initial)?initial:'first',o,q,info,t=0,guideTime=0,now=0,last=performance.now(),trial=true,paused=false,
  cursor=null,back=null,retry=false,broken=false,grace=false,wrong=null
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
   if(!info.after)for(const r of id==='upper'?o.layout.targets:[info.focus])g.strokeRect(...r)
   if(!info.after&&!info.held){
    const {x,y}=info.box,r=radius()
    clipHit(x,y,o.work)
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
  const free=SlotFX.lift(o,p.y,p.y-40,h*.55,info.full,clamp((now-p.moved)/90))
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
  const fault=wrong?{z:wrong.z,age:now-wrong.born}:null
  const live=trial?{interactive:true,drag:drag(),guideTime,retry,broken,grace,fault}:{}
  info=fx.render(g,im,o,id,t,flags.low,live,{paused,press:pause.depth(flags.low)})
  pause.place(o,info.pause);inspect()
  const finished=t>=q.duration
  $('pause').setAttribute('aria-label',finished?'重来':paused?'继续':'暂停')
  $('play').textContent=trial?'看回放':finished?'重播':paused?'继续':'暂停'
  $('again').textContent=id==='lower'&&info.after?'接上带练习':trial?'重新试手':'自己试试'
  $('seek').value=Math.round(t);$('clock').textContent=(t/1000).toFixed(3)+' s'
  $('status').textContent=finished?'演示结束':paused?'已暂停':trial?'自己试试':'回放中'
  const step=back?'back':info.phase
  const label=o.rack.labels[info.zone]
  const fact={ready:retry?'再试一次 · 拖到'+label:info.guide?'教学时停 · 拖到'+label:grace?'取消后回退一次 · 拖到鲜花列':'定格练习 · 拖动上带鲜花',
   drag:'拖动中 · 指尖决定落点',back:retry?(broken?'放错列 · 连击清零':'放回原位 · 保持时停'):'回到传送带',
   placed:'上架 +'+info.points+' 分 · 已打包 0',packed:'上架 +13，打包 +100 · 合计 +113 分'}
  $('facts').textContent=fact[step]
  Object.assign(stage.dataset,{step,mode:id,trial,paused,retry,grace,broken,score:info.score,combo:info.combo,
   packed:info.packed,zone:info.zone,guide:info.guide,seconds:info.seconds,lane:info.box.lane,x:info.box.x,y:info.box.y,
   angle:info.held?.angle??0,fault:fault&&fault.age<1120?fault.z:'',hover:cursor?.target??-1})
 }
 function clearOwner(){
  const p=cursor;cursor=null
  if(p&&stage.hasPointerCapture(p.id))stage.releasePointerCapture(p.id)
 }
 function resetTouch(){
  clearOwner();pause.reset();compact.reset();back=null;wrong=null
 }
 function start(interactive=true,at=0,stop=false){
  resetTouch();broken=false;grace=false;trial=interactive;t=at;guideTime=0;retry=false;paused=stop;last=performance.now();draw()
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
  $('title').textContent=modes[id].title;$('hint').textContent=modes[id].hint
  $('seek').max=q.duration
  const marks=[[0,'来件'],[1190,'拿起'],[q.land,'落位'],[1920,id==='full'||id==='pack'?'盖章':'计分']]
  buttons('marks',marks,seek);mark('modes',id)
  fit();start()
 }
 function point(e){
  const r=stage.getBoundingClientRect()
  return {x:(e.clientX-r.left)*o.W/r.width,y:(e.clientY-r.top)*o.H/r.height}
 }
 // Clip the review hit map to the active parcel. Do not let a tap on an
 // adjoining parcel or the other belt acquire the demo's single draggable.
 function radius(){return o.W*(id==='upper'?94:118)/1080}
 function clipHit(x,y,work){
  g.beginPath();g.rect(0,work,o.W,o.sy-work);g.clip()
  for(const p of info.visible){
   const dx=p.x-x,dy=p.y-y
   if(dx===0&&dy===0)continue
   const tr=g.getTransform()
   g.translate(x+dx*.5,y+dy*.5);g.rotate(Math.atan2(dy,dx))
   g.beginPath();g.rect(-o.W,-o.W,o.W,2*o.W);g.clip();g.setTransform(tr)
  }
 }
 function near({x,y}){
  const d=Math.hypot(x-info.box.x,y-info.box.y)
  return y>=o.work&&y<o.sy&&d<=radius()&&info.visible.every(p=>Math.hypot(x-p.x,y-p.y)>=d)
 }
 function target(p){return fx.at(o,p)}
 function finish(e,cancel=false){
  const p=cursor
  if(!p||e&&p.id!==e.pointerId)return
  const at=cancel?p:point(e),z=target(at)
  clearOwner()
  if(!cancel&&z===info.zone){
   t=q.land;retry=false;last=performance.now()
  }else{
   cancel=cancel||at.y<o.sy||id==='upper'&&z<0
   back={born:now,pos:pose(p),duration:flags.low?125:cancel?130:id==='upper'?190:145}
   retry=!cancel;guideTime=0
   if(id==='upper'){
    if(cancel)grace=true
    else{broken=true;wrong={born:now,z}}
   }
  }
  draw()
 }
 stage.onpointerdown=e=>{
  if(!trial||paused||cursor||!e.isPrimary||e.button!==0||info.after||pause.busy()||compact.busy())return
  e.preventDefault()
  const p=point(e)
  if(!near(p)){if(id!=='upper'){retry=true;guideTime=0;draw()}return}
  back=null;wrong=null
  stage.setPointerCapture(e.pointerId)
  cursor={...p,x0:p.x,y0:p.y,id:e.pointerId,turn:0,born:now,moved:now,entered:now,target:-1}
  retry=false
  draw()
 }
 stage.onpointermove=e=>{
  if(cursor?.id!==e.pointerId)return
  const p=point(e)
  const z=target(p)
  if(z!==cursor.target)cursor.entered=now
  const turn=Math.max(-Math.PI/45,Math.min(Math.PI/45,(p.x-cursor.x)*.008))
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
  if(e.key==='Escape'&&cursor){interrupt();return}
  if(![stage,document.body].includes(e.target)||cursor)return
  if(e.key===' '){e.preventDefault();if(!e.repeat)toggle()}
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();seek(Math.round(t)+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?1:16))
  }
 })
 buttons('modes',Object.entries(modes).map(([k,v])=>[k,v.name]),select)
 buttons('sizes',sizes.map(({W,H},i)=>[i,W+'×'+H]),i=>{index=i;select(id)})
 for(const k of Object.keys(flags))$(k).onclick=()=>option(k)
 systemMotion.onchange=e=>option('low',e.matches)
 $('play').onclick=()=>trial||t>=q.duration?start(false):toggle()
 $('again').onclick=()=>id==='lower'&&info.after?select('upper'):start()
 $('seek').oninput=()=>seek(+$('seek').value)
 function advance(stamp){
  const dt=Math.max(0,stamp-last);last=stamp
  if(!paused&&!document.hidden&&t<q.duration){
   now+=dt;guideTime+=dt
   if(!trial||t>=q.land)t=Math.min(q.duration,t+dt*(trial?1:+$('speed').value))
   if(!trial&&t>=q.duration)paused=true
   draw()
  }
  requestAnimationFrame(advance)
 }
 select(id);$('loading').hidden=true;document.body.dataset.ready='1';requestAnimationFrame(advance)
})().catch(e=>{document.getElementById('loading').textContent='校样未能载入，请用支持 WebP 的浏览器打开。';console.error(e)})
