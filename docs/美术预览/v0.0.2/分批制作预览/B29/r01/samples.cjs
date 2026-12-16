// 使用仓库纯逻辑产生受控样本。不会写入运行时资源或存档。
'use strict'
const {registerHooks}=require('node:module')
const path=require('node:path')
const coreDir=path.resolve('assets/scripts/core')
const hooks=registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('./')&&!spec.endsWith('.ts')&&ctx.parentURL?.includes('/assets/scripts/core/'))return next(spec+'.ts',ctx)
 return next(spec,ctx)
}})
const {Game}=require(path.join(coreDir,'game.ts'))
const {chainMultiplier,getLevel,relaxLevel}=require(path.join(coreDir,'levels.ts'))
const {dailyWaveNumber,buildDailyLevel}=require(path.join(coreDir,'daily.ts'))
const {NO_BUFFS}=require(path.join(coreDir,'meta.ts'))
hooks.deregister()

const assert=require('node:assert/strict')
const scenes=[]
function challenge(id,limit=3){return new Game(getLevel(id),19,'challenge',{...NO_BUFFS,overflowLimit:limit})}
function snap(g,key,title,desc,extra={}){
 const level=g.level,mode=g.mode,failed=g.phase==='settled'&&!!g.settlement?.failed
 const critical=mode!=='relax'&&!g.noFail&&g.alert&&!failed
 const elapsed=Math.floor(g.time)
 const urgent=g.belt.filter(p=>p.kind==='urgent').map(p=>({left:p.urgentLeft,total:p.urgentTotal,zone:p.zone,drag:p.dragging,late:p.urgentLeft/p.urgentTotal<.35,seconds:Math.ceil(p.urgentLeft)}))
 const clock=mode==='daily'?String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0'):mode==='relax'?'':Math.ceil(g.timeLeft)+'s'
 scenes.push({key,title,desc,level:level.id,theme:level.sortTheme,mode,n:level.zones,rows:level.slotsPerZone,double:g.beltCount===2,target:level.targetScore,score:g.score,combo:g.combo,chain:g.chain,mult:chainMultiplier(g.chain),over:g.overflow,limit:g.overflowLimit,alert:g.alert,noFail:g.noFail,critical,failed,revived:!!g.revived,clock,last:mode==='challenge'&&Math.ceil(g.timeLeft)<=10,wave:g.dailyWave,stop:Math.ceil(g.stallLeft),flow:Math.ceil(g.flowLeftTime),urgent,...extra})
}
let g=challenge(2)
g.score=10;g.combo=1
snap(g,'normal','平稳分拣','主成绩靠右对齐，目标固定在下方。火苗和连包各有位置。')
g=challenge(1);g.overflow=2;g.time=11;g.update(.01)
snap(g,'lesson','教学关 · 临界','已漏 2 件，继续分拣。保护教学关，不预告爆仓。')
g.overflow=4;g.time=17;g.update(.01)
assert.equal(g.phase,'playing')
snap(g,'safe','教学关 · 超限','实际漏件累计到 4，仍显示教学保护，保留关卡计时。')
g=challenge(2,4);g.time=34.93;g.score=6230;g.combo=9;g.overflow=2
snap(g,'eleven','还剩 11 秒','剩余 10.07 秒向上取整。四格容量中已用两格，仍是常态。')
g.update(.08)
snap(g,'ten','进入末 10 秒','深红底白字只强调关卡倒计时，漏件风险不跟着变红。')
g.overflow=3;g.update(.99)
snap(g,'risk','再漏 1 件','四格已用三格。用文字说清下一件的后果，警报不承诺得分。')
g=challenge(56,5);g.score=12345678;g.combo=135;g.chain=4;g.time=116.05;g.overflow=4
assert.ok(g.useProp('breath').ok)
snap(g,'peak','六列双带 · 高压','八位成绩、135 连击、4 连包与五格容错并列。停带、加倍和关卡分别计时。')
g=challenge(99);g.score=12345678;g.combo=135;g.chain=4;g.time=36;g.overflow=3;g.update(.01)
assert.ok(g.canRevive)
snap(g,'loss','已经爆仓','溢出达到上限，结束临界预告。保留本局分数，救场前不清空。')
assert.ok(g.revive());assert.equal(g.belt.length,0);assert.equal(g.stallLeft,6)
snap(g,'revive','救场成功','成功后才清空传送带、溢出归零。保留货架与分数，紧急停带 6 秒。')
g=challenge(33);g.spawn();g.spawn()
g.score=30;g.combo=3;const u=g.belt[1];assert.equal(u.kind,'urgent');assert.equal(u.zone,1)
snap(g,'spawn','急件入带','食品件初始窗口 4.552 秒。箱顶显示 5 秒，闪电与面单分开。')
for(let ratio of [.36,.35,.349]){
 u.urgentLeft=u.urgentTotal*ratio;g.time=4.552-u.urgentLeft
 snap(g,ratio===.36?'above':ratio===.35?'edge':'under','急件 · '+(ratio*100).toFixed(ratio===.349?1:0)+'%',ratio===.36?'每件按自己的初始时长计算，仍处于普通段。':ratio===.35?'恰好 35%，保留金色。秒数与下一帧相同。':'低于 35% 才变红，出现三道末段刻线。仍向上显示 2 秒。')
}
g.setDragging(u.id,true);let left=u.urgentLeft;g.update(.68);assert.ok(u.urgentLeft<left)
snap(g,'drag','拖起仍倒数','手中件脱离传送带，秒牌跟随箱顶，剩余不足 1 秒显示 1 秒。')
left=u.urgentLeft;let beforeTime=g.time
// 暂停时上层跳过 update，复用相同快照。
snap(g,'pause','整局暂停','暂停面板接管操作，关卡、包裹与效果计时全部冻结。',{paused:true})
assert.equal(g.time,beforeTime)
g.overflow=0;g.update(left)
assert.deepEqual([g.score,g.combo,g.overflow,g.belt.includes(u)],[0,0,1,false])
snap(g,'timeout','急件超时','只剩 30 分时实际扣 30 分。手中件和秒牌一起撤走，连击清零，溢出加一。',{loss:30})
let full=challenge(33);full.spawn();full.spawn();full.score=820;full.combo=5;full.belt[1].urgentLeft=.06;full.update(.06)
assert.equal(full.score,770)
snap(full,'penalty','急件超时 · 足额','从 820 分降到 770 分，显示本次实际损失 50 分。',{loss:50})
g=challenge(33);g.spawn();g.spawn();const item=g.belt[1]
item.urgentLeft=1.26;g.time=18.2;g.score=3860;g.combo=7
assert.ok(g.useProp('breath').ok)
snap(g,'stall','喘息生效','停带 10 秒，顺手加倍 6 秒。急件秒牌加入暂停符号。')
g.update(4.02);assert.equal(item.urgentLeft,1.26)
snap(g,'both','经过 4.02 秒','关卡和加倍继续走，急件仍是 1.26 秒。停带和整局暂停含义不同。')
g.update(2);assert.equal(item.urgentLeft,1.26);assert.equal(g.flowLeftTime,0)
snap(g,'single','加倍先结束','加倍标记退出，停带还剩 4 秒。停带图标和数值保留原位。')
g.update(4.4);assert.ok(item.urgentLeft<1&&item.urgentLeft>0)
snap(g,'moving','恢复传送','停带结束后才扣除多出的 0.42 秒，急件恢复到 1 秒读数。')
g=new Game(buildDailyLevel('2026-12-16').level,19,'daily')
g.time=89.95;g.score=43860;g.combo=23;g.overflow=1
snap(g,'daily','每日 · 第 3 波','每日模式看波次与累计用时。89.95 秒向下显示 01:29，没有末十秒警报。')
g.time=90.05;g.overflow=2
snap(g,'wave','每日 · 换波临界','进入第 4 波，用时 01:30。溢出会判负，仍保留最后一次警告。')
g=new Game(relaxLevel('easy'),19,'relax');g.score=2050;g.overflow=4;g.combo=13;g.update(.1);assert.equal(g.phase,'playing')
snap(g,'relax','解压 · 悠闲','保留分数和连击，隐藏失败警告、容错槽与限时读数。')
module.exports=scenes
