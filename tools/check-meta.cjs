'use strict'
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const ref=path.resolve('docs/美术预览/v0.0.2/分批制作预览/B36/r01')
require(ref+'/data.js');require(ref+'/model.js')
// 用法：node tools/check-meta.cjs <Web Mobile 调试构建目录>
// Playwright 全部拦截到本地构建。每档使用独立页面和临时存档，不访问试玩服务。
const folder=path.resolve(process.argv[2]||'build/web-mobile')
assert(fs.existsSync(path.join(folder,'index.html')),'缺少 Web Mobile 调试构建')
let wx,hy,report
async function open(b,width=+wx,height=+hy){
 const p=await b.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,timezoneId:'Asia/Shanghai'})
 const errors=p.errors=[]
 p.on('pageerror',e=>{if(errors.length<3)console.log(e.stack.slice(0,420));errors.push(e.message)})
 await p.route('**/*',r=>{
    const url=new URL(r.request().url())
    const file=path.resolve(folder,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname))
    if(!file.startsWith(folder+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''})
    return r.fulfill({path:file})
 })
 await p.clock.setFixedTime(new Date('2026-12-17T04:00:00Z'))
 await p.goto('http://127.0.0.1:8126/')
 await p.waitForFunction(()=>window.cc?.director?.getScene()&&cc.find('Canvas/Boot/AppRoot/home'))
 await p.evaluate(()=>{
   cc.profiler?.hideStats()
   const flow=window.flow=cc.find('Canvas/Boot/AppRoot').getComponent('AppFlow')
   const bind=flow.bindMenuTap.bind(flow)
   flow.bindMenuTap=(root,buttons)=>{window.hits=buttons;return bind(root,buttons)}
   window.labels=()=>flow.screenNode.getComponentsInChildren(cc.Label).map(l=>l.string)
   flow.showHome()
 })
 return p
}
async function setup(p,u,k,opts={}){
 const s=Route.create(u,k),profile=B36.profiles[s.profile]
 const day=B36.days[opts.day??0],b=day.boards[u==='rank'?k:'none']
 await p.clock.setFixedTime(new Date(day.key+'T04:00:00Z'))
 await p.evaluate(({s,u,profile,key,b,fac,opts})=>{
   const v=flow.save
   v.records=profile.records;v.cash=s.cash;v.praise=s.praise;v.codexUnlocked=s.collected
   fac.forEach((id,i)=>v.facilities[id]=s.levels[i])
   const tasks=['runs3','combo15','zeroOverflow']
   v.dailyTasks={date:key,progress:Object.fromEntries(tasks.map((id,i)=>[id,s.progress[i]])),claimed:tasks.filter((id,i)=>s.claimed[i])}
   v.checkIn={totalDays:s.total,lastDate:s.signed?key:''}
   v.dailyEndless.today={date:key,bestScore:b.score,bestDuration:171,bestCombo:85,bestPacks:6,attempts:b.attempts}
   v.dailyEndless.allTime.bestScore=b.history
   flow.metaToast=null;flow.codexPage=opts.page??s.page;flow.codexSelectedId=opts.id??s.selected
   flow.codexFilter=opts.filter||'all';flow.chapter=opts.chapter??s.ch+1
   flow[({home:'showHome',levels:'showLevels',up:'showUpgrades',task:'showTasks',sign:'showCheckIn',rank:'showDailyBoard',book:'showCodex'})[u]]()
 },{s,u,profile,key:day.key,b,fac:B36.facilities.map(f=>f.id),opts})
 await ready(p)
}
async function ready(p){
 await p.waitForFunction(()=>!flow.pending)
 await p.evaluate(async()=>{
  await new Promise(r=>cc.director.once(cc.Director.EVENT_AFTER_DRAW,r))
  if(flow.screen!=='game') {cc.Tween.stopAllByTarget(flow.screenNode);flow.screenNode.setPosition(0,0)}
 })
}
async function inspect(p,key){
 const info=await p.evaluate(()=>{
   const f=flow.frame
   return {screen:flow.screen,w:f.width,h:Math.round(f.height/f.k),buttons:hits.map(b=>[b.rect.x,b.rect.y,b.rect.w,b.rect.h].map(v=>v/f.k).concat(!!b.disabled)),text:labels()}
 })
 assert(!p.errors.length)
 report.push({key,...info})
 return info
}
async function tap(p,i){
 const [x,y]=await p.evaluate(i=>{
   const b=hits[i].rect
   return [(b.x+b.w/2)/flow.frame.k,(b.y+b.h/2)/flow.frame.k]
 },i)
 await p.touchscreen.tap(x,y)
 await ready(p)
}
async function validate(p){
 const check=async(name)=>{
   const info=await inspect(p,name),list=info.buttons
   assert(info.w===+wx&&info.h===+hy)
   for(let i=0;i<list.length;i++){
     const [x,y,w,h]=list[i]
     assert(x>=0&&y>=0&&x+w<=info.w+.01&&y+h<=info.h+.01&&Math.min(w,h)>=43.999,'bounds '+name+' '+list[i])
     for(const [u,v,a,b] of list.slice(i+1)){
       const gap=Math.max(x-u-a,u-x-w,y-v-b,v-y-h)
       assert(gap>=7.999,'gap '+gap+' '+name)
     }
   }
   return info
 }
 const save=()=>p.evaluate(()=>flow.save)
 const scene=()=>p.evaluate(()=>flow.screen)
 const match=async(key,value)=>assert((await p.evaluate(()=>labels())).includes(value),key+' lacks '+value)
 const targets=await p.evaluate(async()=>{
   const {LEVELS,gradeTargets}=await System.import('chunks:///_virtual/levels.ts')
   return LEVELS.map(l=>gradeTargets(l))
 })
 for(const profile of ['new','early','gate','across','mid','final','complete']){
   const pr=B36.profiles[profile]
   for(let ch=1;ch<=10;ch++){
     await setup(p,'levels',profile,{chapter:ch})
     const s=await check(profile+ch)
     assert.equal(s.buttons[1][4],ch===1)
     assert.equal(s.buttons[2][4],ch===10)
     assert.equal(s.buttons.length,ch===10?12:13)
     // UI v0.0.3：每张票按实际开关状态检查图标、星级和目标，不再要求隐藏的旧分数。
     const tickets=await p.evaluate(()=>Array.from(flow.screenNode.getChildByName('copy').children)
       .filter(n=>/^go\d+$/.test(n.name)).map(n=>{
         const icons=['paper','cards','marks'].flatMap(layer=>flow.screenNode.getChildByName(layer)
           .getChildByName(n.name).getComponentsInChildren(cc.Sprite).map(s=>s.node.name))
         return {icons,labels:n.getComponentsInChildren(cc.Label).map(l=>l.string)}
       }))
     const replay=profile==='gate'?Object.keys(pr.records).sort((a,b)=>pr.records[a].stars-pr.records[b].stars||a-b)[0]:null
     const current=Number(replay||pr.current)
     B36.chapters[ch-1].levels.forEach((l,i)=>{
       const open=pr.unlocked[l.id-1],rec=pr.records[l.id],{B}=targets[l.id-1]
       const {icons,labels}=tickets[i],tag=profile+' '+l.id
       assert.equal(s.buttons[i+3][4],!open,tag)
       assert.equal(icons.includes('lock'),!open,tag+' lock')
       assert.equal(icons.includes('play'),l.id===current,tag+' current')
       assert.equal(icons.filter(x=>x==='full').length,open&&rec?rec.stars:0,tag+' stars')
       assert.equal(labels[0],l.id===99?'第 99 关 · 终极总 Boss':'第 '+l.id+' 关',tag)
       assert.deepEqual(labels.slice(1),open&&!rec?.stars?['过关分 '+B]:[],tag+' target')
     })
   }
 }
 console.log('chapters',report.length)
 await setup(p,'levels','gate')
 await match('gate','11 / 12 · 差 1');await tap(p,3);assert.equal(await scene(),'levels')
 await tap(p,1);assert.equal(await p.evaluate(()=>flow.chapter),1)
 await tap(p,2);assert.equal(await p.evaluate(()=>flow.chapter),2)
 await tap(p,0);assert.equal(await scene(),'home')
 await tap(p,0);assert.equal(await p.evaluate(()=>flow.chapter),1)
 await setup(p,'levels','final')
 await tap(p,11);assert.equal(await p.evaluate(()=>flow.gameView.game.level.id),99)
 await p.evaluate(()=>flow.gameView.callbacks.onExitToLevels());await ready(p)
 assert.equal(await p.evaluate(()=>flow.chapter),10)
 for(const key of ['zero','short','max','rich','mix']){
    await setup(p,'up',key);const a=await check('up'+key)
    const old=await save()
    assert(a.text.includes(String(old.cash)),key+' balance')
    const intermediate=B36.facilities.filter(d=>old.facilities[d.id]>0&&old.facilities[d.id]<d.maxLevel)
    assert.equal(a.text.filter(line=>line.startsWith('当前 ')).length,intermediate.length)
    for(const [i,def] of B36.facilities.entries()){
      const cost=def.states[old.facilities[def.id]].cost
      assert.equal(a.buttons[i+1][4],cost===null||cost>old.cash)
    }
    if(key==='short'||key==='max'){await tap(p,1);assert.deepEqual(await save(),old)}
 }
 await tap(p,1);assert.equal((await save()).cash,480);assert.equal((await save()).facilities.shelf,2)
 await tap(p,1);assert.equal((await save()).cash,480)

 await setup(p,'up','rich')
 let cash=99999
 for(const [i,d] of B36.facilities.entries()){
   for(let j=0;j<d.maxLevel;j++){
      await tap(p,1+i);cash-=d.states[j].cost
      const r=await save()
      assert.equal(r.cash,cash);assert.equal(r.facilities[d.id],j+1)
   }
 }
 console.log('upgrades',cash)
 for(const key of ['none','all','ready','mix']){
   await setup(p,'task',key);const tasks=await check('task'+key)
   assert(!tasks.text.includes('进行中'))
   assert.equal(tasks.text.filter(t=>t==='领取').length,tasks.buttons.slice(2).filter(b=>!b[4]).length)
 }
 await tap(p,2);await tap(p,2);await tap(p,3);await tap(p,4)
 assert.equal((await save()).cash,1480)

 await tap(p,1);assert.equal(await scene(),'checkin')
 await tap(p,1);await tap(p,1);assert.equal((await save()).praise,436)
 assert.equal((await save()).checkIn.totalDays,7)

 await tap(p,0);assert.equal(await scene(),'home')
 await setup(p,'task','ready')
 for(let i=2;i<5;i++){await tap(p,i);await tap(p,i)}
 assert.equal((await save()).cash,1880)
 for(const key of ['first','third','last','claimed','next']){
   await setup(p,'sign',key);await check('sign'+key)
   const orig=await save()
   await tap(p,1);await tap(p,1)
   const end=await save()
   const rw=B36.rewards[orig.checkIn.totalDays%7]
   assert.equal(end[rw.currency],orig[rw.currency]+(key==='claimed'?0:rw.amount))
   assert.equal(end.checkIn.totalDays,orig.checkIn.totalDays+(key==='claimed'?0:1))
 }
 console.log('credit ok')
 for(const state of ['empty','full']) {
   for(const filter of ['all','normal','special','weird']){
     const entries=B36.book.filter(e=>filter==='all'||e.category===filter)
     for(let page=0;page<Math.ceil(entries.length/12);page++){
       const items=entries.slice(page*12,page*12+12)
       await setup(p,'book',state,{page,filter})
       const a=await check(state+filter+page)
       assert.equal(a.buttons.length,items.length+7)
       assert.equal(a.buttons.at(-2)[4],page===0)
       assert.equal(a.buttons.at(-1)[4],page===Math.ceil(entries.length/12)-1)
       const keys=await p.evaluate(()=>flow.screenNode.getComponentsInChildren(cc.Sprite).map(s=>s.node.name))
       for(const e of items)assert(keys.includes((state==='full'?'card_':'lock_')+e.id))

     }
   }
 }
 await setup(p,'book','old')
 await tap(p,7);await match('hidden','尚未收集  ·  '+B36.book[2].name)

 await tap(p,18);await tap(p,18);assert.equal(await p.evaluate(()=>flow.codexPage),2)
 await tap(p,4);assert.equal(await p.evaluate(()=>flow.codexPage),0)
 await tap(p,5);await tap(p,0);await tap(p,5)
 assert.equal(await p.evaluate(()=>flow.codexSelectedId),B36.book[20].id)
 assert.equal((await save()).codexUnlocked.length,2)
 console.log('book ok')
 for(const key of ['none','zero','out','top','mid']){
   await setup(p,'rank',key);const rank=await check('rank'+key)
   assert(rank.text.includes(B36.days[0].key+' · 模拟榜 · 无设施加成')&&rank.text.includes('得分'))
   assert(!rank.text.includes('存活')&&!rank.text.includes('连击'))
   const b=B36.days[0].boards[key]
   await match(key,b.rank?'第 '+b.rank+' 名':b.attempts?'未上榜':'未挑战')

 }
 await setup(p,'home','mid')
 const dots=()=>p.evaluate(()=>['task','calendar'].map(k=>!!flow.screenNode.getChildByName(k).getChildByName('notice')))
 assert.deepEqual(await dots(),[true,true])
 await tap(p,6)
 await tap(p,2)
 await tap(p,0)
 assert.deepEqual(await dots(),[false,true])
 await tap(p,7)
 await tap(p,1)
 await tap(p,0)
 assert.deepEqual(await dots(),[false,false])
 const values=await save()
 assert.equal(values.cash,1480)
 assert.equal(values.praise,436)
 await setup(p,'book','last')
 const empty=await p.evaluate(()=>{const r=hits[5].rect,k=flow.frame.k;return [(r.x+r.w/2)/k,(r.y+r.h/2+2*(r.h+8*k))/k]})
 await p.touchscreen.tap(...empty)
 assert.equal(await p.evaluate(()=>flow.codexSelectedId),'w_mystery')
 assert.equal(await p.evaluate(()=>flow.codexPage),2)
 const days=[]
 for(let day=0;day<5;day++){
   const item=B36.days[day]
   await setup(p,'rank','none',{day})
   await check('day'+day)
   await match('title',item.title);await match('tag',item.tag)
   await match('date',item.key+' · 模拟榜 · 无设施加成')
   await p.evaluate(()=>{
     if(!window.origBegin){
       window.origBegin=flow.beginGame.bind(flow)
       flow.beginGame=(g,l)=>{window.seed=g.rng.state;origBegin(g,l)}
     }
   })
   await tap(p,1)
   const result=await p.evaluate(()=>{
      const g=flow.gameView.game
      return {title:g.level.label,tag:'',seed:window.seed,belts:g.beltCount,cols:g.zones.length,slots:g.slotsPerZone,scale:g.hasOverweight,bin:g.hasReturn,scan:g.hasObscured,theme:g.sortTheme.id}
   })
   assert.deepEqual(result,{...item.entry,tag:''})
   days.push(item.key)
 }
 const buttons=report.flatMap(r=>r.buttons)
 assert.deepEqual(p.errors,[])
 return {width:+wx,height:+hy,states:report.length,buttons:buttons.length,days,min:Math.min(...buttons.map(b=>Math.min(b[2],b[3]))),chapters:70,errors:p.errors}
}
async function run(){
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--no-proxy-server','--autoplay-policy=no-user-gesture-required']})
 try{
   for(const size of [[360,640],[390,845],[430,932],[360,840]]){
     wx=size[0];hy=size[1];report=[]
     const page=await open(b)
     console.log(JSON.stringify(await validate(page)))
     await page.close()
   }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
