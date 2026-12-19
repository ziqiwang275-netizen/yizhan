'use strict'
// node tools/check-modes.cjs <Web Mobile 调试包目录> <取样目录> [before|extra]
// 复用正式关卡和离线定稿的起始条件。仅在独立浏览器上下文内预置来件。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{open}=require('./check-daylight.cjs')
require('../docs/美术预览/v0.0.2/分批制作预览/B39/r01/data.js')
require('../docs/美术预览/v0.0.2/分批制作预览/B39/r01/time.js')
const root=process.argv[3],before=process.argv[4]==='before'
const cases={
 urge:[400,810,1650,2450,3250,4900,10650],manual:[1010,1230],
 stall:[500,1340,3610],overlap:[1430,3610,6400,10350],alarm:[1380,3630],
 group:[480,730,810,950,1470],empty:[810],locked:[810,1640],
 wave:[500,1240,2360,6700,10700],
 heavy_express:[1300],scan_mystery:[1300],night_rush:[1300],dual_turbo:[1300],return_storm:[1300],
 easy:[1040],mild:[1040],brisk:[1040]
}
const launch=()=>chromium.launch({channel:'chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']})
async function setup(p,key,low=false) {
 const {frames,...a}=B39.samples[key]
 await p.emulateMedia({reducedMotion:low?'reduce':'no-preference'})
 if(a.date)await p.clock.setFixedTime(new Date(a.date+'T04:00:00Z'))
 await p.evaluate(a=>{
  window.oldGame=flow.gameView
  if(a.mode==='daily')flow.startDaily()
  else if(a.mode==='relax'){flow.save.relax.lastTier=a.key;flow.startRelax()}
  else flow.startLevel(a.level)
 },a)
 await p.waitForFunction(()=>!flow.pending&&flow.gameView&&flow.gameView!==oldGame)
 const info=await p.evaluate(a=>{
  const v=flow.gameView
  v.enabled=false;v.tutorialDone=true;v.activeChainBanner=null;v.chainBannerNode.active=false
  v.toastNode.active=false;v.toastUntil=0;v.particles=[];v.shakeLeft=0;v.node.setPosition(0,0)
  // 保留场景与工作台绑定的同一个 Game 实例，只重置取样状态。
  const g=Object.assign(v.game,new v.game.constructor(v.game.level,a.seed??19,a.mode))
  // 关卡时长调整后，样本仍从真实事件触发前 600ms 开始。
  if(a.mode==='challenge'){
    const event=g.level.events.find(e=>e.kind===a.trigger)
    if(!event)throw Error('Missing '+a.trigger+' at L'+a.level)
    a.start=event.at*g.level.duration-.6
  }
  g.time=a.start;g.spawnTimer=-100
  g.level.events.forEach((e,i)=>{if(e.at*g.level.duration<a.start)g.firedEvents.add(i)})
  g.score=a.mode==='relax'?0:a.mode==='daily'?2060:1860
  if(a.key==='alarm')g.overflow=g.overflowLimit-1
  let id=10000
  const item=(zone,kind,variant)=>{
    const art=g.sortTheme.zones[zone]?.items[variant]
    return {zone,kind,id:id++,belt:0,progress:0,dragging:false,graced:false,revealed:kind!=='obscured',
     itemName:art?.name,itemIcon:art?.icon,scanningLeft:0,wrapped:false}
  }
  if(a.trigger==='urge'||a.trigger==='group'){
    for(const z of g.zones){
      const s=a.states[0],n=s.counts[z.index]
      z.items=Array.from({length:n},(_,i)=>item(z.index,s.locks[z.index]&&i===n-1?'fragile':'normal',i%4))
    }
  }
  for(const [i,{belt,kind}] of a.items.entries()){
   const o=item(kind==='return'?-1:i?0:1,kind,i)
   o.belt=belt;o.progress=i?.32:a.mode==='relax'?.12:.18
   if(kind==='urgent'){o.urgentLeft=2.65;o.urgentTotal=2.65}
   g.belt.push(o)
  }
  v.now=0;v.redraw(0,null)
  let t=0
  window.toTime=ms=>{
   while(t+10<=ms){
    t+=10
    const now=a.start+t/1000
    g.time=now-.01;g.update(.01);g.time=now;v.now=t/1000
    if((a.key==='wave'&&t===600)||(a.key==='overlap'&&t===300))g.useProp('breath')
    if(a.key==='manual'&&t===810)g.wrap(1)
    if(a.key==='locked'&&t===1080)g.wrap(a.zone)
    v.consumePackEvents();v.consumeGameLogs()
   }
   v.now=ms/1000;v.redraw(0,null)
  }
  return [g.level.id,g.sortTheme.id,g.beltCount,g.zones.length,a.mode==='daily'?flow.dailyTag:'']
 },a)
 assert.deepEqual(info,[a.level,a.theme,a.belts,a.cols,a.tag||''],key)
}
async function sample(p,key,t,low,dir){
 const report=await p.evaluate(async t=>{
  toTime(t)
  await frame(()=>true)
  return frame(()=>{
   const v=flow.gameView,g=v.game,labels={}
   for(const l of v.node.getComponentsInChildren(cc.Label))if(l.node.activeInHierarchy && l.string)labels[l.node.name]=l.string
   const locks=v.zoneViews.map(z=>z.lock.active)
   return {score:g.score,stop:Math.ceil(g.stallLeftTime-1e-7)||0,flow:Math.ceil(g.flowLeftTime-1e-7)||0,
    wave:g.dailyWave,over:g.overflow,counts:g.zones.map(z=>z.items.length),locks,
    positions:g.belt.map(z=>[Math.round(z.progress*1e5),Math.round((z.urgentLeft||0)*1000)]),
    draws:cc.director.root.device.numDrawCalls,dust:v.dispatchDust+v.particles.length,
    title:labels.caption,pace:labels.paceText||'',seed:[labels.seedTitle,labels.dailySeed].filter(Boolean).join(' '),
    stats:labels.stats,shipped:labels.packs,placed:g.placed,packs:g.packs,
    seconds:labels.eventSeconds,hint:labels.dailyTheme||labels.relaxHint,
    order:labels.dispatchTitle,points:labels.netGain,ring:v.zoneViews.some(z=>z.ring&&z.lock.parent.getChildByName('urge').active),
    van:!!v.hud.vehicle?.active,image:src.toDataURL().split(',')[1]}
  })
 },t)
 const id=key+'-'+t+(low?'-low':'')
 fs.writeFileSync(path.join(dir,id+'.png'),Buffer.from(report.image,'base64'))
 delete report.image
 const s={...Time39.read(key,t)},a=B39.samples[key]
 // B39 旧校样早于首章改速和 5 秒喘息。保留原检查点，按现行规则独立计算预期。
 if(key==='urge'){
   // 第 7 关常规解锁 4.86s，催件列减半。
   s.step={...s.step,locks:[false,t<2430,t<4860,false]}
   // 包裹从进度 .18 起步，到队尾要走完 82% 的带长，前 8.85s 的倍率为 1.17。
   s.over=Number(t>=1000*.82*7*1.39/1.17)
 }
 if(key==='overlap'||key==='wave'){
   const start=key==='overlap'?300:600
   s.stop=t<start?0:Math.max(0,Math.ceil((start+5000-t)/1000))
   // 样本末帧已走带超过 5s，急件超时一次，普通件也到达末端。
   if(t>=10000){s.over=2;s.score-=50}
   // L99 的 .78 抛锚与 .86 团购相距 9.2s。末帧已触发团购，两次溢出使打包分翻倍。
   if(key==='overlap' && t>=9800){
     s.score+=400
     s.step={...s.step,counts:[0,5,0,0,0,0]}
   }
 }
 for(const name of ['score','stop','flow','wave','over'])assert.equal(report[name],s[name],id+' '+name)
 for(const name of ['counts','locks'])assert.deepEqual(report[name],s.step[name],id+' '+name)
 if(!before){
  if(low)assert.equal(report.dust,0,id)
  assert.equal(report.van,s.van,id)
  assert.equal(report.ring,!!s.urge,id)
  if(a.mode==='daily'){
    assert.equal(report.seed,'种子 '+a.tag,id)
    assert(report.hint,id)
  }
  if(a.mode==='relax'){
    assert.equal(report.stats,String(report.placed),id)
    assert.equal(report.shipped,String(report.packs),id)
    assert(report.hint&&report.pace==='不计时',id)
  }
  if(s.van&&!s.flow)assert.equal(report.seconds,s.stop+'s',id)
  if(s.stop)assert.equal(report.pace,'停带',id)
  if(s.danger)assert.notEqual(report.pace,'加速',id)
  if(key==='group'&&t>=800&&t<1380){assert.equal(report.title,'团购发货');assert.equal(report.order,'已发货');assert.equal(report.points,'+200')}
  if(['empty','locked'].includes(key))assert(!report.order&&!report.points)
 }
 assert.deepEqual(p.errors,[])
 return [id,report]
}
async function run(b,w,h){
 const p=await open(b,w,h),dir=path.join(root,w+'x'+h),data={}
 fs.mkdirSync(dir,{recursive:true})
 try{
  for(const [key,times] of Object.entries(cases)){
   for(const low of before?[false]:[false,true]){
    await setup(p,key,low)
    for(const t of times){
     const [id,report]=await sample(p,key,t,low,dir)
     if(low)for(const field of ['score','positions','wave','over','stop','flow','counts','locks','title','pace','points','hint','seed','stats','shipped','seconds'])
      assert.deepEqual(report[field],data[key+'-'+t][field],id+' '+field)
     data[id]=report
    }
   }
  }
  fs.writeFileSync(path.join(dir,'checks.json'),JSON.stringify(data,null,2))
  console.log(w,h,Object.keys(data).length,'passed')
 }finally{await p.close()}
}
async function interrupt(p){
 const cd=await p.context().newCDPSession(p)
 const touch=(type,xy)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[xy]:[]})
 await p.evaluate(()=>{
  const bind=flow.bindMenuTap.bind(flow)
  flow.bindMenuTap=(root,buttons)=>{window.hits=buttons;return bind(root,buttons)}
  flow.save.cash=1280
  flow.save.dailyTasks={date:'2026-12-17',progress:{runs3:3,combo15:15,zeroOverflow:1},claimed:[]}
  flow.showTasks()
 })
 await p.waitForFunction(()=>!flow.pending && flow.screen==='tasks')
 const pos=await p.evaluate(()=>{
  const r=hits[2].rect,k=flow.frame.k
  return {x:(r.x+r.w/2)/k,y:(r.y+r.h/2)/k}
 })
 for(const op of ['exit','blur','pagehide','reduce','resize']){
  await touch('touchStart',pos)
  if(op==='exit'){
   await touch('touchMove',{x:15,y:15})
   await touch('touchMove',pos)
  }else if(op==='reduce'){
   await p.emulateMedia({reducedMotion:'reduce'})
   await p.waitForFunction(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
   await p.waitForTimeout(130)
  }else if(op==='resize'){
   const {width,height}=p.viewportSize()
   await p.setViewportSize({width:width+4,height})
   await p.waitForFunction(w=>flow.frame.width===w,width+4)
   await p.setViewportSize({width,height})
   await p.waitForFunction(w=>flow.frame.width===w,width)
  }else await p.evaluate(op=>{window.dispatchEvent(new Event(op));window.dispatchEvent(new Event(op==='blur'?'focus':'pageshow'))},op)
  await touch('touchEnd')
  assert.deepEqual(await p.evaluate(()=>[flow.save.cash,flow.save.dailyTasks.claimed.length,flow.screenNode.position.y]),[1280,0,0],op)
 }
 await p.touchscreen.tap(pos.x,pos.y)
 await p.touchscreen.tap(pos.x,pos.y)
 assert.deepEqual(await p.evaluate(()=>[flow.save.cash,flow.save.dailyTasks.claimed.length]),[1480,1])
 const zero=await p.evaluate(()=>{
   flow.showHome();flow.showTasks()
   return [flow.save.cash,flow.save.dailyTasks.claimed.length,flow.metaToast,flow.screenNode.position.y]
 })
 assert.deepEqual(zero,[1480,1,null,0])
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.waitForTimeout(130)
 const entry=await p.evaluate(()=>{
  flow.showLevels()
  const y=flow.screenNode.position.y
  window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'))
  return [y,flow.screenNode.position.y]
 })
 assert.deepEqual(entry,[-18,0])
 await p.evaluate(()=>{flow.showTasks();flow.showLevels()})
 await touch('touchStart',{x:3,y:3})
 assert.equal(await p.evaluate(()=>flow.screenNode.position.y),0)
 await touch('touchEnd')
 assert.deepEqual(p.errors,[])
 console.log('gestures',p.viewportSize().width,'passed')
}


