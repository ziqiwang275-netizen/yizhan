'use strict'
// B37 正式 Web Mobile 调试构建。仅使用隔离浏览器和固定压力样本，不接游戏服或外部广告。
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const folder=path.resolve(process.argv[2]||'build/web-mobile')
require('../docs/美术预览/v0.0.2/分批制作预览/B37/r01/data.js')
// 按当前关卡还原旧校样的 B/A 评级，固定失败补贴；每日高分样本需要真实处理件数。
const idle={...B37.results.win,manualHandled:0,placed:16,score:1885,packs:5,maxCombo:16,vipPlaced:0,grade:'C',stars:0,cleared:false,cash:0,total:0,praise:0,book:false}
const samples={
 ...B37.results,
 idle,
 dailyIdle:{...idle,mode:'daily',id:'daily',failed:true,total:900},
 gate:{...B37.results.gate,score:5000},
 daily:{...B37.results.daily,placed:350},
 overflow:{...B37.results.overflow,cash:60,total:960},
 burst:{...B37.results.burst,cash:60,total:60},
 time:{...B37.results.time,cash:60,total:60},
}
async function route(page){
 await page.route('**/*',r=>{
  let u=new URL(r.request().url())
  let file=path.resolve(folder,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname))
  if(!file.startsWith(folder+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''})
  return r.fulfill({path:file})
 })
}
async function open(b,width=390,height=845){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,timezoneId:'Asia/Shanghai'})
 const errors=p.errors=[]
 p.on('pageerror',e=>{if(errors.length<3)console.log(e.stack.slice(0,420));errors.push(e.message)})
 await route(p)
 await p.clock.setFixedTime(new Date('2026-12-16T04:00:00Z'))
 await p.goto('http://127.0.0.1:8126/')
 await p.waitForFunction(()=>window.cc?.director?.getScene()&&cc.find('Canvas/Boot/AppRoot/home'))
 await p.evaluate(()=>{
   cc.profiler?.hideStats()
   const flow=window.flow=cc.find('Canvas/Boot/AppRoot').getComponent('AppFlow')
   const bind=flow.bindMenuTap.bind(flow)
   flow.bindMenuTap=(root,buttons)=>{window.hits=buttons;return bind(root,buttons)}
   window.blank=structuredClone(flow.save);flow.showHome()
 })
 return p
}
async function setup(p,key,hold=false){
 const r=samples[({revive:'burst',rescue:'overflow',dailyRevive:'today',dailyPause:'today',relaxPause:'finish'})[key]||key]
 await p.evaluate(({key,r})=>{
  const s=flow.save=structuredClone(blank)
  s.lastFreeDate=key==='free'?'':'2026-12-16';s.breathStock=+(key==='stock')
  s.praise=key==='poor'||key==='empty'?49:50
  if(r){
   s.cash=r.total-r.cash||0;s.praise=0
   for(let i=1;i<r.id;i++)s.records[i]={grade:key==='gate'?(i===1?'A':'B'):'S',stars:key==='gate'?(i===1?2:1):3,bestScore:100}
   for(let i=1;i<Math.ceil(r.id/10);i++) s.praiseChapters.push(i)
   if(key==='repeat'){s.levelClears[1]=2;s.records[1]={grade:'S',stars:3,bestScore:2467}}
   if(['behind','today'].includes(key))s.dailyEndless.allTime.bestScore=110320
   if(key==='behind')s.dailyEndless.today={date:'2026-12-16',bestScore:84000,bestCombo:18,bestDuration:171.2,bestPacks:64,attempts:1}
  }
  if(r?.mode==='daily')flow.startDaily()
  else if(r?.mode==='relax')flow.startRelax()
  else flow.startLevel(r?.id||(key==='pause'?1:99))
 },{key,r})
 await p.waitForFunction(()=>!flow.pending&&!!flow.gameView)
 return p.evaluate(({key,r,hold,result})=>{
  const v=flow.gameView,g=v.game
  g.spawnTimer=-20;g.time=key==='pause'?0:1
  if(r){
   for(const k of ['score','overflow','placed','wrong','rejected','packs','maxChain','maxCombo','packScore','placeScore','vipPlaced'])g[k]=r[k]
   g.time=r.mode==='challenge'&&!r.failed?g.level.duration:Math.min(r.duration,g.level.duration)
   if(key==='time')g.score=Math.ceil(g.level.targetScore*.6)-1060
   if(key==='limit')g.score=g.level.targetScore*2
   if(key==='overflow')g.time=g.level.duration-7
   g.manualHandled=r.manualHandled??g.placed;g.manualKinds.clear();if(r.book)g.manualKinds.add('normal')
  }
  if(key==='empty'){v.adQuota.consume('prop');v.adQuota.consume('prop')}
  v.redraw(0,null)
  window.trigger=()=>{
   if(key.endsWith('Pause')||key==='pause')v.openPause()
   else if(result){g.settle(r.failed);v.callbacks.onFinish(v.adQuota)}
   else if(r){g.settle(true);v.openReviveModal()}
   else v.onPropClick(['buy','empty','poor','stock','free'].includes(key)?'breath':key)
  }
  if(!hold){
   trigger()
   // 在创建结算单的同一个浏览器任务读取首帧，避免媒体变更事件先结束动画。
   if(key==='gate')return {time:flow.homeTime,scale:flow.screenNode.getChildByName('grade_B').scale.x}
  }
 },{key,r,hold,result:!!samples[key]})
}
const cases=['pause','helper','revive','idle','dailyIdle','win','daily','rest','gate','limit','time','end','overflow','repeat','behind','finish','top','today','burst','dailyPause','relaxPause','dailyRevive','rescue','clear','buy','poor','empty']
async function info(p){
 const rec=await p.evaluate(()=>{
   const v=flow.gameView,f=flow.frame
   const modal=v&&[v.pauseOverlay,v.reviveOverlay,v.propModal].find(x=>x.visible)
   const list=v?modal?.buttons||[]:hits
   return {screen:flow.screen,cash:flow.save.cash,praise:flow.save.praise,
    buttons:list.map(b=>[b.rect.x,b.rect.y,b.rect.w,b.rect.h].map(n=>n/f.k).concat(!!b.disabled)),text:(modal?.root||flow.screenNode).getComponentsInChildren(cc.Label).map(l=>l.string)}
 })
 return rec
}
async function interact(p) {
 const wait=ms=>p.waitForTimeout(ms),tap=(x,y)=>p.touchscreen.tap(x,y)
 const button=async i=>{
  const [x,y,w,h]=(await info(p)).buttons[i]
  await tap(x+w/2,y+h/2)
 }
 const state=()=>p.evaluate(()=>{
   const v=flow.gameView,g=v?.game,q=v?.adQuota||flow.lastAdQuota
   return {screen:flow.screen,cash:flow.save.cash,praise:flow.save.praise,remaining:q.remainingTotal(),
    props:g?.propsUsed,packs:g?.packs,score:g?.score,overflow:g?.overflow,revived:g?.revived,
    held:g?.stalled,belt:g?.belt.length,tier:flow.relaxTier,id:g?.level.id,bonus:flow.lastDoubleClaimed,
    note:flow.resultNote,stock:flow.save.breathStock,mode:g?.mode,tag:flow.dailyTag,video:flow.video.busy||!!v?.video.busy}
 })
 await p.evaluate(async()=>{
   window.ads=await System.import('chunks:///_virtual/ad.ts')
   window.outcome=reason=>ads.setAdBackend(reason?{isMock:true,showRewarded(){return {completed:false,reason,mock:true}}}:null)
 })
 const set=reason=>p.evaluate(r=>outcome(r),reason)
 const done=()=>p.waitForFunction(()=>!flow.video.busy&&!flow.gameView?.video.busy&&!flow.pending)
 for(const key of ['idle','dailyIdle']){
   await setup(p,key)
   const before=await info(p)
   assert(before.text.includes('本局未计成绩'))
   assert(before.text.includes('0 / 1')&&before.text.includes('手动分拣'))
   assert(before.text.includes('手动分拣至少 1 件才计成绩'))
   assert(!before.text.includes('自动分拣'))
   assert(!before.text.some(s=>/到账|1885|×2/.test(s)))
   assert(await p.evaluate(()=>!flow.screenNode.getChildByName('grade_C')&&!flow.screenNode.getChildByName('paper').getChildByName('video')))
   await button(before.buttons.length-1)
   const detail=await info(p)
   assert(detail.text.includes('收起明细'))
   for(const label of ['手动分拣','0','自动分拣','16','打包','5 次'])assert(detail.text.includes(label),label)
   assert.deepEqual(detail.buttons,before.buttons)
   await button(before.buttons.length-1)
   assert.deepEqual(await info(p),before)
   await button(key==='idle'?0:1);await done()
   assert.equal((await state()).mode,samples[key].mode)
 }
 console.log('idle / daily idle / details / retry passed')
 for(const key of ['free','stock','buy']){
   await setup(p,key)
   if(key==='buy')await button(0)
   const r=await state()
   assert.equal(r.stock,0);assert.equal(r.props.breath,1);assert.equal(r.remaining,3);assert.equal(r.praise,key==='buy'?0:50)
 }
 await setup(p,'empty');await button(0);await button(1)
 assert(await p.evaluate(()=>flow.gameView.propModal.visible))
 assert.equal((await state()).props.breath,0)
 await button(2)
 await setup(p,'pause')
 const cd=await p.context().newCDPSession(p)
 const touch=(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
 for(const op of ['cross','cancel','blur']){
   await touch('touchStart',195,443)
   if(op==='cross')await touch('touchMove',195,509)
   if(op==='blur')await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
   await touch(op==='cancel'?'touchCancel':'touchEnd')
   await tap(14,700)
   assert(await p.evaluate(()=>flow.gameView.pauseOverlay.visible&&flow.gameView.game.time===0))
 }
 await button(0);assert(await p.evaluate(()=>!flow.gameView.pauseOverlay.visible))
 console.log('direct / disabled / cancel / blur / mask passed')
 for(const key of ['helper','buy','clear','revive','dailyRevive','win','daily']){
   for(const reason of ['cancelled','unavailable',null]){
     await setup(p,key)
     await set(reason)
     const before=await state()
     await button(key==='buy'?1:0)
     if(key==='clear')await tap(42,425)
     const pending=await state()
     assert(pending.video,key);assert.equal(pending.remaining,3)
     await tap(120,657);await tap(195,717)
     await done()
     const r=await state()
     assert.equal(r.remaining,reason?3:2,key)
     if(['win','daily'].includes(key)){
       assert.equal(r.cash,before.cash+(reason?0:samples[key].cash))
       assert.equal(r.praise,before.praise);assert.equal(r.bonus,!reason)
       if(reason){
         assert(r.note.includes('未扣'))
         await set(null);await button(0);await done()
         assert.equal((await state()).cash,before.cash+samples[key].cash)
       }
       await tap(70,657);await wait(90)
       const after=await state()
       assert(!after.video);assert.equal(after.remaining,2);assert.equal(after.praise,before.praise)
     }else if(key==='revive'||key==='dailyRevive'){
       assert.equal(r.screen,reason?'settle':'game')
       if(reason)assert(r.note.includes('未扣'))
       else {assert(r.revived&&r.held);assert.equal(r.score,before.score);assert.equal(r.belt,0);assert.equal(r.overflow,0)}
     }else{
       assert.equal(r.props[key==='buy'?'breath':key],reason?0:1)
       if(key==='clear')assert.equal(r.packs,before.packs+(reason?0:1))
     }
   }
   console.log(key,'cancelled / unavailable / success passed')
 }
 await setup(p,'gate');assert((await info(p)).text.includes('补星 · 第 2 关'))
 await button(2);await done();assert.equal((await state()).id,2)
 await setup(p,'gate');await button(3);await done();assert.equal((await state()).id,10)
 await setup(p,'end');await button(2);await done();assert.equal((await state()).screen,'dailyBoard')
 await setup(p,'win');await button(1);await done();assert.equal((await state()).id,2)
 await setup(p,'dailyPause');await button(1);await done();assert.equal((await state()).tag,B37.tag)
 await setup(p,'relaxPause');await button(1);await done();assert.equal((await state()).tier,'mild')
 await tap(350,118);await button(2);await p.waitForFunction(()=>flow.screen==='settle')
 await button(0);await done();assert.equal((await state()).tier,'mild')
 await setup(p,'revive');await button(1);assert.equal((await state()).remaining,3)
 await setup(p,'win')
 await p.evaluate(()=>{const q=flow.lastAdQuota;q.consume('prop');q.consume('prop');q.consume('revive');flow.showSettle()})
 assert((await info(p)).text.includes('视频次数已用完'))
 await tap(90,657);assert(!(await state()).video)
 await p.emulateMedia({reducedMotion:'reduce'})
 const first=await setup(p,'gate')
 assert.deepEqual(first,{time:0,scale:1})
 await p.emulateMedia({reducedMotion:'no-preference'})
 await setup(p,'gate');await button(0)
 await p.setViewportSize({width:360,height:640})
 await done()
 const data=await state()
 assert.equal(data.cash,1100);assert.equal(data.praise,140)
 await p.setViewportSize({width:390,height:845});await wait(400)
 assert.deepEqual(await state(),data)
 assert.deepEqual(p.errors,[])
 console.log('routing / resize / reward once passed')
}
async function rollover(p){
 await setup(p,'daily',true)
 const oldTag=await p.evaluate(()=>flow.dailyTag)
 await p.clock.setFixedTime(new Date('2026-12-16T16:00:02Z'))
 await p.evaluate(()=>trigger())
 const result=await info(p)
 assert(result.text.includes('跨日 · 成绩计入开局日'))
 assert(result.text.includes('挑战新一日'))
 assert.equal(await p.evaluate(()=>flow.save.dailyEndless.today.date),'2026-12-16')
 await p.evaluate(()=>hits.at(-4).action())
 await p.waitForFunction(()=>flow.screen==='game'&&!!flow.gameView)
 assert.notEqual(await p.evaluate(()=>flow.dailyTag),oldTag)
 await p.evaluate(()=>flow.gameView.callbacks.onExitToLevels())
 await p.waitForFunction(()=>flow.screen==='dailyBoard')
 const state=await p.evaluate(()=>flow.save.dailyEndless)
 assert.equal(state.today.date,'2026-12-17')
 assert.equal(state.today.attempts,0)
 assert.equal(state.allTime.bestScore,samples.daily.score)
 assert.deepEqual(p.errors,[])
 console.log('daily rollover / new seed / best retained passed')
}
async function main(){
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server']})
 try{
 for(const [w,h] of [[360,640],[390,845],[430,932],[360,840]]){
   const page=await open(b,w,h)
   let total=0,peak=0
   const draws={}
   for(const key of cases) {
     await setup(page,key)
     // 除定帧截图外，取入场与角色表演中的多帧，覆盖每日榜、重复过关及终章。
     const frames=await page.evaluate(async()=>{
       const tick=()=>new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,()=>r(cc.director.root.device.numDrawCalls)))
       await tick()
       const ns=[]
       for(let i=0;i<4;i++)ns.push(await tick())
       if(flow.screen==='settle'){
         flow.homeTime=.6
         flow.stamps?.(600)
         flow.homeCat.redraw('idle',.6)
         for(let i=0;i<4;i++)ns.push(await tick())
       }
       return ns
     })
     draws[key]=Math.max(...frames)
     peak=Math.max(peak,draws[key])
     assert(draws[key]<=50,key+' '+w+'x'+h+' draw peak '+draws[key])
     const state=await info(page)
     const r=samples[key]
     if(r&&r.mode!=='relax'){assert.equal(state.cash,r.total,key);assert.equal(state.praise,r.praise+(r.chapter||0),key)}
     if(r){
       const offsets=await page.evaluate(()=>{
         const copy=flow.screenNode.getChildByName('copy')
         return copy.children.filter(n=>n.name!=='metaLabel').flatMap((group,i)=>{
           if(group.name==='detail')return []
           const rect=hits[i].rect
           return group.getComponentsInChildren(cc.Label).map(l=>[group.name,(l.node.position.x-rect.x-rect.w/2)/flow.frame.k])
         })
       })
       assert(offsets.length>=2,key)
       for(const [name,offset] of offsets)assert(Math.abs(offset)<.01,key+' '+name+' center offset '+offset)
     }
     if(!r){
       const offsets=await page.evaluate(()=>{
         const v=flow.gameView
         const m=[v.pauseOverlay,v.reviveOverlay,v.propModal].find(x=>x.visible)
         const group=m.root.getChildByName('card').getChildByName('sheet').getChildByName('copy')
         return group.children.filter(n=>n.name!=='metaLabel').map((n,i)=>{
           const rect=m.buttons[i].rect
           return (n.getComponentInChildren(cc.Label).node.position.x-rect.x-rect.w/2)/flow.frame.k
         })
       })
       assert.equal(offsets.length,state.buttons.length,key)
       assert(offsets.every(offset=>Math.abs(offset)<.01),key+' labels centered')
     }
     const btn=state.buttons
     assert(btn.length>=2)
     for(let i=0;i<btn.length;i++){
       const [x,y,width,height]=btn[i]
       assert(Math.min(width,height)>=43.999&&x>=0&&y>=0&&x+width<=w&&y+height<=h)
       for(const [a,b,c,d] of btn.slice(i+1))assert(Math.max(a-x-width,x-a-c,b-y-height,y-b-d)>=7.999)
     }
     total+=btn.length
   }
   assert.deepEqual(page.errors,[])
   console.log(w,h,cases.length,total,'peak',peak,JSON.stringify(draws))
   await page.close()
 }
 const p=await open(b);p.setDefaultTimeout(6500)
 await interact(p)
 await rollover(p)
 }finally{await b.close()}
}
module.exports={open,setup,info,cases,rollover}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
