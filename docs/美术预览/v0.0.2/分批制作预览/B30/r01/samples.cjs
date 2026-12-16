// 只读引用工程纯逻辑，在内存中构造受控校样。
'use strict'
const {registerHooks}=require('node:module')
const path=require('node:path')
const coreDir=path.resolve('assets/scripts/core')
const hooks=registerHooks({resolve(spec,ctx,next){
 if(spec.startsWith('.')&&!spec.endsWith('.ts')&&ctx.parentURL?.includes('/assets/scripts/'))return next(spec+'.ts',ctx)
 return next(spec,ctx)
}})
const {Game}=require(path.join(coreDir,'game.ts'))
const {chainMultiplier,getLevel,relaxLevel}=require(path.join(coreDir,'levels.ts'))
const {dailyWaveNumber,buildDailyLevel}=require(path.join(coreDir,'daily.ts'))
const {NO_BUFFS}=require(path.join(coreDir,'meta.ts'))
const v=path.resolve('assets/scripts/view')
const {shelfHint}=require(path.join(v,'clayMotion.ts'))
const {computeLayout,hitZone,SHELF_TOP,SHELF_BOTTOM}=require(path.join(v,'layout.ts'))
const {packageSlots,occupiedSlots,isLocked,isWrapping,canPack,availableSlots}=require(path.join(coreDir,'shelf.ts'))
const {categoryZoneFor}=require(path.join(coreDir,'categories.ts'))
hooks.deregister()