async function cadence(p){
 for(const key of ['group','stall','urge','wave']){
  for(const hz of [20,30,60]){
   let reference
   for(const low of [false,true]){
    await setup(p,key,low)
    const result=await p.evaluate(({key,hz})=>{
     const v=flow.gameView,g=v.game,rows=[]
     let dust=0,seen=false
     for(let j=0;j<=hz*(key==='group'?2:4);j++){
      const ms=j*1000/hz
      toTime(ms)
      if(v.receipts.some(r=>r.node.active))seen=true
      dust=Math.max(dust,v.dispatchDust+v.particles.length)
      rows.push([g.score,g.dailyWave,g.stalled,g.overflow,g.beltTravel,g.belt[0]?.urgentLeft,g.packEvents.length])
     }
     return {rows,dust,seen}
    },{key,hz})
    if(low){
      assert.equal(result.dust,0)
      assert.deepEqual(result.rows,reference)
    }else{
      reference=result.rows
      if(key==='group')assert(result.dust>0)
    }
    if(key==='group')assert(result.seen)
   }
   console.log(key,hz,reference.length,'paired view samples')
  }
 }
 assert.deepEqual(p.errors,[])
}
async function extra(b){
 for(const [w,h] of [[390,845],[360,640],[430,932],[360,840]]){
  const p=await open(b,w,h)
  try{
   await interrupt(p)
   if(w===390)await cadence(p)
  }finally{await p.close()}
 }
}
if(require.main===module)(async()=>{
 const b=await launch()
 try{if(process.argv[4]==='extra')return await extra(b)
  for(const [w,h] of [[390,845],[360,640],[430,932],[360,840]])await run(b,w,h)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
module.exports={launch,setup,run}
