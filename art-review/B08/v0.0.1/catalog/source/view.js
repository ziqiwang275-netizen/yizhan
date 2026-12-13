'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),screen=$('screen'),g=screen.getContext('2d')
 const {data,layouts,imgs}=DATA,fx=CatalogFX,im={}
 const scene=$('scene'),size=$('size'),page=$('page'),low=$('low')
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 low.checked=media.matches
 const small=()=>innerWidth<=780,distance=o=>Math.hypot(o.W-innerWidth,o.H-innerHeight)
 layouts.forEach((o,i)=>size.add(new Option(o.W+' × '+o.H,i)))
 size.value=small()?layouts.indexOf(layouts.reduce((a,b)=>distance(a)<distance(b)?a:b)):1
 for(const [id,p]of Object.entries(data.profiles))scene.add(new Option(p.title,id))
 let o,l,m,raf=0,at=0,press='',timer=0
 // Retain only the visible cards, active detail and selected room.
 let ticket=0
 const dynamic=k=>/^(stRoom|card|lock[nsw]_|detail)/.test(k)
 async function decode(k){
  const a=new Image();a.src=imgs[k];await a.decode();return [k,a]
 }
 async function syncImages(){
  const token=++ticket
  const used=['stRoom'+o.id]
  // New arrivals need the silhouette for the wipe. Share the detail art with the card beneath it.
  for(const t of m.items)if(t.e)used.push((t.unlocked&&!(m.detail&&l.reveal&&t.selected)?'card':'lock')+t.e.id)
  if(m.detail&&m.active.unlocked)used.push('detail'+m.active.e.id)
  for(const k in im)if(dynamic(k)&&!used.includes(k))delete im[k]
  const missing=used.filter(k=>!im[k])
  if(missing.length){
   stage.dataset.ready='0'
   const decoded=await Promise.all(missing.map(decode))
   if(ticket!==token)return
   at=performance.now()
   Object.assign(im,Object.fromEntries(decoded))
  }
  stage.dataset.resident=used.length
  stage.dataset.bytes=used.reduce((a,k)=>a+im[k].width*im[k].height*4,0)
  stage.dataset.ready='1';$('loading').hidden=true
  cancelAnimationFrame(raf);animate()
 }
 const keys=new Map(),busy=()=>Array.from(keys.values()).some(v=>v.key.busy())
 function fit(){
  const k=small()?Math.min(1,innerWidth/o.W):Math.min(1,(innerWidth*.48-16)/o.W,Math.max(385,innerHeight-36)/o.H)
  stage.style.width=o.W*k+'px';stage.style.height=o.H*k+'px'
  if(screen.width!==o.W*2||screen.height!==o.H*2){screen.width=o.W*2;screen.height=o.H*2}
  g.setTransform(2,0,0,2,0,0)
 }
 function describe(){
  const {p,active:a}=m
  $('title').textContent=p.title
  $('detail').textContent=m.detail?(a.unlocked?a.e.trait+'。'+a.e.quip:'尚未收集。遇到对应包裹并完成对局后，就能解锁插图。'):
   l.profile==='new'?'刚收录了活蹦乱跳鱼。合上再打开，检查同一次收录不会重复演出。':'已收集 '+p.ids.length+' 件，累计获得 '+p.ids.length*data.reward+' 好评。试试切换分类和翻到最后一页。'
  const info=fx.names[m.filter]+' · 第 '+(m.page+1)+' / '+m.pages+' 页'
  $('hint').textContent=l.back?'返回首页 · 仅演示去向':info+(a?'　'+(a.unlocked?a.e.name:'未收集'):'')
  screen.setAttribute('aria-label',m.detail?$('detail').textContent:info)
  Object.assign(stage.dataset,{profile:l.profile,filter:m.filter,page:m.page,selected:l.selected||'',
   detail:Number(m.detail),reveal:Number(!!l.reveal),home:Number(!!l.back),count:p.ids.length})
 }
 function paint(){
  if(stage.dataset.ready!=='1')return
  const push=press&&keys.get(press)?.key.depth(low.checked)||0
  fx.render(g,im,o,data,{...l,press,push,ms:performance.now()-at,low:low.checked,long:$('long').checked})
  for(const [id,c]of [['wx','#ffc135'],['dy','#00cce5']])if($(id).checked){
   g.save();g.fillStyle='#34243555';g.fillRect(0,0,o.W,o.inset);g.fillRect(0,o.H-o.bottom,o.W,o.bottom)
   g.beginPath();g.roundRect(...o[id],16);g.fillStyle=c+'55';g.fill();g.strokeStyle=c;g.lineWidth=2;g.stroke();g.restore()
  }
 }
 function animate(){
  paint()
  if(!low.checked&&performance.now()-at<400)raf=requestAnimationFrame(animate)
 }
 function stop(){
  cancelAnimationFrame(raf);clearTimeout(timer)
  for(const {key}of keys.values())key.reset()
  press=''
 }
 function mount(focus='',preserve=''){
  clearTimeout(timer);cancelAnimationFrame(raf);at=performance.now()
  m=fx.model(o,data,l)
  const want=new Set(m.targets.map(t=>t.act))
  for(const [act,item]of keys){
   if(act!==preserve)item.key.reset()
   if(!want.has(act)){item.b.remove();keys.delete(act)}
  }
  press=preserve
  for(const t of m.targets){
   const {act,label,rect,enabled}=t
   if(!keys.has(act)){
    const b=document.createElement('button');b.dataset.act=act;b.type='button'
    const key=bindPreviewKey(b,()=>stage.dataset.ready==='1'&&!b.disabled&&!busy(),()=>activate(act),()=>{
     if(keys.get(act)?.b===b&&(key.busy()||act===press)){press=act;paint()}
    })
    stage.appendChild(b);keys.set(act,{b,key})
   }
   const {b,key}=keys.get(act)
   b.disabled=!enabled;b.setAttribute('aria-label',label)
   if(t.selected!==undefined)b.setAttribute('aria-pressed',String(t.selected))
   key.place(o,rect)
  }
  describe();syncImages().catch(e=>{console.error(e);$('loading').hidden=false;$('loading').textContent='资源载入失败，请检查离线页。'})
  const to=keys.get(focus)?.b
  if(to)(to.disabled?keys.get(focus==='prev'?'next':'prev')?.b:to)?.focus({preventScroll:true})
 }
 function activate(act){
  const b=keys.get(act)?.b
  if(!b||b.disabled)return
  const focused=document.activeElement===b
  l={...l,turn:0,back:false,reveal:false}
  let next=act
  if(act==='close'){l.detail=false;next=l.selected}
  else if(act==='back')l.back=true
  else if(act.startsWith('tab-'))Object.assign(l,{filter:act.slice(4),page:0,selected:'',turn:1})
  else if(act==='next'||act==='prev'){
   l.turn=act==='next'?1:-1;l.page=m.page+l.turn;l.selected=''
  }else{l.detail=true;l.selected=act;next='close'}
  if(l.filter==='all')page.value=String(l.page)
  mount(focused?next:'',next===act?act:'')
  if(l.back)timer=setTimeout(()=>{l.back=false;describe();paint()},1300)
 }
 function select(id,customPage=false){
  stop()
  const profile=Object.hasOwn(data.profiles,id)?id:'mixed',fresh=!customPage&&data.profiles[profile].fresh
  if(!customPage)page.value=fresh?'1':'0'
  l={profile,filter:'all',page:+page.value,detail:!!fresh,reveal:!!fresh,selected:fresh||''}
  o=layouts[size.value];scene.value=profile
  if(location.hash!=='#'+profile)history.replaceState(null,'','#'+profile)
  fit();mount()
 }
 function cancel(){
  stop();l.back=false;l.turn=0;at=-1000
  describe();paint()
 }
 function settings(){
  screen.style.filter=$('mono').checked?'grayscale(1)':''
  stage.classList.toggle('show',$('hit').checked)
  cancel()
 }
 Object.assign(im,Object.fromEntries(await Promise.all(Object.keys(imgs).filter(k=>!dynamic(k)).map(decode))))
 scene.onchange=()=>select(scene.value)
 page.onchange=()=>select(l.profile,true)
 size.onchange=()=>{cancel();o=layouts[size.value];fit();mount()}
 $('replay').onclick=()=>select(l.profile)
 for(const k of ['wx','dy','mono','hit','long','low'])$(k).onchange=settings
 media.onchange=e=>{low.checked=e.matches;settings()}
 addEventListener('hashchange',()=>select(location.hash.slice(1)))
 addEventListener('blur',cancel)
 addEventListener('resize',()=>{fit();cancel()})
 addEventListener('keydown',e=>{if(e.key==='Escape'){cancel();if(l.detail)activate('close')}})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()})
 select(location.hash.slice(1))
})().catch(e=>{
 console.error(e);document.getElementById('loading').textContent='未能读取图鉴，请使用完整离线页。'
})