const assert=require('node:assert/strict')
const scenes=[],checks=[]
let next=300
function pkg(zone,kind='normal',extra={}){return {zone,kind,id:next++,revealed:true,progress:.44,belt:0,dragging:false,scanningLeft:0,graced:false,...extra}}
function level(id,counts,extra={}){
 const g=new Game(getLevel(id),19,'challenge',{...NO_BUFFS,...extra})
 if(counts)g.zones.forEach((z,i)=>z.items=Array.from({length:counts[i]||0},(_,j)=>pkg(i,'normal',{variant:j%4})))
 return g
}
function inject(g,i,kind='normal',extra={}){const p=pkg(i,kind,extra);g.belt.push(p);return p}
function check(ok,s){assert.ok(ok,s);checks.push(s)}
function snap(g,key,title,desc,opts={}){
 const {level:l,zones}=g,theme=l.sortTheme
 const p=opts.held,hover=opts.hover??-1
 const data=zones.map((z,i)=>{
  const label=categoryZoneFor(theme,i)
  const used=occupiedSlots(z),locked=isLocked(z),wrap=isWrapping(z),ready=canPack(z)
  const hint=p?shelfHint(p,z):''
  const amount=p?.kind==='large'&&g.shrinkLargeLeft>0?1:p?packageSlots(p):0
  const landing=hint==='松手入架'?Math.min(amount,z.slots-used):0
  return {name:label.name+(theme==='region'?'区':''),items:z.items.map((item,j)=>({kind:item.kind,variant:item.variant??Math.max(0,label.items.findIndex(t=>t.name===item.itemName)),size:packageSlots(item),shrunk:!!item.shrunk,wrapped:!!item.wrapped})),used,free:availableSlots(z),locked,wrap,ready,hint,landing,amount,rem:wrap?z.items.at(-1).wrappingLeft:0,active:i===hover}
 })
 const flow=Math.ceil(g.flowLeftTime),stop=Math.ceil(g.stallLeft)
 const scene={key,title,desc,level:l.id,theme,mode:'challenge',n:l.zones,rows:g.slotsPerZone,double:g.beltCount===2,scale:g.hasOverweight,bin:g.hasReturn,target:l.targetScore,score:g.score,combo:g.combo,chain:g.chain,over:g.overflow,limit:g.overflowLimit,noFail:g.noFail,critical:g.alert&&!g.noFail,clock:Math.ceil(g.timeLeft)+'s',last:Math.ceil(g.timeLeft)<=10,stop,flow,urgent:[],cols:data,hover,held:p,boost:!stop&&g.rushActive,rate:g.beltTime,lanes:opts.lanes??(g.beltCount===2?[[1,Math.min(4,l.zones-1)],[l.zones-1]]:[[Math.min(l.zones-1,2)]]),...opts}
 if(p)scene.held={kind:p.kind,zone:p.zone}
 scenes.push(scene);return scene
}
let g=level(1)
snap(g,'first','两列起步','东区已经放好两件。只提亮最上方的空格。',{lanes:[[0]]})
g=level(2,[2,1,0]);g.score=10;g.combo=1
snap(g,'three','三列分拣','东、西、南沿用暖橙、浅蓝与麦黄，面单与列牌按字配对。')
snap(level(6),'north','北区加入','第四列沿用北区字牌，不增加未启用的分区。',{lanes:[[3]]})
snap(level(36),'gifts','五列礼盒','礼盒作为第五类，独立图形与单带分拣保持一致。',{lanes:[[4]]})
snap(level(21),'four','四列大促','用口红、食品、手机和衣服辅助分类。')
snap(level(51),'five','双带首关','五列五格。两条带都有独立的右侧入口和左侧落口。',{lanes:[[1],[2]]})
snap(level(56),'six','生鲜六列','同属生鲜的不同单品共用鲸尾标记。第一列只差一格。')
snap(level(78,[3,1,4,2,0,3]),'night','夜市六列','用手柄、鞋、爪印和音符区分后四类。')
snap(level(99),'boss','终章开局','两列预置五格，优先提示顶层空位，保留云仓六类名。')
g=level(56,[])
snap(g,'empty','空柜','六列各六格。检查空柜内壁、板缝和底部接触线。',{lanes:[[],[]]})
g=level(56,[5,4,2,3,1,4])
snap(g,'almost','差一格','空位提示只落在生鲜最上格，其余列保持安静。')
g=level(56,[6,6,6,6,6,6])
snap(g,'full','满柜压力稿','人为填满 36 格检查边角。正常可打包满列会立即清空。',{lanes:[[],[]],mock:true})
g=level(56,[5,4,2,3,1,4]);let p=inject(g,0)
snap(g,'accept','正确列悬停','手指可以在整列松开，虚线只标实际落格。',{held:p,hover:0})
let result=g.place(p.id,0)
check(result.packed&&g.zones[0].items.length===0,'满列自动打包')
snap(g,'cleared','打包后','只清空刚打包的生鲜列。其他列的高度与排列保持原样。',{cleared:0})
g=level(2,[2,1,0]);p=inject(g,2)
snap(g,'wrong','错列悬停','南区件悬停在西区。保留分类不符提示，不画落格。',{held:p,hover:1,lanes:[[]]})
check(g.place(p.id,1).reason==='wrong_zone','错误分区拒收')
g=level(3,[1,0,1]);p=inject(g,0,'large')
snap(g,'double','大件占两格','双捆带只占一个传送带位置，入架预示连续两格。',{held:p,hover:0})
check(g.place(p.id,0).accepted&&occupiedSlots(g.zones[0])===3,'未缩格大件占两格')
snap(g,'stacked','大件落稳','跨两格的纸箱挡住中间层板，底面与下一层接触。')
p=inject(g,0,'large')
snap(g,'one','大件只剩一格','剩一格仍可放大件。标出最后一格和打包结果，不画出柜外一格。',{held:p,hover:0})
check(g.place(p.id,0).packed&&g.zones[0].items.length===0,'大件余一格仍打包')
g=level(3,[1,0,1],{shrinkLargeCharges:1});p=inject(g,0,'large')
snap(g,'small','打包台缩格','本次大件有缩格额度，只提示一格。',{held:p,hover:0})
check(g.place(p.id,0).accepted&&occupiedSlots(g.zones[0])===2&&p.shrunk,'缩格后只占一格')
g=level(4,[1,2,1]);p=inject(g,1,'fragile');g.place(p.id,1)
check(isLocked(g.zones[1]),'裸易碎件锁列')
snap(g,'locked','易碎锁列','西区还剩一格，但易碎件锁住整列。锁扣与加固提示优先。')
let q=inject(g,1)
snap(g,'blocked','锁列拒收','同类件也要等待。锁列时不显示差一格和可放标记。',{held:q,hover:1})
check(g.place(q.id,1).reason==='locked','锁列拒绝同类件')
g.belt=[];g.wrap(1);g.update(.2)
check(isLocked(g.zones[1])&&isWrapping(g.zones[1]),'加固中仍锁列')
snap(g,'wrap','加固中','进度未满，仍保留整列锁定。')
g.update(.2)
check(!isLocked(g.zones[1])&&g.zones[1].items.at(-1).wrapped,'400 ms 主动加固完成')
snap(g,'unlock','加固完成','气泡套完成后解锁，顶格重新接受包裹。')
g=level(56,[3,2,5,3,4,2]);g.zones[1].items.at(-1).kind='fragile'
p=inject(g,-1,'vip')
snap(g,'vip','VIP 跨列','皇冠标明可放列。饮品列仍锁定，当前悬停医药列。',{held:p,hover:2})
check(g.place(p.id,2).packed,'VIP 入非锁定列并触发打包')
g=level(99,[5,3,4,1,2,2]);g.time=141.1;g.score=12345678;g.combo=135;g.chain=4;g.overflow=2
snap(g,'danger','末段临界','溢出会判负时，左端落口变红。取消差一格的暖光。',{near:true})
g=level(51,[2,1,3,4,0]);g.time=Array.from({length:g.level.duration-12},(_,i)=>i).find(t=>{g.time=t;return g.rushActive})
check(g.rushActive,'第 51 关配置的真实提速波')
snap(g,'rush','双带提速','入口亮出双箭头，带面、辊轮和两带来件同步加速。')
g.useProp('breath')
snap(g,'stop','双带停转','暂停符号替代加速标记，带面、辊轮与包裹同时静止。')
g.update(10)
check(!g.stalled,'停带结束')
snap(g,'resume','双带恢复','沿用停止位置恢复，速度跟随此刻波次。')
g=level(4,[1,2,1]);p=inject(g,1,'fragile');g.place(p.id,1);g.advanceRescue(g.level.rescueInterval)
check(!isLocked(g.zones[1]),'自动加固完成后才解锁')
g=level(4,[1,2,1]);p=inject(g,1,'fragile');g.place(p.id,1);g.useProp('breath');g.wrap(1);g.update(.19)
check(isLocked(g.zones[1]),'加倍 190 ms 仍锁定');g.update(.011);check(!isLocked(g.zones[1]),'加倍 201 ms 已解锁')
module.exports={scenes,checks,computeLayout,hitZone,SHELF_TOP,SHELF_BOTTOM}
