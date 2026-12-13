'use strict'
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d')
const data=JSON.parse($('art').textContent),windows=data.standard.layouts
const scenes=B11Sort.scenes,stage=$('stage'),panel=stage.parentElement,pad=$('pad')
const low=$('low'),size=$('size'),clip=$('clip'),seek=$('seek'),media=matchMedia('(prefers-reduced-motion: reduce)')
const small=()=>innerWidth<=800
const guide={
 dispatch:'看东区封箱。爪印压下时已经可以拿下一件，随后西区上架、南区二连包。',
 relay:'三件连续进东区。第二件抢在旧章之前入列，第三件触底时注意下层箱子的余弹和最新加分。',
 many:'三列相隔 100 ms 清空。后两列为样例自动放件。三个数字合成 +905，只落一次主章。',
 rush:'跳到「避让」，拖动上带包裹经过第一列和列缝。检查合签、急件秒牌和下一件。松手恢复原帧，不计分。',
 retry:'东区件误投西区，回带 90 ms 时重新抓起。旧叉收起后改投东区，观察新一次落章。',
 cancel:'拿起后触摸中断。目标框收回，包裹回带。分数与连击保持原值。',
 trial:'从传送带把包裹拖进同名列。先拿右侧东区件，再试放错重抓。松在货架外可取消。',
 same:'先把右边的东区件放进东区，再连续拿左边和中间两件补位。手指进入同列时旧章立即让开。'
}
const all=['trial','same',...Object.keys(scenes)]
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const down=(el,value)=>el.setAttribute('aria-pressed',String(value))
for(const o of windows)size.add(new Option(o.id.replace('x',' × '),o.id))
for(const [id,s]of Object.entries(scenes))clip.add(new Option(s.title,id))
const match=()=>windows.find(o=>o.W===innerWidth&&o.H===innerHeight)
size.value=(match()||windows[1]).id
low.checked=media.matches
let native=!!match(),manualSize=false,seq=0,part=null,name='',o=null,trial=null,track=null
let t=0,previous=0,running=false,raf=0,owner=null,probe=null,current=null,notice='',holdUntil=0
const buttons={pause:$('pause'),compact:$('compact')}
let targets=[],marker=null
const contact=B11Contact.create({targets:()=>targets,confirm(id){
 if(id==='pause')toggle()
 else setScale(false)
}})
function geometry(){
 if(!o)return
 const k=native?Math.min(1,panel.clientWidth/o.W):Math.min(1,panel.clientWidth/o.W,(small()?innerHeight*.56:innerHeight-36)/o.H)
 stage.style.width=o.W*k+'px';stage.style.height=o.H*k+'px'
 const [x,y,w,h]=targets[0].rect
 Object.assign(buttons.pause.style,{top:y/o.H*100+'%',left:x/o.W*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
 buttons.compact.style.top=(o.inset-2)*k+'px'
 set($('scale'),native?'缩览':'原大 1×')
}
function setScale(value){
 native=value;panel.classList.toggle('native',value);geometry()
 if(small())window.scrollTo(0,0)
}
const icon=document.createElement('canvas')
function drawPause(depth){
 const [x,y,w,h]=o.pause
 if(running&&!depth)return
 icon.width=2*w;icon.height=2*h
 const ctx=icon.getContext('2d')
 ctx.setTransform(2,0,0,2,-2*x,-2*y)
 MeterFX.draw(ctx,part.im,{...o.hud,reduced:low.checked,playback:{paused:!running,press:depth}})
 g.drawImage(icon,x,y,w,h)
}
function guides(s){
 g.save();g.strokeStyle='#164c81';g.lineWidth=1.5;g.setLineDash([5,3])
 for(const r of [...o.layout.targets,targets[0].rect])g.strokeRect(...r)
 function point(x,y){g.beginPath();g.arc(x,y,o.W*94/1080,0,Math.PI*2);g.stroke()}
 for(const b of s.boxes){
  if(b.used||b.drag||b===s.drag?.b||t<b.born||(probe&&probe.id===b.id))continue
  if(name==='rush')point(part.px(b.p),o.lanes[b.l].cy)
  else{
   const e=SortFX.returning(s,b,t)
   const p=e?SortFX.returnPose(s,b,e,t,low.checked):SortFX.belt(s,b,t)
   point(p.x,p.y)
  }
 }
 g.restore()
}
function show(){
 if(!part)return
 const real=performance.now(),reduced=low.checked
 const pressure=name==='rush',depths=contact.frame(real,reduced),depth=depths.get('pause')||0
 buttons.compact.dataset.hold=depths.has('compact')?'1':'0'
 buttons.pause.setAttribute('aria-label',(running?'暂停':'继续')+(trial?'试拖':'回放'))
 g.save();g.setTransform(2,0,0,2,0,0)
 if(pressure){
  const settle=reduced?1:Math.min(1,(real-(probe?.moved??0))/80)
  const hand=probe?{...probe,angle:probe.angle*(1-settle),settle}:null
  current=part.render(g,t,reduced,hand,{paused:!running,press:depth})
 }else{
  current=part.render(g,name,t,reduced,trial)
  drawPause(depth)
 }
 const s=current.s||current.m,{stats}=current
 if($('hits').checked)guides(s)
 g.restore()
 const step=track?.steps.findLast(([ms])=>ms<=t)
 const grab=probe?.id??trial?.drag?.b.i??''
 const gain=pressure?stats.ticketSum:stats.receipts.reduce((a,r)=>a+r.gain,0)
 Object.assign(stage.dataset,{time:Math.round(t),score:s.score,combo:s.combo,counts:s.counts.join(','),drag:grab,
  tickets:stats.tickets,gain,particles:stats.particles,paused:running?'0':'1',phase:trial?.events.at(-1)?.kind||'',
  target:probe?part.target(probe.x,probe.y):trial?.drag?.target??-1})
 set($('play'),running?'暂停':trial?'继续试拖':t>=track.duration?'重新播放':'播放')
 set($('beat'),trial?(running?trial.drag?'已拿起':'等待投放':'已暂停'):probe?'停帧试拖':step?.[1]||'起点')
 set($('time'),trial?'已打包 '+trial.packed+' 箱':(t/1000).toFixed(3)+' s')
 if(!trial){
  seek.value=Math.round(t)
  for(const b of $('steps').children)b.setAttribute('aria-current',String(Number(b.value)===step?.[0]))
 }
 set($('readout'),trial?notice:'总分 '+s.score+'　'+s.combo+' 连击　'+(gain?'当前分签 +'+gain:''))
 // Pointer traffic must never starve the next display frame.
 if(!raf&&!document.hidden&&(running||real<holdUntil||probe&&real-probe.moved<100))raf=requestAnimationFrame(tick)
}
function advance(now){
 if(running&&previous){
  t+=Math.max(0,now-previous)*(trial?1:Number($('speed').value))
  if(!trial&&t>=track.duration){t=track.duration;running=false}
 }
 previous=Math.max(previous,now)
}
function tick(now){
 raf=0;advance(now)
 show()
}
function toggle(){
 if(!part||owner!==null)return
 if(!trial&&t>=track.duration)t=0
 running=!running;previous=0
}
function xy(e){
 const r=canvas.getBoundingClientRect()
 return [(e.clientX-r.left)*o.W/r.width,(e.clientY-r.top)*o.H/r.height]
}
function finish(e,cancel){
 if(owner===null||e&&owner!==e.pointerId)return
 advance(performance.now())
 const id=owner;owner=null
 if(trial){
  const j=trial.drag.b.col
  if(!cancel)SortFX.move(trial,t,...xy(e))
  const r=B11Sort.release(trial,t,cancel,low.checked)
  notice=r.points?SortFX.names[r.zone]+(r.packed?'已发货':'已上架')+'　+'+r.points+'　总分 '+trial.score:
   r.kind==='wrong'?'请放'+SortFX.names[j]+'，连击归零。':'已取消，分数与连击不变。'
 }else probe=null
 if(pad.hasPointerCapture(id))pad.releasePointerCapture(id)
 show()
}
function stopInput(reset=true){
 if(marker)marker.cancel()
 finish(null,true)
 const held=contact.held
 contact.cancel(performance.now(),low.checked,reset)
 if(held&&typeof held.token==='number'){
  const b=buttons[held.id]
  if(b.hasPointerCapture(held.token))b.releasePointerCapture(held.token)
 }
}
pad.onpointerdown=e=>{
 if(!part||owner!==null||contact.held||marker||!e.isPrimary||e.button!==0||trial&&!running)return
 advance(performance.now())
 const [x,y]=xy(e)
 if(trial){
  const index=SortFX.pick(trial,t,x,y,low.checked)
  if(index<0||!SortFX.grab(trial,index,t,x,y))return
  notice='松手前只显示目标框，拖到列外可取消。'
 }else{
  const box=part.pick(current.s,x,y)
  if(!box)return
  running=false;probe={id:box.id,x,y,moved:performance.now(),angle:0}
 }
 e.preventDefault();owner=e.pointerId;pad.setPointerCapture(owner);show()
}
pad.onpointermove=e=>{
 if(owner!==e.pointerId)return
 advance(performance.now())
 const [x,y]=xy(e)
 if(trial)SortFX.move(trial,t,x,y)
 else{
  const now=performance.now(),v=(x-probe.x)/Math.max(8,now-probe.moved)
  Object.assign(probe,{x,y,moved:now,angle:Math.max(-1,Math.min(1,1.6*v))*Math.PI/45})
 }
 show()
}
pad.onpointerup=e=>finish(e,false)
pad.onpointercancel=pad.onlostpointercapture=e=>finish(e,true)
pad.oncontextmenu=e=>e.preventDefault()
for(const [id,b]of Object.entries(buttons)){
 const inside=e=>{const r=b.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom}
 function press(token){
  if(!part||owner!==null||contact.held||marker)return
  const at=performance.now()
  if(!contact.begin(token,id,at,low.checked))return
  if(typeof token==='number')b.setPointerCapture(token)
  holdUntil=at+200;show()
 }
 function end(token,ok){
  if(contact.held?.token!==token||contact.held.id!==id)return
  holdUntil=performance.now()+200
  contact.end(token,performance.now(),low.checked,ok)
  if(typeof token==='number'&&b.hasPointerCapture(token))b.releasePointerCapture(token)
  show()
 }
 b.onpointerdown=e=>{if(e.button===0&&e.isPrimary){e.preventDefault();press(e.pointerId)}}
 b.onpointermove=e=>{if(!inside(e)||e.getCoalescedEvents?.().some(p=>!inside(p)))end(e.pointerId,false)}
 b.onpointerup=e=>end(e.pointerId,inside(e))
 b.onpointercancel=b.onlostpointercapture=e=>end(e.pointerId,false)
 b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)press(e.key)}}
 b.onkeyup=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();end(e.key,true)}}
 b.onblur=()=>{if(typeof contact.held?.token==='string')end(contact.held.token,false)}
 b.onclick=e=>{if(!e.detail&&!e.pointerType&&!contact.held){press('assist');end('assist',true)}}
}
// Chrome can suppress click just after a drag. Use the original release and
// reserve click for keyboard or accessibility activation.
function markButton(ms,label){
 const b=document.createElement('button')
 b.textContent=label;b.value=ms
 const inside=e=>{const r=b.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom}
 let held=null
 function end(e,ok=false){
  if(held!==e.pointerId)return
  held=null;marker=null
  if(b.hasPointerCapture(e.pointerId))b.releasePointerCapture(e.pointerId)
  if(ok)seekTo(ms)
 }
 b.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||owner!==null||contact.held||marker)return
  marker={cancel:()=>end(e)}
  held=e.pointerId;b.setPointerCapture(held)
 }
 b.onpointermove=e=>{if(!inside(e))end(e)}
 b.onpointercancel=b.onlostpointercapture=e=>end(e)
 b.onpointerup=e=>end(e,inside(e))
 b.onclick=e=>{if(!e.pointerType&&!e.detail)seekTo(ms)}
 return b
}
function seekTo(ms){
 if(!part||trial)return
 stopInput();running=false;t=ms;previous=0;show()
}
async function change(id){
 stopInput();cancelAnimationFrame(raf);raf=0
 const currentId=++seq
 name=all.includes(id)?id:'dispatch'
 if(location.hash!=='#'+name)history.replaceState(null,'','#'+name)
 const win=size.value,live=name==='trial'||name==='same',pressure=name==='rush'
 stage.dataset.ready='0';$('loading').hidden=false
 set($('loading'),'正在打开分拣台…')
 part=null;current=null;trial=null;probe=null;owner=null
 for(const button of $('mode').children)down(button,button.id===(live?name:'replay'))
 set($('title'),live?(name==='same'?'同列连续投放':'自由试拖'):scenes[name].title)
 set($('hint'),guide[name])
 if(!live)clip.value=name
 for(const el of [clip,seek,$('steps'),$('speed')])el.hidden=live
 set($('reset'),live?'重置货架':'从头播放')
 const images=new Map()
 function load(url){
  if(!images.has(url)){
   const image=new Image();image.src=url
   images.set(url,image.decode().then(()=>image))
  }
  return images.get(url)
 }
 try{
  const scene=pressure?await B11Pressure(data.pressure,win,load):await B11Sort.open(data.standard,win,load)
  if(currentId!==seq)return
  part=scene;o=part.o
  trial=live?B11Sort.practice(o,name==='same'):null
  notice=live?'右侧是东区件，东区还差一件发货。':''
  track=live?null:pressure?part:scenes[name]
  t=low.checked&&!live?({dispatch:1232,many:1072,rush:1510,retry:790,relay:1230,cancel:1200})[name]:0
  running=live||!low.checked;previous=0
  pad.hidden=!live&&!pressure
  canvas.width=o.W*2;canvas.height=o.H*2
  targets=[{id:'pause',label:'暂停',rect:o.pause||[o.W-53,o.hud.y+Math.round(Math.max(48,Math.round(o.hud.h*.61))/2)-24,48,48]},
   {id:'compact',label:'缩览',rect:[10,o.inset-2,64,44]}]
  setScale(native)
  $('steps').replaceChildren()
  if(!live){
   seek.max=track.duration
   for(const [ms,label]of track.steps){
    $('steps').appendChild(markButton(ms,label))
   }
  }
  $('loading').hidden=true;show()
  Object.assign(stage.dataset,{ready:'1',name,win})
 }catch(e){
  if(seq!==currentId)return
  console.error(e);part=null;stage.dataset.ready='error';$('loading').hidden=false
  set($('loading'),'加载失败，请保留美术评审目录和 B04 的底图。')
 }
}
for(const id of ['trial','same'])$(id).onclick=()=>change(id)
$('replay').onclick=()=>change(clip.value)
clip.onchange=()=>change(clip.value)
$('play').onclick=()=>{stopInput();toggle();show()}
$('reset').onclick=()=>{if(trial)change(name);else{seekTo(0);if(part){running=true;show()}}}
seek.oninput=()=>seekTo(Number(seek.value))
size.onchange=()=>{manualSize=true;change(name)}
$('scale').onclick=()=>{stopInput();setScale(!native);show()}
function options(){
 stopInput()
 canvas.style.filter=$('gray').checked?'grayscale(1)':''
 show()
}
low.onchange=$('gray').onchange=$('hits').onchange=options
media.onchange=e=>{low.checked=e.matches;if(!trial&&e.matches)running=false;options()}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.repeat){stopInput(false);show()}})
addEventListener('hashchange',()=>change(location.hash.slice(1)))
addEventListener('resize',()=>{
 stopInput()
 if(!manualSize&&match()&&match().id!==size.value){size.value=match().id;native=true;change(name)}
 else{geometry();show()}
})
function interrupt(){stopInput();running=false;previous=0;show()}
addEventListener('blur',interrupt)
addEventListener('pagehide',interrupt)
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
change(location.hash.slice(1))
