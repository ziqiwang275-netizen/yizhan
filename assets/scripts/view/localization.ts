/** 在呈现边界翻译，玩法、存档、排名和教学判断仍使用原始值。 */
export type Language = 'zh' | 'en';
export const languageKey='yizhan.ui.language';
let language: Language='zh';
export function english(){return language==='en';}
export function setLanguage(value:unknown){language=value==='en'?'en':'zh';}

const concise:Record<string,string>={
  '已对准，松手放下包裹':'对准后松手','这列放满就会打包':'满列自动打包',
  '点击问号包裹扫码':'点问号扫码','扫码需要 0.6 秒，传送带会继续移动':'扫码 0.6 秒，传送带不停',
  '称重 0.8 秒，目标列解锁后自动上架':'称重 0.8 秒，解锁后自动上架',
  '看箱顶倒计时，超时计入溢出':'超时计入溢出','松手收件，退货不发货':'退货不发货',
  '上架后暂时锁住这一列':'上架后锁列','等待泡泡纸包好再放下一件':'加固后再放下一件',
  '按面单上的字选择货架':'按面单分区','上下两条传送带都会漏件':'留心上下两条带',
  '返回关卡列表':'返回选关','返回每日爆单榜':'今日榜','继续分拣':'继续',
  '前往每日签到':'每日签到','今日已签到，明天再来':'今日已签','返回首页':'首页',
  '7 日循环  ·  断签不重置':'断签不重置','传送带暂停 5 秒':'停带 5 秒',
  '同时获得 6 秒得分 ×2':'6 秒得分 ×2','选择一列有包裹的货架':'选择非空货架',
  '选列前取消不扣次数':'取消选列不扣次数','模拟视频播放中…':'模拟视频…',
  '放弃，进入结算':'结束本局','换档会重新开始整理':'换档将重开',
  '已达 S 线，溢出需 ≤ 1 次':'S 级需溢出 ≤ 1 次','刷新本关最佳成绩！':'本关新纪录',
  '再战今日 · 同一题':'再战今日','再战今日爆单':'再战今日','重开今日 · 同一题':'重开今日',
  '重开后仍是今日同一题':'今日同一题',
  '手动处理对应包裹，结算时解锁，好评 +20':'手动处理该类包裹，结算好评 +20',
};

