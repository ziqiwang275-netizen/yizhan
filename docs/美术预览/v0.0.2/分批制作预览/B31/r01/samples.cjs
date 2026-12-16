// 用项目原有纯函数建立内存样本，后端为 null，不读写实际存档。
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const hooks=require('node:module').registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&!spec.endsWith('.ts')&&ctx.parentURL?.includes('/assets/scripts/'))return next(spec+'.ts',ctx)
 return next(spec,ctx)
}})
const api=require(path.resolve('assets/scripts/platform/storage.ts'))
const {getRelaxTier,MAX_STARS}=require(path.resolve('assets/scripts/core/levels.ts'))
const {CODEX_ENTRIES,FACILITIES}=require(path.resolve('assets/scripts/core/meta.ts'))
hooks.deregister()
api.setStorageBackend(null)
const source=fs.readFileSync('assets/scripts/view/AppFlow.ts','utf8')
const chapters=Array.from(source.match(/const CHAPTER_NAMES\s*=\s*\[([^\]]+)/)[1].matchAll(/'([^']+)'/g),m=>m[1])
assert.equal(chapters.length,10)
const now=new Date(2026,11,16,12)
const modes=['闯关挑战','今日爆单','解压分拣'],bottom=['驿站升级','包裹图鉴','每日任务','每日签到']
const common={stage:55,cash:1280,praise:86,book:16,signed:true}
const examples=[]
function add(key,title,desc,options={}){
 const d=api.loadSave(),{stage=0,cash=0,praise=0,book=0,signed=false,task=false,mode=0,tier='easy',press=-1,reduced=false}=options
 api.ensureDailyTasks(d,now)
 for(let i=1;i<=stage;i++)d.records[i]={grade:options.perfect?'S':'A',stars:options.perfect?3:2,bestScore:200000}
 if(options.retry)d.records[1]={grade:'C',stars:0,bestScore:0}
 d.cash=cash;d.praise=praise;d.codexUnlocked=CODEX_ENTRIES.slice(0,book).map(x=>x.id)
 if(signed)d.checkIn.lastDate=api.todayKey(now)
 if(task)d.dailyTasks.progress.runs3=3
 if(options.claimed)d.dailyTasks.claimed.push('runs3')
 if(options.maxed)for(let f of FACILITIES)d.facilities[f.id]=f.maxLevel
 const dots=[api.hasAffordableFacilityUpgrade(d).affordable,false,api.hasClaimableDailyTask(d,now),api.canCheckInToday(d,now)]
 const n=api.highestUnlockedLevel(d),ch=Math.ceil(n/10)
 const label=mode===1?'进入今日爆单':mode===2?'开始解压分拣':(n>1||d.records[1]?'继续第 ':'开始第 ')+n+' 关'
 const tierName=getRelaxTier(tier).label
 const caption=mode===1?'每日无尽':mode===2?tierName:chapters[ch-1]
 const routes=['关卡选择 · 第 '+ch+' 章','今日榜','解压开局 · '+tierName]
 routes.push(mode===0?'挑战开局 · 第 '+n+' 关':routes[mode],...bottom)
 examples.push({key,title,desc,n,ch,mode,tier,caption,label,routes,dots,press,reduced,book:d.codexUnlocked.length,vals:[String(cash),String(praise),api.totalStars(d)+'/'+MAX_STARS]})
}
add('fresh','新档开业','首次进入第 1 关，余额与收集数为零。签到入口提醒今日可领。')
add('retry','首关再试','第 1 关已有记录，但尚未解锁下一关，主键改为继续。',{retry:true,signed:true})
add('second','第 2 关续玩','点闯关挑战进入选关，点主键直接继续第 2 关。',{stage:1,cash:200,praise:20,book:1,signed:true})
add('mid','第 56 关续玩','第 6 章爆仓危机。保留关号、可升级提醒与累计收藏。',common)
add('end','第 99 关续玩','第 10 章驿站之巅。主线已解锁最后一关。',{...common,stage:98,book:28,cash:26850,praise:920})
add('long','满星与长数字','七位钞票、六位好评、297 星与 30 种包裹。满星仍指向第 99 关。',{stage:99,cash:9999999,praise:999999,book:30,perfect:true,task:true})
add('daily','今日榜返回','今日爆单卡和主键都打开今日榜，不在首页直接开局。',{...common,mode:1})
for(let [tier,label] of [['easy','悠闲'],['mild','舒缓'],['brisk','轻快']])add(tier,'解压返回 · '+label,'沿用上次的'+label+'档。解压卡与主键均直接开局。',{...common,mode:2,tier})
add('back','选关返回','重新进入闯关挑战并返回，主键恢复第 56 关。',{...common,tier:'brisk'})
add('quiet','无提醒','今天已签到，任务奖励已领，余额不够升级。',{...common,cash:200,task:true,claimed:true})
add('upgrade','仅可升级','有可负担的设施升级，工具箱右上角亮起红点。',common)
add('task','仅任务可领','已完成 3 局分拣，任务有奖励待领取。',{...common,cash:200,task:true})
add('all','三项提醒','可升级、任务可领、今天未签到。图鉴只显示收集进度。',{...common,signed:false,task:true})
add('maxed','设施满级','全部设施满级。即使余额充足，升级入口也不亮红点。',{...common,maxed:true,cash:9999999,book:30})
add('down','主键按下','键帽下沉，文字、播放符号与键帽一起移动，热区保持原位。',{...common,press:3})
add('reduced','低动效按下','静止轮廓加深表示按下，主键和角色保持原位。',{...common,press:3,reduced:true})
add('release','松手复位','松开后恢复厚边。实际在原键内松开时才执行对应去向。',common)
add('modeDown','模式卡按下','按住今日爆单，松开前仍保留原模式和继续关号。',{...common,press:1})
add('navDown','经营入口按下','按住每日任务时，图标轻压，提醒仍固定在入口右上。',{...common,task:true,press:6})
const byKey=Object.fromEntries(examples.map(a=>[a.key,a]))
assert.equal(byKey.fresh.label,'开始第 1 关');assert.equal(byKey.retry.label,'继续第 1 关')
assert.equal(byKey.long.label,'继续第 99 关');assert.equal(byKey.long.book,30)
assert.deepEqual(byKey.long.vals,['9999999','999999','297/297'])
assert.deepEqual(byKey.all.dots,[true,false,true,true])
assert.ok(!byKey.maxed.dots.some(Boolean)&&!byKey.quiet.dots.some(Boolean))
assert.ok(examples.every(a=>!a.dots[1]&&a.routes.length===8))
assert.ok(examples.filter(a=>a.mode).every(a=>a.routes[a.mode]===a.routes[3]))
module.exports={examples,byKey,modes,bottom}
