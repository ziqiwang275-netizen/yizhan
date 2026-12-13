'use strict'
const $=id=>document.getElementById(id),fx=globalThis.PressureFX
const {layouts,tracks,imgs}=PRESSURE,im={}
const stage=$('stage'),pad=$('pad'),g=stage.getContext('2d',{alpha:false,willReadFrequently:true})
const still=matchMedia('(prefers-reduced-motion: reduce)'),hint=$('hint').textContent
const notes={
 rush:['三连包','第 56 关 · 三列在 0.2 秒内发货。合计 8,160 分已含 VIP 赏金。看落章时，新急件的秒数是否清楚。'],
 stop:['喘息停带','停带 10 秒，急件也暂停。打包加倍持续 6 秒。挑战倒计时继续走，留意红表和加倍结束的先后。'],
 loss:['漏件复活','先漏一件，再看手中的急件超时扣 50 分。模拟复活后，传送带暂停 6 秒，结算和广告均未演示。'],
 peak:['双带提速','第 56 关 · 1.40 秒进入高峰。双箭头和辊轮同步加快，观察两排包裹与六列挂牌的间隔。'],
 wave:['每日换波','固定回放 12 月 5 日的双带主题。第 4 波转入第 5 波，高峰继续。每日模式显示累计时间。'],
 flow:['单带狂热','第 2 关 · 第 12 次连击触发狂热。打包加倍持续 7 秒。留意最后 1 秒的倒数和金边消退。']
}
const matched=layouts.six.findIndex(a=>a.W===innerWidth&&a.H===innerHeight)
let id='rush',index=matched<0?1:matched,q=tracks[id],o,t=0,last=0,play=false,raf=0,full=matched>=0,probe=false,drag=null
const control=$('hudPlay')
const compact=bindPreviewKey($('compact'),()=>full&&!drag&&!pause.busy(),()=>$('one').click())
const pause=bindPreviewKey(control,()=>!!o&&!drag&&!compact.busy(),()=>$('play').click(),()=>{
 if(!play)paint()
})
let aux=0
function animateControl(){
 cancelAnimationFrame(aux)
 if(!drag)return
 paint()
 if(!$('low').checked&&performance.now()-drag.moved<82)aux=requestAnimationFrame(animateControl)
}
function button(group,name,act){
 const b=document.createElement('button')
 b.textContent=name;b.onclick=act;$(group).append(b);return b
}
function size(){
 const rBox=$('screen').getBoundingClientRect()
 const scale=full?1:Math.min(1,rBox.width/o.W,rBox.height/o.H)
 $('compact').style.top=o.inset+'px'
 Object.assign($('wrap').style,{width:o.W*scale+'px',height:o.H*scale+'px'})
 $('zoom').textContent=Math.round(scale*100)+'% · '+(scale===1?'原大':'缩览')
 const r=o.W*94/1080
 pad.style.top=(o.lanes[0].cy-r)*100/o.H+'%'
 pad.style.height=(o.lanes.at(-1).cy-o.lanes[0].cy+2*r)*100/o.H+'%'
}
function guides(s){
 g.save()
 if($('safe').checked){
  g.fillStyle='#4ee6e33d';g.fillRect(0,0,o.W,o.inset);g.fillRect(0,o.H-o.bottom,o.W,o.bottom)
  g.fillStyle='#006464';g.fillRect(0,o.inset,o.W,1);g.fillRect(0,o.H-o.bottom,o.W,1)
 }
 if($('host').value!=='none'){
  const [x,y,w,h]=o[$('host').value]
  g.fillStyle='#11201dda';g.beginPath();g.roundRect(x,y,w,h,h*.5);g.fill()
  g.fillStyle='#ffffff88';g.fillRect(x+w*.5,y+h*.2,1,h*.6)
  g.fillStyle='#fff'
  for(const d of [-7,0,7]){
   g.beginPath();g.arc(x+w*.25+d,y+h*.5,d?1.8:2.4,0,2*Math.PI);g.fill()
  }
  g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(x+w*.75,y+h*.5,7,0,2*Math.PI);g.stroke()
 }
 if($('hits').checked){
  const y=o.hud.y+Math.round(Math.max(48,Math.round(o.hud.h*.61))/2)-24
  g.lineWidth=1.4;g.strokeStyle='#004951';g.fillStyle='#20ffff27'
  for(const [a,b,w,h] of [...o.layout.targets,...o.dock.map(d=>d.rect),...(o.devices||[]).map(d=>d.rect),[o.W-53,y,48,48]]){
   g.beginPath();g.rect(a,b,w,h);g.fill();g.stroke()
  }
  for(const b of s.boxes)if(!b.drag&&b.id!==drag?.id){
   g.beginPath();g.arc(fx.px(o,b.p),o.lanes[b.l].cy,o.W*94/1080,0,2*Math.PI);g.fill();g.stroke()
  }
 }
 g.restore()
}
function paint(){
 const ms=Math.round(t)
 const now=performance.now(),low=$('low').checked
 const press=pause.depth(low)
 const settle=drag?Math.min(1,(now-drag.moved)/80):1
 const pose=drag?{...drag,angle:drag.angle*(1-settle),settle:low?1:settle}:null
 const {s,stats}=fx.render(g,im,o,q,ms,low,pose,{paused:!play,press})
 pause.place(o,stats.pause)
 guides(s)
 Object.assign(stage.dataset,{clip:id,at:ms,score:s.score,combo:s.combo,drag:drag?.id??'',over:drag?stats.held?.z??-1:-1,parts:stats.particles,sum:stats.ticketSum})
 $('time').textContent=(ms/1000).toFixed(2)+' / '+(q.duration/1000).toFixed(2)+' s'
 $('seek').value=ms
 const beat=q.marks.findLastIndex(([m])=>m<=ms)
 if($('mark').textContent!==q.marks[beat][1]){
  $('mark').textContent=q.marks[beat][1]
  Array.from($('beats').children).forEach((b,i)=>b.setAttribute('aria-current',i===beat))
 }
}
function tick(now){
 if(!play||document.hidden)return
 if(last)t=(t+(now-last)*Number($('speed').value))%q.duration
 last=now;paint();raf=requestAnimationFrame(tick)
}
function playing(on){
 cancelAnimationFrame(raf);play=on;last=0
 $('play').textContent=on?'暂停':'播放'
 control.setAttribute('aria-label',on?'暂停回放':'继续回放')
 paint()
 if(on&&!document.hidden)raf=requestAnimationFrame(tick)
}
function release(){
 const d=drag;drag=null
 if(d&&pad.hasPointerCapture(d.ptr))pad.releasePointerCapture(d.ptr)
 $('hint').textContent=probe?'从传送带拖向任意货架，松手后回到原处。只看命中范围，不计分。':hint
}
function trial(on){
 probe=on;release();pad.hidden=!on
 $('probe').setAttribute('aria-pressed',on);$('hint').classList.toggle('active',on)
 if(on){playing(false);t=0}
 paint()
}
function seek(ms){
 playing(false);t=ms;trial(false)
}
function select(next,n,ms=0){
 pause.reset();compact.reset()
 id=next;index=n;q=tracks[id];o=layouts[q.scene][n]
 $('title').textContent=q.title;$('explain').textContent=notes[id][1]
 $('seek').max=q.duration;$('beats').replaceChildren();$('mark').textContent=''
 for(const [at,s] of q.marks)button('beats',s,()=>seek(at))
 for(const b of $('clips').children)b.setAttribute('aria-pressed',b.dataset.id===id)
 Array.from($('sizes').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
 stage.width=o.W*2;stage.height=o.H*2;g.setTransform(2,0,0,2,0,0)
 size();t=ms;last=0;trial(false)
}
function pos(e){
 const r=stage.getBoundingClientRect()
 return {x:(e.clientX-r.left)*o.W/r.width,y:(e.clientY-r.top)*o.H/r.height}
}
async function start(){
 await Promise.all(Object.entries(imgs).map(async([k,v])=>{const a=im[k]=new Image();a.src=v;await a.decode()}))
 $('low').checked=still.matches
 for(const [k,[label]] of Object.entries(notes))button('clips',label,()=>select(k,index)).dataset.id=k
 layouts.six.forEach(({W,H},i)=>{
  const b=button('sizes',W+'×'+H,()=>select(id,i,t))
  b.append(document.createElement('small'));b.lastElementChild.textContent=['短屏','基准屏','宽屏','长屏'][i]
 })
 $('play').onclick=()=>{if(probe)trial(false);if(t>=q.duration)t=0;playing(!play)}
 $('back').onclick=()=>{seek(0);playing(true)}
 $('seek').oninput=e=>seek(+e.target.value)
 $('probe').onclick=()=>trial(!probe)
 function showScale(){
  $('one').setAttribute('aria-pressed',full)
  $('one').textContent=full?'缩览':'原大 1×'
  $('screen').classList.toggle('native',full)
  size()
  if(innerWidth<=825)window.scrollTo(0,0)
 }
 $('one').onclick=()=>{drop();full=!full;showScale()}
 $('gray').onchange=()=>stage.style.filter=$('gray').checked?'grayscale(1)':'none'
 for(const k of ['host','safe','hits'])$(k).onchange=paint
 $('low').onchange=()=>{drop();pause.reset();paint()}
 pad.onpointerdown=e=>{
  if(!probe||drag||pause.busy()||compact.busy()||!e.isPrimary||e.button!==0)return
  const {x,y}=pos(e),b=fx.pick(o,fx.read(q,t),x,y)
  if(!b)return
  e.preventDefault();pad.setPointerCapture(e.pointerId)
  drag={id:b.id,x,y,angle:0,moved:performance.now(),ptr:e.pointerId,name:b.col<0?'VIP 件':o.rack.labels[b.col]}
  $('hint').textContent='已抓起 · '+drag.name;paint()
 }
 pad.onpointermove=e=>{
  if(!drag||drag.ptr!==e.pointerId)return
  const p=pos(e),now=performance.now()
  const v=(p.x-drag.x)/Math.max(8,now-drag.moved)
  Object.assign(drag,p,{angle:Math.max(-1,Math.min(1,v*1.6))*Math.PI/45,moved:now})
  animateControl()
  const z=+stage.dataset.over
  $('hint').textContent=drag.name+'　→　'+(z<0?'未对准':o.rack.labels[z]+'列')
 }
 const drop=()=>{pause.cancel();compact.cancel();if(drag){release();paint()}}
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(drag?.ptr===e.pointerId)drop()}
 window.onblur=drop
 window.addEventListener('resize',drop)
 window.addEventListener('keydown',e=>{if(e.key==='Escape')drop()})
 document.addEventListener('visibilitychange',()=>{drop();playing(play)})
 still.addEventListener('change',()=>{drop();pause.reset();$('low').checked=still.matches;if(still.matches)playing(false);paint()})
 select(id,index,still.matches?1560:0);showScale()
 new ResizeObserver(size).observe($('screen'))
 playing(!still.matches);stage.dataset.ready='1'
}
start().catch(e=>{$('explain').textContent='样片读取失败，请用新版浏览器打开完整离线页。';console.error(e)})

