'use strict'
const $=id=>document.getElementById(id)
const stage=$('stage'),canvas=stage.querySelector('canvas'),g=canvas.getContext('2d')
const scene=$('scene'),size=$('size'),seek=$('seek'),low=$('low'),toggle=$('toggle'),buttons={},actions={}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const hints={
 heavy_express:'超重件在磅秤上停留，等指针走完再入柜。留意阿柴和秤盘之间的空隙。',
 night_rush:'易碎件入柜后需要加固。对照窗外的夜色和店内暖光，检查急件读秒。',
 scan_mystery:'扫码完成才出现商品图案。检查问号包裹经过挂牌时的遮挡。',
 return_storm:'退货袋送往右下角的异常箱。检查箱盖、落点和收件数。',
 dual_turbo:'双带同时送件，鲜花满列后打包。检查临界警报和底栏读数。'
}
const windows=Array.from(new Set(DATA.map(v=>v.o.id)))
const ids=Array.from(new Set(DATA.map(v=>v.entry.key)))
for(const key of ids)scene.add(new Option(DATA.find(v=>v.entry.key===key).o.sample.title,key))
for(const key of windows)size.add(new Option(key.replace('x',' × '),key))
const distance=win=>{const [w,h]=win.split('x').map(Number);return Math.hypot(w-innerWidth,h-innerHeight)}
size.value=innerWidth<=780?windows.slice().sort((a,b)=>distance(a)-distance(b))[0]:'390x845'
low.checked=motion.matches
let model=null,version=0,time=0,where='entry',playing=false,raf=0,previous=0,press=null
function stop(){playing=false;cancelAnimationFrame(raf)}
function clearPress(){for(const a of Object.values(actions))a.reset();press=null}
function loading(value){
 document.body.dataset.ready=value?'0':'1'
 $('loading').hidden=!value
 for(const el of document.querySelectorAll('button,input'))el.disabled=value
}
function fit(){
 if(!model)return
 const {W,H}=model.o
 const k=innerWidth<=780?Math.min(1,innerWidth/W):Math.min(1,(innerWidth*.48-20)/W,Math.max(400,innerHeight-36)/H)
 stage.style.width=W*k+'px';stage.style.height=H*k+'px'
 if(canvas.width!==W*2||canvas.height!==H*2){canvas.width=W*2;canvas.height=H*2}
 g.setTransform(2,0,0,2,0,0)
}
function draw(){
 if(!model)return
 const {o,render}=model
 render(g,time,low.checked,{stage:where,press,push:press?actions[press].depth(low.checked):0})
 if($('safe').checked){
  g.save()
  for(const [r,color]of [[o.dy,'#09cefc'],[o.wx,'#ffbc30']]){
   g.strokeStyle=color;g.fillStyle=color+'48';g.lineWidth=1.7
   g.beginPath();g.roundRect(...r,17);g.fill();g.stroke()
  }
  g.restore()
 }
 Object.assign(stage.dataset,{id:o.sample.id,window:o.id,stage:where,time:Math.round(time)})
 seek.value=Math.round(time)
 $('timer').textContent=(time/1000).toFixed(2)+' / 3.40 s'
 toggle.textContent=playing?'停帧':where!=='play'||time>=3400?'播放':'继续演示'
 const hint=where==='entry'?'点「开始分拣」查看 3.4 秒演示':where==='pause'?'暂停中，点继续或按 Esc 返回':playing?'点右上角暂停，检查按钮反馈':'拖动时间轴查看落点和遮挡'
 if($('hint').textContent!==hint)$('hint').textContent=hint
}
function run(now){
 if(!playing)return
 time=Math.min(3400,time+Math.max(0,now-previous));previous=now
 if(time>=3400)stop()
 draw()
 if(playing)raf=requestAnimationFrame(run)
}
function explain(){
 const {entry:e,plate:p,expanded:pause}=model
 const bytes=(pause?e.bytes:e.coreBytes)+p.bytes,mem=(pause?e.rgba8:e.coreRGBA8)+p.rgba8
 const n=(pause?e.files:e.coreFiles).length+p.files.length
 $('usage').innerHTML='<b>本题用图 '+n+' 张</b>　'+(bytes/1e6).toFixed(2)+' MB　解码 '+(mem/1048576).toFixed(2)+' MiB<small>'+(pause?'已含暂停卡':'入场与局内')+'　·　'+p.files.length+' 张场景分件　·　无整屏底图</small>'
 Object.assign(stage.dataset,{bytes,mem,count:n,pauseAssets:pause?'1':'0'})
}
function fail(e){
 console.error(e);stop();model=null
 $('loading').hidden=false
 $('loading').textContent='载入失败。请检查同目录的 daily 和 workshop 资源，再重新打开。'
 document.body.dataset.ready='error'
}
async function loadFiles(dir,files,store){
 await Promise.all(files.filter(f=>!store[f]).map(async f=>{
  const image=new Image();image.src=dir+'/'+f
  await image.decode();store[f]=image
 }))
}
function attach(m){
 const marker={}
 const d=DailyBundle.bind(m.entry,m.o,m.images,marker)
 m.render=DailyBackdrop.bind(d,m.plate,m.layers,marker)
}
function show(next,at,play=false,focus=false){
 if(!model)return
 stop();clearPress()
 if(next==='pause'&&!model.expanded){
  const m=model,stamp=++version
  loading(true)
  loadFiles('daily',m.entry.files,m.images).then(()=>{
   if(version!==stamp)return
   attach(m);m.expanded=true;explain();loading(false);show(next,at,false,focus)
  }).catch(e=>{if(version===stamp)fail(e)})
  return
 }
 time=at;where=next
 const opt=ModesFX.cardLayout(model.o,next).buttons
 for(const [id,b] of Object.entries(buttons)){
  const v=opt.find(v=>v.act===id)
  b.hidden=!v
  if(v){b.setAttribute('aria-label',v.text);actions[id].place(model.o,v.rect)}
 }
 for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.value===next))
 if(play&&time<3400&&!document.hidden){playing=true;previous=performance.now();raf=requestAnimationFrame(run)}
 draw()
 if(focus)buttons[opt[0].act].focus({preventScroll:true})
}
async function change(key,position='entry',ms=0){
 const id=ids.includes(key)?key:'dual_turbo'
 const next=DATA.find(v=>v.entry.key===id&&v.o.id===size.value)
 const stamp=++version
 stop();clearPress();loading(true)
 const m={...next,images:{},layers:{},expanded:false}
 model=null
 scene.value=id
 if(location.hash!=='#'+id)history.replaceState(null,'','#'+id)
 try{
  await Promise.all([loadFiles('daily',m.entry.coreFiles,m.images),loadFiles('workshop',m.plate.files,m.layers)])
  if(version!==stamp)return
  attach(m);model=m
  $('title').textContent=m.o.sample.title;$('detail').textContent=hints[id]
  explain();fit();loading(false);show(position,ms)
 }catch(e){if(version===stamp)fail(e)}
}
const busy=()=>Object.values(actions).some(a=>a.busy())
for(const name of ['start','pause','resume','restart','leave']){
 const b=document.createElement('button')
 b.dataset.act=name;b.hidden=true;stage.append(b);buttons[name]=b
 actions[name]=bindPreviewKey(b,()=>!b.hidden&&!busy()&&!!model,()=>{
  const focus=document.activeElement===b
  if(name==='start'||name==='restart')show('play',0,true,focus)
  if(name==='pause')show('pause',time,false,focus)
  if(name==='resume')show('play',time,true,focus)
  if(name==='leave')show('entry',0,false,focus)
 },()=>{if(!b.hidden&&(actions[name].busy()||press===name)){press=name;draw()}})
}
scene.onchange=()=>change(scene.value)
size.onchange=()=>change(scene.value,where,time)
seek.oninput=()=>show('play',Number(seek.value))
for(const b of $('tabs').children)b.onclick=()=>show(b.value,b.value==='entry'?0:time,b.value==='play')
$('replay').onclick=()=>show('play',0,true)
toggle.onclick=()=>show('play',time===3400?0:time,!playing)
for(const b of $('marks').querySelectorAll('[value]'))b.onclick=()=>show('play',Number(b.value))
for(const k of ['low','mono','safe','hit'])$(k).onchange=()=>{
 canvas.style.filter=$('mono').checked?'grayscale(1)':''
 stage.classList.toggle('show',$('hit').checked)
 clearPress();draw()
}
motion.onchange=e=>{low.checked=e.matches;clearPress();draw()}
addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.repeat||!model||document.body.dataset.ready!=='1')return
 if(busy()){clearPress();draw();return}
 if(where==='play')show('pause',time,false,true)
 else if(where==='pause')show('play',time,true,true)
})
addEventListener('hashchange',()=>change(location.hash.slice(1)))
addEventListener('resize',()=>{fit();clearPress();draw()})
addEventListener('blur',()=>{stop();clearPress();draw()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();clearPress();draw()}})
change(location.hash.slice(1))
