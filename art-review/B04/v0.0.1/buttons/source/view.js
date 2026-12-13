;(function(){
  'use strict'
  const $=id=>document.getElementById(id)
  const canvas=document.querySelector('canvas'),g=canvas.getContext('2d'),wrap=$('screen')
  const screens=JSON.parse($('art').textContent),media=matchMedia('(prefers-reduced-motion: reduce)')
  const {draw,value,retarget,running,selection,timings}=ButtonFX
  const controls=[...document.querySelectorAll('[data-state]')]
  let s,images,request=0,phase='ready',selected=0,pending=0,serial=0,owner=null,actions=0
  let animations=[],checks=[],pendingAt=0,rim=null
  const targets=[]
  const say=message=>$('note').textContent=message
  for(const {id} of screens)$('size').add(new Option(id.replace('x',' × '),id))
  $('low').checked=media.matches
  function size(){
    const w=Math.min(s.W,wrap.parentElement.clientWidth)
    wrap.style.width=w+'px';wrap.style.height=w*s.H/s.W+'px'
  }
  function update(){
    wrap.dataset.state=phase;wrap.dataset.chosen=String(selected)
    wrap.dataset.count=String(actions);wrap.dataset.owner=owner?String(owner.i):''
    for(const el of controls)el.setAttribute('aria-pressed',String(el.dataset.state===phase))
    for(const [i,b] of targets.entries()){
      b.setAttribute('aria-disabled',String(phase!=='ready'))
      b.setAttribute('aria-busy',String(phase==='pending'))
      if(i<3)b.setAttribute('aria-pressed',String(i===selected))
      b.setAttribute('aria-label',s.items[i].name+(phase==='disabled'?'，未开放':phase==='pending'?'，准备中':''))
    }
    paint()
  }
  function paint(){
    cancelAnimationFrame(request)
    if(!images)return
    const t=performance.now(),low=$('low').checked
    const depths=animations.map(a=>low?a.to:value(a,t))
    const marks=checks.map(a=>selection(a,t))
    if(rim&&t>=rim.until)rim=null
    const push=depths.slice()
    if(low&&rim)push[rim.i]=1
    draw(g,images,s,{lock:phase,selected,push,marks,time:t-pendingAt,low,hits:$('hits').checked})
    wrap.dataset.press=String(Math.max(...depths))
    wrap.dataset.depths=depths.join(',')
    wrap.dataset.rim=low?String(owner?.i??rim?.i??''):''
    if(low?rim:phase==='pending'||animations.some(a=>running(a,t))||checks.some(a=>a.from!==a.to&&t<a.t+timings.select))request=requestAnimationFrame(paint)
  }
  function neutral(){
    animations=s.items.map(()=>({from:0,to:0,t:0}))
    checks=s.items.slice(0,3).map((_,i)=>({from:+(i===selected),to:+(i===selected),t:0}))
    rim=null
  }
  function releaseOwner(){
    if(!owner)return
    const {id,i}=owner
    owner=null
    if(typeof id==='number'&&targets[i].hasPointerCapture(id))targets[i].releasePointerCapture(id)
  }
  function clear(){
    releaseOwner()
    clearTimeout(pending);pending=0
    neutral()
  }
  function state(key,msg){
    clear();phase=key;pendingAt=performance.now();update()
    say(msg||({ready:'点选模式，再试试长按或向外拖出。',disabled:'未开放 · 暂停响应，保留已选模式。',pending:'准备中 · 重复点击不会生效。'})[key])
  }
  function down(i,id){
    if(phase!=='ready'||owner||!images)return false
    const now=performance.now()
    owner={i,id,at:now}
    rim=null
    animations[i]=retarget(animations[i],true,now)
    say('已按住「'+s.items[i].name+'」 · 拖出取消')
    update();return true
  }
  function end(ok=false){
    if(!owner)return
    const {i,at}=owner,now=performance.now()
    releaseOwner();animations[i]=retarget(animations[i],false,now,ok)
    if(ok&&$('low').checked&&now<at+timings.down)rim={i,until:at+timings.down}
    if(!ok)say('已取消 · 保留'+s.items[selected].name)
    else{
      actions++
      if(i!==3){
        if(i!==selected)checks=checks.map((a,j)=>({from:selection(a,now),to:+(i===j),t:now}))
        selected=i;say('已选中「'+s.items[i].name+'」')
      }else{
        phase='pending';pendingAt=now
        say('正在准备'+s.items[selected].name+'，请稍候。')
        pending=setTimeout(()=>state('ready','试读完成 · '+s.items[selected].name+'已就绪'),timings.pending)
      }
    }
    update()
  }
  function install(i){
    const b=document.createElement('button')
    b.type='button';b.id='hit-'+s.items[i].id
    targets.push(b);wrap.append(b)
    const own=e=>owner&&owner.i===i&&owner.id===e.pointerId
    const inside=e=>{
      const r=b.getBoundingClientRect()
      return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
    }
    b.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary||!down(i,e.pointerId))return
      b.setPointerCapture(e.pointerId)
    }
    b.onpointermove=e=>{if(own(e)&&!inside(e))end(false)}
    b.onpointerup=e=>{if(own(e))end(inside(e))}
    b.onpointercancel=b.onlostpointercapture=e=>{if(own(e))end(false)}
    b.onkeydown=e=>{
      if(!['Enter',' '].includes(e.key))return
      e.preventDefault()
      if(!e.repeat)down(i,'key:'+e.key)
    }
    b.onkeyup=e=>{
      if(!['Enter',' '].includes(e.key))return
      e.preventDefault()
      if(owner?.i===i&&owner.id==='key:'+e.key)end(true)
    }
    b.onblur=()=>{if(owner?.i===i&&typeof owner.id==='string')end(false)}
    b.onclick=e=>{if(e.detail===0&&!e.pointerType&&down(i,'accessible'))end(true)}
    b.oncontextmenu=e=>e.preventDefault()
  }
  async function change(id){
    const n=++serial
    if(s)clear()
    images=null;s=screens.find(row=>row.id===id)
    wrap.dataset.ready='false';$('size').value=id
    phase='ready';neutral();size()
    wrap.setAttribute('aria-busy','true');say('正在载入按钮…')
    canvas.width=s.W*2;canvas.height=s.H*2;g.scale(2,2)
    if(!targets.length)s.items.forEach((_,i)=>install(i))
    s.items.forEach(({x,y,w,h},i)=>{
      Object.assign(targets[i].style,{left:x/s.W*100+'%',top:(y-s.top)/s.H*100+'%',width:w/s.W*100+'%',height:h/s.H*100+'%'})
    })
    let loaded
    try{loaded=await Promise.all(Object.entries(s.images).map(async([key,url])=>{
      const img=new Image();img.src=url;await img.decode();return [key,img]
    }))}catch(error){
      if(n===serial){say('按钮加载失败，请重新打开离线页。');wrap.setAttribute('aria-busy','false')}
      console.error(error);return
    }
    if(serial!==n)return
    images=Object.fromEntries(loaded);state('ready')
    wrap.setAttribute('aria-busy','false')
    wrap.dataset.ready='true';wrap.dataset.size=s.id
  }
  for(const b of controls)b.onclick=()=>state(b.dataset.state)
  function motionChanged(){
    end(false);neutral();update()
  }
  $('hits').onchange=paint
  $('low').onchange=motionChanged
  $('size').onchange=e=>change(e.target.value)
  window.addEventListener('keydown',e=>{if(e.key==='Escape')end(false)})
  window.addEventListener('blur',()=>end(false))
  document.addEventListener('visibilitychange',()=>{if(document.hidden)end(false)})
  window.addEventListener('resize',()=>{end(false);size()})
  media.addEventListener('change',e=>{$('low').checked=e.matches;motionChanged()})
  const initial=screens.find(v=>innerWidth===v.W&&innerHeight===v.H0)||screens.find(v=>v.W===390)
  change(initial.id)
}())
