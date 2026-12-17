'use strict'
// 在仓库根目录导出。存档 API 使用隔离内存后端，输出仅在本批目录。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module')

Module.registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&!spec.endsWith('.ts')&&ctx.parentURL?.includes('/assets/scripts/'))return next(spec+'.ts',ctx)
 return next(spec,ctx)
}})
const read=k=>require(path.resolve('assets/scripts/'+k+'.ts'))
const st=read('platform/storage'),lv=read('core/levels'),meta=read('core/meta'),cat=read('core/categories')
const {Game}=read('core/game'),{buildDailyLevel,buildDailyLeaderboard,dailyRankTier}=read('core/daily')
const put=(k,b)=>fs.writeFileSync(path.join(__dirname,k),b)
require('../../B36/r01/data.js');require('../../B35/r01/data.js')
const {RunAdQuota}=read('platform/ad'),{categoryZoneFor}=cat
const day=B36.days.find(x=>x.key==='2026-12-16'),now=new Date(2026,11,16,12)
const blank=st.loadSave()
st.setStorageBackend({getItem:()=>null,setItem:()=>{}})
const windows={},files={},results={},root='../../../../../../art-review/'
const take=(source,str)=>str.split(' ').forEach(k=>{files[k]=source[k];assert(files[k])})
take(B36.files,'cream jade coral mint apricot biscuit rivet leaves cash heart clock full empty S A B C gold silver bronze legend platinum cup upgrade check tape next crown star')
take(B35.files,'tail shirt ear_l ear_r head cap eye muzzle parcel dispatch paw_l paw_r')
for(const k of ['pause','video','wait','done','failed'])files[k]=root+'B07/v0.0.1/dialogs/signs/mobile/'+k+'.png'
for(const k of ['sweep','reset','stop'])files[k]=root+'B07/v0.0.1/dialogs/rescue/mobile/'+k+'.png'
for(const k of ['alert','retry','double'])files[k]=root+'B01/v0.0.1/foundation/icons/png/'+k+'.png'
for(const k of ['breath','clear','helper'])files[k]=root+'B03/v0.0.1/props/'+k+'.png'
const price=lv.BREATH_PRICE,tiers=lv.RELAX_TIERS.map(t=>t.label),quota=new RunAdQuota()
assert.deepEqual([price,quota.remainingTotal(),quota.remainingFor('prop'),lv.HELPER_COUNT,lv.REVIVE_BREATH_DURATION],[50,3,2,5,6])
// 只注入局末读数。评级、差额、星章、图鉴、排名和奖励由工程纯逻辑计算。
function settle(key,id,score,opts={}){
 const mode=id==='daily'?'daily':id==='relax'?'relax':'challenge',l=mode==='daily'?buildDailyLevel(day.key).level:mode==='relax'?lv.relaxLevel('easy'):lv.getLevel(id)
 const a=structuredClone(blank),g=new Game(l,19,mode),packs=opts.packs??(score?Math.floor(score/1300):0)
 Object.assign(g,{score,time:opts.time??l.duration,overflow:opts.fail?g.overflowLimit:opts.over||0,packs,placed:opts.placed??packs*l.slotsPerZone,maxChain:Math.min(2,packs),maxCombo:Math.min(18,packs*3),packScore:opts.packScore??Math.floor(score*.8),vipPlaced:opts.vip||0})
 g.placeScore=score-g.packScore;g.settle(!!opts.fail)
 const s=g.settlement,r=results[key]={...s,id,mode},kinds=opts.discover?['normal']:[]
 a.cash=opts.cash||0
 if(mode==='relax'){st.recordRelax(a,s.packs,s.placed,'easy');return}
 let rw
 if(mode==='challenge'){
  for(let i=1;i<id;i++)st.recordResult(a,i,opts.gate?(i===1?'A':'B'):'S',opts.gate?(i===1?2:1):3,lv.getLevel(i).targetScore)
  st.grantChapterPraise(a,lv.CHAPTER_CLEAR_PRAISE)
  if(opts.repeat){st.recordResult(a,id,'S',3,score+20);a.levelClears[id]=2}
  r.record=s.cleared&&st.recordResult(a,id,s.grade,s.stars,s.score)
  rw=st.grantRunMetaRewards(a,l.chapter,id,s,kinds,now)
  const next=lv.getLevel(id+1)
  Object.assign(r,{target:l.targetScore,rate:Math.round(l.clearRate*100),remain:Math.ceil(l.duration-s.duration),
   chapter:st.grantChapterPraise(a,lv.CHAPTER_CLEAR_PRAISE)*lv.CHAPTER_CLEAR_PRAISE,
   gap:s.cleared&&next&&!st.isUnlocked(a,id+1)?st.CHAPTER_STARS[next.chapter-1]-st.totalStars(a):0})
 }else{
  if(opts.best)st.recordDailyEndless(a,{...s,score:opts.best},[],now)
  if(opts.history)a.dailyEndless.allTime.bestScore=opts.history
  rw=st.recordDailyEndless(a,s,kinds,now)
  const q=buildDailyLeaderboard(day.key,rw.todayBest,s.duration,s.maxCombo),tier=dailyRankTier(s.score)
  Object.assign(r,{today:rw.todayBest,history:rw.allTimeBest,record:rw.isNewAllTimeBest?'刷新历史最佳':rw.isNewDailyBest?'刷新今日最佳':'',attempts:rw.attemptsToday,
   medal:({'👑':'legend','💎':'platinum','🥇':'gold','🥈':'silver','🥉':'bronze'})[tier.icon],tier:tier.name,rank:q.playerRank,beat:q.beatPercent,diff:q.gapToNext,above:q.nextRankName})
 }
 const up=st.hasAffordableFacilityUpgrade(a)
 Object.assign(r,{cash:rw.cashEarned,total:a.cash,praise:rw.praiseFromCodex,book:rw.unlockedCodex.map(v=>v.name).join('、'),upgrade:up.cheapestName,cost:up.cheapestCost})
}
settle('win',1,2447,{packs:6,packScore:1900,vip:1,discover:true})
settle('repeat',1,2447,{packs:6,packScore:1900,vip:1,repeat:true,cash:600})
settle('gate',10,lv.getLevel(10).targetScore*.7,{gate:true,discover:true,cash:800})
settle('overflow',56,65560,{fail:true,time:118,cash:900})
settle('burst',99,12345678,{fail:true,time:36,packs:43})
settle('time',56,50120)
settle('limit',56,130000,{over:2})
settle('end',99,230000,{cash:2000,discover:true})
settle('daily','daily',123456,{time:.2,packs:0,packScore:0,discover:true,cash:10000349,fail:true})
settle('today','daily',84000,{time:171.2,history:110320,fail:true})
settle('behind','daily',71700,{time:165.8,best:84000,history:110320,fail:true})
settle('top','daily',550000,{time:412.6,fail:true})
settle('rest','relax',0,{time:.2})
settle('finish','relax',17160,{time:164.2,packs:12,placed:37})
assert.equal(results.gate.gap,1);assert.equal(results.limit.grade,'A');assert.equal(results.win.cash,300)
assert.equal(results.daily.total,10000769);assert.equal(results.daily.rank,4)
// B32 的展示架仅在本次内存绘制时替换模式标签，解压不显示道具。
const file=require.resolve('../../B32/r01/render.cjs'),temp=new Module(file,module)
temp.filename=file;temp.paths=Module._nodeModulePaths(path.dirname(file))
temp._compile(fs.readFileSync(file,'utf8')
 .replace("'第 '+a.level+' 关   ·   片区派送'","a.mode==='relax'?'悠闲   ·   解压分拣':a.mode==='daily'?'盲盒潮玩夜市':'第 '+a.level+' 关   ·   片区派送'")
 .replace("if(changed)props(a);else oldTray(cfg.ty)","if(a.mode==='relax'){cap(W/2-116,cfg.ty+7,232,44);soft('打包 12 次   ·   已上架 37 件',W/2,cfg.ty+28,16,pine)}else if(changed)props(a);else oldTray(cfg.ty)"),file)
