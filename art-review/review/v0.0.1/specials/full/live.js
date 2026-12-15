'use strict'
;(()=>{
 const E=Engine,U=UI17,R=Routes17,H=Handling19,M=SortMotion,T=Tour26
 const $=selector=>document.querySelector(selector),canvas=$('canvas'),ctx=canvas.getContext('2d')
 const slot=innerWidth/innerHeight>.51?0:innerWidth/innerHeight<.45?3:innerWidth>=420?2:1
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let low=motion.matches
 const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
 async function read(src){const a=new Image();a.src=src;await a.decode();return a}
 // The review samples include only the badge and stars visible in that sample.
 function receiptAssets(id){
  const n=R.pagesById[id].source,q=R.Q,key=n+'_'+slot
  const d=q.data.results[q.gallery[n]?.id]
  if(!d)return
  const set=q.renderSets[key],keys=d.mode==='challenge'?[d.s.grade,'empty','full']:[d.emblem]
  for(const mark of keys){
   const path='results/'+mark
   if(q.inputs[path]&&!set.ui.includes(path))set.ui.push(path)
  }
 }
 const prefix='full-preview-v1-'
 E.setStorageBackend({getItem:k=>localStorage.getItem(prefix+k),setItem:(k,v)=>localStorage.setItem(prefix+k,v),removeItem:k=>localStorage.removeItem(prefix+k)})
 const save=E.loadSave(),u=T.preset()
 let v,run,serial=0,loading=true,hand,notice,quota,prev=0,mode='challenge',tier=save.relax.lastTier||'easy'
 const toast=(msg,ms=1500)=>{
  clearTimeout(notice);$('aside').hidden=!msg;$('aside').textContent=msg
  if(ms)notice=setTimeout(()=>$('aside').hidden=true,ms)
 }
 const mask=$('section'),box=$('article')
 let dismiss=null
 function stayed(e,inside){
  return inside(e)&&!(e.getCoalescedEvents?.()||[]).some(sample=>!inside(sample))
 }
 function close(){
  mask.hidden=true;dismiss=null;prev=performance.now()
  canvas.inert=false
 }
 function line(parent,tag,text,cls=''){
  const node=document.createElement(tag)
  node.textContent=text;node.className=cls;parent.append(node);return node
 }
 function panel(title,note,rows,{grid='',footer=[],back,scroll=0,image}={}){
  toast('');box.replaceChildren()
  line(box,'h2',title).id='title'
  line(box,'p',note)
  const items=line(box,'div','','items '+grid)
  if(image)line(items,'img','','detail').src=image
  function render(parent,[caption,fn,style='',detail='',value='',picture,progress]){
   const el=line(parent,fn===undefined?'div':'button','',(fn===undefined?'row ':'')+style)
   if(picture)line(el,'img','').src=picture
   const copy=line(el,'span',caption,detail||value?'copy':'')
   if(detail)line(copy,'small',detail)
   if(progress)Object.assign(line(copy,'progress',''),{max:progress[1],value:progress[0]})
   if(value)line(el,'strong',value)
   if(fn===undefined)return
   el.disabled=!fn
   let pressed=false,pointer
   el.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    pointer=e.pointerId;pressed=true
   }
   el.onpointermove=e=>{
    if(!pressed||pointer!==e.pointerId)return
    const r=el.getBoundingClientRect()
    pressed=stayed(e,p=>M.hit([r.left,r.top,r.width,r.height],p.clientX,p.clientY))
   }
   el.onpointerleave=e=>{if(e.buttons&&pointer===e.pointerId)pressed=false}
   el.onpointercancel=e=>{if(pointer===e.pointerId)pressed=false}
   function confirmPress(){
    pressed=false
    if(el.isConnected&&!mask.hidden&&fn){
     const scrollTop=items.scrollTop
     close();fn(scrollTop)
    }
   }
   // Chrome may omit the compatibility click after a cancelled touch drag.
   // Confirm a matching touch once, keeping click for mouse and keyboard.
   el.onpointerup=e=>{
    if(e.pointerType!=='touch'||pointer!==e.pointerId||!pressed)return
    pressed=false
    if(!el.contains(document.elementFromPoint(e.clientX,e.clientY)))return
    e.preventDefault();confirmPress()
   }
   el.onclick=e=>{
    if(e.detail&&(!pressed||e.pointerId>0&&pointer!==e.pointerId))return
    confirmPress()
   }
  }
  for(const row of rows)render(items,row)
  if(footer.length){
   const foot=line(box,'footer','')
   for(const row of footer)render(foot,row)
  }
  dismiss=back&&(()=>{close();back()})
  canvas.inert=true;mask.hidden=false
  box.querySelector('button:not(:disabled)')?.focus({preventScroll:true})
  items.scrollTop=scroll
 }
 // A touch that opened a dialog may still dispatch a synthetic click.
 let outsidePointer=null
 mask.onpointerdown=e=>{outsidePointer=e.isPrimary&&e.target===mask?e.pointerId:null}
 mask.onpointermove=e=>{
  if(outsidePointer===e.pointerId&&!stayed(e,p=>!box.contains(document.elementFromPoint(p.clientX,p.clientY))))outsidePointer=null
 }
 mask.onpointercancel=()=>{outsidePointer=null}
 mask.onpointerup=e=>{
  if(e.pointerId===outsidePointer&&e.target===mask&&!box.contains(document.elementFromPoint(e.clientX,e.clientY)))dismiss?.()
  outsidePointer=null
 }
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||loading||e.repeat)return
  if(!mask.hidden)dismiss?.()
  else if(v.expanded)click('closeStats')
  else if(v.kind==='game'){cancelHand();pause()}
  else if(v.kind==='levels')home()
 })
 const home=()=>go('home')
 // The review painter normally uses a recorded stall and fixed mode badges.
 const meter=MeterFX.draw,strip=StageArt.strip
 MeterFX.draw=(g,im,opts)=>{
  const {game:a,s,meters}=run,level=a.level
  function age(key,value){
   if(!meters[key])meters[key]={value,at:-Infinity}
   if(meters[key].value!==value)meters[key]={value,at:s.now}
   return s.now-meters[key].at
  }
  const stageTitle=level.id===99?'总决战 99':level.type==='rush'?'冲分 '+level.id:
   level.type==='boss'?'Boss '+level.id:undefined
  return meter(g,im,{...opts,stageTitle,limit:a.overflowLimit,wave:a.dailyWave,tier:E.getRelaxTier(tier).label,
   clockAge:age('clock',Math.ceil(a.timeLeft)),waveAge:age('wave',a.dailyWave),
   flowAge:a.inFlow?age('flow',true):-1,flowEndAge:a.inFlow?-1:age('flow',false),
   leakAge:age('leak',a.overflow),warningAge:a.alert?age('alert',true):-1,
   clearAge:a.alert?-1:age('alert',false)})
 }
 StageArt.strip=(g,o,label,colors)=>{
  const a=run.game
  if(label.startsWith('停带'))label='停带 '+Math.ceil(a.stallLeft)+'s'
  if(a.inFlow)label+=' · ×2'
  return strip(g,o,label,colors)
 }
 function sync(){
  const current=E.highestUnlockedLevel(save),total=E.totalStars(save),profile=R.Q.data.levels.profiles.new
  Object.assign(profile,{current,total})
  for(const p of profile.pages){
   p.open=E.isChapterUnlocked(save,p.n);p.gap=Math.max(0,E.CHAPTER_STARS[p.n-1]-total);p.passed=0
   for(const card of p.cards){
    const rec=save.records[card.id],enabled=E.isUnlocked(save,card.id)
    if(rec)p.passed++
    Object.assign(card,{enabled,state:rec?'passed':!p.open?'chapter':!enabled?'locked':current===card.id?'current':'open',grade:rec?.grade,stars:rec?.stars})
   }
  }
  const tasks=E.ensureDailyTasks(save),d=E.ensureDailyEndlessToday(save)
  R.M.D.theme=E.buildDailyLevel(E.todayKey()).theme.title
  Object.assign(R.M.D.boards[u.board],{score:d.bestScore,playerRank:E.buildDailyLeaderboard(E.todayKey(),d.bestScore).playerRank})
  R.M.catalog.profiles.mixed.ids=save.codexUnlocked
  Object.assign(u,{cash:save.cash,praise:save.praise,mode,levelProfile:'new',signed:!E.canCheckInToday(save),
   tasks:E.DAILY_TASKS.map(t=>({claimed:tasks.claimed.includes(t.id),progress:tasks.progress[t.id]})),tier})
 }
 async function go(id){
  const k=++serial
  loading=true;hand=null;close();toast('正在准备驿站…',0)
  if(id==='home')u.chapter=Math.ceil(E.highestUnlockedLevel(save)/10)
  sync()
  try{
   receiptAssets(id)
   const page=await T.load(id,slot,read,make,u)
   if(k!==serial)return
   if(run&&page.kind==='game')await textures(page)
   if(k!==serial)return
   v=page;v.low=low
   if(low)v.ui20.cancel()
   if(v.kind!=='game')run=null
   const {W,H}=v.o
   canvas.width=2*W;canvas.height=2*H;ctx.setTransform(2,0,0,2,0,0)
   $('main').style.setProperty('--ratio',W/H)
   canvas.dataset.page=id;toast('');prev=performance.now()
   if(v.kind==='game')liveDraw()
   else T.paint(ctx,v)
   loading=false
   if(document.hidden&&v.kind==='game')pause()
  }catch(e){
   if(k!==serial)return
   console.error(e)
   panel('载入失败','请检查网络连接后再试。',[['重新加载',()=>go(id),'primary'],['回到首页',home,'back']])
  }
 }
 // Resolve the whole theme, including packages not present on the opening belt.
 async function textures(page){
  const {art:a,o}=page,{im,r}=a,lib=OpeningData.library,images=new Map()
  const keys=Object.keys(lib).filter(key=>key.startsWith(r.topic+'_parcel')||r.topic==='region'&&/^region\d+$/.test(key)||/^(seal_|crew|crVIP|crRim|bigShell|bigClasp|frag|scan|rtn|weigh|rushBolt|lock$)/.test(key))
  await Promise.all(keys.map(async key=>{
   if(im[key])return
   const ref=lib[key],src=ref.page||ref
   if(!images.has(src))images.set(src,read('../../../../../'+src))
   const orig=await images.get(src)
   let pic=orig
   if(ref.crop){
    pic=make(ref.crop[2],ref.crop[3]);pic.getContext('2d').drawImage(orig,...ref.crop,0,0,pic.width,pic.height)
   }
   im[key]=/parcel|^region\d/.test(key)?Studio23.carton(Clay.carton(make,page.parts,pic),make,r.topic):pic
  }))
  for(let i=0;i<24;i++){
   const pic=im[M.key(r,i)]
   if(!pic)continue
   im['scanZone'+i]=im['fragZone'+i]=pic
   const big=make(264,220)
   big.getContext('2d').drawImage(pic,pic.width*.132,pic.height*.269,pic.width*.736,pic.height*.702,0,0,264,220)
   im['bigFace'+i]=big
  }
  if(run.game.slotsPerZone!==o.layout.cells[0].length){
   const n=run.game.slotsPerZone,L=structuredClone(o.layout)
   L.cells=L.cells.map(col=>{
    const [x,y,w,h]=col[0],step=(y+h-col.at(-1)[1])/n
    L.boxW=Math.min(L.boxW,(step-2)/.891)
    return Array.from({length:n},(_,i)=>[x,y+h-step*(i+1),w,step-1])
   })
   a.o.layout=L;page.o.layout=L
   const shelf=a.e.parts.find(p=>p.role==='shelves')
   if(shelf){
    const [,top,w,h]=shelf.dst,c=make(2*w,2*h),g=c.getContext('2d')
    g.scale(2,2);g.fillStyle='#d89759';g.fillRect(0,0,w,h)
    for(const col of L.cells)for(const [l,y,cw,ch] of col)Clay.tile(g,page.parts,'well',l,y-top,cw,ch)
    a.files[shelf.file]=c
   }
  }
  a.id=r.level;a.props=PropArt.make(a)
  // Rasterize only the current room. Pressed dock buttons still use live layers.
  a.scenery=make(2*o.W,2*o.H)
  const g=a.scenery.getContext('2d')
  g.scale(2,2);g.imageSmoothingQuality='high'
  Opening.ground(g,a.e,a.files,a.props,low)
  if(!a.e.printed)o.layout.heads.forEach((rect,z)=>FreshSign.draw(g,a.signs,rect,z,r.labels[z]))
 }
 // The finger selects a column. The parcel passes behind the signs continuously,
 // then clears the sign only if the player actually stops there.
 function carried(o,hand,now,belt){
  const {x,y,x0,y0,caught}=hand,age=now-hand.born,idle=now-hand.moved
  const travel=Math.hypot(x-x0,y-y0),ease=ShopFocus.ease
  const still=1-ease(travel/10)
  const press=low?0:still*(ease(age/55)-ease((age-55)/70))
  // A fast swipe can cover a whole lane before the hold animation finishes.
  // Distance takes over the lift; reversing direction cannot undo the grip.
  const lift=hand.lift=Math.max(hand.lift||0,M.clamp(travel/86),low?0:ease((age-35*still)/115))
  const w=M.mix(caught.w,belt.w*(low?1:1.07),lift)*(1+.038*press)
  const h=M.mix(caught.h,belt.h*(low?1:1.07),lift)*(1-.062*press)
  const pad=w/2+3,minY=o.work+h/2+3
  const cx=M.clamp(x+(caught.x-x0)*(1-lift),pad,o.W-pad)
  const offset=Math.min(h/2+24,Math.max(0,(y-minY)*.65))
  const cy=M.clamp(y+M.mix(caught.y-y0,-offset,lift),minY,o.shelfEnd-h/2)
  const [,top,,height]=o.layout.heads[0],above=top-h/2-3,below=top+height+h/2+3
  const step=(now-(hand.drawn??now))*.45
  hand.drawn=now
  const resting=idle>95&&cy>above&&cy<below
  const target=resting?(below-cy<12?below:above)-cy:0
  const last=hand.clearance||0
  hand.clearance=last+M.clamp(target-last,-step,step)
  const angle=low?0:M.clamp(hand.dx/34,-1,1)*.064*(1-ease(idle/80))
  return hand.pose={x:cx,y:Math.max(minY,cy+hand.clearance),w,h,angle}
 }
 function retract(s,b,z){
  const duration=low?125:z===-1?130:190
  s.back={id:b.id,pos:s.hand.pose||s.hand.caught,born:s.now,duration,z}
  s.returns.set(b.id,s.back)
  s.hand=null
 }
 function start(type,n){
  mode=type
  const daily=E.buildDailyLevel(E.todayKey())
  if(mode==='challenge'&&(!E.getLevel(n)||!E.isUnlocked(save,n)))return go('levels')
  u.level=n
  if(mode==='challenge')u.chapter=E.getLevel(n).chapter
  const game=mode==='challenge'?new E.Game(E.getLevel(n),Date.now()%100000+n+1,mode,E.computeStationBuffs(save.facilities)):
    mode==='daily'?new E.Game(daily.level,daily.seed,mode):new E.Game(E.relaxLevel(tier),Date.now()%100000,mode)
  u.daily=daily.theme.id
  quota=new E.RunAdQuota()
  run={game,daily,meters:{},s:{now:0,returns:new Map()},age:0,travel:0,packs:[],landings:new Map(),stock:[],pick:false,lesson:game.level.tutorial&&!save.tutorialsSeen.includes(game.level.tutorial)&&!save.records[n]}
  go(mode==='challenge'?'selected':mode==='daily'?'tournament':'relax')
 }
 function face(p){
  if(!v.art.r.subItemMode)return Math.max(0,p.zone)
  const z=Math.max(0,p.zone),items=run.game.sortTheme.zones[z]?.items||[]
  return z*4+Math.max(0,items.findIndex(x=>x.name===p.itemName))
 }
 function shelf(items){
  const col=[]
  for(const p of items){
   col.push(face(p))
   if(E.packageSlots(p)>1)col.push(null)
  }
  return col
 }
 function events(manual){
  const {game:a,s}=run
  const pending=a.packEvents.splice(0)
  for(const ev of pending){
   const z=ev.zone
   const incoming=manual&&ev===pending.at(-1)&&manual.z===z?manual:null
   const col=(incoming?.stock||run.stock[z]||[]).filter(n=>n!==null)
   const stock=Array.from({length:ev.count},(_,i)=>col[i]??face({zone:ev.zone}))
   const pack={at:s.now,z,points:ev.gain,alert:ev.multipliers.alert,stock,incoming,images:stock.map(n=>v.art.im[M.key(v.art.r,n)])}
   for(const previous of run.packs)if(previous.z===z)previous.retired=true
   // Keep the receipt total and lead stamp independent of expiring column FX.
   if(!run.receipt||s.now-run.receipt.first.at>250){
    run.receipt={first:pack,count:0,sum:0,alert:true}
    E.sfx.playPack(ev.chain)
   }
   const group=run.receipt
   group.count++;group.sum+=ev.gain;group.alert&&=pack.alert===2
   pack.batch=group.first.at
   run.packs.push(pack)
   for(const [id,land] of run.landings)if(land.z===z)run.landings.delete(id)
  }
  while(run.packs.length&&s.now-run.packs[0].at>=620)run.packs.shift()
  if(!run.packs.length)run.receipt=null
 }
 function liveDraw(){
  const {game:a,s}=run,{art,o}=v,{W}=o,t=s.now
  events()
  if(run.land?.z>=0&&a.zones[run.land.z].items.at(-1)?.id!==run.land.id)run.land=null
  const stock=a.zones.map(z=>shelf(z.items))
  const arrivals=[]
  for(const [id,land] of run.landings){
   if(t-land.at>=land.duration+180){run.landings.delete(id);continue}
   arrivals[land.z]??=[]
   arrivals[land.z][land.slot]=land
  }
  const filling=[]
  for(const p of run.packs){
   if(stock[p.z].length)p.retired=true
   if(!low&&!p.retired&&p.incoming&&t-p.at<76)filling[p.z]=p.incoming
  }
  run.stock=stock
  const boxes=a.belt.map(p=>{
   const b={id:p.id,kind:p.revealed&&p.kind==='obscured'?'normal':p.kind,p:p.progress,lane:p.belt,face:face(p),left:p.urgentLeft,total:p.urgentTotal,scan:p.scanningLeft?600-1000*p.scanningLeft:-1}
   b.pos=M.belt(o,b)
   if(s.hand?.id===p.id)b.pos=carried(o,s.hand,t,b.pos)
   else if(s.returns.has(p.id)){
    b.returning=true
    b.pos=ShopReturn.paint(s.returns.get(p.id),b.pos,t,low)||b.pos
   }
   return b
  })
  const f=run.frame={t,low,live:true,rush:a.rushActive,limit:a.overflowLimit,returns:a.returnsHandled,stock,boxes,travel:run.travel,seconds:mode==='daily'?a.time:a.timeLeft,score:a.score,combo:a.combo,overflow:a.overflow,packed:a.packs,chain:a.chain,flowLeft:a.flowLeftTime,packs:run.packs,stopped:a.stalled,land:run.land,crew:a.helperLeft}
  const b=boxes.find(x=>x.id===s.hand?.id)
  if(b)f.hand={...s.hand,b}
  const back=boxes.find(x=>x.id===s.back?.id)
  if(back)f.back={...s.back,b:back}
  f.arrivals=arrivals;f.filling=filling;f.receipt=run.receipt
  f.packNote=run.receipt?.alert?'危急 ×2':'已发货'
  if(a.scaleSlot)f.weigh=800-a.scaleSlot.timeLeft*1000
  const locks=a.zones.filter(E.isLocked)
  f.locks={}
  for(const z of locks){
   const left=z.items.at(-1).wrappingLeft
   f.locks[z.index]={z:z.index,waiting:!left,until:t+(left||.4)*1000,duration:400}
  }
  f.lock=Object.values(f.locks).find(l=>l.waiting)||Object.values(f.locks)[0]
  const age=f.receipt?t-f.receipt.first.at:-1
  if(art.o.actor)art.o.actor.pose24=a.alert?ShiftFX.sample({alarm:true,ms:age,reduced:low}):age>=0?Actor24.counter('send',age,low):ShiftFX.sample({t,look:b?s.hand.x/W*2-1:.3,dragging:!!b,reduced:low})
  const p=art.props
  Object.assign(p,{depths:v.depths,clock:t,stock:save.breathStock,coins:save.praise,free:E.canClaimFreeBreath(save),ads:quota.remainingFor('prop'),helper:a.helperLeft})
  for(const k of ['breath','clear','helper'])p.left[k]=a.propLeft(k)
  const stats=SortPaint.draw(ctx,art,f,false,run.dt)
  if(!a.alert&&!a.inFlow&&!f.stopped&&!f.lock&&a.rushActive)strip(ctx,o,'爆单高峰',['#b84c30','#76282b'])
  for(const z of a.zones)if(a.isUrged(z.index)&&!f.locks[z.index]&&s.hand?.zone!==z.index){
   const [x,y,w,h]=o.layout.cells[z.index].at(-1)
   const mark=[x+2,y+2,w-4,Math.min(22,h-3)]
   if(stock[z.index].length<z.slots&&!stats.avoid.some(r=>SortPaint.overlaps(r,mark))&&!f.packs.some(p=>p.z===z.index))
    U.cue(ctx,v,mark,'催件',true)
  }
  const dock=art.e.dock,caption=dock.length?[10,dock[0].rect[1]+2,W-20,dock[0].rect[3]-4]:[10,o.shelfEnd+2,W-20,42]
  if(run.pick){
   for(const z of a.zones.filter(z=>z.items.length))U.edge(ctx,...o.layout.targets[z.index],8,'#ffd856',3)
   U.cue(ctx,v,caption,'点亮框货架发货 · 点外侧取消')
  }
  if(run.guide){
   const g=run.guide,item=boxes.find(x=>x.id===g.id)
   if(item&&!s.hand)U.edge(ctx,...H.rect(item.pos),9,'#fff379',3)
   if(g.rect)U.edge(ctx,...g.rect,10,'#ffe05b',3)
   U.cue(ctx,v,caption,g.label.replace(/[⚖️📦]/gu,''))
   if(!low&&!s.hand&&item){
    const {x,y,h}=item.pos,top=y-h/2-9+Math.sin(t/170)*2
    ctx.save();ctx.beginPath();ctx.moveTo(x-7,top-7);ctx.lineTo(x+7,top-7);ctx.lineTo(x,top);ctx.closePath()
    ctx.fillStyle='#ffde62';ctx.strokeStyle='#8b4418';ctx.lineWidth=3;ctx.stroke();ctx.fill();ctx.restore()
   }
  }
  if(!run.guide&&!b&&!run.pick&&!a.alert&&art.r.intro&&run.age<1550&&!a.placed){
   const banner=StageArt.banner(art,run.age,{low})
   if(banner)Clay.banner(ctx,v.game.materials,art,banner)
  }
  canvas.dataset.score=a.score;canvas.dataset.level=a.level.id
 }
 function complete(){
  if(run.lesson){E.markTutorialSeen(save,run.game.level.tutorial);run.lesson=false;run.guide=null}
 }
 function tutorial(){
  if(!run.lesson)return null
  const step=E.guide.call({game:run.game,tutorialDone:false,dragging:run.s.hand,tutorialTrackedPkgId:run.tracked,completeTutorial:complete})
  if(!step)return null
  return {id:step.pkgId,label:step.title,rect:step.station?(step.station==='scale'?v.o.scale:v.o.bin):v.o.layout.targets[step.targetZone]}
 }
 function pause(){
  run.pick=false
  const a=run.game,resume=()=>{}
  panel('分拣暂停',a.score+' 分  ·  已打包 '+a.packs+' 次',[
   ['继续分拣',resume,'primary'],mode==='relax'?['切换节奏',()=>tempo(pause)]:['重开本局',()=>start(mode,u.level)],
   mode==='relax'?['结束整理',()=>{a.end();settle()}]:mode==='daily'?['返回今日榜',board]:['返回选关',()=>go('levels')],['回到首页',home,'back']],{back:resume})
 }
 function tempo(cancel=()=>{}){
  panel('解压分拣','不限时 · 不会失败',E.RELAX_TIERS.map(t=>[t.label,()=>{tier=t.key;start('relax',0)},'',t.desc,t.key===tier?'当前':'选择']),
   {footer:[['返回',cancel,'back']],back:cancel})
 }
 function prop(kind){
  const a=run.game,back=()=>{}
  if(!a.propLeft(kind))return toast('本局次数已用完')
  if(kind==='clear'){
   if(!a.zones.some(z=>z.items.length))return toast('货架上还没有包裹')
   if(!quota.canUse('prop'))return toast('本局道具视频次数已用完')
   return panel('清仓打包','选中一列有货的货架即可直接发货，取消不扣次数。',[
    ['模拟视频 · 选择货架',()=>{run.pick=true},'primary'],['取消',back,'back']],{back})
  }
  const use=()=>{
   const r=a.useProp(kind)
   if(r.ok)E.sfx.playProp()
   toast(r.ok?(kind==='helper'?'帮手已到岗':'喘息已生效'):'暂时不可用')
  }
  if(kind==='breath'&&(E.consumeBreath(save)||E.claimFreeBreath(save)&&E.consumeBreath(save)))return use()
  const rows=[]
  if(kind==='breath'&&save.praise>=E.BREATH_PRICE)rows.push(['使用 '+E.BREATH_PRICE+' 好评',()=>{if(E.buyBreath(save,E.BREATH_PRICE)&&E.consumeBreath(save))use()},'primary'])
  if(quota.canUse('prop'))rows.push(['模拟视频获取',()=>{if(quota.consume('prop').ok)use()},rows.length?'':'primary'])
  const desc=kind==='helper'?'自动处理接下来 '+E.HELPER_COUNT+' 件包裹':'传送带暂停 '+E.BREATH_DURATION+' 秒'
  panel(kind==='helper'?'帮手':'喘息',desc+' · 本局还可模拟视频 '+quota.remainingFor('prop')+' 次',[...rows,['取消',back,'back']],{back})
 }
 function board(){
  const d=E.ensureDailyEndlessToday(save),b=E.buildDailyLeaderboard(E.todayKey(),d.bestScore,d.bestDuration,d.bestCombo)
  const back=v.kind==='game'?pause:()=>{}
  const summary=b.playerRank?'今日第 '+b.playerRank+' 名 · '+d.bestScore+' 分':'今日暂未上榜'
  if(b.playerRank&&!b.rows.some(r=>r.isPlayer))b.rows.push({rank:b.playerRank,name:'我',score:d.bestScore,isPlayer:true})
  panel('每日爆单榜',E.buildDailyLevel(E.todayKey()).theme.title+' · '+summary,
   b.rows.map(r=>[r.rank+'　'+r.name,undefined,r.isPlayer?'mine':'','',r.score+' 分']),
   {footer:[['今日挑战',()=>start('daily',0),'primary'],['返回',back,'back']],back})
 }
 function station(k,scroll=0){
  const rows=[],titles={upgrade:'驿站升级',task:'每日任务',book:'包裹图鉴',checkin:'每日签到'}
  const back=()=>{},opts={footer:[['回到首页',back,'back']],back,scroll}
  let note='钞票 '+save.cash+'　好评 '+save.praise
  const refresh=(top=0)=>{sync();station(k,top)}
  if(k==='upgrade')for(const f of E.FACILITIES){
   const n=save.facilities[f.id],cost=E.upgradeCost(f.id,n)
   rows.push([f.name+' Lv.'+n,cost?top=>{
    const cancel=()=>refresh(top),can=save.cash>=cost
    panel(f.name+' · Lv.'+(n+1),f.effectText(n+1),[
     [can?'升级 · '+cost+' 钞票':'还差 '+(cost-save.cash)+' 钞票',can?()=>{
      const r=E.upgradeFacility(save,f.id);cancel();toast(r.ok?'升级成功':'钞票不足')
     }:null,can?'primary':''],['返回',cancel,'back']],{back:cancel})
   }:null,cost>save.cash?'short':'',f.effectText(cost?n+1:n),cost?cost+' 钞票':'已满级'])
  }
  if(k==='task')for(const t of E.DAILY_TASKS){
   const s=E.ensureDailyTasks(save),count=Math.min(t.target,s.progress[t.id]||0)
   const claimed=s.claimed.includes(t.id),ready=E.isDailyTaskClaimable(save,t.id)
   rows.push([t.title,ready?()=>{const cash=E.claimDailyTask(save,t.id);refresh();if(cash)toast('钞票 +'+cash)}:undefined,
    ready?'primary':'',t.desc+' · '+count+'/'+t.target,claimed?'已领取':ready?'领取 +'+t.rewardCash:'+'+t.rewardCash+' 钞票',null,[count,t.target]])
  }
  if(k==='checkin'){
   const can=E.canCheckInToday(save),done=E.checkInCycleDay(save)
   note='累计签到 '+save.checkIn.totalDays+' 天 · 七天一轮'
   opts.grid='days'
   for(const r of E.CHECK_IN_REWARDS)rows.push([r.day<=done?'已签':'第 '+r.day+' 天',undefined,r.day===done+Number(can)?'mine':'',r.label])
   opts.footer.unshift([can?'签到领取 '+E.CHECK_IN_REWARDS[done].label:'今日已签到',can?()=>{
    const r=E.claimCheckIn(save);refresh();if(r)toast('已领取 '+r.label)
   }:null,'primary'])
  }
  if(k==='book'){
   note='已收集 '+save.codexUnlocked.length+' / '+E.CODEX_ENTRIES.length+' · 点卡片查看详情'
   opts.grid='book'
   for(const item of E.CODEX_ENTRIES){
    const yes=save.codexUnlocked.includes(item.id),path=dir=>'../../../../B08/v0.0.1/book/'+dir+'/'+item.id+'.png'
    rows.push([yes?item.name:'未收集',top=>{
     const cancel=()=>refresh(top)
     panel(yes?item.name:'未收集',item.trait,[[yes?item.quip:'分拣时遇到这类包裹可解锁图鉴']],
      {footer:[['返回图鉴',cancel,'back']],image:path(yes?'detail':'lock'),back:cancel})
    },'','','',path(yes?'card':'lock')])
   }
  }
  panel(titles[k],note,rows,opts)
 }
 function finish(){
  run.pick=false
  if(run.game.canRevive&&quota.canUse('revive')){
   panel('爆仓了','已得 '+run.game.score+' 分，本局可以复活一次。',[
    ['模拟视频复活',()=>{
     if(!quota.consume('revive').ok||!run.game.revive())return settle()
     run.s.hand=null;run.s.back=null;run.s.returns.clear()
     run.packs=[];run.receipt=null;run.landings.clear();run.land=null
     toast('已复活，继续分拣')
    },'primary'],['直接结算',settle,'back']])
  }else settle()
 }
 function settle(){
  if(run.settled)return
  run.settled=true
  const a=run.game,s=a.settlement,l=a.level,n=l.id
  let id=s.cleared?n===99?'finale':'win':s.failed?'loss':'timeout',newBest=false,first=0,r={}
  if(mode==='relax'){E.recordRelax(save,s.packs,s.placed,tier);id='done'}
  else if(mode==='daily'){r=E.recordDailyEndless(save,s,a.encounteredKinds);id='ranking';newBest=r.isNewAllTimeBest}
  else{
   if(s.cleared)newBest=E.recordResult(save,n,s.grade,s.stars,s.score)
   r=E.grantRunMetaRewards(save,l.chapter,n,s,a.encounteredKinds)
   first=E.grantChapterPraise(save,E.CHAPTER_CLEAR_PRAISE)*E.CHAPTER_CLEAR_PRAISE
  }
  const key=R.Q.gallery[R.pagesById[id].source].id,d=R.Q.data.results[key]
  const b=E.buildDailyLeaderboard(run.daily.dateKey,r.todayBest||0,s.duration,s.maxCombo)
  const chapterGap=mode==='challenge'&&s.cleared&&n<99&&n%10===0?Math.max(0,E.CHAPTER_STARS[l.chapter]-E.totalStars(save)):0
  const rank=E.dailyRankTier(s.score)
  const emblem={'🥉':'bronze','🥈':'silver','🥇':'gold','💎':'platinum','👑':'legend'}[rank.icon]
  Object.assign(d,{s:{...s,duration:+s.duration.toFixed(1)},level:n,emblem,dateKey:run.daily.dateKey,seedTag:run.daily.seedTag,goal:l.targetScore,rate:Math.round((l.clearRate||0)*100),last:n===99&&s.cleared,first,
   remain:Math.ceil(a.timeLeft),newBest,cash:r.cashEarned||0,total:save.cash,names:(r.unlockedCodex||[]).map(e=>e.name),praise:r.praiseFromCodex||0,
   offer:!!r.cashEarned&&quota.canUse('double'),today:r.todayBest,best:r.allTimeBest,attempts:r.attemptsToday,newToday:r.isNewDailyBest,
   sessions:save.relax.sessions,totalPacks:save.relax.totalPacks,rank:b.playerRank,beat:b.beatPercent,ahead:b.nextRankName,
   gap:mode==='daily'?b.gapToNext:chapterGap,tier:mode==='daily'?rank.name:E.getRelaxTier(tier).label})
  u.claims={};go(id)
 }
 function click(k){
  if(v.kind==='home'){
   if(['daily','challenge','relax'].includes(k)){mode=k;sync();v.ui20.start('chosen');return}
   if(k==='start')return mode==='daily'?board():mode==='relax'?tempo():go('levels')
   return station(k)
  }
  if(v.kind==='levels'){
   if(k==='back')return home()
   if(k.startsWith('lv'))return start('challenge',+k.slice(2))
   u.chapter+=k==='next'?1:-1;return go('levels')
  }
  if(k==='double'){
   if(!u.claims[v.data.id]&&quota.consume('double').ok){
    E.grantBonusCash(save,v.data.cash);u.claims[v.data.id]='claimed';toast('模拟翻倍已到账')
   }
  }else if(k==='stats'||k==='closeStats'){
   U.perform(v,k);T.paint(ctx,v)
  }
  else if(k==='retry'||k==='again'||k==='daily')start(mode,u.level)
  else if(k==='next')start('challenge',u.level+1)
  else if(k==='levels')go('levels')
  else if(k==='board')board()
  else home()
 }
 function take(p){
  if(v.kind!=='game'){
   const target=U.hit(v,...p)
   if(!target)return null
   v.depths.set(target.id,1)
   return {id:target.id,tap:()=>target.enabled?click(target.id):toast(target.why||target.label),rect:target.rect}
  }
  const {o}=v,{game:a,s,guide}=run,hit=r=>r&&M.hit(r,...p)
  const pauseRect=[o.W-52,o.hud.y,52,48]
  if(hit(pauseRect))return {tap:pause,rect:pauseRect}
  const z=H.zone(o,p)
  if(run.pick)return {rect:o.layout.targets[z],tap:()=>{
   run.pick=false
   if(z>=0&&a.zones[z].items.length&&quota.canUse('prop')&&a.useProp('clear',z).ok){
    quota.consume('prop');E.sfx.playProp()
   }else toast('已取消清仓，未扣次数')
  }}
  if(!guide)for(const d of v.art.e.dock)if(hit(d.rect))return {id:d.id,tap:()=>{if(!run.guide)prop(d.id)},rect:d.rect}
  if(z>=0&&E.isLocked(a.zones[z])&&(!guide||!guide.id))return {tap:()=>{if(a.wrap(z).ok){E.sfx.playBubbleWrap();if(guide)complete()}},rect:o.layout.targets[z]}
  // The next down can arrive before the first repaint after a successful drop.
  let b,best=Infinity
  for(const candidate of run.frame.boxes){
   if(guide&&guide.id!==candidate.id||!hit(H.rect(candidate.pos)))continue
   const dist=(candidate.pos.x-p[0])**2+(candidate.pos.y-p[1])**2
   if(dist<best&&a.belt.some(pkg=>pkg.id===candidate.id)){b=candidate;best=dist}
  }
  if(!b)return null
  if(b.kind==='obscured')return {rect:H.rect(b.pos),tap:()=>{if(a.scan(b.id).ok&&guide)run.tracked=b.id}}
  s.returns.delete(b.id)
  E.sfx.playGrab();a.setDragging(b.id,true);H.hand(v,s,b,p);s.hand.id=b.id
  return {b}
 }
 function release(h,cancel){
  const {game:a,s,guide}=run,{b}=h,z=s.hand.zone
  a.setDragging(b.id,false)
  if(!a.belt.some(pkg=>pkg.id===b.id)){s.hand=null;return}
  if(cancel||z===-1||guide&&(!guide.rect||!M.hit(guide.rect,s.hand.x,s.hand.y))){
   if(!guide)a.releaseToBelt(b.id)
   retract(s,b,-1)
  }else{
   const items=z>=0?a.zones[z].items.slice():null
   const pkg=z>=0?a.belt.find(p=>p.id===b.id):null
   const r=z===-3?a.weigh(b.id):z===-2?a.disposeReturn(b.id):a.place(b.id,z)
   if(r.accepted||r.ok){
    const from=s.hand.pose||s.hand.caught
    s.hand=null
    if(r.vip)E.sfx.playVipPlace()
    else if(!r.packed&&z!==-3)E.sfx.playPlace(a.combo,r.fast)
    if(guide&&a.level.tutorial!=='fragile')complete()
    if(z===-2)run.land={z,at:s.now,gain:r.gain}
    if(z>=0){
     const stock=shelf(items),slot=stock.length
     const cell=v.o.layout.cells[z][slot]
     const [cx,cy]=M.mid(cell)
     const distance=Math.hypot(cx-from.x,cy-from.y)
     const duration=r.packed?70:M.clamp(56+distance*.22,64,108)
     const land={z,slot,at:s.now,gain:r.gain,from,id:b.id,duration,fast:r.fast}
     if(r.packed){
      const arrivals=[]
      for(const other of run.landings.values())if(other.z===z)arrivals[other.slot]=other
      arrivals[slot]=land
      stock.push(face(pkg))
      events({z,stock,arrivals})
     }else{
      run.land=land
      if(!low)run.landings.set(b.id,land)
     }
    }
    return
   }
   E.sfx.playWrong();retract(s,b,z)
   toast(b.kind==='return'?'退货件请投异常箱':({locked:'先点货架加固',needs_weigh:'请放上磅秤',scale_busy:'磅秤忙碌中',no_space:'货架已满',not_return:'仅接收退货件',not_overweight:'仅称重超重件'})[r.reason]||'请核对面单',750)
  }
 }
 const point=(e,r=hand?.bounds||canvas.getBoundingClientRect())=>[(e.clientX-r.left)*v.o.W/r.width,(e.clientY-r.top)*v.o.H/r.height]
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||loading||hand||!$('section').hidden||e.button!==0)return
  const bounds=canvas.getBoundingClientRect(),action=take(point(e,bounds))
  if(action){e.preventDefault();if(action.id)v.depths.set(action.id,1);hand={...action,bounds,token:e.pointerId};canvas.setPointerCapture(e.pointerId)}
 }
 function cancelHand(){
  if(hand?.b)release(hand,true)
  hand=null;v.depths.clear()
 }
 canvas.onpointermove=e=>{
  if(hand?.token!==e.pointerId)return
  const p=point(e)
  if(hand.b)H.move(v,run.s,p)
  else if(hand.rect&&!stayed(e,sample=>M.hit(hand.rect,...point(sample)))){
   hand.cancelled=true
   if(hand.id)v.depths.delete(hand.id)
  }
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(hand?.token!==e.pointerId)return
  const h=hand,p=point(e);hand=null
  if(low||e.type!=='pointerup')v.depths.clear()
  if(h.b){H.move(v,run.s,p);release(h,e.type!=='pointerup')}
  else if(!h.cancelled&&e.type==='pointerup'&&(!h.rect||M.hit(h.rect,...p)))h.tap()
 }
 function loop(now){
  let dt=Math.min(50,Math.max(0,now-prev));prev=now
  if(!loading&&$('section').hidden&&!document.hidden){
   if(!hand)for(const [id,d] of v.depths){
    const next=d-dt/105
    if(next<=0)v.depths.delete(id)
    else v.depths.set(id,next)
   }
   if(v.kind==='game'){
    const {game:a,s}=run
    run.age+=dt;run.dt=dt;s.now+=dt
    for(const [id,back] of s.returns)if(s.now-back.born>=back.duration)s.returns.delete(id)
    if(s.back&&!s.returns.has(s.back.id))s.back=null
    run.guide=tutorial()
    if(hand?.b&&run.guide&&hand.b.id!==run.guide.id){a.setDragging(hand.b.id,false);hand=null;s.hand=null}
    if(run.guide)run.pick=false
    if(!run.guide){
     if(!a.stalled)run.travel+=dt/1000/a.beltTime
     a.update(dt/1000)
    }
    if(hand?.b&&!a.belt.some(p=>p.id===hand.b.id)){hand=null;s.hand=null}
    if(a.phase==='settled'){hand=null;s.hand=null;v.depths.clear();finish()}
    else liveDraw()
   }else{
    U.advance(v,dt);T.paint(ctx,v)
   }
  }
  requestAnimationFrame(loop)
 }
 function interrupt(){
  if(loading||!mask.hidden)return
  cancelHand()
  if(v.kind==='game')pause()
 }
 addEventListener('blur',interrupt)
 addEventListener('resize',()=>{if(hand)interrupt()})
 motion.addEventListener('change',()=>{
  if(hand)cancelHand()
  low=motion.matches
  if(v){v.low=low;v.ui20.cancel()}
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
 document.fonts.load('700 16px "Yizhan Round"').catch(()=>{}).then(()=>{home();requestAnimationFrame(loop)})
})()
