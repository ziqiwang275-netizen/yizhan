'use strict'
// Extract the approved station economy and daily samples without the application.
const {registerHooks}=require('node:module'),{pathToFileURL}=require('node:url'),path=require('node:path')
const {src,out}=require('./build.cjs')
const scripts=src('../../../../assets/scripts'),prefix=pathToFileURL(scripts+path.sep).href
const hooks=registerHooks({
 resolve(n,c,next){return next(c.parentURL?.startsWith(prefix)&&/^\.{1,2}\/[a-zA-Z_/]+$/.test(n)?n+'.ts':n,c)},
 load(u,c,next){return next(u,u.startsWith(prefix)&&u.endsWith('.ts')?{...c,format:'module-typescript'}:c)}
})
const m=require(path.join(scripts,'core/meta.ts')),d=require(path.join(scripts,'core/daily.ts'))
hooks.deregister()
const facilities=m.FACILITIES.map(({id,name,maxLevel,effectText},i)=>{
 const levels=Array.from({length:maxLevel+1},(_,lv)=>{
  const b=m.computeStationBuffs({...m.emptyFacilities(),[id]:lv})
  const value=['+'+b.extraSlots,'+'+Math.round((b.spawnSlowRate-1)*100)+'%',Math.round(b.autoRevealChance*100)+'%',b.shrinkLargeCharges+'次',b.clerkInterval?b.clerkInterval+'秒':'无',b.overflowLimit+'次'][i]
  return {value,cost:m.upgradeCost(id,lv),effect:effectText(lv)}
 })
 return {id,name,maxLevel,levels}
})
const dateKey='2026-12-12',level=d.buildDailyLevel(dateKey)
const tierNames=['bronze','silver','gold','platinum','legend']
const tiers=[0,15000,45000,100000,200000].map((score,i)=>({id:tierNames[i],name:d.dailyRankTier(score).name,score}))
const boards=[0,500,120000,388000].map((score,i)=>{
 const duration=[0,26,237,562][i],combo=[0,3,34,91][i]
 const b=d.buildDailyLeaderboard(dateKey,score,duration,combo)
 return {...b,score,duration,combo,tier:tiers.find(t=>t.name===d.dailyRankTier(score).name)}
})
console.log(level.theme,boards.map(b=>[b.playerRank,b.rows.length]),boards[2].rows)
out('source/data.json',JSON.stringify({facilities,tasks:m.DAILY_TASKS,rewards:m.CHECK_IN_REWARDS,total:m.totalMaxUpgradeCost(),theme:level.theme.title,sortTheme:level.theme.sortTheme,boards,tiers},null,2)+'\n')

