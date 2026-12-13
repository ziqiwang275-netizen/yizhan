'use strict'
const $=id=>document.getElementById(id),data=JSON.parse($('art').textContent)
const stage=$('stage'),screen=$('screen'),g=screen.getContext('2d'),detail=$('detail').getContext('2d')
const size=$('size'),choice=$('sample'),low=$('low'),risk=$('risk'),air=$('air'),seek=$('seek')
const parcel=$('parcel'),pause=$('pause'),play=$('toggle'),media=matchMedia('(prefers-reduced-motion: reduce)')
const {scenes,period}=ShopReview
const match=data.windows.find(s=>s===innerWidth+'x'+innerHeight)
for(const s of data.windows)size.add(new Option(s.replace('x',' × '),s))
size.value=match||data.windows[1];low.checked=media.matches
const set=(el,title)=>{if(el.textContent!==title)el.textContent=title}
const load=url=>new Promise((yes,no)=>{
 const im=new Image();im.onload=()=>yes(im);im.onerror=()=>no(new Error('分件缺失 '+url));im.src=url
})
function make(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;return c
}
let view=null,o=null,pass=false,native=!!match,playing=false,sequence=0,scheduled=0
let t=0,last=0,trial=null,pointer=null,contact=null,keep=0,frame=null
const end=()=>pass?view.q.duration:period
const canMove=()=>pass||(!low.checked&&!risk.checked&&air.checked)
const point=e=>{
 const r=screen.getBoundingClientRect()
 return [(e.clientX-r.left)*o.W/r.width,(e.clientY-r.top)*o.H/r.height]
}
function layout(){
 if(!view)return
 const narrow=innerWidth<=820,col=stage.parentElement.clientWidth
 const scale=Math.min(1,col/o.W,native?1:(narrow?innerHeight*.53:innerHeight-36)/o.H)
 stage.style.width=o.W*scale+'px';stage.style.height=o.H*scale+'px'
 document.querySelector('main').classList.toggle('native',native)
 set($('scale'),native?'缩览':col<o.W?'适宽':'原大')
}
function position(el,[x,y,w,h]){
 Object.assign(el.style,{left:x/o.W*100+'%',top:y/o.H*100+'%',width:w/o.W*100+'%',height:h/o.H*100+'%'})
}
function calibration(state){
 const host=$('host').value
 if(!host&&!$('hits').checked)return
 const {W,H,inset,bottom}=o
 g.save()
 if(host){
  const [x,y,w,h]=o[host]
  g.fillStyle='#311a343d';g.fillRect(0,0,W,inset);g.fillRect(0,H-bottom,W,bottom)
  g.fillStyle='#152432';g.beginPath();g.roundRect(.32*W,-inset,.36*W,2*inset,inset/3);g.fill()
  g.beginPath();g.roundRect(x,y,w,h,h/2);g.fill()
  g.fillStyle='#f1fcff';g.textAlign='center';g.textBaseline='middle';g.font='bold 13px system-ui'
  g.fillText((host==='wx'?'微信':'抖音')+'占位',x+w/2,y+h/2)
  g.beginPath();g.roundRect(.31*W,H-bottom*.51,.38*W,4,2);g.fill()
 }
 if($('hits').checked){
  g.lineWidth=1.6;g.setLineDash([5,3]);g.strokeStyle='#17398b'
  g.strokeRect(...state.pause)
  if(trial&&!trial.finished&&trial.pickup()){
   for(const box of o.layout.targets)g.strokeRect(...box)
   const {x,y}=trial.pickup(),r=trial.radius,d=trial.half
   g.beginPath();g.rect(x-d,y-r,2*d,2*r);g.clip()
   for(const n of state.neighbors||[]){
    const a=Math.atan2(n.y-y,n.x-x),dist=Math.hypot(x-n.x,y-n.y)/2
    if(dist>=r)continue
    g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.rect(-r,-r,r+dist,2*r);g.restore();g.clip()
   }
   g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.stroke()
   g.fillStyle='#0c655e42';g.fill()
  }
 }
 g.restore()
}
function loupe(){
 const [x,,w]=view.layer.box,fresh=view.theme==='fresh'
 const width=(fresh?98:79)*o.s,top=fresh?0:o.hud.y-48*o.s
 const src=[2*x+w-width,2*top,2*width,2*width*196/380]
 detail.clearRect(0,0,776,196)
 detail.drawImage(view.plate,...src,0,0,380,196)
 detail.drawImage(screen,...src,396,0,380,196)
 set($('before'),(fresh?'篷边':'胶带')+' · 原景')
 set($('after'),low.checked?'低动效 · 静止':risk.checked?'警报 · 静止':!air.checked?'已关闭环境动作':
  frame.amount<.01?'操作中 · 静止':frame.changed?view.urgent?'急件 · 减弱':'当前 · 有风':'当前 · 静止')
}
function caption(){
 const {state:s}=frame
 const bias=risk.checked&&!view.alarm?'警报对照。':''
 if(trial?.hand)return s.hover<0?'已拿起，拖到对应的品类牌下。':'当前对准「'+o.rack.labels[s.hover]+'」。'
 if(s.step==='wrong'||s.step==='back')return s.step==='wrong'?'品类不同，回带途中可以重新拿起。':'已取消，回带途中可以重新拿起。'
 if(trial?.finished)return (s.packed?'满列发货':'已入列')+'　+'+s.points+' 分。按「复位」再试一次。'
 if(low.checked)return '低动效停住环境。分拣回放保留读秒、投放和计分。'
 if(risk.checked)return bias+'溢出只剩一格，装饰停止，保留警报与操作反馈。'
 if(!air.checked)return bias+'已关闭环境动作，原来的货架和操作时序不变。'
 if(pass){
  if(t>=view.q.land)return bias+(s.pack||s.packed?'满列发货':'完成投放')+'　当前得分 '+s.score
  return bias+(t>=view.q.start?'拿起后，环境动作在 180 毫秒内收起。':'看上方窗景，再看传送带和面单。')
 }
 return bias+(view.urgent?'急件在场，环境动作幅度降至 45%。':view.theme==='fresh'?'右上方两片篷边先后抬起，左侧花束与配送车保持原位。':
  '卷芯留在窗台上，胶带末端翘起，随后贴回木面。')
}
function draw(){
 if(!view)return
 const now=performance.now(),depth=contact.frame(now,low.checked).get('pause')||0
 const gesture=trial?.frame(now,low.checked)||{}
 frame=view.draw(g,t,{...gesture,pass,risk:risk.checked,level:air.checked?gesture.level??1:0,low:low.checked,
  playback:{paused:!playing,press:depth}})
 const {state:s}=frame
 loupe();calibration(s)
 position(pause,s.pause);pause.hidden=false;pause.disabled=play.disabled=!canMove()
 set(play,play.disabled?'已静止':playing?'暂停':t>=end()?'重播':'播放')
 pause.setAttribute('aria-label',play.textContent)
 const pickup=trial?.pickup()
 parcel.hidden=!trial||!pickup||!trial.hand&&!trial.waiting&&!gesture.live.back
 if(!parcel.hidden){
  position(parcel,[pickup.x-trial.half,pickup.y-trial.radius,2*trial.half,2*trial.radius])
  parcel.setAttribute('aria-label','拖动'+view.label)
 }
 set($('time'),(t/1000).toFixed(2)+' s')
 set($('note'),caption());seek.value=Math.round(t)
 const selected=[...$('steps').children].findLast(b=>+b.value<=t)
 for(const b of $('steps').children)b.setAttribute('aria-current',String(b===selected))
 Object.assign(stage.dataset,{win:o.id,id:view.id,pass:+pass,running:+playing,time:Math.round(t),wind:+frame.changed,
  level:frame.amount.toFixed(3),low:+low.checked,risk:+risk.checked,held:contact.held?.id||'',depth:+!!depth,
  step:s.step||(s.done?'done':t>=view.q.start&&pass?'drag':'ready'),target:s.hover??-1,score:s.score,
  seconds:s.clock?.seconds??'',graced:+!!gesture.live?.graced})
 if(!scheduled&&!document.hidden&&(playing||now<keep||trial?.active(now)||contact.held))scheduled=requestAnimationFrame(tick)
}
function tick(now){
 scheduled=0
 if(!view)return
 const dt=last?Math.max(0,now-last):0;last=now
 if(playing&&(!trial||!trial.active(now))){
  t+=dt
  if(t>=end()){
   if($('loop').checked)t%=end()
   else{t=end();playing=false}
  }
 }
 draw()
}
function toggle(){
 if(!view||!canMove()||pointer!==null)return
 if(t>=end())t=0
 playing=!playing;last=0
}
function finish(e,cancel){
 const id=pointer
 if(id===null||e&&e.pointerId!==id)return
 const now=performance.now()
 if(!cancel)trial.move(now,...point(e))
 trial.end(now,low.checked,cancel)
 pointer=null
 if(parcel.hasPointerCapture(id))parcel.releasePointerCapture(id)
 draw()
}
parcel.onpointerdown=e=>{
 if(!trial||!e.isPrimary||e.button!==0||pointer!==null||contact.held)return
 if(!trial.begin(performance.now(),...point(e),frame.state.neighbors))return
 pointer=e.pointerId;parcel.setPointerCapture(pointer);draw()
}
// A fast throw can start inertial scrolling and consume the next tap in Chrome.
// Stop the native gesture only on a parcel actually held by this review page.
parcel.addEventListener('touchmove',e=>{
 if(pointer!==null&&e.cancelable)e.preventDefault()
},{passive:false})
parcel.onpointermove=e=>{
 if(e.pointerId!==pointer)return
 trial.move(performance.now(),...point(e));draw()
}
parcel.onpointerup=e=>finish(e,false)
parcel.onpointercancel=parcel.onlostpointercapture=e=>finish(e,true)
function inside(e){
 const [x,y,w,h]=frame.state.pause,[a,b]=point(e)
 return x<=a&&a<x+w&&y<=b&&b<y+h
}
function up(e,ok){
 if(contact?.held?.token!==e.pointerId)return
 const at=performance.now()
 contact.end(e.pointerId,at,low.checked,ok)
 if(pause.hasPointerCapture(e.pointerId))pause.releasePointerCapture(e.pointerId)
 keep=at+205;draw()
}
pause.onpointerdown=e=>{
 if(!view||pointer!==null||e.button!==0||!e.isPrimary||pause.disabled)return
 e.preventDefault()
 if(contact.begin(e.pointerId,'pause',performance.now(),low.checked))pause.setPointerCapture(e.pointerId)
 draw()
}
pause.onpointermove=e=>{if(contact?.held&&(!inside(e)||e.getCoalescedEvents?.().some(p=>!inside(p))))up(e,false)}
pause.onpointerup=e=>up(e,inside(e))
pause.onpointercancel=pause.onlostpointercapture=e=>up(e,false)
pause.onclick=e=>{if(!e.detail&&!e.pointerType&&!contact?.held){toggle();draw()}}
pause.oncontextmenu=parcel.oncontextmenu=e=>e.preventDefault()
function interrupt(){
 if(!view)return
 finish(null,true)
 const token=contact.held?.token
 contact.cancel(performance.now(),low.checked,true)
 if(token!=null&&pause.hasPointerCapture(token))pause.releasePointerCapture(token)
 playing=false;last=0;draw()
}
function jump(ms){
 if(!view)return
 interrupt();t=ms;draw()
}
function flow(value){
 if(!view)return
 interrupt()
 pass=value;t=0
 trial=!pass&&!view.night?ShopTrial(view):null
 const text=view.theme==='promo'?'胶带末端':'右侧薄荷篷'
 set($('guide'),pass?'原速回放。核对拿起、投放和回执时，'+text+'能否及时停住。':
  view.night?'每日夜色沿用原来的窗景与徽章。原警报始终保留，操作请切换到分拣回放。':
  '先看'+text+'。再把「'+view.label+'」拖到「'+o.rack.labels[view.zone]+'」列，观察窗边怎样收静。')
 const buttons=$('flow').children
 set(buttons[0],view.night?'看夜景':'看环境 · 试拖')
 for(const b of buttons)b.setAttribute('aria-pressed',String(pass===(b.value==='pass')))
 seek.max=end()
 $('steps').replaceChildren(...(pass?view.replaySteps:view.beats).map(([ms,text])=>{
  const b=document.createElement('button')
  b.textContent=text;b.value=ms;b.onclick=()=>jump(ms);return b
 }))
 draw()
}
async function open(){
 const seq=++sequence
 interrupt();cancelAnimationFrame(scheduled);scheduled=0;view=null;trial=null
 stage.dataset.ready='0';parcel.hidden=pause.hidden=true
 const id=Object.hasOwn(scenes,location.hash.slice(1))?location.hash.slice(1):'five'
 const theme=scenes[id][0]
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.value===theme))
 choice.replaceChildren(...Object.entries(scenes).filter(([,v])=>v[0]===theme).map(([k,v])=>new Option(v[1],k)))
 choice.value=id;set($('note'),'正在读取美术分件…')
 const result=await ShopReview.open(data,size.value,id,load,make)
 if(seq!==sequence)return
 view=result;o=view.o;risk.checked=view.alarm;risk.disabled=view.alarm
 risk.title=view.alarm?'保留原始临界警报':'叠加溢出预警对照'
 screen.width=o.W*2;screen.height=o.H*2;g.scale(2,2)
 contact=B11Contact.create({targets:()=>[{id:'pause',label:'播放',rect:frame?.state.pause||[0,0,0,0]}],confirm:toggle})
 layout();flow(false);stage.dataset.ready='1'
}
function refresh(){
 open().catch(err=>{set($('note'),'分件未能载入，请保留原有目录结构。');console.error(err)})
}
function preferences(){
 interrupt();air.disabled=low.checked;draw()
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{location.hash=b.value==='promo'?'five':'twin'}
for(const b of $('flow').children)b.onclick=()=>flow(b.value==='pass')
choice.onchange=()=>{location.hash=choice.value}
size.onchange=window.onhashchange=refresh
$('reset').onclick=()=>flow(pass)
$('scale').onclick=()=>{if(pointer!==null||contact?.held)interrupt();native=!native;layout();if(innerWidth<=820)scrollTo(0,0)}
play.onclick=()=>{toggle();draw()}
seek.oninput=()=>jump(+seek.value)
$('host').onchange=$('hits').onchange=draw
risk.onchange=air.onchange=low.onchange=preferences
media.onchange=()=>{low.checked=media.matches;preferences()}
window.onresize=()=>{if(pointer!==null||contact?.held)interrupt();layout()};window.onblur=interrupt
document.onvisibilitychange=()=>{if(document.hidden)interrupt()}
window.onkeydown=e=>{if(e.key==='Escape')interrupt()}
preferences();refresh()
