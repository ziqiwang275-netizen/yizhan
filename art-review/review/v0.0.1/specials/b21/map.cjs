'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const pages=require('./pages.json'),items=require('./routes.cjs'),levels=require('./levels.json')
const shots=require('./runtime/shots.json').shots
const root=path.resolve(__dirname,'../../../../..'),out=(p,data)=>fs.writeFileSync(path.join(__dirname,p),data)
assert.deepEqual(Object.keys(items).sort(),pages.map(p=>p.id).sort())
const hash=f=>require('crypto').createHash('sha256').update(fs.readFileSync(path.join(__dirname,f))).digest('hex')
for(const [id,shot]of Object.entries(shots))assert.equal(hash('runtime/'+id+'.png'),shot.sha256)
function location(entry){
 const [unit,symbol]=entry.split('.'),f='assets/scripts/view/'+unit+'.ts'
 const lines=fs.readFileSync(path.join(root,f),'utf8').split('\n')
 const at=lines.findIndex(l=>l.startsWith('  private '+symbol+'(')||l.startsWith('  '+symbol+'('))
 assert(at>=0,entry)
 return f+'#L'+(at+1)
}
const data=pages.map(p=>{
 const t=items[p.id]
 return {...p,...t,source:location(t.entry),shot:!!shots[p.id],preview:'screens/'+p.id+'.webp'}
})
const globalDiff=[
 ['点击确认','TapProxy.onTouch','菜单 TOUCH_START 即执行。','校样松手确认并支持滑出取消。','保留现有事件语义。变更确认时机须另行授权。'],
 ['首页去向','AppFlow.showHome','模式直达，主键开当前关。','先选择模式，再按主键。','推荐并列入口与直接开局文案，保留升级提示。'],
 ['首次进度','AppFlow.showLevels','章节由当前可玩关决定。','默认档为第 25 关。','首档、续玩、全通关分别校验，禁止硬编码。'],
 ['道具获取','GameView.onPropClick','库存或免费直放，额度与空列先判定。','领取单和视频是独立样本。','按状态显示获取入口，不重复确认。'],
 ['清仓选列','GameView.applyPropAcquire','获取后仍需选择可清货架。','校样按固定库存试选。','取消与空列都要保留额度。'],
 ['结算操作','AppFlow.showSettle','按实际条件显示去强化等操作。','收起统计并新增明细按钮，缺少去强化。','保留条件按钮。折叠行为待授权。'],
 ['每日结算','AppFlow.showDailySettle','展示今日及历史成绩，按余额决定去强化。','使用固定成绩样本。','保留升级引导，榜单与今日记录独立。'],
 ['图鉴详情','AppFlow.showCodex','选中条目后原页刷新。','独立遮罩与关闭按钮。','新增层级前确认关闭和返回规则。'],
 ['教学与复试','GameView.resolveTutorialStep','步骤随实际来件推进。','仅亮框件可试拖，允许跳练习。','移除缩览、独立试按和下一练习等评审控件。'],
 ['交互反馈','GameView.onTouchEnd','实际对局决定得分和锁列。','合签与重抓使用录制时序。','视觉回执不得触发第二次结算。']
].map(([name,entry,actual,design,check])=>({name,entry,actual,design,check,source:location(entry)}))
const output={data,globalDiff,levels}
out('review.json',JSON.stringify(output,null,1)+'\n')
console.log(data.length,globalDiff.length,levels.length)
