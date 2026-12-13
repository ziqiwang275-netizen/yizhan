'use strict'
const $=id=>document.getElementById(id),data=JSON.parse($('art').textContent)
const stage=$('stage'),screen=$('screen'),g=screen.getContext('2d'),detail=$('detail').getContext('2d')
const low=$('low'),air=$('air'),seek=$('seek'),size=$('size'),media=matchMedia('(prefers-reduced-motion: reduce)')
const {layouts}=data.standard,match=layouts.find(o=>o.W===innerWidth&&o.H===innerHeight)
const clips=Station.clips,guide={
 home:'从静帧开始播放。先看左上枝叶，再看阿柴扶正纸箱。按住模式卡或开始键，观察叶影怎样收起。',
 play:'看树叶从木框背后翻过。把右侧的东区件拖入东区，看叶子能否及时淡出，落章是否清楚。',
 dispatch:'回放第 2 关的三次投放。拿起时窗景收静，东区落章后注意西区上架、南区二连包。'
}
const load=src=>new Promise((ok,fail)=>{
 const im=new Image()
 im.onload=()=>ok(im);im.onerror=()=>fail(Error('无法读取校样分件 '+src.slice(0,60)));im.src=src
})
function set(el,text){if(el.textContent!==text)el.textContent=text}
for(const o of layouts)size.add(new Option(o.id.replace('x',' × '),o.id))
size.value=(match||layouts[1]).id;low.checked=media.matches
let seq=0,scene='',part=null,o,dimensions=!!match,running=false,t=0,prev=0,raf=0
let contact,gate,pointer=null,occupied=null,until=0,notice='',pausedTime=0
const main=document.querySelector('main'),small=()=>innerWidth<=820
const pauseCanvas=document.createElement('canvas')
function geometry(){
 if(!part)return
 const k=Math.min(1,stage.parentElement.clientWidth/o.W,dimensions?1:(small()?innerHeight*.53:innerHeight-36)/o.H)
 stage.style.width=o.W*k+'px';stage.style.height=o.H*k+'px'
 set($('scale'),dimensions?'缩览':stage.parentElement.clientWidth<o.W?'适宽':'原大')
 main.classList.toggle('native',dimensions)
}
function toggle(){
 if(!part||pointer!==null||$('toggle').disabled)return
 if(t>=clips[scene].length)t=0
 running=!running;prev=0
}
function xy(e){
 const r=screen.getBoundingClientRect()
 return [(e.clientX-r.left)*o.W/r.width,(e.clientY-r.top)*o.H/r.height]
}
function pauseIcon(depth){
 const [x,y,w,h]=o.pause
 if(running&&!depth)return
 pauseCanvas.width=w*2;pauseCanvas.height=h*2
 const ctx=pauseCanvas.getContext('2d')
 ctx.setTransform(2,0,0,2,-2*x,-2*y)
 MeterFX.draw(ctx,part.desk.im,{...o.hud,reduced:low.checked,playback:{paused:!running,press:depth}})
 g.drawImage(pauseCanvas,x,y,w,h)
}
function compare(args){
 // Re-render the same instant with only the wind muted, clipped to the loupe.
 const {s,W}=o,home=scene==='home',glass=home&&t>=8230
 const [vx,vy,v]=data.anchors[o.id].glass
 const [x,y,w]=glass?[vx-.08*v,vy+.05*v,1.11*v]:home?[0,0,137*s]:[.20*W,0,.42*W]
 const h=w*196/380
 detail.clearRect(0,0,776,196)
 detail.save();detail.beginPath();detail.rect(0,0,380,196);detail.clip()
 detail.scale(380/w,380/w);detail.translate(-x,-y)
 part.draw(detail,t,low.checked,{...args,amount:0})
 detail.restore()
 detail.drawImage(screen,x*2,y*2,2*w,2*h,396,0,380,196)
 set($('before'),(glass?'车窗':home?'枝梢':'气窗')+' · 环境静止')
 set($('after'),low.checked?'低动效':!air.checked?'环境已关':args.amount<1?'当前 · 操作避让':'当前 · 同一时刻')
}
function actionTime(){return performance.now()-pausedTime}
// Conservative masks from B02 and B03, never part of the artwork.
function guides(){
 const host=$('host').value
 if(!host&&!$('hits').checked)return
 const {W,H,inset,bottom}=o
 g.save()
 if(host){
  const [x,y,w,h]=o[host]
  g.fillStyle='#311a3459';g.fillRect(0,0,W,inset);g.fillRect(0,H-bottom,W,bottom)
  g.fillStyle='#152432';g.beginPath();g.roundRect(.32*W,-inset,.36*W,inset*2,inset/3);g.fill()
  g.beginPath();g.roundRect(x,y,w,h,h/2);g.fill()
  g.fillStyle='#f1fcff';g.textAlign='center';g.textBaseline='middle';g.font='bold 13px system-ui'
  g.fillText((host==='wx'?'微信':'抖音')+'占位',x+w/2,y+h/2)
  g.beginPath();g.roundRect(.31*W,H-bottom*.51,.38*W,4,2);g.fill()
 }
 if($('hits').checked){
  const boxes=part.home?part.home.targets().map(t=>t.rect):[o.pause]
  if(part.trial)boxes.push(...o.layout.targets)
  g.strokeStyle='#17398b';g.lineWidth=1.6;g.setLineDash([5,3])
  for(const rect of boxes)g.strokeRect(...rect)
  if(part.trial)for(const b of part.trial.boxes){
   const ms=actionTime()
   if(b.used||part.trial.drag?.b===b||ms<b.born)continue
   const e=SortFX.returning(part.trial,b,ms)
   const pt=e?SortFX.returnPose(part.trial,b,e,ms,low.checked):SortFX.belt(part.trial,b,ms)
   if(pt.alpha===0)continue
   g.beginPath();g.arc(pt.x,pt.y,W*94/1080,0,2*Math.PI);g.stroke()
  }
 }
 g.restore()
}
function draw(){
 if(!part)return
 const now=performance.now(),reduced=low.checked
 const depths=contact.frame(now,reduced),amount=air.checked?gate.sample(now):0
 const args={amount,clock:part.home?now:actionTime(),depths}
 const {phase,air:state,stats}=part.draw(g,t,reduced,args)
 if(!part.home){
  // An interrupted parcel can still be caught on its short return arc.
  // Otherwise only the conveyor owns vertical drags, leaving the page scrollable.
  if(part.trial){
   const r=o.W*94/1080,cy=o.lanes[0].cy
   let top=cy-r,bottom=cy+r
   for(const b of part.trial.boxes){
    const e=SortFX.returning(part.trial,b,args.clock)
    if(!e)continue
    const pos=SortFX.returnPose(part.trial,b,e,args.clock,reduced)
    top=Math.min(top,pos.y-r);bottom=Math.max(bottom,pos.y+r)
   }
   $('belt').style.top=top/o.H*100+'%';$('belt').style.height=(bottom-top)/o.H*100+'%'
  }
  pauseIcon(depths.get('pause')||0)
  $('pause').disabled=$('toggle').disabled
  $('pause').setAttribute('aria-label',running?'暂停':'播放')
 }else for(const target of part.home.targets()){
  if('selected' in target)$(target.id).setAttribute('aria-pressed',String(target.selected))
 }
 compare({...args,amount:state.amount})
 guides()
 const active=clips[scene].steps.findLast(([at])=>t>=at)[0]
 for(const b of $('steps').children)b.setAttribute('aria-current',String(Number(b.value)===active))
 set($('toggle'),$('toggle').disabled?'已静止':running?'暂停':t>=clips[scene].length?'重播':'播放')
 seek.value=Math.round(t)
 set($('time'),(t/1000).toFixed(2)+' s')
 const feedback=scene==='dispatch'?'得分 '+stats.points+'　'+stats.combo+' 连击'+(stats.stamps?'　压章':''):notice
 const ambient=reduced?'低动效，环境与待机静止。':!air.checked?'环境静止，保留角色动作。':
  state.amount<.001?'操作中，环境静止。':state.amount<1?'环境动作正在收放。':t===0&&scene!=='dispatch'?'静帧。':''
 set($('note'),ambient+feedback)
 Object.assign(stage.dataset,{time:Math.round(t),running:+running,mode:phase||'',low:+reduced,wind:state.amount.toFixed(3),
  depths:depths.size,held:contact.held?.id||'',drag:part.trial?.drag?.b.i??'',score:stats?.points??'',stamps:stats?.stamps??'',
  target:part.trial?.drag?.target??-1,confirmed:contact.confirmed})
 if(!raf&&!document.hidden&&((running&&(!reduced||scene==='dispatch'))||gate.active(now)||now<until)){
  raf=requestAnimationFrame(tick)
 }
}
function tick(now){
 raf=0
 if(!part)return
 const dt=prev?Math.max(0,now-prev):0
 prev=now
 if(running){
  const end=clips[scene].length
  if(scene==='dispatch'||!gate.active(now)||!Station.resting(scene,t))t+=dt
  if(t>=end){
   if($('loop').checked)t%=end
   else{t=end;running=false}
  }
 }
 draw()
}
function release(e,cancel){
 if(!part||pointer===null||e&&e.pointerId!==pointer)return
 const id=pointer,button=occupied,now=performance.now()
 pointer=occupied=null
 if(part.trial?.drag){
  if(!cancel)SortFX.move(part.trial,actionTime(),...xy(e))
  const result=B11Sort.release(part.trial,actionTime(),cancel,low.checked)
  notice=result.points?SortFX.names[result.zone]+(result.packed?'已发货':'已上架')+'　+'+result.points:
    result.kind==='wrong'?'放错了，等包裹回带后再试。':'已取消拖动。'
  gate.release(now,ShopFocus.quietFor(result))
  until=now+1500
 }else{
  const ok=contact.end(id,now,low.checked,!cancel)
  if(part.home)notice=ok?part.home.status().note+'。仅预览去向。':'已移出或中断，本次未确认。'
  gate.release(now,ShopFocus.waits.contact);until=now+215
 }
 if(typeof id==='number'&&button.hasPointerCapture(id))button.releasePointerCapture(id)
 draw()
}
function hit(rect,id,label,drag=false){
 const [x,y,w,h]=rect,button=document.createElement(drag?'div':'button')
 button.id=id;button.className='hit'+(drag?'':' key')
 button.setAttribute('aria-label',label)
 Object.assign(button.style,{left:x/o.W*100+'%',top:y/o.H*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
 stage.append(button)
 const inside=e=>{const [a,b]=xy(e);return a>=x&&a<x+w&&b>=y&&b<y+h}
 function press(token,e){
  if(!part||pointer!==null||button.disabled)return
  const now=performance.now()
  if(drag){
   const [a,b]=xy(e),i=SortFX.pick(part.trial,actionTime(),a,b,low.checked)
   if(i<0||!SortFX.grab(part.trial,i,actionTime(),a,b))return
   notice='已拿起。对准同名列后松手。'
  }else if(!contact.begin(token,id,now,low.checked))return
  pointer=token;occupied=button
  if(typeof pointer==='number')button.setPointerCapture(pointer)
  if(id!=='pause')gate.press(now)
  draw()
 }
 button.onpointerdown=e=>{if(e.button===0&&e.isPrimary){e.preventDefault();press(e.pointerId,e)}}
 if(drag)button.addEventListener('touchmove',e=>{if(pointer!==null&&e.cancelable)e.preventDefault()},{passive:false})
 button.onpointermove=e=>{
  if(pointer!==e.pointerId||occupied!==button)return
  if(drag){SortFX.move(part.trial,actionTime(),...xy(e));draw()}
  else if(!inside(e)||e.getCoalescedEvents?.().some(p=>!inside(p)))release(e,true)
 }
 button.onpointerup=e=>release(e,!drag&&!inside(e))
 button.onlostpointercapture=button.onpointercancel=e=>release(e,true)
 button.oncontextmenu=e=>e.preventDefault()
 if(!drag){
  button.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)press(id)}}
  button.onkeyup=e=>{if(pointer===id&&['Enter',' '].includes(e.key))release(null,false)}
  button.onclick=e=>{if(!e.pointerType&&e.detail===0&&pointer===null){press(id);release(null,false)}}
  button.onblur=()=>{if(pointer===id)release(null,true)}
 }
}
function seekTo(ms){
 release(null,true);running=false;t=ms;prev=0;draw()
}
async function open(){
 const token=++seq
 release(null,true);cancelAnimationFrame(raf);raf=0;part=null;prev=0;t=0;until=0;running=false
 stage.dataset.ready='0'
 stage.querySelectorAll('.hit').forEach(b=>b.remove())
 scene=Object.hasOwn(clips,location.hash.slice(1))?location.hash.slice(1):'home'
 const clip=clips[scene]
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.value===scene))
 set($('guide'),guide[scene]);set($('note'),'正在读取校样…');seek.max=clip.length
 $('steps').replaceChildren(...clip.steps.map(([ms,label])=>{
  const b=document.createElement('button')
  b.value=ms;b.textContent=label;b.onclick=()=>seekTo(ms)
  return b
 }))
 const result=await Station.open(data,size.value,scene,load)
 if(token!==seq)return
 part=result;o=part.o
 screen.width=o.W*2;screen.height=o.H*2;g.scale(2,2)
 gate=Station.focus()
 pausedTime=performance.now()-1500
 notice=scene==='home'?'模式卡可试按，拖出可取消。':'可以直接试拖传送带上的包裹。'
 const targets=part.home?part.home.targets():[{id:'pause',rect:o.pause,label:'播放'}]
 contact=B11Contact.create(part.home||{targets:()=>targets,confirm:toggle})
 for(const r of targets)hit(r.rect,r.id,r.label)
 if(part.trial){
  hit([0,0,o.W,0],'belt','传送带试拖',true)
  $('belt').style.zIndex=0;$('pause').style.zIndex=1
 }
 geometry();draw();Object.assign(stage.dataset,{scene,win:o.id,ready:1})
}
function refresh(){
 open().catch(err=>{set($('note'),'分件未载入，请保留评审目录结构。');console.error(err)})
}
function preferences(){
 release(null,true);air.disabled=low.checked
 $('toggle').disabled=low.checked&&scene!=='dispatch'
 if(low.checked&&scene!=='dispatch')running=false
 draw()
}
function stop(){
 release(null,true);running=false;prev=0;draw()
}
function change(){refresh();preferences()}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{location.hash=b.value}
$('scale').onclick=()=>{if(pointer!==null)release(null,true);dimensions=!dimensions;geometry();if(small())window.scrollTo(0,0)}
$('toggle').onclick=()=>{toggle();draw()}
$('reset').onclick=change;size.onchange=change
seek.oninput=()=>seekTo(Number(seek.value))
$('host').onchange=$('hits').onchange=air.onchange=draw;low.onchange=preferences
media.onchange=()=>{low.checked=media.matches;preferences()}
window.onresize=()=>{if(pointer!==null)stop();geometry()};window.onhashchange=change
window.onblur=stop;document.onvisibilitychange=()=>{if(document.hidden)stop()}
window.onkeydown=e=>{if(e.key==='Escape')stop()}
change()
