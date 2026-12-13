'use strict'
;(async function(){
 const {raw,D,layouts}=source,A=StationDesk,C=StationChrome
 const $=id=>document.getElementById(id)
 const scene=$('scene'),size=$('size'),stage=$('stage'),screen=$('screen')
 const g=screen.getContext('2d',{alpha:false,willReadFrequently:true}),im={}
 for(const [id,name]of Object.entries(A.scenes))scene.add(new Option(name,id))
 layouts.forEach(({W,H},i)=>size.add(new Option(W+' × '+H,i)))
 const distance=o=>Math.hypot(o.W-innerWidth,o.H-innerHeight)
 size.value=innerWidth<=780?layouts.indexOf(layouts.reduce((a,b)=>distance(a)<distance(b)?a:b)):1
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 $('low').checked=reduced.matches
 reduced.onchange=()=>{cancel();$('low').checked=reduced.matches;paint()}
 await Promise.all(Object.entries(raw).map(async([k,d])=>{
  const img=new Image();img.src=d;await img.decode();im[k]=img
 }))
 let s,o,fx,stamp=0,raf=0,locked=false
 const keys=new Map()
 const active=()=>[...keys.values()].some(v=>v.key.busy())
 function clear(){
  for(const {key,b}of keys.values()){key.reset();b.remove()}
  keys.clear()
 }
 function confirm(act){
  if(locked)return
  const before=s.page
  fx=A.apply(D,s,act)
  if(!fx)return
  stamp=performance.now()
  if(before!==s.page)clear()
  $('status').textContent=fx.message?fx.message+' · 仅预览':fx.delta?(fx.currency==='cash'?'钞票':'好评')+(fx.delta>0?' +':' ')+fx.delta+'，现有 '+s[fx.currency]:A.labels[s.page]
  paint()
 }
 function place({act,label,rect,enabled}){
  if(!keys.has(act)){
   const b=document.createElement('button')
   b.type='button';b.dataset.act=act
   const key=bindPreviewKey(b,()=>!locked&&!b.disabled&&!active(),()=>confirm(act),paint)
   stage.appendChild(b);keys.set(act,{b,key})
  }
  const {b,key}=keys.get(act)
  key.place(o,rect)
  b.disabled=!enabled
  b.setAttribute('aria-label',label)
 }
 function paint(){
  cancelAnimationFrame(raf)
  const low=$('low').checked,ms=performance.now()-stamp,depth={}
  locked=!!fx&&ms<(low?140:520)
  for(const [act,{key}]of keys)depth[act]=key.depth(low)
  g.setTransform(2,0,0,2,0,0)
  const list=A.draw(g,im,o,D,s,{fx:fx||{},ms,low,depth})
  for(const item of list)place(item)
  if($('hit').checked){
   for(const {rect:[x,y,w,h],enabled}of list){
    g.strokeStyle=enabled?'#353680':'#6e6555';g.lineWidth=2
    g.strokeRect(x+1,y+1,w-2,h-2)
   }
  }
  for(const id of ['wx','dy'])if($(id).checked){
   const [x,y,w,h]=o[id]
   C.round(g,x,y,w,h,h/2,id==='wx'?'#202020bb':'#452048bb')
   C.text(g,id==='wx'?'微信':'抖音',x+w/2,y+h/2,13,w,'#fff')
  }
  const notice=fx?.message&&ms<1350?fx.message:''
  if(notice){
   C.round(g,o.W/2-101,o.H/2-24,202,48,20,'#173d38')
   C.text(g,'预览 · '+notice,o.W/2,o.H/2,17,196,'#fffbf2')
  }
  screen.style.filter=$('mono').checked?'grayscale(1)':''
  Object.assign(stage.dataset,{scene:s.id,page:s.page,day:s.day,cash:s.cash,praise:s.praise,signed:+s.signed,levels:s.levels.join(','),claims:s.tasks.map(x=>+x.claimed).join(','),serial:s.serial,notice,locked:+locked})
  if(locked||notice)raf=requestAnimationFrame(paint)
 }
 function reset(){
  clear();fx=null;s=A.init(D,scene.value);o=layouts[size.value]
  screen.width=o.W*2;screen.height=o.H*2
  screen.setAttribute('aria-label',A.scenes[s.id])
  stage.style.setProperty('--w',o.W+'px');stage.style.setProperty('--s',o.W/o.H)
  $('status').textContent=''
  paint()
 }
 function loadHash(){
  const name=location.hash.slice(1)
  scene.value=Object.hasOwn(A.scenes,name)?name:'upgrades'
  reset()
 }
 scene.onchange=()=>{history.replaceState(null,'','#'+scene.value);reset()}
 size.onchange=$('replay').onclick=reset
 window.onhashchange=loadHash
 for(const id of ['wx','dy','low','hit','mono'])$(id).onchange=()=>{
  cancel()
  if(id==='wx'||id==='dy')$(id==='wx'?'dy':'wx').checked=false
  paint()
 }
 function cancel(){for(const {key}of keys.values())key.cancel()}
 window.onblur=cancel
 window.addEventListener('resize',cancel)
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()})
 document.onvisibilitychange=()=>{if(document.hidden)cancel()}
 loadHash();stage.dataset.ready=document.body.dataset.ready='1'
})().catch(e=>{document.getElementById('status').textContent='本地校样读取失败';throw e})

