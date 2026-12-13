'use strict'
// Inspect pure project helpers against review fixtures. Do not load a save backend.
const {src,path,json,assert}=require('./base.cjs')
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url')
const scripts=src('../../../../assets/scripts'),prefix=pathToFileURL(scripts+path.sep).href
const hooks=registerHooks({
 resolve(n,ctx,next){return next(ctx.parentURL?.startsWith(prefix)&&/^\.{1,2}\/[a-zA-Z_/]+$/.test(n)?n+'.ts':n,ctx)},
 load(url,ctx,next){return next(url,url.startsWith(prefix)&&url.endsWith('.ts')?{...ctx,format:'module-typescript'}:ctx)}
})
const {getLevel,CHAPTER_CLEAR_PRAISE,TOTAL_LEVELS}=require(path.join(scripts,'core/levels.ts'))
const {Game}=require(path.join(scripts,'core/game.ts'))
const {dailyRankTier,buildDailyLeaderboard,buildDailyLevel}=require(path.join(scripts,'core/daily.ts'))
const {calcRunCash,CODEX_ENTRIES}=require(path.join(scripts,'core/meta.ts'))
const {isUnlocked,CHAPTER_STARS,calcDailyEndlessCash,totalStars}=require(path.join(scripts,'platform/storage.ts'))
hooks.deregister()
const titles=['bronze','silver','gold','platinum','legend']
const tierNames=[0,15000,45000,100000,200000].map(v=>dailyRankTier(v).name)
function bonus(names){
 const list=names.map(key=>CODEX_ENTRIES.find(e=>e.id===key))
 return {names:list.map(r=>r.name),praise:list.reduce((v,r)=>v+r.rewardPraise,0)}
}
function base(score,n,elapsed,fail){
 const placed=n*4+5,placeScore=placed*17
 return {score,placeScore,packScore:score-placeScore,packs:n,maxChain:Math.min(11,n),maxCombo:Math.round(placed*.72),
  placed,vipPlaced:n>=10?1:0,wrong:2,rejected:1,overflow:fail?3:0,duration:elapsed,propsUsed:{breath:1,clear:1,helper:0}}
}
function campaign(id,label,level,score,n,extra={}){
 const lv=getLevel(level),game=new Game(lv,204)
 const fail=!!extra.burst,elapsed=lv.duration-(fail?12:0)
 const f=base(score,n,elapsed,fail)
 Object.assign(game,f,{time:elapsed})
 game.settle(fail)
 const s=game.settlement,records={}
 for(let i=1;i<level;i++)records[i]={stars:extra.gate&&i!==1?1:2}
 assert(isUnlocked({records},level))
 if(s.cleared)records[level]={stars:s.stars}
 const next=getLevel(level+1),last=level===TOTAL_LEVELS&&s.cleared
 const gap=next&&s.cleared&&!isUnlocked({records},level+1)?CHAPTER_STARS[next.chapter-1]-totalStars({records}):0
 const prior=extra.repeat?2:0,cash=calcRunCash(lv.chapter,s.grade,prior)
 const first=s.cleared&&(!next||lv.chapter!==next.chapter)&&!prior?CHAPTER_CLEAR_PRAISE:0
 return {id,label,mode:'challenge',level,goal:lv.targetScore,rate:Math.round(lv.clearRate*100),gap,last,
  title:s.cleared?'顺利通关':fail?'爆仓了':'时间到了',theme:lv.sortTheme||'region',
  pose:s.cleared?'win':'loss',newBest:s.cleared&&!prior,remain:lv.duration-elapsed,
  s,first,cash,total:3260+cash,offer:cash>0&&!extra.noOffer,...bonus(extra.codex||[])}
}
function daily(id,label,score,oldToday,oldBest,attempts,duration){
 const dateKey='2026-12-16',day=buildDailyLevel(dateKey),today=Math.max(score,oldToday)
 const tier=dailyRankTier(score).name,newToday=score>oldToday,newBest=score>oldBest
 const b=buildDailyLeaderboard(dateKey,today,duration,120),cash=calcDailyEndlessCash(score,attempts-1,newToday)
 const {playerRank:rank,beatPercent:beat,gapToNext:gap,nextRankName:ahead,seedTag}=b
 assert.equal(day.theme.id,'scan_mystery')
 return {id,label,mode:'daily',theme:day.level.sortTheme,title:'每日爆单',pose:newToday?'win':'rest',
  rank,beat,gap,ahead,seedTag,dateKey,today,best:Math.max(score,oldBest),attempts,newToday,newBest,tier,
  emblem:titles[tierNames.indexOf(tier)],s:base(score,Math.floor(duration*.17),duration,true),cash,total:4820+cash,offer:cash>0,
  ...bonus(id==='daily'?['s_cod','s_blind']:[])}
}
function build(){
 const all=[
  campaign('win','三星通关',30,80942,25,{codex:['s_cod','s_heavy']}),
  campaign('again','两星重玩',21,52080,19,{repeat:true,noOffer:true}),
  campaign('gate','下一章缺一星',10,26480,17,{gate:true}),
  campaign('burst','爆仓失利',21,29320,16,{burst:true}),
  campaign('timeout','时间到未达线',21,29180,17),
  campaign('finale','第 99 关通关',99,216840,48),
  daily('daily','每日 · 双纪录',68125,16400,43000,2,129.3),
  daily('top','每日 · 登顶',357820,179560,295000,3,296.5),
  daily('bronze','每日 · 榜外',1900,0,3200,1,24.1),
  daily('silver','每日 · 保持最佳',24650,31200,32100,4,67.1),
  daily('platinum','每日 · 今日新高',121080,70000,170000,5,182.6),
  {id:'relax',label:'解压 · 收工',mode:'relax',title:'整理完成',theme:'promo',pose:'rest',tier:'舒缓',
   s:{...base(5320,18,119.4),wrong:0,rejected:0,propsUsed:{breath:0,clear:0,helper:0},vipPlaced:0},sessions:12,totalPacks:172}
 ]
 const byId=Object.fromEntries(all.map(v=>[v.id,v]))
 assert.equal(byId.gate.gap,1);assert(byId.finale.last)
 assert.equal(byId.top.rank,1)
 assert.equal(byId.timeout.s.shortfall,280)
 assert.equal(byId.burst.s.failed,true)
 assert.deepEqual(new Set(all.filter(d=>d.mode==='daily').map(d=>d.emblem)),new Set(titles))
 return byId
}
if(require.main===module){const data=build();json('source/data.json',data);console.table(Object.values(data).map(d=>[d.id,d.title,d.s.grade,d.cash,d.gap,d.pose,d.rank]))}
module.exports={build}
