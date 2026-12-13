'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),cv=stage.querySelector('canvas')
 const g=cv.getContext('2d'),{layouts,data,atlas,imgs}=DATA,im={atlas},fx=ChapterArt
 await Promise.all(Object.entries(imgs).map(async([k,url])=>{
  const image=new Image();image.src=url;await image.decode();im[k]=image
 }))
 const scene=$('profile'),size=$('size'),chapter=$('chapter'),low=$('low'),mono=$('mono')
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 low.checked=media.matches
 const small=()=>innerWidth<=780,distance=o=>Math.hypot(o.W-innerWidth,o.H-innerHeight)
 layouts.forEach((o,i)=>size.add(new Option(o.W+' × '+o.H,i)))
 size.value=small()?layouts.indexOf(layouts.reduce((a,b)=>distance(a)<distance(b)?a:b)):1
 for(const [id,p]of Object.entries(data.profiles))scene.add(new Option(p.title+'　·　'+p.total+' 星章',id))
 for(const ch of data.chapters)chapter.add(new Option('第 '+ch.n+' 章 · '+ch.name,ch.n))
 let o,profile,n,current,serial=0,press='',notice='',notedAt=0,from=null,turnedAt=0
 let timer=0,pageAnimation=0
 const actions=new Map()
 const busy=()=>Array.from(actions.values()).some(v=>v.key.busy())
 function fit(){
  const k=small()?Math.min(1,innerWidth/o.W):Math.min(1,(innerWidth*.48-16)/o.W,Math.max(385,innerHeight-36)/o.H)
  stage.style.width=o.W*k+'px';stage.style.height=o.H*k+'px'
  if(cv.width!==o.W*2||cv.height!==o.H*2){cv.width=o.W*2;cv.height=o.H*2}
  g.setTransform(2,0,0,2,0,0)
 }
 function summary(){
  const {ch,p,page,cards}=current
  $('title').textContent='第 '+n+' 章 · '+ch.name
  const locked=cards.every(c=>!c.enabled),passed=page.passed===cards.length
  $('detail').textContent=!page.open?'本章需累计 '+ch.need+' 枚星章，还差 '+page.gap+' 枚。可翻回前章提高成绩。':
   locked?'累计星章已达标。先通过第 '+(cards[0].id-1)+' 关，才能开始本章。':
   passed?(n===10?'第 99 关采用皇冠通栏。点击可试看重玩反馈。':'本章已全部通过。点已通关的配送单可试看重玩反馈。'):
    '小旗标出第 '+p.current+' 关。已通关的配送单可以重选，带锁扣的关卡要先通过前一关。'
  $('hint').textContent=notice==='back'?'返回主界面 · 仅演示去向':notice?'已选第 '+notice.slice(2)+' 关 · 仅演示去向':
    '本章通过 '+page.passed+' / '+cards.length+'　·　累计 '+p.total+' / '+data.max+' 星章'
  Object.assign(stage.dataset,{profile,chapter:n,serial,notice})
 }
 function draw(){
  const now=performance.now()
  const push=press&&actions.get(press)?.key.depth(low.checked)||0
  fx.render(g,im,o,data,profile,n,{press,push,notice,noticeMs:now-notedAt,from,pageMs:now-turnedAt,low:low.checked})
  for(const [id,color]of [['wx','#ffc135'],['dy','#00cce5']]){
   if(!$(id).checked)continue
   g.save()
   g.fillStyle='#3b21233f';g.fillRect(0,0,o.W,o.inset);g.fillRect(0,o.H-o.bottom,o.W,o.bottom)
   g.strokeStyle=color;g.fillStyle=color+'66';g.lineWidth=1.8
   g.beginPath();g.roundRect(...o[id],16);g.fill();g.stroke();g.restore()
  }
 }
 function cancel(){
  clearTimeout(timer);cancelAnimationFrame(pageAnimation)
  for(const rec of actions.values())rec.key.reset()
  press=notice='';from=null
 }
 function paintTurn(){
  draw()
  if(!low.checked&&performance.now()-turnedAt<220)pageAnimation=requestAnimationFrame(paintTurn)
  else{from=null;draw()}
 }
 function confirm(act){
  const button=actions.get(act)?.b
  if(!button||button.disabled)return
  serial++
  if(act==='prev'||act==='next'){
   const dest=n+(act==='next'?1:-1)
   const hadFocus=document.activeElement===button
   // A page is replaced immediately. Keep the surviving arrow's 70/110 ms pose.
   for(const [k,r]of actions)if(k!==act)r.key.reset()
   clearTimeout(timer);cancelAnimationFrame(pageAnimation);notice=''
   from=n;n=dest;turnedAt=performance.now();press=act
   mount()
   if(hadFocus&&button.disabled)actions.get(act==='prev'?'next':'prev').b.focus({preventScroll:true})
   paintTurn();return
  }
  press=act;notice=act;notedAt=performance.now()
  clearTimeout(timer)
  timer=setTimeout(()=>{notice='';summary();draw()},1400)
  summary();draw()
 }
 function mount(){
  chapter.value=n
  current=fx.model(o,data,profile,n)
  const wanted=new Set(current.targets.map(t=>t.act))
  for(const [act,v]of actions)if(!wanted.has(act)){v.key.reset();v.b.remove();actions.delete(act)}
  for(const {act,enabled,label,rect}of current.targets){
   if(!actions.has(act)){
    const b=document.createElement('button')
    b.dataset.act=act
    const key=bindPreviewKey(b,()=>!b.disabled&&!busy(),()=>confirm(act),()=>{
     if(key.busy()||press===act){press=act;draw()}
    })
    stage.insertBefore(b,actions.get('back')?.b||null)
    actions.set(act,{key,b})
   }
   const {key,b}=actions.get(act)
   b.disabled=!enabled;b.setAttribute('aria-label',label)
   key.place(o,rect)
  }
  summary()
 }
 function select(id,num){
  cancel();profile=Object.hasOwn(data.profiles,id)?id:'route'
  n=num||data.profiles[profile].start;o=layouts[size.value]
  scene.value=profile
  if(location.hash!=='#'+profile)history.replaceState(null,'','#'+profile)
  fit();mount();draw()
 }
 // Keep the letter/star inspector entirely outside the sample progress array.
 const sample=$('sample'),sg=sample.getContext('2d')
 let grade='A',stars=2
 function inspect(){
  sg.setTransform(3,0,0,3,0,0);sg.clearRect(0,0,94,82)
  sg.drawImage(im[o.id],...atlas[o.id].rects.status,0,0,94,82)
  fx.grade(sg,im,grade,stars,47,27,60,43,22)
  sample.setAttribute('aria-label',grade+' 级，'+stars+' 星')
  for(const b of $('grade').children)b.setAttribute('aria-pressed',String(b.value===grade))
  for(const b of $('count').children)b.setAttribute('aria-pressed',String(+b.value===stars))
 }
 for(const [name,options]of [['grade',['S','A','B','C']],['count',[0,1,2,3]]])for(const option of options){
  const b=document.createElement('button');b.value=option;b.textContent=option
  b.setAttribute('aria-label',name==='grade'?option+' 级':option+' 星')
  b.onclick=()=>{if(name==='grade')grade=option;else stars=option;inspect()}
  $(name).append(b)
 }
 scene.onchange=()=>select(scene.value)
 size.onchange=()=>{select(profile,n);inspect()}
 chapter.onchange=()=>select(profile,Number(chapter.value))
 function settings(){
  cv.style.filter=sample.style.filter=mono.checked?'grayscale(1)':''
  stage.classList.toggle('show',$('hit').checked)
  cancel();summary();draw()
 }
 for(const k of ['wx','dy','hit','low','mono'])$(k).onchange=settings
 media.onchange=e=>{low.checked=e.matches;settings()}
 addEventListener('hashchange',()=>select(location.hash.slice(1)))
 addEventListener('resize',()=>{fit();settings()})
 addEventListener('blur',settings)
 addEventListener('keydown',e=>{if(e.key==='Escape')settings()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)settings()})
 select(location.hash.slice(1));inspect()
 $('loading').hidden=true;document.body.dataset.ready='1'
})().catch(e=>{
 console.error(e)
 document.getElementById('loading').textContent='载入失败，请使用新版浏览器打开完整离线预览。'
})