const stage=temp.exports
const {GlobalFonts}=require('@napi-rs/canvas')
function bg(id,mode,score,clock,failed=false){
 const l=mode==='daily'?buildDailyLevel(day.key).level:mode==='relax'?lv.relaxLevel('easy'):lv.getLevel(id)
 const g=new Game(l,19,mode),n=l.zones,rows=l.slotsPerZone,theme=l.sortTheme,double=g.beltCount===2
 const cols=g.zones.map((z,i)=>{
  const used=id===1?0:id===99&&i<2?5:i%2
  return {name:categoryZoneFor(theme,i).name+(theme==='region'?'区':''),items:Array.from({length:used},(_,j)=>({kind:'normal',variant:j%2,size:1})),used,free:rows-used}
 })
 const lanes=Array.from({length:double?2:1},(_,i)=>[{zone:i,kind:id===99?'large':'normal',variant:0}])
 return {key:'plate',level:l.id,theme,mode,n,rows,double,cols,scale:g.hasOverweight,bin:g.hasReturn,lanes,
  target:l.targetScore,score,combo:id===99&&failed?135:0,chain:0,failed,limit:g.overflowLimit,over:failed?g.overflowLimit:0,
  noFail:g.noFail,clock,wave:read('core/daily').dailyWaveNumber(171),urgent:[],last:clock==='7s',hover:-1}
}
async function build(){
 GlobalFonts.registerFromPath(path.resolve(__dirname,'../../B27/r01/yizhan-round-b27.ttf'),'Microsoft YaHei')
 await stage.prepare()
 const scene=k=>structuredClone(stage.scenes.find(v=>v.key===k))
 const plates={pause:bg(1,'challenge',0,'30s'),helper:bg(99,'challenge',0,'149s'),burst:bg(99,'challenge',12345678,'114s',true),
  daily:bg(0,'daily',84000,'02:51'),dailyFail:bg(0,'daily',84000,'02:51',true),rest:bg(0,'relax',17160,''),
  overflow:bg(56,'challenge',65560,'7s',true),buy:scene('ad'),free:scene('dense'),stock:scene('stock'),empty:scene('empty'),clear:scene('clearCancel'),pick:scene('clear')}
 for(const win of stage.windows){
  const {id,W,H}=win,{nav,wx,dy,bottom,inset}=B36.windows[id],L=stage.layouts[H]
  const z=require('../../B32/r01/samples.cjs').computeLayout(plates.pick.n,plates.pick.rows,2).zones[0],pad=9
  assert.deepEqual(plates.pick.cols.map((c,i)=>c.used?i:-1).filter(i=>i>=0),[0])
  windows[id]={W,H,nav,wx,dy,bottom,inset,ty:L.ty,first:[pad+(z.x-20)*(W-pad*2)/1040,L.top+(H===640?57:69),z.w*(W-pad*2)/1040,L.end-8-L.top-(H===640?57:69)]}
  for(const [k,a] of Object.entries(plates)){
   const c=stage.scene(a,win,true,2).c
   files[id+k]='art/'+id+k+'.webp';put(files[id+k],c.toBuffer('image/webp',88))
  }
 }
 put('data.js','globalThis.B37='+JSON.stringify({windows,files,results,price,tiers,day:day.key,tag:day.tag,title:day.title})+'\n')
 console.log(Object.keys(results).length,'results')
}
build()
