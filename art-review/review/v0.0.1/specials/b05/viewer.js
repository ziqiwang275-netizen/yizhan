'use strict'
;(()=>{
 const m=DispatchGallery,root='../../../../../',el=k=>document.getElementById(k)
 const canvas=el('phone'),ctx=canvas.getContext('2d'),scene=el('scene'),win=el('win'),time=el('time')
 const play=el('play'),low=el('low'),status=el('status')
 let version=0,id,s,e,images,hide={},playing=false,start,raf
 const toggle=(button,value)=>button.setAttribute('aria-pressed',String(value))
 const routeCount=()=>el('parts').childElementCount
 function stop(){
  cancelAnimationFrame(raf);playing=false;play.textContent='播放'
 }
 function paint(){
  if(!images)return
  const ms=+time.value
  ctx.clearRect(0,0,e.W,e.H)
  DispatchArt.render(StationEngines,m,images,e,s,ms,low.ariaPressed==='true',ctx,{hide})
  el('ms').value=ms+' ms'
  status.textContent=m.groups[e.group]+' · '+(routeCount()-Object.values(hide).filter(Boolean).length)+' 层开启'
  const at=s.steps.findLastIndex(a=>a[0]<=ms)
  for(const [j,b]of [...el('steps').children].entries())b.setAttribute('aria-current',j===at)
  for(const b of el('parts').children)toggle(b,!hide[b.dataset.key])
 }
 function button(label,fn){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b
 }
 async function select(){
  const token=++version
  stop();images=null;hide={};play.disabled=true;canvas.dataset.ready=''
  id=scene.value;s=m.scenes[id];const route=m.routes[id+'_'+win.value]
  e=m.entries.find(a=>a.group===s.group&&a.family===s.family&&a.window===route.win)
  e.passes=route.passes
  canvas.width=e.W*2;canvas.height=e.H*2;canvas.style.setProperty('--w',e.W+'px')
  canvas.setAttribute('aria-label',s.title+' '+route.win)
  ctx.setTransform(2,0,0,2,0,0);status.textContent='载入中'
  time.max=s.duration;time.value=s.ms
  el('steps').replaceChildren(...s.steps.map(([ms,label])=>button(label,()=>{stop();time.value=ms;paint()})))
  el('parts').replaceChildren(...Object.entries(DispatchArt.roles(e)).map(([k,label])=>{
   const b=button(label,()=>{hide[k]=!hide[k];paint()});b.dataset.key=k;return b
  }))
  try{
   const files={}
   await Promise.all(route.files.map(async f=>{
    const im=new Image();im.src=root+f;await im.decode();files[f]=im
   }))
   if(version!==token)return
   images=files;paint();play.disabled=false;canvas.dataset.ready=id+'_'+win.value
  }catch(err){
   if(version===token){status.textContent='载入失败，请检查解压目录';console.error(err)}
  }
 }
 function tick(now){
  time.value=Math.max(0,Math.round(now-start));paint()
  if(+time.value>=s.duration)stop()
  else raf=requestAnimationFrame(tick)
 }
 play.onclick=()=>{
  if(playing)return stop()
  if(innerWidth<=795)canvas.scrollIntoView({block:'start'})
  playing=true;play.textContent='暂停'
  start=performance.now()-(+time.value===s.duration?0:+time.value)
  raf=requestAnimationFrame(tick)
 }
 low.onclick=()=>{toggle(low,low.ariaPressed!=='true');paint()}
 time.oninput=()=>{stop();paint()}
 el('empty').onclick=()=>{
  stop();hide=Object.fromEntries(e.passes.map(k=>[k,true]))
  paint()
 }
 el('all').onclick=()=>{hide={};paint()}
 for(const [group,title]of Object.entries(m.groups)){
  const family=document.createElement('optgroup');family.label=title
  for(const [k,v]of Object.entries(m.scenes))if(v.group===group)family.append(new Option(v.title,k))
  scene.append(family)
 }
 scene.value='stations-weigh'
 for(const [i,w]of m.windows.entries())win.add(new Option(w.replace('x',' × '),i))
 scene.onchange=win.onchange=select
 const preferred=m.windows.indexOf(innerWidth+'x'+innerHeight)
 win.value=String(preferred<0?1:preferred)
 const fit=el('fit')
 fit.onclick=()=>{
  const small=canvas.classList.toggle('compact')
  toggle(fit,small);fit.textContent=small?'还原':'缩览'
  canvas.scrollIntoView({block:'start'})
 }
 canvas.onclick=()=>{if(playing)stop()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 toggle(low,matchMedia('(prefers-reduced-motion: reduce)').matches)
 select()
})()
