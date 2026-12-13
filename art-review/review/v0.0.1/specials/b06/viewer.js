'use strict'
;(()=>{
 const m=DispatchGallery,root='../../../../../',el=k=>document.getElementById(k)
 const goods=el('goods'),stage=el('stage')
 globalThis.makeSceneCanvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 const canvas=el('phone'),ctx=canvas.getContext('2d',{willReadFrequently:true}),scene=el('scene'),win=el('win'),time=el('time')
 const play=el('play'),low=el('low'),status=el('status')
 let version=0,route,id,s,e,images,hide={},playing=false,start,raf
 const toggle=(button,value)=>button.setAttribute('aria-pressed',String(value))
 const routeCount=()=>el('parts').childElementCount
 function stop(){
  cancelAnimationFrame(raf);playing=false;play.textContent='播放'
 }
 function paint(){
  const phase=stage.value,quiet=low.ariaPressed==='true'
  const profile=phase==='play'&&quiet?'reduced':phase
  if(!images||canvas.dataset.profile!==profile)return prepare(profile,phase,quiet)
  draw()
 }
 async function prepare(profile,phase,quiet){
  const token=++version, prior=images||{}
  canvas.dataset.ready='';canvas.dataset.profile=''
  status.textContent='载入中';play.disabled=true
  const paths=phase==='play'?route.core.concat(quiet?[]:route.wind):route.cards[phase]
  const files={}
  images=null
  try{
   await Promise.all(paths.map(async f=>{
    if(prior[f]){files[f]=prior[f];return}
    const im=new Image();im.src=root+f;await im.decode();files[f]=im
   }))
   if(token!==version)return
   images=files;canvas.dataset.profile=profile
   draw();play.disabled=false;canvas.dataset.ready=id+'_'+win.value
   if(playing){start=performance.now()-Number(time.value);raf=requestAnimationFrame(tick)}
  }catch(err){
   if(token===version){stop();status.textContent='载入失败，请检查解压目录';console.error(err)}
  }
 }
 function draw(){
  const ms=+time.value
  // Start paused comparisons on a clean surface. Keep the same buffer during playback.
  if(!playing){canvas.width=e.W*2;ctx.setTransform(2,0,0,2,0,0)}
  else ctx.clearRect(0,0,e.W,e.H)
  DispatchArt.render(StationEngines,m,images,e,s,ms,low.ariaPressed==='true',ctx,{hide,item:goods.value===''?undefined:+goods.value,stage:stage.value})
  el('ms').value=ms+' ms'
  status.textContent=m.groups[e.group]+' · '+(routeCount()-Object.values(hide).filter(Boolean).length)+' 层开启'
  const at=s.steps.findLastIndex(a=>a[0]<=ms)
  for(const [j,b]of [...el('steps').children].entries())b.setAttribute('aria-current',j===at)
  for(const b of el('parts').children)toggle(b,!hide[b.dataset.key])
 }
 function button(label,fn){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b
 }
 function select(){
  stop();images=null;hide={};play.disabled=true;canvas.dataset.ready=''
  id=scene.value;s=m.scenes[id];route=m.routes[id+'_'+win.value]
  e=m.entries.find(a=>a.group===s.group&&a.family===s.family&&a.window===route.win)
  e.passes=route.passes
  goods.hidden=!s.items
  goods.replaceChildren(new Option('原定包裹',''))
  if(s.items)for(const [i,label]of s.items.entries())goods.add(new Option('试件　'+label+'　·　'+e.o.rack.labels[i>>2],i))
  stage.hidden=s.group!=='modes';stage.value='play'
  el('choices').hidden=stage.hidden&&goods.hidden
  canvas.width=e.W*2;canvas.height=e.H*2;canvas.style.setProperty('--w',e.W+'px')
  canvas.setAttribute('aria-label',s.title+' '+route.win)
  ctx.setTransform(2,0,0,2,0,0);status.textContent='载入中'
  time.max=s.duration;time.value=s.ms
  el('steps').replaceChildren(...s.steps.map(([ms,label])=>button(label,()=>{stop();stage.value='play';time.value=ms;paint()})))
  el('parts').replaceChildren(...Object.entries(DispatchArt.roles(e)).map(([k,label])=>{
   const b=button(label,()=>{hide[k]=!hide[k];paint()});b.dataset.key=k;return b
  }))
  paint()
 }
 function tick(now){
  time.value=Math.max(0,Math.round(now-start));paint()
  if(+time.value>=s.duration)stop()
  else if(images)raf=requestAnimationFrame(tick)
 }
 play.onclick=()=>{
  if(playing)return stop()
  if(innerWidth<=795)canvas.scrollIntoView({block:'start'})
  stage.value='play';playing=true;play.textContent='暂停'
  if(+time.value===s.duration)time.value=0
  start=performance.now()-Number(time.value)
  if(canvas.dataset.profile==='play'||canvas.dataset.profile==='reduced')raf=requestAnimationFrame(tick)
  else paint()
 }
 low.onclick=()=>{cancelAnimationFrame(raf);toggle(low,low.ariaPressed!=='true');paint()}
 time.oninput=()=>{stop();stage.value='play';paint()}
 goods.onchange=()=>{stop();paint()}
 stage.onchange=()=>{stop();hide={};if(stage.value==='entry')time.value=0;if(stage.value==='end')time.value=s.duration;paint()}
 el('empty').onclick=()=>{
  stop();hide=Object.fromEntries(e.passes.filter(k=>k!=='signs').map(k=>[k,true]))
  paint()
 }
 el('all').onclick=()=>{hide={};paint()}
 for(const [group,title]of Object.entries(m.groups)){
  const family=document.createElement('optgroup');family.label=title
  for(const [k,v]of Object.entries(m.scenes))if(v.group===group)family.append(new Option((v.group==='modes'?(v.id.includes('_')?'每日 · ':'解压 · '):'')+v.title,k))
  scene.append(family)
 }
 scene.value='fresh-twin'
 for(const [i,w]of m.windows.entries())win.add(new Option(w.replace('x',' × '),i))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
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
 toggle(low,matchMedia('(prefers-reduced-motion: reduce)').matches)
 select()
})()
