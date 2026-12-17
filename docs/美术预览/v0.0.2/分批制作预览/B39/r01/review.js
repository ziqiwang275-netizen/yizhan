'use strict'
const $=id=>document.getElementById(id)
const screens=[...document.querySelectorAll('canvas')],scene=$('scene'),size=$('size'),seek=$('seek'),rate=$('rate'),play=$('play'),reset=$('reset')
const routes={task:'任务领取与返回',levels:'选关、暂停与继续',win:'结算与模拟双倍',tier:'解压暂停与换档'}
const tips={
 urge:'西区和南区同时锁定。只有西区受催件影响，先自动解锁。',manual:'西区催件后手动加固。铃铛保留到催件结束，锁标先撤下。',
 stall:'抛锚 3 秒。包裹、带面和急件一起停，关卡剩余时间继续走。',overlap:'先用喘息，再触发抛锚。停带取剩余时长的较大值，不相加。',
 alarm:'两格已满。停带时仍保留溢出提示，恢复后警报优先于加速。',wave:'喘息停带 10 秒，得分加倍 6 秒。进入第二波后，急件仍然冻结。',
 group:'美妆列的三件包裹一次发出。普通落章，低动效直接盖印，得分一致。',empty:'美妆列为空，跳过团购。',locked:'锁列保留两件，稍后解除锁定也不补发。'
}
for(const [title,mode] of [['挑战 · 营业事件','challenge'],['每日爆单','daily'],['解压分拣','relax'],['跨页操作','route']]){
 const group=document.createElement('optgroup');group.label=title;scene.append(group)
 if(mode==='route')for(const [key,title] of Object.entries(routes))group.append(new Option(title,key))
 else for(const a of Object.values(B39.samples))if(a.mode===mode)group.append(new Option(a.title,a.key))
}
for(const id of Object.keys(B38.screens))size.add(new Option(id.replace('x',' × '),id))
size.value='390x845';scene.value='group'
let ready=false,active=false,last=0,raf=0,ms=0,mode='',id='',W,H,model,view,hits=[],finger=null,flash=null,block=null
const images={},shop={},dialog={}
async function load(map,target,prefix=''){
 await Promise.all(Object.entries(map).map(async([k,f])=>{
  const a=new Image();a.src=prefix+f;await a.decode();target[k]=a
 }))
}
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
function draw(){
 if(!ready)return
 const a=B39.samples[mode],s=a&&Time39.read(mode,ms),key=finger?.key||''
 screens.forEach((c,i)=>{
  const g=c.getContext('2d'),low=i===1
  g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,H);g.save()
  if(a){Day39.render(g,images,id,s,low);hits=[]}
  else if(view==='pause'||view==='result'){
   hits=Art37.render(g,dialog,id,model,key,null,ms,low)
  }else if(view==='rest'){
   g.drawImage(dialog[id+'rest'],0,0,W,H)
   const {nav,hud}=B38.screens[id]
   hits=[{key:'pause',x:W-56,y:nav+hud/2-24,w:48,h:48}]
  }else if(view==='game'){
   g.drawImage(dialog[id+'pause'],0,0,W,H)
   const {nav,hud}=B38.screens[id]
   hits=[{key:'pause',x:W-56,y:nav+hud/2-24,w:48,h:48}]
  }else{
   hits=Shop.render(g,shop,id,model,key)
   if(view==='levels'&&!low&&ms<208){
    hits.filter(h=>h.key.startsWith('go')).forEach(({x,y,w,h},j)=>{
     const p=Math.min(1,Math.max(0,(ms-12*j)/100))
     g.fillStyle='rgba(255,242,209,'+(.65*(1-p))+')'
     g.beginPath();g.roundRect(x,y,w,h,12);g.fill()
    })
   }
  }
  const contact=finger?hits.find(h=>h.key===finger.key):flash&&ms<flash.end&&flash
  if(contact){
   const {x,y,w,h}=contact
   g.lineWidth=3;g.strokeStyle='#ffe097';g.beginPath();g.roundRect(x+2,y+2,w-4,h-4,12);g.stroke()
  }
  g.restore()
 })
 seek.value=ms
 play.textContent=a?active?'暂停':ms>=a.duration?'重播':'播放':'跳过入场'
 if(a){
  $('info').textContent=(ms/1000).toFixed(2)+' 秒　·　'+s.status+'　·　'+s.score+' 分　'+(a.mode==='daily'?'第 '+s.wave+' 波　':a.mode==='relax'?a.cols+' 列　':'')+(s.stop?'停带剩 '+s.stop+' 秒　':'')+(s.flow?'×2 剩 '+s.flow+' 秒':'')
  $('hint').textContent=tips[mode]||(a.date?a.date+'　'+a.tag+'。从第一波高峰进入第二波，核对题名和波次。':'来件间隔 '+a.interval+' 秒。核对包裹移动速度和无压力提示。')
 }else{
  if(mode==='tier'){
   $('info').textContent=model.exit&&view!=='rest'?model.exit:'解压分拣 · 悠闲'
   $('hint').textContent='点切换到舒缓，检查重开后主题、列数、提示和道具区。'
   return
  }
  $('info').textContent=routes[mode]+' · '+({task:'钞票 '+model.cash,home:'首页',game:'第 1 关',pause:'已暂停',levels:'关卡列表',result:'已追加 '+model.bonus+' 钞票'})[view]
  $('hint').textContent=({task:'点领取，可快速双点。返回首页，再点任务核对已领状态。',home:'点每日任务，核对领取状态和旧提示。',game:'点右上角暂停。',pause:'继续分拣、重新开始或返回关卡。',levels:'点第 1 关，进入暂停测试。',result:'点视频双倍模拟成功，快速双点核对奖励次数。点关卡可返回选关。'})[view]
 }
}
function stop(){active=false;cancelAnimationFrame(raf)}
function run(){
 stop();active=true;last=performance.now();draw();raf=requestAnimationFrame(tick)
}
function tick(now){
 if(!active)return
 const d=now-last
 if(d>=1000/Number(rate.value)-.5){
  last=now
  const end=B39.samples[mode]?.duration??2400
  ms=Math.min(end,ms+Math.min(d,100))
  if(ms>=end)stop()
  draw()
 }
 if(active)raf=requestAnimationFrame(tick)
}
function cancel(){finger=null;flash=null}
function rest(){
 if(!ready)return
 stop();cancel()
 if(routes[mode])ms=2400
 draw()
}
function openScene(replay=false){
 if(!ready)return
 stop();cancel();block=null;mode=scene.value;id=size.value
 const a=B39.samples[mode];({W,H}=B38.screens[id])
 fit()
 seek.hidden=!a;reset.textContent=a?'从头播放':'重新体验'
 if(a){model=null;view='';seek.max=a.duration;ms=replay?0:a.focus}
 else{
  model=mode==='tier'?Flow37.create('relax'):mode==='win'?Flow37.create('win'):Route.create(mode,mode==='task'?'ready':'new')
  view=model.view;ms=0
 }
 if(!a||replay)run();else draw()
}
function fit(){
 for(const c of screens){
  c.width=2*W;c.height=2*H
  c.parentElement.style.width='min('+W+'px, '+(W/H*88)+'dvh)'
 }
}
function act(h){
 const k=h.key,old=view
 if(view==='rest'){model=Flow37.create('relax');view='pause'}
 else if(view==='game'){model=Flow37.create('pause');view='pause'}
 else if(view==='pause'||view==='result'){
  const ticket=Flow37.act(model,k)
  if(ticket)Flow37.finish(model,ticket,'ok')
  if(mode==='tier'&&k==='tier'){
   scene.value=['easy','mild','brisk'][model.tier];openScene(true);return
  }
  if(mode==='tier'&&k==='resume'){
   view='rest';ms=2400;draw();return
  }
  if(model.exit){
   if(k==='back'||k==='levels'){model=Route.create('levels','new');view='levels'}
   else if(mode==='tier'&&k==='again'){scene.value='easy';openScene(true);return}
   else if(view==='pause'||k==='again')view='game'
   else {view='result';$('hint').textContent=model.exit}
  }
 }else{
  Route.act(model,k)
  view=model.entry?'game':model.view
 }
 if(model.view==='result'&&view==='pause')view='result'
 if(old!==view){ms=0;flash=null}
 else {ms=2400-125;flash={...h,end:2400}}
 run()
}
function pick(e){
 const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.x)*W/r.width,y=(e.clientY-r.y)*H/r.height
 return hits.find(h=>!h.off&&x>=h.x&&y>=h.y&&x<h.x+h.w&&y<h.y+h.h)
}
for(const c of screens){
 c.onpointerdown=e=>{
  if(!ready||finger||!e.isPrimary||e.button!==0)return
  const h=pick(e)
  if(!h||block&&performance.now()<block.until&&Math.hypot(e.clientX-block.x,e.clientY-block.y)<18)return
  c.setPointerCapture(e.pointerId);finger={id:e.pointerId,key:h.key};flash=null;draw()
 }
 c.onpointermove=e=>{if(finger?.id===e.pointerId&&pick(e)?.key!==finger.key){cancel();draw()}}
 c.onpointerup=e=>{
  if(finger?.id!==e.pointerId)return
  const key=finger.key,h=pick(e);cancel()
  if(h?.key!==key){draw();return}
  block={x:e.clientX,y:e.clientY,until:performance.now()+220};act(h)
 }
 c.onpointercancel=c.onlostpointercapture=e=>{if(finger?.id===e.pointerId){cancel();draw()}}
}
scene.onchange=()=>openScene()
$('strength').onchange=()=>{
 cancel()
 screens[0].parentElement.hidden=$('strength').value==='low'
 screens[1].parentElement.hidden=$('strength').value==='normal'
 draw()
}
size.onchange=()=>{
 if(!ready)return
 cancel();id=size.value;({W,H}=B38.screens[id])
 fit();draw()
}
window.addEventListener('resize',()=>{cancel();draw()})
reset.onclick=()=>openScene(true)
play.onclick=()=>{
 if(active||routes[mode])rest()
 else{if(ms>=B39.samples[mode].duration)ms=0;run()}
}
seek.oninput=()=>{stop();cancel();ms=Number(seek.value);draw()}
rate.onchange=()=>{cancel();draw()}
window.addEventListener('blur',rest);window.addEventListener('pagehide',rest)
document.addEventListener('visibilitychange',()=>{if(document.hidden)rest()})
Promise.all([document.fonts.load('16px Round'),load(B39.files,images),load(B36.files,shop,'../../B36/r01/'),
 load(Object.fromEntries(Object.entries(B37.files).filter(([k])=>!/^\d/.test(k)||k.endsWith('pause')||k.endsWith('rest'))),dialog,'../../B37/r01/')]).then(()=>{
 images.evening=Day39.evening(images,surface);ready=true;openScene()
}).catch(err=>{$('info').textContent='载入失败，请检查校样目录。';console.error(err)})
