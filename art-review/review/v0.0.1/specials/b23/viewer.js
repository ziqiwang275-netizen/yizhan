'use strict'
;(()=>{
 const $=id=>document.getElementById(id)
 const {scenes,request,prepare,paint}=Studio23,{takes}=Actor24
 const read=async src=>{const a=new Image();a.src=src;await a.decode();return a}
 const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 const ready=Promise.all([Actor24.load(read),document.fonts.load('700 16px "Yizhan Round"')])
 let pair,rig,index=0,kind='hug',stamp=0,clock=0,playing=true,last=0,look=.82
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 $('low').checked=reduced.matches
 for(const id of OpeningData.windows)$('size').add(new Option(id.replace('x',' × '),$('size').length))
 function keys(id,list,fn){
  list.forEach(([key,title])=>{
   const b=document.createElement('button');b.textContent=title;b.dataset.key=key
   b.onclick=()=>fn(key);$(id).append(b)
  })
 }
 keys('scenes',scenes.map(([s],i)=>[i,s]),i=>open(i))
 keys('takes',Object.entries(takes).map(([k,[s]])=>[k,s]),k=>{
  const dest={idle:0,hug:0,look:1,send:1,chain:2,alarm:2,win:6,loss:7,rest:8}
  open(['look','send','chain','alarm'].includes(k)&&[1,2].includes(index)?index:dest[k],k)
 })
 function draw(){
  if(!pair)return
  for(const id of ['before','after','stage']){
   const c=$(id),g=c.getContext('2d')
   g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,c.width/2,c.height/2)
   if(id==='stage')Actor24.draw(g,rig,kind,clock,$('low').checked,look)
   else paint(g,pair,id==='after',kind,clock,$('low').checked,look)
  }
  $('seek').value=clock;$('age').value=Math.round(clock)+' ms'
 }
 function play(on){
  playing=on;last=0;$('play').textContent=on?'暂停':'播放'
 }
 async function open(i,k=scenes[i][2]){
  const token=++stamp,slot=Number($('size').value)
  play(false);$('status').textContent='正在准备画面…'
  try{
   const {id,u}=request(i)
   const [actors]=await ready
   const p=pair&&i===index&&pair.prev.i===slot?pair:prepare(await Routes17.load(id,slot,read,make,u))
   if(token!==stamp)return
   pair=p;rig=actors;index=i;kind=k;look=.82
   const {W,H}=p.next.o
   for(const a of [$('before'),$('after')]){a.width=W*2;a.height=H*2}
   $('pair').style.setProperty('--w',W+'px')
   $('sign').hidden=!p.next.art?.r.intro
   $('sign').textContent=p.next.time===720?'收起挂牌':'查看挂牌'
   $('title').textContent=scenes[i][0]+(scenes[i][4]?' · 第 '+scenes[i][4]+' 关':'')
   $('mark').textContent=W+' × '+H
   $('note').textContent=scenes[i][3]
   $('name').textContent=takes[k][0];$('seek').max=takes[k][1]
   for(const row of ['scenes','takes'])for(const b of $(row).children)b.setAttribute('aria-pressed',b.dataset.key===String(row==='scenes'?i:k))
   $('status').textContent=p.next.art&&!p.next.art.e.o.actor?'双设备占用台面，阿柴仅在特写中演示。':k==='look'?'在特写上左右移动，观察眼睛和头部的跟随。':'原稿和精修共用同一时钟。'
   clock=0;play(!$('low').checked);draw()
  }catch(e){if(token===stamp){$('status').textContent='加载失败，请从项目内打开并重试。';console.error(e)}}
 }
 $('size').onchange=()=>open(index,kind)
 $('sign').onclick=()=>{
  const show=pair.next.time!==720
  pair.next.time=pair.prev.time=show?720:2800
  $('sign').textContent=show?'收起挂牌':'查看挂牌'
  draw()
 }
 $('play').onclick=()=>{
  if(!playing&&clock>=takes[kind][1])clock=0
  play(!playing)
 }
 $('restart').onclick=()=>{clock=0;play(true);draw()}
 $('seek').oninput=()=>{play(false);clock=+$('seek').value;draw()}
 $('low').onchange=()=>{play(false);draw()}
 reduced.onchange=()=>{$('low').checked=reduced.matches;$('low').onchange()}
 $('stage').onpointermove=e=>{
  if(kind!=='look')return
  const r=$('stage').getBoundingClientRect()
  look=2*(e.clientX-r.left)/r.width-1;draw()
 }
 for(const [id,cls,labels] of [['compare','prev',['看原稿','看精修']],['zoom','zoom',['放大细看','还原尺寸']]]){
  $(id).onclick=()=>{
   const active=$('pair').classList.toggle(cls)
   $(id).setAttribute('aria-pressed',active);$(id).textContent=labels[+active]
   $('pair').scrollLeft=id==='zoom'&&active&&$('old').offsetWidth?$('old').offsetWidth+14:0
  }
 }
 function tick(now){
  if(playing&&pair&&!document.hidden){
   if(!last)last=now
   if(now-last>=32){
    clock=Math.min(clock+Math.min(80,now-last),takes[kind][1]);last=now
    draw()
    if(clock>=takes[kind][1]){
     if(kind==='idle')clock=0
     else play(false)
    }
   }
  }
  requestAnimationFrame(tick)
 }
 document.addEventListener('visibilitychange',()=>{last=0})
 open(0);requestAnimationFrame(tick)
})()
