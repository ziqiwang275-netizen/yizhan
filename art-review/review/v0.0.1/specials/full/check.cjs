'use strict'
// No test API is published. The driver only instruments isolated Chrome contexts.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:8198/'
const errors=[]
async function check(browser,width,height,reduce){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:reduce?'reduce':'no-preference'})
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
 await p.route('**/live.js',async route=>{
  const response=await route.fetch()
  const body=(await response.text()).replace('document.fonts.load(',`window.test={start,go,liveDraw,settle,finish,save,u,station,prop,pause,board,tempo,click,tutorial,
   get v(){return v},get run(){return run},get loading(){return loading}};document.fonts.load(`)
  await route.fulfill({response,body})
 })
 const ev=(fn,data)=>p.evaluate(fn,data)
 const ready=async id=>{
  try{
   await p.waitForFunction(id=>window.test?.v&&!test.loading&&(!id||test.v.id===id),id)
  }catch(e){
   console.error('Expected',id,'found',await ev(()=>[window.test?.v?.id,window.test?.loading,document.body.innerText.slice(0,150)]))
   throw e
  }
  assert.deepEqual(errors,[])
 }
 const tap=async key=>{
  const [x,y]=await ev(key=>{
   const t=test.v.targets.find(t=>t.id===key)||test.v.art?.e.dock.find(t=>t.id===key)
   if(!t)throw Error('Missing '+key+' on '+test.v.id)
   return SortMotion.mid(t.rect)
  },key)
  await point(x,y)
 }
 const coords=([x,y])=>ev(([x,y])=>{
  const r=document.querySelector('canvas').getBoundingClientRect()
  return [r.x+x*r.width/test.v.o.W,r.y+y*r.height/test.v.o.H]
 },[x,y])
 const point=async(x,y)=>p.touchscreen.tap(...await coords([x,y]))
 const session=await p.context().newCDPSession(p)
 const touch=async(type,pos)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pos?[{x:pos[0],y:pos[1]}]:[]})
 const drag=async(from,to,action='touchEnd')=>{
  const a=await coords(from),b=await coords(to)
  await touch('touchStart',a)
  for(let i=1;i<=3;i++)await touch('touchMove',a.map((x,j)=>x+(b[j]-x)*i/3))
  await touch(action)
 }
 const btn=async name=>p.getByRole('button',{name}).first().tap()
 const back=async()=>p.keyboard.press('Escape')
 const fit=async()=>{
  await p.locator('article').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  const issues=await ev(()=>[...document.querySelectorAll('article,.items,footer,button,.row')].filter(el=>{
   const r=el.getBoundingClientRect()
   return (el.matches('footer,article')&&(r.bottom>innerHeight+.1||r.top<0))||el.scrollWidth>el.clientWidth+2||
    el.matches('button')&&(el.scrollHeight>el.clientHeight+2||r.height<43)
  }).map(el=>[el.textContent.slice(0,32),el.getBoundingClientRect().height,el.clientHeight,el.scrollHeight,el.clientWidth,el.scrollWidth]))
  assert.deepEqual(issues,[])
 }
 const start=async n=>{await ev(n=>test.start('challenge',n),n);await ready('selected')}
 const records=async n=>ev(n=>{for(let i=1;i<=n;i++)test.save.records[i]={grade:'S',stars:3,bestScore:500}},n)
 await p.goto(url);await ready('home')
 assert.equal(await ev(()=>test.v.low),reduce)
 const bookPos=await coords(await ev(()=>SortMotion.mid(test.v.targets.find(t=>t.id==='book').rect)))
 await touch('touchStart',bookPos);await touch('touchMove',[10,30])
 await touch('touchMove',bookPos);await touch('touchEnd')
 assert.ok(await p.locator('section').isHidden())
 const second={x:bookPos[0],y:bookPos[1],id:2},first={x:8,y:7,id:1}
 for(const [type,touchPoints] of [['touchStart',[first]],['touchStart',[first,second]],['touchEnd',[]]])
  await session.send('Input.dispatchTouchEvent',{type,touchPoints})
 assert.ok(await p.locator('section').isHidden())
 await tap('checkin');await fit()
 assert.match(await p.locator('article').innerText(),/第 1 天/)
 await btn('签到领取')
 assert.equal(await ev(()=>test.save.cash),100)
 assert.ok(await p.getByRole('button',{name:'今日已签到'}).isDisabled())
 await btn('回到首页')
 await tap('upgrade');await fit();await btn('货架扩容')
 assert.ok(await p.getByRole('button',{name:/还差/}).isDisabled())
 await back();await back()
 await tap('task');await fit();await back()
 await ev(()=>{Engine.ensureDailyTasks(test.save).progress.runs3=3;test.station('task')})
 await btn('领取 +');assert.equal(await ev(()=>test.save.cash),300)
 assert.equal(await p.locator('article').getByText('已领取',{exact:true}).count(),1)
 await back()
 await tap('book');await fit()
 await p.locator('.book button').last().tap();await btn('返回图鉴')
 assert.ok(await ev(()=>document.querySelector('.book').scrollTop>0))
 await back()
 await tap('daily');await tap('start');await fit()
 await btn('今日挑战');await ready('tournament')
 await ev(()=>test.pause());await fit();await btn('返回今日榜');await back();await btn('回到首页');await ready('home')
 await tap('relax');await tap('start');await fit();await btn('悠闲');await ready('relax')
 await ev(()=>test.pause());await btn('切换节奏');await btn('轻快');await ready('relax')
 await ev(()=>test.pause());await btn('结束整理');await ready('done')
 await tap('stats');await tap('closeStats');await tap('home');await ready('home')
 await tap('challenge');await tap('start');await ready('levels')
 await tap('lv2');assert.equal(await ev(()=>test.v.kind),'levels')
 await tap('lv1');await ready('selected')
 await tap('helper');await fit();await btn('模拟视频获取')
 await p.waitForFunction(()=>test.run.frame.crew>0)
 assert.ok(await ev(()=>test.run.game.helperLeft>0))
 await tap('clear');await btn('模拟视频');await point(6,6)
 assert.equal(await ev(()=>test.run.game.propLeft('clear')),1)
 await tap('clear');await btn('模拟视频');await point(...await ev(()=>SortMotion.mid(test.v.o.layout.targets[0])))
 assert.equal(await ev(()=>test.run.game.propLeft('clear')),0)
 await tap('breath')
 assert.ok(await ev(()=>test.run.game.stallLeft>0))
 await point(...await ev(()=>[test.v.o.W-25,test.v.o.hud.y+20]))
 const frozen=await ev(()=>test.run.game.time)
 await p.waitForTimeout(120)
 assert.equal(await ev(()=>test.run.game.time),frozen)
 await btn('重开本局');await ready('selected')
 await ev(()=>{const g=test.run.game;while(g.time<3.5)g.update(.025)})
 await p.waitForFunction(()=>test.run.guide)
 const target=()=>ev(()=>{
  const {guide:g,frame:f}=test.run,b=f.boxes.find(b=>b.id===g.id)
  return [b&&[b.pos.x,b.pos.y],g.rect&&SortMotion.mid(g.rect)]
 })
 let [from,to]=await target()
 // Cross the sign in both directions before cancelling. Compare rendered
 // samples with their own pointer coordinate, independent of display rate.
 const crossSigns=async()=>{
  const [top,h]=await ev(()=>{const [,y,,h]=test.v.o.layout.heads[0];return [y,h]})
  const [cx]=to
  await touch('touchStart',await coords(from))
  await p.waitForTimeout(180)
  await ev(()=>{
   window.dragTrace=[]
   function sample(){
    const h=test.run.frame.hand
    if(!h)return
    if(window.dragTrace.at(-1)?.[0]!==h.y)window.dragTrace.push([h.y,h.b.pos.y])
    requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  })
  const path=await ev(({cx,top,h})=>{
   const r=document.querySelector('canvas').getBoundingClientRect(),{W,H}=test.v.o
   return Array.from({length:25},(_,i)=>[r.x+cx*r.width/W,r.y+(top+h/2-16+5*i)*r.height/H])
  },{cx,top,h})
  for(const pos of path.concat(path.slice(0,-1).reverse()))await touch('touchMove',pos)
  await p.waitForTimeout(45)
  await touch('touchCancel')
  const trace=await ev(()=>window.dragTrace)
  const middle=top+h/2
  let up=0,down=0
  for(let i=1;i<trace.length;i++){
   const [y,box]=trace[i],[old,prev]=trace[i-1]
   if(Math.abs(y-44-middle)>34||Math.abs(old-44-middle)>34)continue
   const dy=y-old,step=box-prev
   assert.ok(step/dy>.2&&step/dy<1.8,'Stuck or jumped at sign '+JSON.stringify(trace))
   if(dy>0)down++;else up++
  }
  assert.ok(down>=4&&up>=4,'Too few sign samples '+JSON.stringify(trace))
  console.log(width,height,'sign travel',down,up)
  await p.waitForTimeout(200)
 }
 await crossSigns()
 await drag(from,to,'touchCancel')
 assert.ok(await ev(()=>!test.run.s.hand&&test.run.lesson&&!test.run.game.belt.some(b=>b.dragging)))
 await p.waitForTimeout(200)
 await drag(...await target())
 await p.waitForFunction(()=>!test.run.lesson&&test.run.game.placed>0)
 await ev(()=>{const a=test.run.game;while(a.phase==='playing'&&a.time<31){for(const b of [...a.belt])a.place(b.id,b.zone);a.update(.03)}})
 await ready('win')
 await tap('stats');await tap('closeStats')
 const cash=await ev(()=>test.save.cash)
 await tap('double');await tap('double')
 assert.equal(await ev(()=>test.save.cash),cash+await ev(()=>test.v.data.cash))
 await tap('next');await ready('selected');assert.equal(await ev(()=>test.run.game.level.id),2)
 await p.reload();await ready('home');assert.equal(await ev(()=>Engine.highestUnlockedLevel(test.save)),2)
 await ev(()=>{test.save.cash=500;test.station('upgrade')});await btn('货架扩容');await btn('升级 ·')
 assert.equal(await ev(()=>test.save.facilities.shelf),1)
 await back()
 await start(1);assert.equal(await ev(()=>test.v.o.layout.cells[0].length),4)
 await ev(()=>{test.save.facilities.shelf=0})
 for(const [n,grade] of [[145,'B'],[205,'A'],[500,'S'],[0,'C']]){
  await start(1)
  await ev(score=>{const a=test.run.game;a.score=score;a.end();test.settle()},n)
  await ready(grade==='C'?'timeout':'win')
  assert.equal(await ev(()=>test.v.data.s.grade),grade)
 }
 await ev(()=>test.start('daily',0));await ready('tournament')
 await ev(()=>{test.run.game.end();test.settle()});await ready('ranking')
 assert.equal(await ev(()=>test.v.data.rank),null)
 await tap('daily');await ready('tournament')
 await ev(()=>{const g=test.run.game;g.score=Engine.buildDailyLeaderboard(Engine.todayKey(),0).rows[0].score+1;g.end();test.settle()});await ready('ranking')
 assert.equal(await ev(()=>test.v.data.rank),1)
 await tap('board');await fit();await back()
 await start(2)
 const overflow=()=>ev(()=>{const g=test.run.game;for(let i=0;i<900&&g.phase==='playing';i++)g.update(.05)})
 await overflow();await btn('模拟视频复活')
 assert.ok(await ev(()=>test.run.game.revived))
 await overflow();await ready('loss')
 for(const n of [2,3,4,14,24,33,42,51]){
  await records(n-1)
  await start(n)
  await ev(()=>{
   const a=test.run.game
   for(let i=0;i<400&&!test.tutorial();i++)a.update(.02)
  })
  await p.waitForFunction(()=>test.run.guide)
  const [a,b]=await target()
  if(n===14){
   assert.ok(!b)
   await point(...a)
   await p.waitForFunction(()=>test.run.guide?.rect)
   await drag(...await target())
  }else{
   assert.ok(a&&b,'Missing tutorial target '+n)
   await drag(a,b)
   if(n===4){
    await p.waitForFunction(()=>test.run.guide&&!test.run.guide.id)
    await point(...(await target())[1])
   }
  }
  await p.waitForFunction(()=>!test.run.lesson)
  if(n===24)await p.waitForFunction(()=>!test.run.game.scaleSlot)
  if(n===42)assert.equal(await ev(()=>test.run.game.returnsHandled),1)
  assert.ok(await ev(()=>test.run.game.placed>0),'Tutorial '+n)
 }
 console.log(width,height,'all tutorial touch sequences OK')
 await start(1)
 const resetBelt=()=>ev(()=>{
  const a=test.run.game
  while(!a.belt.length)a.update(.04)
  a.belt[0].progress=.38
  test.liveDraw()
  const b=test.run.frame.boxes[0]
  return [[b.pos.x,b.pos.y],SortMotion.mid(test.v.o.layout.targets[1-a.belt[0].zone])]
 })
 await drag(...await resetBelt())
 assert.equal(await ev(()=>test.run.game.wrong),1)
 await p.waitForTimeout(215)
 const pos=await coords((await resetBelt())[0])
 await touch('touchStart',pos)
 await ev(()=>window.dispatchEvent(new Event('blur')))
 await touch('touchCancel')
 assert.ok(await ev(()=>!test.run.s.hand&&!test.run.game.belt.some(b=>b.dragging)))
 await btn('继续分拣')
 await p.emulateMedia({reducedMotion:reduce?'no-preference':'reduce'})
 await p.waitForFunction(low=>test.v.low===low,!reduce)
 await p.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'})
 await p.waitForFunction(low=>test.v.low===low,reduce)
 await ev(()=>{test.save.records={};for(let i=1;i<10;i++)test.save.records[i]={grade:'B',stars:1,bestScore:120}})
 await start(10);await ev(()=>{const a=test.run.game;a.score=a.level.targetScore*.7;a.end();test.settle()})
 await ready('win');assert.ok(await ev(()=>test.v.data.gap>0&&!test.v.targets.some(t=>t.id==='next')))
 await records(98);await start(99)
 await ev(()=>{const a=test.run.game;a.score=a.level.targetScore*2;a.end();test.settle()});await ready('finale')
 await tap('board');await back();await tap('levels');await ready('levels')
 for(let i=1;i<=10;i++){
  await ev(i=>{test.u.chapter=i;return test.go('levels')},i)
  await ready('levels')
  assert.equal(await ev(()=>test.v.targets.filter(t=>/^lv/.test(t.id)).length),i===10?9:10)
 }
 console.log(width,height,'views, dialogs, touch, saves and results OK')
 for(let n=1;n<=99;n++){
  await start(n)
  await ev(n=>{
   const {game:g}=test.run
   if(g.level.id!==n||test.v.o.layout.cells.length!==g.zones.length)throw Error('level '+n)
   for(let i=0;i<140;i++){
    g.update(.04)
    if(i%45===0)test.liveDraw()
   }
   g.useProp('helper');test.liveDraw()
   if(!test.run.frame.boxes.every(b=>Number.isFinite(b.pos.x)))throw Error('belt '+n)
  },n)
 }
 console.log(width,height,'99 challenge openings OK')
 // Fast touch sequence on both lanes. Fill three separate columns, then
 // dispatch three nearly-full columns without waiting for any landing FX.
 await start(56)
 await ev(()=>{
  const {game:g}=test.run,box=g.zones[0].items[0]
  for(let z=0;z<3;z++)g.zones[z].items=Array.from({length:g.slotsPerZone-1},(_,i)=>({...box,id:200+10*z+i,zone:z}))
  g.belt=[3,4,5,0,1,2].map((zone,i)=>({...box,id:100+i,zone,belt:i%2,progress:.24+.193*(i>>1)}))
  test.liveDraw()
  window.burst={draw:SortPaint.draw,overlap:0,joined:0,grip:[],peak:0}
  SortPaint.draw=(g,v,f,...rest)=>{
   const stats=burst.draw(g,v,f,...rest)
   burst.overlap=Math.max(burst.overlap,test.run.landings.size)
   if(f.filling.some(Boolean))burst.joined++
   if(f.hand&&f.hand.y>v.o.layout.heads[0][1]+45)burst.grip.push(f.hand.y-f.hand.b.pos.y)
   burst.peak=Math.max(burst.peak,stats.leads)
   return stats
  }
 })
 for(let i=0;i<6;i++){
  const [from,to]=await ev(i=>{
   const b=test.run.frame.boxes.find(b=>b.id===100+i)
   return [[b.pos.x+12,b.pos.y],SortMotion.mid(test.v.o.layout.targets[(i+3)%6])]
  },i)
  await drag(from,to)
 }
 const rapid=await ev(()=>{
  SortPaint.draw=burst.draw
  const a=test.run.game
  return {placed:a.placed,packs:a.packs,overlap:burst.overlap,joined:burst.joined,grip:Math.min(...burst.grip),peak:burst.peak}
 })
 assert.equal(rapid.placed,6);assert.equal(rapid.packs,3)
 assert.ok(rapid.peak<=1&&Number.isFinite(rapid.grip)&&rapid.grip>=34,JSON.stringify(rapid))
 if(reduce)assert.equal(rapid.joined+rapid.overlap,0)
 else assert.ok(rapid.joined>0&&rapid.overlap>=2,JSON.stringify(rapid))
 console.log(width,height,'rapid drops',rapid)
 // Refill the just-dispatched column and grab a different carton before
 // the first cancelled drag returns. Neither may revive the old stamp.
 await start(56)
 await ev(()=>{
  const a=test.run.game,box=a.zones[0].items[0]
  a.belt=Array.from({length:4},(_,i)=>({...box,id:400+i,zone:0,belt:i%2,progress:.32+.28*(i>>1)}))
  a.useProp('breath');test.liveDraw()
 })
 const parcel=async id=>ev(id=>{
  const b=test.run.frame.boxes.find(b=>b.id===id)
  return [[b.pos.x,b.pos.y],SortMotion.mid(test.v.o.layout.targets[0])]
 },id)
 await drag(...await parcel(400));await drag(...await parcel(401))
 await p.waitForFunction(()=>test.run.frame.stock[0].length===1)
 assert.ok(await ev(()=>test.run.game.packs===1&&!test.run.packs.some(p=>!p.retired)))
 await drag(...await parcel(402),'touchCancel')
 const [next,drop]=await parcel(403)
 await touch('touchStart',await coords(next))
 assert.equal(await ev(()=>test.run.s.hand?.id),403)
 await touch('touchMove',await coords(drop));await touch('touchEnd')
 await p.waitForTimeout(230)
 assert.ok(await ev(()=>test.run.game.placed===3&&test.run.game.wrong===0&&!test.run.s.returns.size))
 // Stagger the seals by a known interval and sample across the first expiry.
 await start(56)
 await ev(()=>{
  const r=test.run,a=r.game,origin=r.s.now
  const draw=SortPaint.draw,play=Engine.sfx.playPack
  let sounds=0,report
  Engine.sfx.playPack=()=>sounds++
  SortPaint.draw=(...args)=>report=draw(...args)
  try{
   for(let z=0;z<3;z++){
    const zone=a.zones[z]
    while(zone.items.length<zone.slots-1)zone.items.push({...a.zones[0].items[0],zone:z})
   }
   for(let z=0;z<3;z++){
    r.s.now=origin+z*90
    const b={...a.zones[z].items[0],id:800+z,zone:z,progress:.4}
    a.belt.push(b);a.place(b.id,z);test.liveDraw()
    if(report.ticket?.sum!==a.packScore)throw Error('Dispatch receipt lost points')
   }
   if(sounds!==1||r.receipt.count!==3)throw Error('Duplicate dispatch cue')
   for(const ms of [302,487,604,621,675,711,790]){
    r.s.now=origin+ms;test.liveDraw()
    if(ms<=604?report.ticket?.sum!==a.packScore:report.ticket||report.leads)throw Error('Replayed lead at '+ms)
   }
  }finally{Engine.sfx.playPack=play;SortPaint.draw=draw}
 })
 // Replay the live dispatch painter at all three prescribed sample rates.
 await start(56)
 await ev(()=>{
  const run=test.run,a=run.game
  for(const z of a.zones.slice(0,3)){
   while(z.items.length<z.slots-1)z.items.push({...a.zones[0].items[0],zone:z.index})
  }
  test.liveDraw()
  for(let z=0;z<3;z++){
   const pkg={...a.zones[z].items[0],id:100+z,zone:z,progress:.4}
   a.belt.push(pkg);a.place(pkg.id,z)
  }
  test.liveDraw()
  if(run.packs.length!==3||run.frame.packNote==='危急 ×2')throw Error('Three dispatches')
  const batch=run.packs.slice()
  for(const hz of [20,30,60]){
   run.dt=1000/hz
   for(let ms=0;ms<640;ms+=run.dt){
    run.s.now=batch[0].at+ms;run.packs=batch.slice();test.liveDraw()
   }
  }
 })
 const days=await ev(()=>{
  const keys=new Map()
  for(let i=0;i<180;i++){
   const day=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10)
   keys.set(Engine.buildDailyLevel(day).theme.id,day)
  }
  if(keys.size!==Engine.DAILY_THEMES.length)throw Error('Daily fixture dates')
  return [...keys.values()]
 })
 for(const key of days){
  await ev(key=>{
   const today=Engine.todayKey
   try{Engine.todayKey=()=>key;test.start('daily',0)}
   finally{Engine.todayKey=today}
  },key)
  await ready('tournament')
  await ev(()=>{const a=test.run.game;for(let i=0;i<95;i++)a.update(.05);test.liveDraw()})
 }
 await ev(()=>test.go('home'));await ready('home')
 for(const label of ['悠闲','舒缓','轻快']){
  await ev(()=>test.tempo());await fit();await btn(label);await ready('relax')
  await ev(()=>{test.run.game.end();test.settle()});await ready('done')
 }
 console.log(width,height,days.length,'daily themes, 3 tempos, 20/30/60 Hz dispatch samples OK')
 await p.close()
}
async function main(){
 const server=process.argv[2]?null:spawn(process.execPath,['server.cjs','127.0.0.1','8198'],{cwd:__dirname,windowsHide:true,stdio:'inherit'})
 let b
 try{
  b=await chromium.launch({channel:'chrome',args:['--no-proxy-server']})
  if(server)await new Promise(r=>setTimeout(r,650))
  for(const [w,h,r] of [[360,640,false],[390,845,false],[430,932,false],[360,840,true]])await check(b,w,h,r)
  assert.deepEqual(errors,[])
 }finally{await b?.close();server?.kill()}
}
main().catch(e=>{console.error(e,errors.slice(0,2));process.exitCode=1})