// # 为数值，@ 为需要继续翻译的名称，~ 为换行。完整短语先于通用组合。
const exact=new Map<string,string>();
const patterns:Array<[RegExp,string]>=[];
for(const row of catalog().split('\n')){
  const [from,to]=row.replace(/~/g,'\n').split('|');
  if(!/[#@]/.test(from)){exact.set(from,to);continue;}
  const pattern=from.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&').replace(/#/g,'(\\d+(?:\\.\\d+)?)').replace(/@/g,'(.+?)');
  patterns.push([new RegExp('^'+pattern+'$'),to]);
}
const cache=new Map<string,string>();
export function uiText(value:string):string {
  if(!english())return concise[value]??value;
  if(!/[一-鿿]/.test(value))return value;
  const known=cache.get(value);
  if(known!==undefined)return known;
  const source=value.trim().replace(/ +/g,' ');
  const result=translate(source);
  if(cache.size>=768)cache.clear();
  cache.set(value,result);
  return result;
}
function translate(source:string):string{
  const literal=exact.get(source);
  if(literal!==undefined)return literal;
  if(source.startsWith('图鉴解锁 '))return 'Unlocked: '+source.slice(5).split('、').map(uiText).join(', ');
  if(source.startsWith('图鉴「')) {
    const reward=/^图鉴「(.+)」好评 \+(\d+)$/.exec(source);
    if(reward)return reward[1].split('、').map(uiText).join(', ')+' · +'+reward[2]+' likes';
  }
  if(source.startsWith('还差 1 颗星章'))return source.replace(/^还差 1 颗星章解锁第 (\d+) 章$/,'1 more star for Ch. $1');
  for(const [regex,to] of patterns){
    const m=regex.exec(source);
    if(!m)continue;
    let i=0;
    return to.replace(/[#@]/g,()=>uiText(m[++i]));
  }
  return source;
}

function catalog(){return `剩余奖励 # 钞票|# cash left to earn
已全部领取|All claimed
立即签到|Check in
全部|All
普通|Basic
特殊|Rare
奇葩|Odd
第 # 关 · 剩 # 秒|Level # · #s left
音乐 · 开|Music · On
音乐 · 关|Music · Off
音效 · 开|Sound FX · On
音效 · 关|Sound FX · Off
停带加分|Freeze & boost
道具剩余 1 次 · 好评 #|1 use left · # likes
道具剩余 # 次 · 好评 #|# uses left · # likes
道具剩余 1 次|1 use left
道具剩余 # 次|# uses left
看完视频自动使用|Starts after the video
选择非空货架，看视频打包|Pick a shelf, then watch to ship
取消选列不扣次数|Cancel before picking at no cost
称重|Weigh
退货|Returns
选列打包|Ship a shelf
自动上架 # 件|Auto-sort #
第 # 关 · 时间到|Lv. # · Time up
第 # 关 · 爆仓了|Lv. # · Overflow
还差 # 分过关|# pts short
本局 #|Score #
模拟视频 · 再领 #|Demo · Get #
看视频 · 再领 #|Watch · Get #
本章首通|Chapter clear
选择关卡|Levels
今日爆单|Daily
解压分拣|Relax
驿站升级|Upgrades
包裹图鉴|Album
每日任务|Tasks
每日签到|Check-in
今日榜|Rankings
不计时|Untimed
每日无尽|Endless
进入今日爆单|Play daily
开始解压分拣|Relax
继续第 # 关|Continue #
开始第 # 关|Play #
第 # 关|Lv. #
先过第 # 关|Clear Lv. # first
闯关和今日爆单 · 0 点刷新|Levels & Daily · Resets at midnight
闯关或今日爆单手动分拣该类，好评 +#|Sort this type in Levels or Daily · +# likes
停带 # 秒 · 6 秒得分 ×2|Freeze #s · 2× score for 6s
闯关升级 #|Level boosts #
第 # 章|Ch. #
第 # 章 · @|Ch. # · @
三波高峰|3 waves
终章 · 双列开场|Final · Twin start
冲分 · 6 连击送 VIP|6 combo = VIP
# 连击！|# combo!
开业第一天|Day one
小区熟了|Neighbors
双十一|Big sale
年货节|New Year
同城急送|Express
爆仓危机|Overload
星夜大促|Night sale
全城闪送|City rush
跨年狂潮|Countdown
驿站之巅|Summit
正在整理驿站…|Loading...
资源加载失败，请点击重试|Load failed. Tap to retry
上章|Prev
下章|Next
上页|Prev
下页|Next
# / # · 差 #|# / # · Need #
# 星章|# stars
第 99 关 · 终极总 Boss|Lv. 99 · Final
教学 · #s|Intro · #s
冲分 · #s|Rush · #s
普通 · #s|#s
目标 #|Goal #
过关分 #|Pass #
A 线 #|A #
A 级 · 溢出超限|A · 2+ misses
已达 S 线|S reached
距 A 级还差 # 分|# pts to A
距 S 级还差 # 分|# pts to S
S 级需溢出 ≤ 1 次|S needs at most 1 miss
满星 · 重玩终章|All stars · Replay 99
补星 · 第 # 关|Get stars · Lv. #
再试一次 · 补星|Retry for stars
补星|Stars
补星 · 差 #|Need # more
全 # 星|All # stars
本章 # / #|Ch. # / #
最佳 #|Best #
全 # 星达成！|All # stars earned!
已通关 · 还差 # 星满星|Clear! # stars left
模拟榜第 # 名 · 超越 #%|Local No. # · Beat #%
模拟榜首 · @|Local No. 1 · @
@ · 模拟榜 · 无设施加成|@ · NPCs · No boosts
刷新今日最佳还差 # 分|# pts to beat today’s best
挑战历史最佳 #|New best at #
已达最高段位|Top tier
距「@」还差 # 分|@ leads by #
距@还差 # 分|@ in # pts
本关最佳|Best
跨日 · 成绩计入开局日|Score counts for start date
挑战新一日|Play new daily
白银快手 #|Silver #
黄金站长 #|Gold #
铂金闪电手 #|Platinum #
传说爆单王 #|Legend #
当前|Here
本章|Tier
先过|Beat
未解锁|Locked
# 关|Lv. #
开始|Play
首页|Home
返回首页|Home
设施升级 · 每次提升 1 级|Choose an upgrade
货架强化|Shelves
传送带改造|Belt
扫码枪升级|Scanner
打包台|Packing
雇佣店员|Staff
容错篮|Safety net
下级 @|Next  @
标准打包分|Base pack score
打包分 +#%|Pack pts +#%
标准流速|Base speed
高峰额外速度 -#%|Rush boost -#%
14关起手动扫码|L14+ tap to scan
14关起自动扫码 #%|L14+ auto #%
大件占 # 格|Large: # slots
大件打包分 +#%|Large pack +#%
暂无店员|No staff
每 #s 普通件+连击|Box + combo / #s
溢出 # 次，S 级 ≤1|# misses (S ≤1)
已升至满级|At capacity
已满级|Max
升级|Buy
差 #|Need #
升级成功！已升至 Lv.#（消耗 # 钞票）|Lv.# · -# cash
该设施已升至满级|Max level
钞票不足，多玩几局或领每日任务吧！|Need more cash
领取成功！钞票 +#|+# cash
签到成功！获得 @|Claimed @
前往每日签到|Check in
每日 0 点刷新|Resets at midnight
全部完成可领 # 钞票|# cash in total
完成3局，每局手动≥#件|3 runs, #+ by hand each
需手动分拣|Sort by hand
手动 / 自动|Manual / Auto
本局未计成绩|Run not counted
手动分拣至少 1 件才计成绩|Sort at least 1 parcel by hand to qualify
手动分拣|Manual
自动分拣|Auto
完成打包|Packed
手动满3件可获补贴|Sort 3 by hand for cash
本局未获得奖励|No rewards this run
单局达成 15 连击|15-hit combo
单局零溢出通关|Win with no misses
已领取|Claimed
领取|Claim
进行中|Active
累计已签 # 天|Days claimed: #
7 日循环 · 断签不重置|7 days · No streak needed
第 # 天|Day #
+# 好评|+# likes
本轮已领|Claimed
今日可领|Today
满 7 天领取|Day 7
已签|Done
待解锁|Locked
今日已签到，明天再来|Back tomorrow
立即签到 +@|Claim +@
# 钞票|# cash
# 好评|# likes
包裹图鉴 # / #|Album # / #
已领 # / # 好评|Likes # / #
全部 #|All #
普通 #|Basic #
特殊 #|Rare #
奇葩 #|Odd #
尚未收集 · @|Locked · @
手动处理对应包裹，结算时解锁，好评 +#|Sort this type by hand for +# likes
普通件 · 占 1 格|1 slot
大件 · 占 2 格|2 slots
急件 · 倒计时|Timed
易碎 · 勿压锁列|Wrap it
易碎 · 轻拿轻放|Wrap it
遮挡 · 需扫码|Scan it
急件 · 放置 ×1.5|Rush ×1.5
退货 · 投异常箱|Return bin
超重 · 需称重|Weigh it
急件 · 优先处理|Urgent
易碎 · 勿压|Fragile
奇葩 · 超重件|Heavy
奇葩 · 面单糊了|Scan it
奇葩 · 急件|Urgent
奇葩 · 易碎|Fragile
奇葩 · 轻件|Light
奇葩 · 退货件|Return
再战今日爆单|Replay
立即冲榜|Play daily
星夜双十一潮|Midnight sale
盲盒潮玩夜市|Mystery market
超级云仓年货潮|Holiday rush
电商售后退货潮|Return rush
双带鲜活狂飙夜|Twin belts
名次|#
驿站店长|Player
存活|Time
连击|Combo
得分|Score
今日最佳|Today
今日排名|Rank
历史最高|Best
历史最佳|Best
未上榜|Unranked
未挑战|New
第 # 名|No. #
超重件拖到磅秤，急件优先|Weigh heavy boxes. Rush orders first.
点问号扫码，按商品归类|Tap ? to scan. Match by type.
大件占两格，易碎件点货架加固|Large takes two. Tap to wrap fragile.
上下双传送带|Watch both belts
退货件投异常箱|Drop returns in the bin
传说爆单王|Legend
铂金闪电手|Platinum
黄金站长|Gold
白银快手|Silver
青铜分拣员|Bronze
我（本店长）|You
星夜阿柴|Shiba
闪电分拣王|Flash
泡泡纸大师|Bubbles
双十一战神|Legend
老王不爆仓|Wang
巷口猫掌柜|Mittens
顺手狂热者|Frenzy
极速打包侠|Swift
小区神算子|Sage
午夜拆箱猫|Luna
金箱猎人|Goldie
无影扫码枪|Scanner
铁臂称重王|Iron
夜市急送哥|Express
@ · 未进前 10 名|@ · Outside top 10
@ · 今日第 # 名|@ · No. # today
东区|East
西区|West
南区|South
北区|North
东|East
西|West
南|South
北|North
片区派送|Districts
品类分拣|Goods
鲜活归类|Fresh
潮玩归类|Market
超级云仓|Depot
美妆|Beauty
食品|Food
数码|Tech
服饰|Wear
礼盒|Gifts
日百|Home
生鲜|Fresh
饮品|Drinks
医药|Meds
鲜花|Flora
烘焙|Bake
热食|Hot
潮玩|Toys
穿搭|Style
萌宠|Pets
影音|Music
美食|Food
文创|Arts
大促|Sale
鲜活|Fresh
夜市|Night
云仓|Depot
悠闲|Easy
舒缓|Calm
轻快|Brisk
教学|Guide
按住|Hold
点击|Tap
拖动|Drag
松手|Drop
已对准，松手放下包裹|Release here
按住包裹，拖到@|Drag to @
松手上架，满列自动打包|Full shelves ship automatically
拖到@，补满最后一格|Last slot in @
拖到@，继续放满这一列|Fill the @ shelf
这列放满就会打包|Full shelves ship automatically
把大件拖到@|Drag the big box to @
占两格，只剩一格也能放|Uses 2 slots. Fits the last slot too.
点击@货架加固|Tap @ to wrap
等待泡泡纸包好再放下一件|Wait for the wrap to finish
先把易碎件拖到@|Move the fragile box to @
上架后暂时锁住这一列|This shelf will lock briefly
面单已显形，拖到@|Now drag to @
按面单上的字选择货架|Match the label
点击问号包裹扫码|Tap ? to scan
扫码需要 0.6 秒，传送带会继续移动|0.6s scan. Belts keep moving.
把超重件拖到左下磅秤|Drag to the scale
称重 0.8 秒，目标列解锁后自动上架|Weigh 0.8s, then auto-sort when free
先把急件拖到@|Rush to @
看箱顶倒计时，超时计入溢出|Timeout counts as a miss
把退货件拖到右下异常箱|Drag to the return bin
松手收件，退货不发货|Returns do not ship
上下两条传送带都会漏件|Watch both belts
请点击亮框里的「遮挡件」扫码显形|Tap the highlighted box to scan
请点击亮框里的「@」货架缠泡泡纸|Tap @ to wrap
请按住亮框里的包裹，拖到@|Drag to @
左下「磅秤」|the scale
右下「异常箱」|the bin
请拖到磅秤|Use the scale
请拖到异常箱|Use the bin
请拖到亮框货架|Use the lit shelf
异常箱|Returns
磅秤|Scale
等待@解锁|@ locked
称重中 #s|Weighing #s
松手称重|Weigh here
超重件 · #s|Heavy · #s
松手收件|Drop here
已收 # 件|Taken #
退货 · # 件|Returned #
危急 ×2|Risk ×2
团购~发货|Bulk~ship
# 连包|# ship
VIP 发货|VIP
已发货|Shipped
投异常箱|Return
先称重|Weigh
分类不符|Retry
加固中|Wrap
先加固|Wrap
货架已满|Full
松手入架|Drop
已打包|Shipped
差 # 格|# left
打包！|Ship!
点此清仓|Ship
点此加固|Wrap
松手打包|Ship
占 # 格|# slots
救场|Save
满列自动打包|Fill to ship
按大类归档|Match type
按商品归类|Match item
等待救场|Rescue?
已爆仓|Full
再漏 1 件就爆仓|Last chance
教学保护|Safe
急件超时|Too late
@档|@
团购发货|Bulk order
货车抛锚|Breakdown
@催件|@ rush
种子|Seed
已上架|Sorted
易碎件上架后点列加固|Tap shelf to wrap fragile boxes
点问号扫码，再按商品归类|Tap ? to scan, then sort
超重件先称重|Weigh first
退货投异常箱|Use Returns
留心上下两条传送带|Watch both belts
急件优先|Urgent first
爆单高峰|Rush hour
@催件 #s|@ rush #s
抛锚 #s|Stop #s
停带 #s|Stop #s
停带#s|Stop #s
救场成功|Saved
急件冻结|Frozen
溢出|Miss
不会失败|No fail
已漏 # 件|Miss #
不会爆仓|Safe
再漏 1 件|1 miss
剩 1 格|1 left
就爆仓|to fail
第 # 波|Wave #
分拣得分|Score
停带|Stop
加速|Fast
加倍|×2
用时|Time
剩余|Left
喘息|Freeze
清仓|Ship
帮手|Helper
还剩 # 件|# left
本局已用尽|Used up
点货架外取消|Tap out to exit
指定列打包|One shelf
自动处理 # 件|Auto ×#
免费停带 # 秒|Free · #s
停带 # 秒|Stop #s
慢慢来，轻松整理|Take your time
留心大件包裹|Watch for big boxes
遇到易碎件，点列加固|Tap to wrap fragile boxes
已上架 # 件 · 打包 # 次|Sorted # · Shipped #
上架 # 件 · 打包 # 次|Sorted # · Shipped #
店员|Staff
种子 @|@
免|Free
兑换|Trade
解压分拣 · @|Relax · @
挑战 · 第 # 关|Level #
已暂停|Paused
换档会重新开始整理|Changing speed restarts play
重开后仍是今日同一题|Same daily challenge
本局还剩 # 秒|#s left
@ · 已用时 @|@ · @
当前 # 分 · @|# pts · @
继续分拣|Resume
切换到@|Switch to @
重开今日 · 同一题|Retry daily
重开本关|Restart
结束整理|Finish
返回每日爆单榜|Leaderboard
返回关卡列表|Levels
喘息救场|Freeze
帮手无人机|Helper
清仓打包|Ship a shelf
本局还可用 # 次 · 好评 #|# left · # likes
本局还可用 # 次|# left
传送带暂停 # 秒|Stop belts for #s
接下来 # 件自动上架|Auto-sort # parcels
选择一列有包裹的货架|Pick a nonempty shelf
同时获得 6 秒得分 ×2|Double score for 6s
计得分和连击|Earn points and combos
看完视频后打包，计分计链|Watch to ship. Earn points and chains.
停带时关卡计时继续|The timer keeps running
立即使用 · 消耗 1 次道具视频|Costs one video use
选列前取消不扣次数|Cancel before picking at no cost
还差 1 好评|Need 1 like
还差 # 好评|Need # likes
用 # 好评兑换|Spend # likes
选货架|Pick shelf
看视频获取|Watch ad
@ · 余 #/# · 模拟|@ · #/# · Demo
@ · 余 #/#|@ · #/#
道具视频次数已用完|No videos left
取消|Cancel
模拟视频播放中…|Demo video...
第 # 关 · # 分|Level # · # pts
今日爆单 · # 分|Daily · # pts
爆仓了，继续吗？|Full! Continue?
清空带上包裹|Clear belts
溢出归零|Reset misses
货架、分数和连击保留 · 每局 1 次|Keep stock, score & combo · Once
看视频复活 · 模拟|Revive · Demo ad
看视频复活|Watch to revive
放弃，进入结算|End round
保留分数和连击，继续冲榜|Keep score and combo
距 B 线差 # 分 · 还剩 # 秒|Need # pts · #s left
已过 B 线，还要坚持 # 秒|Pass score met · #s left
视频次数已用完|No videos left
已取消，未扣次数|Canceled · No use spent
播放失败，未扣次数|Failed · No use spent
闯关挑战|Challenge
刷新历史最佳|New record
刷新今日最佳|Daily best
整理完成|All sorted
全部通关|All clear
第 # 关通过|Level # clear
爆仓了|Overflow
时间到|Time up
# 件|#
# 次|#
# 秒|#s
@ · 已上架|@ · Sorted
这次打包 # 次，辛苦了！|Shipped: #
今日榜首 · @|No. 1 · @
保持第一|Still first
今日第 # 名 · 超越 #% 店长|No. # · Beat #%
本局未得分，暂未上榜|No score yet
还差 # 颗星章解锁第 # 章|Need # stars for Ch. #
99 关全部通过！|All 99 levels clear!
溢出满格 · 还剩 # 秒|Too many misses · #s left
未达 B 线 · 还差 # 分|# pts short
已达 S 线，溢出需 ≤ 1 次|S needs at most 1 miss
刷新本关最佳成绩！|Personal best!
本关已通过|Level clear
今日最高 # 分|Daily best #
@ · 第 # 次|@ · Run #
B 线 #|Pass #
S 线 #|S #
打包|Shipped
最高链|Chain
上架|Sorted
最高连击|Combo
本局|Round
万能件|VIP
今日挑战|Runs
打包分|Ship pts
放置分|Sort pts
放错 / 弹回|Miss / Back
节奏|Speed
通关率|Win rate
喘息/清仓/帮手|Ice/Ship/AI
到账 +#|+# cash
共 # 钞票|Total #
章节首通 · 好评 +#|Chapter bonus · +# likes
视频奖励 +#|Includes +# bonus
重复通关 · 钞票为一半|Replay · Half cash
本局分拣奖励|Round reward
已追加 +#|Bonus +#
模拟 ×2 +#|Demo ×2 +#
视频 ×2 +#|Ad ×2 +#
去强化 #|Upgrade #
还差 #|Need #
差一点过关|Close finish
高峰积压|Rush buildup
遮挡件漏出|Hidden misses
大件较多|Bulky loads
普通件积压|Parcel buildup
溢出爆仓|Overflow
攒钱升级|Save for
优先升级|Upgrade first
再来一次 · @|Replay · @
再战今日 · 同一题|Replay daily
今日爆单榜|Ranks
重玩本关|Retry
返回选关 · 补星章|Levels · Get stars
前往每日爆单榜|Daily ranks
下一关 · 第 # 关|Next · Lv. #
返回选关|Levels
收起明细|Less
查看明细|Details
VIP 万能件 · 可选一列|VIP · Any shelf
扣 # 分 · 连击清零 · 溢出 +#|-# · Combo lost · +# miss
急件超时 扣 # 分 · 连击清零 · 溢出 +#|Late -# · Combo lost · +# miss
急件 -#~溢出 +#|Late -#~+# miss
VIP~万能件|VIP~Wild
放错了~放@|Try~@
放错了 · 应放@|Wrong · Try @
喘息生效~-# 好评|Freeze~-# likes
@~次数用完|@~Used
免费喘息~已生效|Free~Freeze
@生效~模拟广告|@~Demo
已取消~未扣次数|Canceled~Free
播放失败~未扣次数|Failed~Free
点有货列~清仓打包|Pick~stock
货架为空|Empty
请重新~选择货架|Pick~again
视频次数~已用完|No ads~left
点货架~加固|Tap to~wrap
点非空列清仓，点其他区域取消|Pick stock or tap out
已取消清仓|Canceled
缠泡泡纸…|Wrapping
未执行清仓，请重新选列|Pick a shelf again
磅秤使用中|Busy
仅限超重件|Heavy only
不是退货件|Not a return
已取消|Canceled
点货架缠泡泡纸|Tap to wrap
先点击扫码|Scan first
先拖到磅秤|Weigh first
空间不足|No room
@本局次数已用完（上限 #）|@ · Limit #
当前没有可打包的非空货架|Shelves empty
本局广告获取道具次数已用完|No ads left
点击非空列，开始清仓|Pick a stocked shelf
已领取今日免费喘息|Free freeze
好评不足|Need likes
已消耗 # 好评使用喘息|Freeze · -# likes
喘息已生效（模拟广告）|Freeze · Demo
喘息已生效|Frozen
帮手已生效（模拟广告）|Helper · Demo
帮手已生效|Helper on
这一列已经是空的|Empty
清仓打包失败|Try again
已清仓发货|Shipped
@货架|@
「@」|@
标准纸箱|Box
文件袋|Mail
快递软包|Pouch
限量鞋盒|Shoes
精美礼盒|Gift
一箱书|Books
换季衣物袋|Coats
日用杂物箱|Basics
大件家具|Sofa
生鲜冷链|Icebox
易碎瓷器|China
会动的盲盒箱|Mystery
污损面单件|Smudge
同城急件|Rush
七天退货件|Return
超重工业件|Parts
潮玩盲盒|Toy
同城急药|Meds
生日蛋糕|Cake
大号行李箱|Trunk
巨重猫砂|Litter
渗油腊肉|Bacon
活蹦乱跳鱼|Fish
一对哑铃|Weights
客制化键盘|Keys
开口金枕榴莲|Durian
一箱雪糕|Ice pop
手写情书|Letter
老板的快递|Boss
神秘退回古董|Relic
慢慢来|Take it easy
对准后松手|Release here
等待加固|Wait for wrapping
先点问号扫码|Tap ? to scan
放到异常箱|Use the return bin
大件占两格|Takes two slots
轻松整理|Take it easy
今日第 # 名|Rank #
还差 # 分|Need # pts
每日|Daily
挑战|Challenge
驿站不慌 / @|Parcel Pal / @
加固|Wrap
已收集|Found
上架 +#|Sorted +#
将下带包裹拖到@|Lower belt to @
@ · # 分|@ · # pts
@ · 已用时 #:#|@ · #:#
等级|Level
今日已签|Claimed
溢出上限 # 次，S 级 ≤1|# misses (S ≤1)
@ · 无设施加成|@ · No boosts
# 分|# pts
今日爆单 @|Daily @
当前 @|Now  @
@ · @|@ · @
中区|Center
郊区|Outer
电商大促品类|Goods
同城鲜活急送|Fresh
夜市潮玩数码|Market
全明星超级云仓|Mega depot`;}
