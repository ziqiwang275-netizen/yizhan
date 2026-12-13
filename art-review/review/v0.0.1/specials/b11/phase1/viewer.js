'use strict'
const $=id=>document.getElementById(id)
const stage=$('stage'),canvas=stage.querySelector('canvas'),g=canvas.getContext('2d')
const size=$('size'),low=$('low'),hits=$('hits'),mono=$('mono'),demo=$('demo')
const data=JSON.parse($('payload').textContent)
const pages={
 home:{open:B11Home,title:'首页试按',text:'轻点「每日无尽」，再按住「解压模式」滑出后移回。检查勾是否留在每日，按开始看去向。'},
 dialog:{open:B11Dialog,title:'暂停与道具',text:'点右上角暂停再继续。试按左下角「喘息」，比较不可用、等待、取消与成功时的次数。'},
 reward:{open:B11Reward,title:'任务领奖',text:'连续点第一项，观察余额只增加一次。再进签到页，检查已领和等待中的按钮。'}
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const windows=Object.keys(data.home.windows),keys=new Map()
const dims=w=>w.split('x').map(Number)
function nearest(){
 if(innerWidth>780)return '390x845'
 function distance(w){const [x,y]=dims(w);return Math.hypot(x-innerWidth,y-innerHeight)}
 return windows.slice().sort((a,b)=>distance(a)-distance(b))[0]
}
for(const id of windows)size.add(new Option(id.replace('x',' × '),id))
size.value=nearest();low.checked=motion.matches
let model=null,gesture=null,version=0,page='',win='',start=0,sequence=null,raf=0
let pausedAt=null,wasActive=false,userSize=false,settleAt=0
const now=()=>Math.max(0,(pausedAt??performance.now())-start)
const setText=(el,s)=>{if(el.textContent!==s)el.textContent=s}
function fit(){
 const [w,h]=dims(win)
 const k=Math.min(1,stage.parentElement.clientWidth/w,innerWidth<=780?1:Math.max(420,innerHeight-36)/h)
 stage.style.width=w*k+'px';stage.style.height=h*k+'px'
 if(canvas.width!==2*w||canvas.height!==2*h){canvas.width=2*w;canvas.height=2*h}
}
function release(owner){
 if(!owner||typeof owner.token!=='number')return
 const b=keys.get(owner.id)
 if(b?.hasPointerCapture(owner.token))b.releasePointerCapture(owner.token)
}
function stopDemo(){
 sequence=null;setText(demo,'动作示范')
}
function interrupt(clear=false,suspend=false){
 if(!model)return
 const owner=gesture.held,t=now()
 gesture.cancel(t,low.checked,clear)
 release(owner);stopDemo()
 if(suspend)model.interrupt?.(t,low.checked)
 paint()
}
function down(e,token,id){
 if(!model||sequence||pausedAt!==null)return false
 const t=now()
 model.tick?.(t,low.checked)
 if(!gesture.begin(token,id,t,low.checked))return false
 if(typeof token==='number'&&e.isTrusted)e.currentTarget.setPointerCapture(token)
 paint()
 return true
}
function finish(token,ok){
 if(!model||sequence||gesture.held?.token!==token)return
 const owner=gesture.held,t=now()
 model.tick?.(t,low.checked)
 gesture.end(token,t,low.checked,ok)
 release(owner)
 paint()
}
function createButton(id){
 const b=document.createElement('button')
 b.dataset.id=id
 const inside=e=>{
  const r=b.getBoundingClientRect()
  return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
 }
 b.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  e.preventDefault()
  if(inside(e))down(e,e.pointerId,id)
 }
 b.onpointermove=e=>{
  if(!inside(e)||e.getCoalescedEvents?.().some(p=>!inside(p)))finish(e.pointerId,false)
 }
 b.onpointerup=e=>finish(e.pointerId,inside(e))
 b.onpointercancel=b.onlostpointercapture=e=>finish(e.pointerId,false)
 b.onkeydown=e=>{
  if(e.key!=='Enter'&&e.key!==' ')return
  e.preventDefault();if(!e.repeat)down(e,e.key,id)
 }
 b.onkeyup=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();finish(e.key,true)}}
 b.onblur=()=>{
  const owner=gesture?.held
  if(owner?.id===id&&typeof owner.token==='string')finish(owner.token,false)
 }
 b.oncontextmenu=e=>e.preventDefault()
 b.onclick=e=>{
  if(e.detail||e.pointerType)return
  if(down(e,'assist',id))finish('assist',true)
 }
 stage.appendChild(b);keys.set(id,b)
 return b
}
function sync(targets){
 const [w,h]=dims(win)
 for(const [id,b] of keys)if(!targets.some(e=>e.id===id)){keys.delete(id);b.remove()}
 for(const e of targets){
  const b=keys.get(e.id)||createButton(e.id)
  const [x,y,W,H]=e.rect
  if(b.dataset.rect!==e.rect.join(',')){
   b.dataset.rect=e.rect.join(',')
   Object.assign(b.style,{left:x/w*100+'%',top:y/h*100+'%',width:W/w*100+'%',height:H/h*100+'%'})
  }
  const attr=(k,v)=>{if(b.getAttribute(k)!==String(v))b.setAttribute(k,v)}
  attr('aria-label',e.label);attr('aria-disabled',!!(e.disabled||e.busy||sequence));attr('aria-busy',!!e.busy)
  if(e.selected!=null)attr('aria-pressed',e.selected)
 }
}
function paint(){
 cancelAnimationFrame(raf)
 if(!model)return
 const t=now(),reduced=low.checked
 if(sequence?.advance(t,reduced))stopDemo()
 model.tick?.(t,reduced)
 if(gesture.held&&!gesture.valid()){
  const owner=gesture.held;gesture.cancel(t,reduced);release(owner)
 }
 const depths=gesture.frame(t,reduced)
 const {phase,note,cash}=model.status()
 const state=[phase,gesture.last?.at,gesture.last?.kind,gesture.confirmed,reduced,note].join('|')
 // Give a reduced-motion result time to clear its local receipt before idling.
 if(stage.dataset.state!==state)settleAt=t+(reduced?260:1200)
 const active=!!sequence||!!gesture.held||depths.size>0||t<settleAt||(!reduced&&page==='home')
 if(active||wasActive||stage.dataset.state!==state){
  g.save()
  g.setTransform(2,0,0,2,0,0)
  model.draw(g,t,reduced,depths)
  sequence?.point(g,t,reduced)
  g.restore()
  stage.dataset.state=state
 }
 wasActive=active
 sync(model.targets())
 const last=gesture.last
 const label=last?({down:'按住',ok:'已确认',cancel:'已撤销'})[last.kind]:'等待触摸'
 setText($('event'),sequence?'示范中':label)
 setText($('counts'),'确认 '+gesture.confirmed+'　撤销 '+gesture.cancelled)
 setText($('note'),sequence?sequence.note:last?.kind==='cancel'?'已撤销「'+last.label+'」，未提交。':note)
 const p=Math.max(0,...depths.values())
 $('bar').style.transform='scaleX('+p+')'
 setText($('depth'),Math.round(100*p)+'%')
 Object.assign(stage.dataset,{phase,confirmed:gesture.confirmed,cancelled:gesture.cancelled,contact:gesture.held?.id||'',depth:p,cash:cash??'',demo:sequence?'1':'0'})
 if(pausedAt===null&&(active||phase==='pending'||phase==='waiting'))raf=requestAnimationFrame(paint)
}
async function change(name,play=false){
 const serial=++version
 const id=Object.hasOwn(pages,name)?name:'home'
 if(model){
  const held=gesture.held;gesture.cancel(now(),low.checked,true);release(held)
 }
 stopDemo();model=null;gesture=null;cancelAnimationFrame(raf)
 for(const b of keys.values())b.remove()
 keys.clear();page=id;win=size.value
 stage.dataset.state='';stage.dataset.ready='0'
 $('loading').hidden=false;setText($('loading'),'正在准备分件…')
 if(location.hash!=='#'+id)history.replaceState(null,'','#'+id)
 fit()
 setText($('title'),pages[id].title)
 setText($('instruction'),pages[id].text)
 for(const b of document.querySelectorAll('nav [data-page]'))b.setAttribute('aria-pressed',b.dataset.page===id)
 try{
  const images=new Map()
  function load(src){
   if(!images.has(src)){
    const im=new Image();im.src=src
    images.set(src,im.decode().then(()=>im))
   }
   return images.get(src)
  }
  const m=await pages[id].open(data[id],win,load)
  if(serial!==version)return
  model=m;gesture=B11Contact.create(model)
  start=performance.now();pausedAt=document.hidden?start:null
  if(play){sequence=B11Sequence(id,model,gesture);setText(demo,'停止示范')}
  $('loading').hidden=true
  Object.assign(stage.dataset,{page:id,win,ready:'1'})
  paint()
 }catch(e){
  if(serial!==version)return
  model=null;stage.dataset.ready='error'
  $('loading').hidden=false;setText($('loading'),'校样加载失败，请保留美术评审目录及原有路径。')
  console.error(e)
 }
}
for(const b of document.querySelectorAll('nav [data-page]'))b.onclick=()=>change(b.dataset.page)
size.onchange=()=>{userSize=true;change(page)}
$('reset').onclick=()=>change(page)
demo.onclick=()=>change(page,!sequence)
hits.onchange=()=>{stage.classList.toggle('hits',hits.checked);interrupt()}
mono.onchange=()=>{canvas.style.filter=mono.checked?'grayscale(1)':'';interrupt()}
low.onchange=()=>interrupt(true)
motion.onchange=e=>{low.checked=e.matches;interrupt(true)}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat)interrupt()})
addEventListener('blur',()=>interrupt(true,true))
addEventListener('pagehide',()=>interrupt(true,true))
addEventListener('hashchange',()=>change(location.hash.slice(1)))
addEventListener('resize',()=>{
 interrupt(true)
 if(!userSize&&nearest()!==size.value){size.value=nearest();change(page)}
 else fit()
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  pausedAt=performance.now()
  interrupt(true,true)
 }else{
  if(pausedAt!=null)start+=performance.now()-pausedAt
  pausedAt=null;paint()
 }
})
change(location.hash.slice(1))
