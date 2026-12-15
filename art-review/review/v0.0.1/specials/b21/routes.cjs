'use strict'
// Reviewed differences. If an entry changes, check both the code location and the visible target.
const items={}
function link(ids,entry,assets,actual,design,check,fx,decision='视觉复核'){
 for(const id of ids.split(' ')){
  if(items[id])throw Error(id)
  items[id]={entry,assets,actual,design,check,fx,decision}
 }
}
link('home','AppFlow.showHome','HOME BASE','模式卡直接进入选关、今日榜或解压局。主键直接开当前关，可升级时有红点。','B20 先选模式再按主键。B21 保留工程去向，模式改为并列入口，主键标明开始或继续。','新档直接开第 1 关。已有进度显示对应关号。升级、任务、签到分别按实际状态提示。','入口轻落 170 ms，点击即结束。','交互差异')
link('levels gate end','AppFlow.showLevels','FLOW-01:03','按进度定位章节，锁章和锁关的条件不同。可返回、翻章或进入已开放关卡。','绿票根与旗标表示当前关，灰票写锁定原因，第 99 关通栏。','样本第 25 关不代表新档。分别验首章、差星章、刚解锁、已通关与终章。','票据错开 12 ms，总长 208 ms。')
link('daily outside','AppFlow.showDailyBoard','META-13:14 ENV-05:06','进入当日榜，再决定挑战或返回。种子和名次取当日记录。','突出自己的成绩，榜外独立显示。无成绩时保留挑战入口。','切日、同分、今日无成绩、榜外与第一名。不要把静态样本排名当成实时成绩。','榜单入场 155 ms。')
link('lesson L1 L2 L3 L4 L14 L24 L33 L42 L51','GameView.resolveTutorialStep','PLAY SPEC FX','教学随当前包裹和步骤推进，普通对局继续生成来件。','亮框示范当前操作，练习页固定指定包裹。','按下、错投、重抓、暂停恢复和完成。练习的下一步、缩览与道具试按不进游戏。','教学时停，反馈跟随触点。','样本边界')
link('rack L56','GameView.consumePackEvents','PLAY FX SPEC ENV-02','发货由实际列、倍率与事件驱动，其他物件继续运行。','六列双带合并主章，保留下一件面单与紧迫秒数。','三笔各自入账，庆祝只一次。试拖的次序和分数不可作为固定奖励。','连包合签，低动效省去飞屑。','样本边界')
link('rush boss final','GameView.triggerStageIntroBanner','PLAY FX-14:17 ENV','开场随关型、货架和可用空列变化。','冲分、Boss 和终章使用不同挂牌，避开已有包裹。','第 4 关先退牌再教学。普通 Boss 核波次。第 99 关查双列余量、目标分。','挂牌按开场时间退场。')
link('tournament','AppFlow.startDaily','ENV PLAY FX','当日固定种子，沿用每日挑战规则。','保留波次、存活时间和当日主题。','五种题目分别检查，暂停重开仍为当日题。','换波只更新局部提示。')
link('relax','AppFlow.startRelax','ENV-07 PLAY','解压局不计时，可换档和收工。','压低紧迫信息，保留档位与整理量。','逐档看读数，主动结束进收工页。','换档重开，暂停时停。')
link('props','GameView.onPropClick','PLAY-12:15 SPEC-15:17','库存或免费可用时一键使用。次数不足、没有可清列时先给原因。','按钮显示库存、免费与获取状态，按压不提前发成功反馈。','核对无库存、已用完、没有可清列和快速连点。','同一按压只确认一次。')
link('breath clear helper','PropModal.open','FLOW-05 SPEC-15:17','获取方式由本局余量、库存、免费、好评和视频资格决定。','校样只展示部分获取状态，取消和确认分层。','清仓只在有效列确认。校样视频与好评数不可写入存档。','面板落位 170 ms，取消回焦 145 ms。','样本边界')
link('pause dailyPause softPause','GameView.openPause','FLOW-04','按模式提供继续、重开、退出或切档。拖动中暂停先放回。','三套暂停面板。训练中另有道具试按入口。','续玩读数保持，挑战回原章，每日回榜，解压换档与收工分明。','暂停冻结背景，关闭回焦。','样本边界')
link('revive dailyRevive saved savedDaily','GameView.openReviveModal','FLOW-06 SPEC-24','资格、回调与失败结算取当前局。','区分保留项、清空项、放弃和恢复回执。','静音辨认复活结果，拒绝时不画成功。每日分数与挑战目标分开。','遮罩隔离，回执不重播。','样本边界')
link('double wait failed cancel','AppFlow.showSettle','FLOW-07 FLOW-12','奖励与次数按实际结果更新，其他视频场景从各自入口触发。','展示等待、取消、失败及翻倍样本，不调用真实服务。','等待禁连点，取消或失败无到账。模拟弹窗不能替代平台验收。','等待有状态，结束后只确认一次。','样本边界')
link('win stars loss timeout finale','AppFlow.showSettle','FLOW-08:09 FLOW-12:14','统计直接排版，按结果决定下一关、重玩、终章去向及有条件的去强化。','B20 改成摘要与可展开明细，缺少可升级时的去强化入口。','保留真实按钮条件。短屏验最长统计、去强化、差星章和终章。折叠操作需另行确认。','分数牌 195 ms，明细 170 ms。','交互差异')
link('ranking best','AppFlow.showDailySettle','FLOW-10 FLOW-12:14','成绩和榜单记录来自当日对局，可再战、回榜或回首页。','今日与历史分开，B20 采用折叠明细。','核对新纪录、榜外、升级引导和未刷新记录。','分数牌入场，成绩不滚动。','交互差异')
link('done','AppFlow.showSettle','FLOW-11 FLOW-13:14','收工以本轮整理数据为准。','以件数取代得分，明细改为展开。','不混入通关、失败与翻倍，复核返回及再玩档位。','分数牌展示整理件数。','交互差异')
link('upgrades poor','AppFlow.showUpgrades','META-01:08 META-15','六类设施按余额及等级决定可用状态。','明确前后数值、差额与满级标签。','不够钱、恰好够、满级三态，实际扣款后再刷新。','列表上移 155 ms，成功后回执。')
link('tasks','AppFlow.showTasks','META-09 META-15','领取后刷新任务和余额，签到独立。','可领加绿标记，进度与已领状态分离。','连点只领一次，进度不越界，回首页红点同步。','领取提示 180 ms。')
link('checkin seventh','AppFlow.showCheckIn','META-10 META-15','按签到记录展示今天、历史和后续奖励。','签到后更新印章、主键与余额。','普通日和第七日分别确认货币类型，重复进入不重复发放。','奖励回执 180 ms。')
link('book detail locked','AppFlow.showCodex','META-11:12 BOOK','工程在图鉴页选中条目后重绘，切分类或翻页清除选中。','B20 以独立遮罩显示收藏或剪影详情，增加合上操作。','关详情后保留筛选及页码。核对未解锁文案，不提前展示奖励。','切页 205 ms，详情轻起。','交互差异')
module.exports=items
