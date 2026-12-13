'use strict'
;(async function(){
 const $=id=>document.getElementById(id),stage=$('stage'),cv=$('screen'),g=cv.getContext('2d')
 const {layouts,data,imgs}=DATA,fx=DialogFX,im={}
 const scene=$('scene'),size=$('size'),low=$('low'),mono=$('mono'),outcome=$('outcome')
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 low.checked=media.matches
 const small=()=>innerWidth<=780,distance=o=>Math.hypot(o.W-innerWidth,o.H-innerHeight)
 layouts.forEach((o,i)=>size.add(new Option(o.W+' × '+o.H,i)))
 size.value=small()?layouts.indexOf(layouts.reduce((a,b)=>distance(a)<distance(b)?a:b)):1

 for(const [id,p]of Object.entries(data.cases))scene.add(new Option(p.title,id))
 const actions=new Map(),busy=()=>Array.from(actions.values()).some(v=>v.key.busy())
 let o,id,l,model,epoch=0,press='',start=0,raf=0,timer=0
 function fit(){
  const k=small()?Math.min(1,innerWidth/o.W):Math.min(1,(innerWidth*.48-16)/o.W,Math.max(385,innerHeight-36)/o.H)
  stage.style.width=o.W*k+'px';stage.style.height=o.H*k+'px'
  if(cv.width!==o.W*2||cv.height!==o.H*2){cv.width=o.W*2;cv.height=o.H*2}
  g.setTransform(2,0,0,2,0,0)
 }

 function describe(){
  const {p,b,stage:phase,notice,kind,granted,method}=model
  $('title').textContent=p.title
  const guide=kind==='pause'?(b.mode==='daily'?'重新挑战会沿用今天的题目。返回键通往每日爆单榜。':b.mode==='relax'?'换档后会重新开始。可依次查看悠闲、舒缓、轻快的暂停样式。':'继续分拣可收起面板。点右上角暂停键可再次查看。'):
   kind==='revive'?'先看最后一次溢出，再决定是否复活。视频成功后，核对传送带、溢出格与货架。':
   kind==='double'?'只预览结算中的翻倍选项。留意原有钞票、额外奖励和领取后的总额。':
   p.prop==='clear'?'选中清仓后，先试点空架，再选一列有货的货架。模拟视频完成后才确认打包。':
   p.prop==='helper'?'帮手会处理接下来的五件包裹。观察视频取消与完成时的反馈差异。':
    '库存优先于今日免费。核对好评余额、本局道具次数和可看视频次数。'
  $('detail').textContent=guide
  const info={
   open:'点击画面内的按钮试用',pick:l.empty?'空架无法打包，请选择有货的一列':'等待选择货架 · 尚未播放',
   waiting:'模拟视频处理中 · 尚未生效',done:'模拟成功 · '+(model.title||'已复活，停带 '+b.stallLeft+' 秒'),
   cancelled:'中途取消 · 未扣次数，未发放',failed:'暂不可用 · 未扣次数，未发放'
  }
  $('hint').textContent=notice||info[phase]
  cv.setAttribute('aria-label',[p.title,notice||model.title,model.line,model.note,info[phase]].filter(Boolean).join('，'))
  Object.assign(stage.dataset,{scene:id,phase,method,selected:l.selected??'',granted:granted?'1':'0',ready:'1'})
 }
 function paint(){
  if(stage.dataset.ready!=='1')return
  const push=press&&actions.get(press)?.key.depth(low.checked)||0
  const ms=performance.now()-start
  fx.render(g,im,o,data,id,{...l,ms,press,push,low:low.checked})
  for(const [id,color]of [['wx','#ffc135'],['dy','#00cce5']]){
   if(!$(id).checked)continue
   g.save()
   g.fillStyle='#3b21233f';g.fillRect(0,0,o.W,o.inset);g.fillRect(0,o.H-o.bottom,o.W,o.bottom)
   g.strokeStyle=color;g.fillStyle=color+'66';g.lineWidth=1.8
   g.beginPath();g.roundRect(...o[id],16);g.fill();g.stroke();g.restore()
  }
 
  const settled=low.checked||!model.card||ms>=model.delay+220
  for(const {b,t}of actions.values())b.disabled=!settled||!t.enabled
 }
 function animate(){
  paint()
  if(stage.dataset.ready==='1'&&!low.checked&&performance.now()-start<(l.stage==='waiting'?fx.waitMs:model.delay+225))raf=requestAnimationFrame(animate)
  else paint()
 }
 function clearKeys(){
  press=''
  for(const rec of actions.values())rec.key.reset()
 }
 function stop(){
  clearTimeout(timer);cancelAnimationFrame(raf);clearKeys()
  for(const {b}of actions.values())b.remove()
  actions.clear()
 }
 function confirm(act){
  if(!actions.has(act)||actions.get(act).b.disabled)return
  const {b,p,stage:phase}=model
  if(act==='switch')return select(b.next)
  if(['pause','again'].includes(act))return go('open')
  if(act==='giveup'||act==='settle')return go('settled',act)
  if(['cancel','resume','retry','back'].includes(act))return go('closed',act)
  if(phase==='pick'){
   const i=Number(act.slice(4))
   if(!b.counts[i]){l.empty=true;describe();paint();return}
   return go('waiting','video',i)
  }
  if(act==='video')return go(p.prop==='clear'?'pick':'waiting','video')
  if(['stock','free','buy'].includes(act))go('done',act)
 }
 function go(phase,method='',selected){
  stop()
  l={stage:phase,method,selected}
  model=fx.model(o,data,id,l)
  for(const t of model.targets){
   const b=document.createElement('button')
   b.dataset.act=t.act;b.type='button';b.setAttribute('aria-label',t.label)
   const key=bindPreviewKey(b,()=>!b.disabled&&!busy(),()=>confirm(t.act),()=>{
    if(actions.get(t.act)?.b===b&&(key.busy()||press===t.act)){press=t.act;paint()}
   })
   key.place(o,t.rect);actions.set(t.act,{key,b,t});stage.append(b)
  }
  start=performance.now();describe();animate()
  if(phase==='waiting'){
   const token=epoch,result=outcome.value
   timer=setTimeout(()=>{
    if(token===epoch&&l.stage==='waiting')go(result,method,selected)
   },fx.waitMs)
  }
 }
 async function decode(k){
  const a=new Image();a.src=imgs[k];await a.decode();return [k,a]
 }
 function error(e){
  console.error(e);$('loading').hidden=false
  $('loading').textContent='未能载入底图，请保留 index.html 旁的 board/plates 文件夹。'
 }
 async function select(next){
  stop()
  const token=++epoch
  stage.dataset.ready='0'
  id=Object.hasOwn(data.cases,next)?next:'challenge'
  scene.value=id;o=layouts[size.value];fit()
  if(location.hash!=='#'+id)history.replaceState(null,'','#'+id)
  const p=data.cases[id],wanted=[p.board||(p.kind==='pause'?id:'challenge')]
  if(p.kind==='revive')wanted.push(id==='dailyRevive'?'dailySaved':'saved')
  if(p.kind==='prop'&&!p.board){
   if(p.prop==='clear'){
    const before=data.boards.challenge.find(v=>v.id===o.id)
    before.counts.forEach((n,i)=>{if(n)wanted.push('clearUsed'+i)})
   }else wanted.push(p.prop+'Used')
  }
  // Only retain the current scene's 2× boards. Reject stale decodes after a switch.
  const keys=wanted.map(k=>k+'_'+o.id)
  try{
   const loaded=await Promise.all(keys.filter(k=>!im[k]).map(decode))
   if(token!==epoch)return
   for(const k in im)if(imgs[k].startsWith('board/')&&!keys.includes(k))delete im[k]
   Object.assign(im,Object.fromEntries(loaded));$('loading').hidden=true
   go('open')
  }catch(e){if(token===epoch)error(e)}
 }
 function settings(){
  clearKeys()
  cv.style.filter=mono.checked?'grayscale(1)':''
  stage.classList.toggle('show',$('hit').checked)
  cancelAnimationFrame(raf);animate()
 }
 function interrupt(){
  if(stage.dataset.ready!=='1')return
  if(l.stage==='waiting')go('cancelled',l.method,l.selected)
  else settings()
 }
 try{
  const keys=Object.keys(imgs).filter(k=>!imgs[k].startsWith('board/'))
  Object.assign(im,Object.fromEntries(await Promise.all(keys.map(decode))))
  scene.onchange=()=>select(scene.value)
  size.onchange=$('replay').onclick=()=>select(id)
  outcome.onchange=()=>{if(l?.stage==='waiting')select(id)}
  for(const k of ['wx','dy','hit','low','mono'])$(k).onchange=settings
  media.onchange=e=>{low.checked=e.matches;settings()}
  addEventListener('hashchange',()=>select(location.hash.slice(1)))
  addEventListener('resize',()=>{if(o){fit();settings()}})
  addEventListener('blur',interrupt)
  addEventListener('keydown',e=>{if(e.key==='Escape')interrupt()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
  await select(location.hash.slice(1))
 }catch(e){error(e)}
})()
