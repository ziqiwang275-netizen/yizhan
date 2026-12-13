'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),g=stage.getContext('2d'),fx=SpecialFX
 const {imgs,layouts}=DATA,im={}
 await Promise.all(Object.entries(imgs).map(async([key,url])=>{
  const pic=new Image();pic.src=url;await pic.decode();im[key]=pic
 }))
 const modes={
  large:['双格','一件占两格','把中间的双捆带大件拖到西区。看它落进柜子后展开，面单和捆带保持原来的宽度。'],
  last:['末格','只剩一格也能放','拖动中间的大件到东区。观察最后一格怎样收下它，紧接着满列封箱、落章。'],
  shrink:['缩格','打包台缩格','拖动中间的大件到西区。留意入柜时多出的绿色横扣，箱子只占一格。'],
  scan:['扫码','先扫码，再归架','点一下问号包裹。留意扫码时传送带是否在走，面单揭开后再把包裹拖到对应货架。'],
  auto:['自动','直接亮出面单','自动显形件上带时就能读到分区。直接拖动中间的包裹，观察它与手动扫码完成后的区别。']
 }
 const distance=a=>Math.hypot(a.W-innerWidth,a.H-innerHeight)
 const sizes=layouts.large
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
 const idle=()=>({t:0,from:0,to:0})
 let id='large',o,q,info,t=0,guideTime=0,now=0,last=performance.now(),trial=true,paused=false,
  cursor=null,back=null,retry=false,anim=idle()
 const pause=bindPreviewKey($('pause'),()=>!cursor&&!compact.busy(),toggle,draw)
 const compact=bindPreviewKey($('compact'),()=>!cursor&&!pause.busy(),()=>option('full'))
 function fit(){
  const small=innerWidth<=780,w=small?innerWidth:Math.min(innerWidth*.49,510)
  const h=small?innerHeight*.54:Math.max(260,innerHeight-40)
  const scale=Math.min(1,w/o.W,flags.full?1:h/o.H)
  stage.style.width=o.W*scale+'px';stage.style.height=o.H*scale+'px'
  stage.style.filter=flags.gray?'grayscale(1)':''
  $('compact').style.setProperty('--top',o.inset*scale+'px')
  $('ratio').textContent=Math.round(scale*100)+'% · '+(scale===1?'原大':'缩览')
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
   if(info.zone!==null&&!info.settled)for(const r of o.layout.targets)g.strokeRect(...r)
   if(!info.settled&&!info.busy){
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
  const w=mix(box.w,Math.min(o.layout.boxW,box.w*1.07),lift)
  const h=w*.891*(flags.low?1:1-.055*Math.sin(Math.PI*clamp(age/60))*(1-lift))
  const x=Math.max(w*.54,Math.min(o.W-w*.54,mix(box.x,p.x,lift)))
  const free=SlotFX.lift(o,p.y,p.y-40,h*.55,id==='last',clamp((now-p.moved)/90))
  const angle=flags.low?0:p.turn*(1-clamp((now-p.moved)/80))
  return {x,y:mix(box.y,free,lift),w,h,angle,target:p.target,entered:now-p.entered}
 }
 function drag(){
  if(cursor&&!cursor.tap)return pose(cursor)
  if(!back)return
  const u=ease((now-back.born)/back.duration),box=info.box
  if(u>=1){back=null;return}
  if(flags.low)return {...box,alpha:u}
  const p={};for(const k of ['x','y','w','h','angle'])p[k]=mix(back.pos[k],box[k]||0,u)
  return p
 }
 function draw(){
  const live=trial?{interactive:true,drag:drag(),guideTime,retry,
   press:flags.low?Number(cursor?.tap||now<(anim.release||0)):ButtonFX.value(anim,now)}:{}
  info=fx.render(g,im,o,id,t,flags.low,live,{paused,press:pause.depth(flags.low)})
  pause.place(o,info.pause);inspect()
  const finished=t>=q.duration
  $('pause').setAttribute('aria-label',finished?'重来':paused?'继续':'暂停')
  $('play').textContent=trial?'看回放':finished?'重播':paused?'继续':'暂停'
  $('again').textContent=trial?'重新试手':'自己试试'
  $('seek').value=Math.round(t);$('clock').textContent=(t/1000).toFixed(3)+' s'
  $('status').textContent=finished?'演示结束':paused?'已暂停':trial?'自己试试':'回放中'
  const step=info.settled?'done':info.busy?'busy':info.guide==='scan'?'tap':back?'back':info.held?'drag':'ready'
  const fact={tap:'点按问号件',busy:'随箱扫描 · '+Math.floor(t-q.tap)+' / 600 毫秒',
   ready:'可拖动 · '+(id==='large'?'跨两格':id==='last'?'仅余一格':id==='shrink'?'入柜缩格':'面单已显形'),
   back:'返回原位',drag:'拖动中 · 指尖决定落点',done:id==='last'?'满列 · 封箱发货':'落位 · 占'+info.slots+'格'}
  $('facts').textContent=fact[step]
  Object.assign(stage.dataset,{step,mode:id,trial:String(trial),paused:String(paused),zone:info.zone??'',retry:String(retry)})
 }
 function clearOwner(){
  const p=cursor;cursor=null
  if(p&&stage.hasPointerCapture(p.id))stage.releasePointerCapture(p.id)
 }
 function resetTouch(){
  clearOwner();pause.reset();compact.reset();back=null;anim=idle()
 }
 function start(interactive=true,at=0,stop=false){
  resetTouch();trial=interactive;t=at;guideTime=0;retry=false;paused=stop;last=performance.now();draw()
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
  const marks=id==='scan'?[[0,'遮挡'],[q.tap+300,'扫描'],[q.ready,'显形'],[q.land+180,'上架']]:
   [[0,'来件'],[q.start+440,'拿起'],[q.land,'接触'],[q.land+300,id==='last'?'盖章':'落位']]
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
 function target(p){return o.layout.targets.findIndex(a=>fx.hit(a,p.x,p.y))}
 function finish(e,cancel=false){
  const p=cursor
  if(!p||e&&p.id!==e.pointerId)return
  const at=cancel?p:point(e)
  clearOwner()
  if(p.tap){
   const ok=!cancel&&near(at)
   anim=ButtonFX.retarget(anim,false,now,ok)
   if(ok){t=q.tap;last=performance.now();guideTime=0;retry=false}
   else retry=true
  }else if(!cancel&&target(at)===info.zone){
   t=q.land;retry=false;last=performance.now()
  }else{
   back={born:now,pos:pose(p),duration:flags.low?125:cancel?130:145}
   retry=!cancel;guideTime=0
  }
  draw()
 }
 stage.onpointerdown=e=>{
  if(!trial||paused||cursor||back||!e.isPrimary||e.button!==0||info.busy||info.settled||pause.busy()||compact.busy())return
  e.preventDefault()
  const p=point(e)
  if(!near(p)){retry=true;draw();return}
  stage.setPointerCapture(e.pointerId)
  cursor={...p,x0:p.x,y0:p.y,id:e.pointerId,tap:info.guide==='scan',turn:0,born:now,moved:now,entered:now,target:-1}
  retry=false
  if(cursor.tap)anim=ButtonFX.retarget(anim,true,now)
  draw()
 }
 stage.onpointermove=e=>{
  if(cursor?.id!==e.pointerId)return
  const p=point(e)
  if(cursor.tap){if(!near(p))finish(e,true);return}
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
   if(!trial||t>=q.land)t=Math.min(q.duration,t+dt*(trial?1:+$('speed').value))
   else if(id==='scan'&&t>=q.tap){
    const prev=t;t=Math.min(q.ready+155,t+dt)
    if(prev<q.ready&&t>=q.ready)guideTime=0
   }
   if(!trial&&t>=q.duration)paused=true
   draw()
  }
  requestAnimationFrame(advance)
 }
 select(id);$('loading').hidden=true;document.body.dataset.ready='1';requestAnimationFrame(advance)
})().catch(e=>{document.getElementById('loading').textContent='校样未能载入，请用支持 WebP 的浏览器打开。';console.error(e)})
