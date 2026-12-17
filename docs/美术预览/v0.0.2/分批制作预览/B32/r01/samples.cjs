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
const {getLevel}=require(path.join(coreDir,'levels.ts'))
const {NO_BUFFS}=require(path.join(coreDir,'meta.ts'))
const v=path.resolve('assets/scripts/view')
const {shelfHint}=require(path.join(v,'clayMotion.ts'))
const {computeLayout,hitZone,SHELF_TOP,SHELF_BOTTOM}=require(path.join(v,'layout.ts'))
const {packageSlots,occupiedSlots,isLocked,isWrapping,canPack,availableSlots}=require(path.join(coreDir,'shelf.ts'))
const {categoryZoneFor}=require(path.join(coreDir,'categories.ts'))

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
const {SORT_THEMES}=require(path.join(coreDir,'categories.ts'))
const {propBadgeInfo}=require(path.join(v,'coord.ts'))
const frames=require(path.resolve('assets/resources/clay/frames.json'))
hooks.deregister()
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
  return {name:label.name+(theme==='region'?'区':''),items:z.items.map((item,j)=>({kind:item.kind==='obscured'&&item.revealed?'normal':item.kind,variant:item.variant??Math.max(0,label.items.findIndex(t=>t.name===item.itemName)),size:packageSlots(item),shrunk:!!item.shrunk,wrapped:!!item.wrapped})),used,free:availableSlots(z),locked,wrap,ready,hint,landing,amount,rem:wrap?z.items.at(-1).wrappingLeft:0,active:i===hover}
 })
 const flow=Math.ceil(g.flowLeftTime),stop=Math.ceil(g.stallLeft)
 const scene={key,title,desc,level:l.id,theme,mode:'challenge',n:l.zones,rows:g.slotsPerZone,double:g.beltCount===2,scale:g.hasOverweight,bin:g.hasReturn,target:l.targetScore,score:g.score,combo:g.combo,chain:g.chain,over:g.overflow,limit:g.overflowLimit,noFail:g.noFail,critical:g.alert&&!g.noFail,clock:Math.ceil(g.timeLeft)+'s',last:Math.ceil(g.timeLeft)<=10,stop,flow,urgent:[],cols:data,hover,held:p,boost:!stop&&g.rushActive,rate:g.beltTime,lanes:opts.lanes??(g.beltCount===2?[[1,Math.min(4,l.zones-1)],[l.zones-1]]:[[Math.min(l.zones-1,2)]]),...opts}
 if(p)scene.held={kind:p.kind,zone:p.zone}
 scenes.push(scene);return scene
}
const catalog=[]
for(const [id,t] of Object.entries(SORT_THEMES)){
 const keys=Object.keys(frames[id]).filter(k=>k.startsWith('box_'))
 const n=Math.max(...Array.from({length:99},(_,i)=>getLevel(i+1)).filter(l=>l.sortTheme===id).map(l=>l.zones))
 for(const [zone,z] of t.zones.slice(0,n).entries())for(const [variant,item] of z.items.entries()){
  const key='box_'+zone+'_'+variant
  assert.ok(keys.includes(key));catalog.push({id,zone,variant,name:z.name,item:item.name,key,rect:frames[id][key].slice(0,4)})
 }
 assert.equal(catalog.filter(c=>c.id===id).length,keys.length)
}
const goods=catalog.filter(c=>SORT_THEMES[c.id].subItemMode)
check(catalog.length===81&&goods.length===72&&new Set(goods.map(g=>g.item)).size===66,'81 张箱面，72 个单品位置，66 种名称')
const normal=(i=0,j=0)=>({kind:'normal',zone:i,variant:j})
const obj=(kind,zone=1,variant=0)=>({kind,zone,variant})
const hidden=obj('obscured'),heavy=obj('overweight'),mail=obj('return',-1),vip=obj('vip',-1)
const belt=[[normal(0,3),heavy],[mail,normal(2)]]
function add(g,k,title,desc,lanes,opts={}){
 if(typeof g==='number')g=level(g)
 return snap(g,k,title,desc,{lanes,...opts})
}
const lessons=[
 [1,'drag','normal',1,'把西区包裹拖到西区','松手上架，满列自动打包'],
 [2,'pack','normal',0,'拖到东区，补满最后一格','这列放满就会打包'],
 [3,'large','large',1,'把大件拖到西区','占两格，只剩一格也能放'],
 [4,'fragile','fragile',1,'先把易碎件拖到西区','上架后暂时锁住这一列'],
 [4,'fragile','shelf',1,'点击西区货架加固','等待泡泡纸包好再放下一件'],
 [14,'obscured','obscured',1,'点击问号包裹扫码','扫码需要 0.6 秒，传送带会继续移动'],
 [14,'obscured','normal',1,'面单已显形，拖到西区','面单和货架上的字相同'],
 [24,'overweight','overweight',1,'把超重件拖到左下磅秤','称重 0.8 秒，目标列解锁后自动上架'],
 [33,'urgent','urgent',2,'先把急件拖到数码货架','看箱顶倒计时，超时计入溢出'],
 [42,'return','return',-1,'把退货件拖到右下异常箱','松手收件，退货不发货'],
 [51,'dual_belt','normal',1,'把下带的奶茶拖到饮品货架','上下两条传送带都会漏件']
]
function locked(id,i=1){
 const g=level(id);assert(g.place(inject(g,i,'fragile').id,i).accepted);assert(isLocked(g.zones[i]));return g
}
for(const [j,[id,t,kind,zone,action,hint]] of lessons.entries()){
 const g=kind==='shelf'?locked(id):level(id)
 assert.equal(g.level.tutorial,t)
 if(id===2)assert.equal(availableSlots(g.zones[0]),1)
 const target={obscured:'scan',return:'bin',overweight:'scale',shelf:'shelf'}[kind]||'column'
 const lanes=id===51?[[normal(3)],[normal(1)]]:kind==='shelf'?[[]]:[[obj(kind,zone)]]
 add(g,'t'+(j+1),'第 '+id+' 关 · '+action,hint,lanes,{lesson:j+1,action,hint,guide:target,zone,urgent:id===33?[1]:[]})
}
check(new Set(lessons.map(a=>a[1])).size===9&&lessons.length===11,'教学关号与类型匹配，九类十一帧')
let g=level(14),p=inject(g,1,'obscured',{revealed:false})
check(g.scan(p.id).ok&&p.scanningLeft===.6&&!g.scan(p.id).ok,'启动扫码与重复点击')
g.update(.3);check(!p.revealed&&p.scanningLeft===.3,'扫描中仍遮挡')
add(g,'beam','扫描中 · 0.3 秒','传送带恢复移动，撤下教学卡。扫描线跟箱移动，不露分类。',[[hidden]],{beam:true})
g.update(.301);check(p.revealed,'扫码显形')
add(14,'reveal','自动显形','设施已揭面，直接显示西区，不再提示点击。',[[normal(1)]])
g=locked(4);assert(g.wrap(1).ok);g.update(.2)
add(g,'wrap','加固中 · 0.2 秒','点击后撤下手势和教学卡，锁扣保留至加固完成。',[[]])
g.update(.201);check(!isLocked(g.zones[1]),'加固完成解锁')
add(g,'wrapped','气泡套完成','蓝色护角外增加气泡套，撤掉锁扣。',[[]])
add(56,'dense','六列双带 · 同时来件','上带草莓和超重奶茶，下带退货与胶囊。两台设备均可用。',belt)
add(56,'mask','称前方案 B · 仅秤标','仅作为候选。相同奶茶先盖住商品，称重时重新显示。',belt,{mask:true})
add(56,'special','双带 · 特殊件','遮挡件不带目标色，急件秒数向上取整。VIP 不指定货架。',[[hidden,obj('urgent',4)],[vip,obj('fragile',3)]],{urgent:[1],hot:true})
g=locked(56);p=inject(g,1,'overweight')
check(g.weigh(p.id).ok&&g.scaleSlot.timeLeft===.8,'接收超重件')
g.update(.4);check(g.weigh(inject(g,2,'overweight').id).reason==='scale_busy','忙时拒绝第二件')
add(g,'busy','称重中 · 0.4 秒','秤盘压低，指针偏转。第二件留在带上，异常箱可用。',[[obj('overweight',2)],[mail]],{weigh:'busy'})
g.update(.401);check(g.scaleSlot?.timeLeft===0,'称完等待锁列')
add(g,'wait','称完 · 饮品列锁定','保留奶茶和锁列名称，点饮品列加固后再自动上架。',[[obj('overweight',2)],[mail]],{weigh:'wait'})
assert(g.wrap(1).ok);g.update(.41);g.update(.02)
check(!g.scaleSlot&&g.zones[1].items.length===2,'解锁后自动上架')
add(g,'placed','解锁 · 自动上架','奶茶已入架，磅秤恢复空闲。',[[obj('overweight',2)],[mail]])
g=level(42);p=inject(g,-1,'return')
add(g,'hover','退货 · 悬停','掀盖并描边，暂不计数。',[[]],{lid:'open'})
add(g,'cancel','退货 · 移出取消','合盖，退货回带，计数仍为零。',[[mail]])
check(g.disposeReturn(p.id).accepted&&g.returnsHandled===1&&!g.chain&&!g.disposeReturn(p.id).accepted,'退货仅收一次，不计连包')
add(g,'received','退货 · 已收件','一次入箱只亮一次勾，计数加一，不盖发货章。',[[]],{lid:'done'})
add(56,'stock','喘息库存 · 常驻店员','工牌只代表普通件自动上架，不增加连击。喘息优先显示库存。',belt,{stock:3,clerk:true})
add(56,'ad','道具 · 视频','无库存且已用免费机会，视频标记仅表示获取方式。',belt,{ad:true})
g=level(56);const count=g.propLeft('clear')
check(!g.useProp('clear').ok&&!g.useProp('clear',2).ok&&g.propLeft('clear')===count,'无目标及空列不扣清仓')
add(g,'clear','清仓 · 选择非空列','只标可清仓的非空列，取消后不扣次数。',belt,{clear:true})
add(g,'clearCancel','清仓 · 取消','退出选列，保留货架和次数。',belt)
check(g.useProp('clear',0).ok&&!g.propLeft('clear')&&!g.zones[0].items.length,'确认非空列清仓')
check(g.useProp('helper').ok&&g.helperLeft===5,'帮手一次五件')
const held=inject(g,2,'normal',{dragging:true})
for(const kind of ['obscured','overweight','return','normal','vip']){
 const o=inject(g,kind==='return'||kind==='vip'?-1:1,kind,{revealed:kind!=='obscured'})
 g.update(.02)
 assert(g.belt.includes(held)&&!g.belt.includes(o))
 if(g.helperLeft===1)add(g,'help','店员和帮手 · 余 1 件','常驻工牌与临时双桨分开。帮手跳过手中件。',belt,{clerk:true,helper:1,clearUsed:true,returns:g.returnsHandled})
}
check(!g.helperActive&&g.returnsHandled===1,'自动揭面、称重旁路、退货、普通、VIP，跳过手中件后余量归零')
add(g,'finish','帮手 · 余量归零','双桨停转，撤下余量，常驻工牌保留。',belt,{clerk:true,clearUsed:true,returns:g.returnsHandled})
add(56,'empty','三道具用尽','保留名称和本局用尽说明。即使还有库存也先显示 0。',belt,{empty:true,stock:3})
g=level(56,[],{clerkInterval:.1});const special=inject(g,1,'fragile');inject(g,1)
g.update(.11);check(g.belt.includes(special)&&g.placed===1&&!g.combo,'店员只处理普通件且不加连击')
g=level(56);g.useProp('breath')
add(g,'breath','喘息 · 停带与加倍','停带 10 秒与加倍 6 秒分开显示。',belt,{ad:true})
add(14,'pause','暂停 · 隐藏引导','暂停示意。只冻结当前状态，不展示可操作的引导。',[[hidden]],{paused:true})
add(14,'retry','放偏 · 重新引导','回到显形后的同一步，重新标明西区。',[[normal(1)]],{...scenes[6],key:'retry',title:'放偏 · 重新引导',desc:'回到显形后的同一步，重新标明西区。',lesson:0})
g=level(14);assert(g.place(inject(g,1).id,1).accepted)
add(g,'hit','命中 · 清除引导','上架后清除箭头、手指与说明，下一件可以操作。',[[normal(2)]])
module.exports={scenes,catalog,checks,computeLayout,propBadgeInfo}
