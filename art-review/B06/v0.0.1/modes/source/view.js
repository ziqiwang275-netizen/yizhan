'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),cv=stage.querySelector('canvas'),g=cv.getContext('2d')
 const {layouts,imgs,keys}=DATA,decoded={},im={},fx=ModesFX
 await Promise.all(Object.entries(imgs).map(async([key,url])=>{
  const pic=new Image();pic.src=url;await pic.decode();decoded[key]=pic
 }))
 for(const [key,src]of Object.entries(keys))im[key]=decoded[src]
 fx.prepare(im,(width,height)=>Object.assign(document.createElement('canvas'),{width,height}))
 const details={
  night_rush:'看右上角的易碎标，入格后点货架加固。注意急件计时和下一波的翻牌。',
  scan_mystery:'问号先遮住单品，扫码完成才露出盲盒。认出商品后再送进潮玩格。',
  heavy_express:'超重件先放在左下角的磅秤上，等指针走完再看商品自动入格。',
  return_storm:'把带回转箭头的退货袋投进右下角的异常箱。看箱盖和收件数同步变化。',
  dual_turbo:'上下两条带同时送件。鲜花满列后打包，注意右上方保留的溢出警报。',
  easy:'两列片区慢慢整理，东区满三格就打包。打开暂停卡可换到舒缓。',
  mild:'大促场景偶尔送来占两格的大件。打开暂停卡可换到轻快。',
  brisk:'云仓送件稍快，易碎件需要加固。打开暂停卡可回到悠闲。'
 }
 const scene=$('scene'),size=$('size'),low=$('low'),seek=$('seek'),toggle=$('toggle')
 const mobile=()=>innerWidth<=780
 const modes=Object.keys(layouts),sizes=layouts.easy
 for(const mode of ['daily','relax']){
  const group=document.createElement('optgroup')
  group.label=mode==='daily'?'每日挑战':'解压模式'
  for(const k of modes){
   const d=layouts[k][0].sample
   if(d.mode===mode)group.append(new Option(d.title,k))
  }
  scene.append(group)
 }
 const distance=o=>Math.hypot(o.W-innerWidth,o.H-innerHeight)
 sizes.forEach((o,i)=>size.add(new Option(o.W+' × '+o.H,i)))
 size.value=mobile()?sizes.indexOf(sizes.reduce((a,b)=>distance(a)<distance(b)?a:b)):1
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 low.checked=media.matches
 let id,o,t=0,state='entry',last=0,raf=0,playing=false,press=null
 const actions={},buttons={}
 const busy=()=>Object.values(actions).some(a=>a.busy())
 const hints={
  entry:'点「开始分拣」查看 3.4 秒演示',
  end:'本次整理已结束，可从当前档再来一轮',
  pause:'暂停期间，货架与传送带保持原位'
 }
 function fit(){
  const k=mobile()?Math.min(1,innerWidth/o.W):Math.min(1,(innerWidth*.48-20)/o.W,Math.max(400,innerHeight-36)/o.H)
  stage.style.width=o.W*k+'px';stage.style.height=o.H*k+'px'
  const scale=2
  if(cv.width!==o.W*scale||cv.height!==o.H*scale){cv.width=o.W*scale;cv.height=o.H*scale}
  g.setTransform(scale,0,0,scale,0,0)
 }
 function draw(){
  const live={stage:state,press,push:press?actions[press].depth(low.checked):0}
  fx.render(g,im,o,id,t,low.checked,live)
  if($('safe').checked){
   g.save()
   for(const [rect,color]of [[o.dy,'#09cefc'],[o.wx,'#ffbc30']]){
    g.strokeStyle=color;g.fillStyle=color+'48';g.lineWidth=1.7
    g.beginPath();g.roundRect(...rect,17);g.fill();g.stroke()
   }
   g.restore()
  }
  stage.dataset.id=id;stage.dataset.stage=state;stage.dataset.time=Math.round(t)
  stage.dataset.theme=o.sample.theme;stage.dataset.seed=o.sample.seedTag||''
  seek.value=Math.round(t);$('timer').textContent=(t/1000).toFixed(2)+' / 3.40 s'
  const word=playing?'停帧':state!=='play'||t===3400?'播放':'继续演示'
  if(toggle.textContent!==word)toggle.textContent=word
  const hint=hints[state]||(t===3400?'演示已停帧，可点右上角暂停查看选项':playing?'点右上角暂停，查看主题与操作':'已停帧，可拖动时间轴或继续演示')
  if($('hint').textContent!==hint)$('hint').textContent=hint
 }
 function stop(){
  playing=false;cancelAnimationFrame(raf);raf=0
 }
 function run(now){
  if(!playing)return
  t=Math.min(3400,t+Math.max(0,now-last));last=now
  if(t>=3400)stop()
  draw()
  if(playing)raf=requestAnimationFrame(run)
 }
 function show(next,at,play=false,focus=false){
  stop();t=at;state=next;press=null
  for(const a of Object.values(actions))a.reset()
  const list=fx.cardLayout(o,state).buttons
  for(const [name,b] of Object.entries(buttons)){
   const option=list.find(q=>q.act===name)
   b.hidden=!option
   if(!option)continue
   b.setAttribute('aria-label',option.text)
   actions[name].place(o,option.rect)
  }
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.value===state))
  if(play&&t<3400&&!document.hidden){playing=true;last=performance.now();raf=requestAnimationFrame(run)}
  draw()
  if(focus)buttons[list[0].act].focus({preventScroll:true})
 }
 function change(key,to='entry',focus=false){
  id=Object.hasOwn(layouts,key)?key:modes[0]
  scene.value=id;o=layouts[id][size.value]
  $('title').textContent=o.sample.mode==='relax'?'解压 · '+o.sample.title:o.sample.title
  $('detail').textContent=details[id]
  if(location.hash!=='#'+id)history.replaceState(null,'','#'+id)
  fit();show(to,0,to==='play',focus)
 }
 function act(name){
  const keyboard=document.activeElement===buttons[name]
  if(name==='start')show('play',0,true,keyboard)
  if(name==='pause')show('pause',t,false,keyboard)
  if(name==='resume')show('play',t,true,keyboard)
  if(name==='restart')change(o.sample.next||id,'play',keyboard)
  if(name==='leave')show(o.sample.next?'end':'entry',0,false,keyboard)
 }
 for(const name of ['start','pause','resume','restart','leave']){
  const b=document.createElement('button')
  b.dataset.act=name;stage.append(b);buttons[name]=b
  actions[name]=bindPreviewKey(b,()=>!b.hidden&&!busy(),()=>act(name),()=>{
   if(!b.hidden&&(actions[name].busy()||press===name)){press=name;draw()}
  })
 }
 function cancel(){
  for(const a of Object.values(actions))a.reset()
  press=null;draw()
 }
 scene.onchange=()=>change(scene.value)
 size.onchange=()=>{o=layouts[id][size.value];fit();show(state,t)}
 seek.oninput=()=>show('play',Number(seek.value))
 for(const b of $('tabs').children)b.onclick=()=>show(b.value,b.value==='entry'?0:t,b.value==='play')
 $('replay').onclick=()=>show('play',0,true)
 toggle.onclick=()=>show('play',t===3400?0:t,!playing)
 for(const b of $('marks').querySelectorAll('[value]'))b.onclick=()=>show('play',Number(b.value))
 for(const k of ['low','mono','safe','hit'])$(k).onchange=()=>{
  cv.style.filter=$('mono').checked?'grayscale(1)':''
  stage.classList.toggle('show',$('hit').checked);cancel()
 }
 media.onchange=e=>{low.checked=e.matches;cancel()}
 addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.repeat)return
  if(busy()){cancel();return}
  if(state==='play')show('pause',t,false,true)
  else if(state==='pause')show('play',t,true,true)
 })
 addEventListener('hashchange',()=>change(location.hash.slice(1)))
 addEventListener('resize',()=>{fit();cancel()})
 addEventListener('blur',()=>{stop();cancel()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();cancel()}})
 change(location.hash.slice(1))
 $('loading').hidden=true;document.body.dataset.ready='1'
})().catch(err=>{
 console.error(err)
 document.getElementById('loading').textContent='载入失败，请用新版浏览器打开完整的离线文件。'
})
