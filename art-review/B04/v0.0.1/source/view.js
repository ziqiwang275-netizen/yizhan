'use strict'
const $=id=>document.getElementById(id),fx=globalThis.SortFX
const notes={
 dispatch:'东区满列后，爪印落下时已经可以抓西区。随后南区再发一箱，连包次数与倍率分开显示。',
 refill:'东区清空后立即再放一件。新件落位时，上一箱让出原格，分数仍然保留。',
 many:'三列在 200 毫秒内陆续打包，后两列模拟自动上架。各列清空，只落一次主章。',
 wrong:'把东区件放到西区。错区时显示叉号，连击归零，分数不变。',
 lock:'东区暂时锁住。包裹回带，提示加固，保留当前连击。此处只试读受阻反馈。',
 cancel:'触摸中断，落点撤销，包裹按首次取消的回退位置归带。分数与连击不变。',
 teach:'教学时停中拖偏，东区引导保留。没有错误叉，也不会断连。'
}
const {layouts,imgs}=B04_DATA,im={},g=$('stage').getContext('2d',{alpha:false,willReadFrequently:false})
const preference=matchMedia('(prefers-reduced-motion: reduce)')
const matched=layouts.find(a=>a.W===innerWidth&&a.H===innerHeight)
let o=matched||layouts[1],clip='dispatch',playing=!preference.matches,t=0
let trial=false,one=!!matched,trialState=null,pid=null,previous=0,ready=false,beat='',trialPaused=false
const compact=bindPreviewKey($('compact'),()=>one&&pid===null&&!pause.busy(),()=>$('one').click())
const pause=bindPreviewKey($('hudPlay'),()=>ready&&pid===null&&!compact.busy(),()=>{
 if(!trial)play(!playing)
 else {
  trialPaused=!trialPaused
  $('grab').hidden=trialPaused
  $('result').textContent=trialPaused?'试拖已暂停，点右上角继续。':'可以继续拖放了。'
  previous=0
 }
},paint)
const down=(el,yes)=>el.setAttribute('aria-pressed',String(yes))
$('low').checked=preference.matches
const reduced=()=>$('low').checked
function resize(){
 const r=$('screen').getBoundingClientRect(),k=one?1:Math.min(1,r.width/o.W,r.height/o.H)
 $('compact').style.top=o.inset+'px'
 pause.place(o,o.pause)
 $('wrap').style.width=o.W*k+'px';$('wrap').style.height=o.H*k+'px'
 $('grab').style.top=(o.lanes[0].cy-o.W*94/1080)/o.H*100+'%'
 $('grab').style.height=o.W*188/1080/o.H*100+'%'
 $('scale').textContent=Math.round(k*100)+'% · '+(k===1?'原大':'缩览')
}
function size(){
 $('stage').width=o.W*2;$('stage').height=o.H*2
 g.setTransform(2,0,0,2,0,0)
 for(const b of $('sizes').children)down(b,b.dataset.size===o.id)
 resize()
}
function play(value){
 playing=value
 $('play').textContent=playing?'暂停':'播放'
 previous=0
}
const icon=document.createElement('canvas')
let drawn=''
function drawPause(paused,press){
 if(!paused&&!press)return
 const [x,y,w,h]=o.pause
 const key=[o.id,paused,press,reduced()].join('/')
 if(drawn!==key){
  icon.width=2*w;icon.height=2*h
  const layer=icon.getContext('2d',{willReadFrequently:true})
  layer.setTransform(2,0,0,2,-x*2,-y*2)
  MeterFX.draw(layer,im,{...o.hud,reduced:reduced(),playback:{paused,press}})
  drawn=key
 }
 g.drawImage(icon,x,y,w,h)
}
function paint(){
 if(!ready)return
 const m=trial?trialState:fx.snapshot(o,clip,t,reduced())
 const result=fx.render(g,im,m,t,reduced())
 const paused=trial?trialPaused:!playing,press=pause.depth(reduced())
 const label=(paused?'继续':'暂停')+(trial?'试拖':'回放')
 if($('hudPlay').getAttribute('aria-label')!==label)$('hudPlay').setAttribute('aria-label',label)
 drawPause(paused,press)
 const stage=$('stage')
 stage.dataset.score=result.points;stage.dataset.counts=result.counts.join(',')
 stage.dataset.drag=m.drag?m.drag.b.i:''
 stage.dataset.combo=result.combo;stage.dataset.particles=result.particles
 if(trial)return
 $('time').textContent=(t/1000).toFixed(3)+' s'
 $('timeline').value=Math.round(t)
 const step=fx.scenes[clip].steps.findLast(([ms])=>t>=ms)[1]
 if(step!==beat){
  beat=step;$('mark').textContent=step
  for(const b of $('beats').children)b.setAttribute('aria-current',String(b.textContent===step))
 }
}
function tick(now){
 if(!document.hidden){
  if(previous>0&&(trial?!trialPaused:playing)){
   const dt=now-previous
   if(trial)t+=dt
   else t=(t+dt*Number($('speed').value))%fx.scenes[clip].duration
   paint()
  }
  previous=now
 }
 requestAnimationFrame(tick)
}
function seek(ms){play(false);t=ms;paint()}
function installClip(){
 clip=$('clip').value;beat='';t=0
 $('note').textContent=notes[clip]
 $('timeline').max=fx.scenes[clip].duration
 $('beats').replaceChildren()
 $('beats').classList.toggle('long',fx.scenes[clip].steps.length===6)
 for(const [ms,text] of fx.scenes[clip].steps){
  const b=document.createElement('button');b.textContent=text
  b.onclick=()=>seek(ms);$('beats').append(b)
 }
}
function clearCapture(){
 const id=pid;pid=null
 if(id!==null&&$('grab').hasPointerCapture(id))$('grab').releasePointerCapture(id)
}
function fresh(){
 pause.reset();compact.reset();trialPaused=false;$('grab').hidden=false
 clearCapture()
 t=0;previous=0
 trialState=fx.controls(o,'manual')
 trialState.locked=$('lock').checked?0:-1
 trialState.teaching=$('teach').checked
 // Keep three practice slots separated, even after the first 20% cancellation grace.
 trialState.boxes.forEach((b,i)=>b.start=[.84,.445,.05][i])
 $('result').textContent=trialState.teaching?'将带上的「东」拖到东区。':trialState.locked>=0?'东区已锁，仍可分拣西区和南区。':'先试右侧的东区件。拖到货架外松手可取消。'
 paint()
}
function mode(live){
 pause.reset();compact.reset()
 clearCapture()
 trial=live;down($('demo'),!live);down($('trial'),live)
 $('cinema').hidden=live;$('practice').hidden=!live;$('grab').hidden=!live
 if(live){
  play(false);$('note').textContent='从传送带拖到同名列。带速和关卡计时冻结，每次成功后原位补一件，方便连续试拖。'
  fresh()
 }else{installClip();play(!preference.matches);paint()}
}
for(const [key,value] of Object.entries(fx.scenes))$('clip').add(new Option(value.title,key))
for(const [i,a] of layouts.entries()){
 const b=document.createElement('button');b.append(['短屏','基准屏','宽屏','长屏'][i])
 const sub=document.createElement('small');sub.textContent=a.id.replace('x',' × ');b.append(sub)
 b.dataset.size=a.id;b.onclick=()=>{o=a;size();if(trial)fresh();else paint()}
 $('sizes').append(b)
}
$('play').onclick=()=>{pause.reset();play(!playing);paint()}
$('restart').onclick=()=>{t=0;play(true);paint()}
$('timeline').oninput=e=>seek(Number(e.target.value))
$('clip').onchange=()=>{installClip();play(!preference.matches);paint()}
$('demo').onclick=()=>mode(false);$('trial').onclick=()=>mode(true)
$('reset').onclick=fresh
for(const [a,b] of [['lock','teach'],['teach','lock']])$(a).onchange=()=>{if($(a).checked)$(b).checked=false;fresh()}
function interrupt(){pause.cancel();compact.cancel();finish(null,true)}
$('low').onchange=()=>{interrupt();pause.reset();paint()}
preference.onchange=()=>{$('low').checked=preference.matches;if(preference.matches)play(false);$('low').onchange()}
$('gray').onchange=()=>$('stage').style.filter=$('gray').checked?'grayscale(1)':'none'
function showScale(){
 down($('one'),one)
 $('screen').classList.toggle('native',one)
 $('one').textContent=one?'缩览':'原大 1×'
 resize()
 if(innerWidth<=800)window.scrollTo(0,0)
}
$('one').onclick=()=>{interrupt();one=!one;showScale()}
function coords(e){
 const r=$('stage').getBoundingClientRect()
 return [(e.clientX-r.left)*o.W/r.width,(e.clientY-r.top)*o.H/r.height]
}
function finish(e,cancel){
 if(pid===null||!trial||e&&e.pointerId!==pid)return
 const d=trialState.drag,b=d.b
 if(!cancel)fx.move(trialState,t,...coords(e))
 const result=fx.release(trialState,t,cancel,reduced())
 clearCapture()
 if(result.points){
  const j=result.zone
  const next=fx.names[j]+'  +'+result.points
  $('result').textContent=next+(result.packed?'，已发货。空格可立即再放。':'，已上架。')
  if(trialState.teaching)trialState.teaching=false
  trialState.boxes[b.i]={i:b.i,col:b.col,born:t+65,start:[.84,.445,.05][b.i]}
  $('teach').checked=false
 }else $('result').textContent={wrong:'请放'+fx.names[b.col]+'，连击归零。',lock:'点货架加固，连击保留。',cancel:'已取消，连击保留。',teach:'教学继续，将东区件拖到东区。'}[result.kind]
 trialState.events=trialState.events.filter(n=>t-n.t<1700)
 paint()
}
const pad=$('grab')
pad.onpointerdown=e=>{
 if(!ready||!trial||trialPaused||pause.busy()||compact.busy()||pid!==null||e.button!==0||!e.isPrimary)return
 const [x,y]=coords(e),i=fx.pick(trialState,t,x,y)
 if(i<0||trialState.teaching&&trialState.boxes[i].col!==0)return
 if(!fx.grab(trialState,i,t,x,y))return
 pid=e.pointerId;pad.setPointerCapture(pid);paint()
}
pad.onpointermove=e=>{
 if(e.pointerId!==pid)return
 fx.move(trialState,t,...coords(e));paint()
}
pad.onpointerup=e=>finish(e,false)
pad.onpointercancel=pad.onlostpointercapture=e=>finish(e,true)
window.addEventListener('blur',interrupt)
document.addEventListener('visibilitychange',()=>{previous=0;if(document.hidden)interrupt()})
window.addEventListener('keydown',e=>{if(e.key==='Escape')interrupt()})
window.addEventListener('resize',()=>{interrupt();resize()})
installClip();size();showScale();play(playing)
if(preference.matches)t=1235
Promise.all(Object.entries(imgs).map(async([key,url])=>{
 const image=new Image();image.src=url;await image.decode();im[key]=image
})).then(()=>{
 ready=true;paint();$('stage').dataset.ready='1'
 requestAnimationFrame(tick)
}).catch(e=>{$('note').textContent='画面载入失败，请重新打开本地文件。';console.error(e)})
