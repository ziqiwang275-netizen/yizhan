'use strict'
// Offline view models only. All reference data are B07, B08, Opening and B15/B16 fixtures.
;((root)=>{
 const Q=B07Gallery,M=StationGallery
 const pages=[]
 function add(group,id,title,source,note){pages.push({group,id,title,source,note})}
 const start='首页与选关',game='分拣台',pop='弹窗与反馈',results='结算单',meta='经营与收藏'
 add(start,'home','驿站首页','home','选模式后看主键和提示一起变化。试点下方四个入口。')
 add(start,'levels','章节选关',2,'当前关加轮廓和旗标，锁定原因集中在底部。试点灰票、翻章。')
 add(start,'gate','章节门槛',1,'区分星章不足与前一关未通过。')
 add(start,'end','第 99 关',9,'通栏显示皇冠、目标和时长，不挤压星章。')
 add(start,'daily','每日爆单榜','dailyBoard','个人成绩与追赶目标在榜单之前，分数沿右边对齐。')
 add(start,'outside','榜外成绩','outside','突出个人记录，保留前十名与今日挑战入口。')
 add(game,'lesson','首关引导','L1','从带上的箱子拖向同字货架，松手看落点反馈。这里只演示引导。')
 add(game,'rack','六列高峰','rack','点击传送带重放三连包。道具仅作回放，试按请选「道具按压」。')
 add(game,'rush','冲分关','rush','计时保持固定，闪电牌只占空列。')
 add(game,'boss','章节 Boss','boss','查看英文标题、数字和中文副标题。')
 add(game,'final','终章 Boss','final','检查双列十件与六位目标分。点击暂停可继续。')
 add(game,'tournament','每日无尽','heavy_express','显示波次和已坚持时长。暂停面板沿用当前主题。')
 add(game,'relax','解压分拣','easy','隐藏限时和道具催促。可在暂停面板切换节奏。')
 add(pop,'props','道具按压','props','库存、免费和获取分开提示。道具只改变当前校样。')
 add(pop,'breath','喘息领取','breath','先看效果和代价，再试取消、好评或模拟广告。')
 add(pop,'clear','清仓选列','clear','先选模拟广告，再点有货列。空列和柜外取消，额度不变。')
 add(pop,'helper','帮手领取','helper','看剩余处理量与确认反馈。')
 add(pop,'pause','挑战暂停',13,'主操作继续，重开和退出分开。')
 add(pop,'dailyPause','每日暂停',14,'今日种子对齐，重开保留题目。')
 add(pop,'softPause','解压暂停',15,'明确提示换档将重开。')
 add(pop,'revive','爆仓复活',26,'看清保留项、重置项和放弃后果，试按模拟视频。')
 add(pop,'dailyRevive','每日复活',27,'对照挑战复活与今日榜成绩。')
 add(pop,'saved','挑战复活回执',38,'复活后清空积压、溢出归零，显示紧急停带提示。')
 add(pop,'savedDaily','每日复活回执',39,'复活成功后仍显示每日波次。')
 add(pop,'double','奖励翻倍',29,'分开本次金额和翻倍后金额，仅作演示。')
 add(pop,'wait','视频等待',41,'回执前禁用重复操作。此页停在等待帧。')
 add(pop,'failed','视频失败',42,'写明未扣次数，提供返回选项。')
 add(pop,'cancel','视频取消',43,'取消后再次查看可用选项。')
 for(const [i,id,title]of [[45,'win','顺利通关'],[47,'stars','星章不足'],[48,'loss','爆仓结算'],[49,'timeout','时间用尽'],[50,'finale','终章通关'],[51,'ranking','每日成绩'],[52,'best','每日榜首'],[56,'done','解压收工']])
  add(results,id,title,i,'先看本局结果和奖励。点「查看明细」再看全部统计，合上后主操作仍在原位。')
 for(const [id,title,source,note]of [
  ['upgrades','驿站升级','upgrades','能升级、缺钞票、已满级分开表达。试按升级观察余额。'],
  ['poor','余额不足','poor','直接显示差额，保留价格。'],
  ['tasks','每日任务','tasks','领取优先于签到入口，等待期间防止重复领取。'],
  ['checkin','七日签到','checkin','区分已签、今日与未来。试领第三天奖励。'],
  ['seventh','第七日大奖','seventh','最后一天只增加好评，保留钞票余额。'],
  ['book','包裹图鉴','mixed','切换分类、翻页、点开彩卡和剪影。'],
  ['detail','已收集详情','open-n_box','物件、特性和故事分层。点下方合上详情。'],
  ['locked','未收集详情','lock-n_box','先交代解锁条件，再展示奖励。']
 ])add(meta,id,title,source,note)
 const base='../../../../../'
 const tones=['coral','cream','paper','pin','oat','teal','mint','sky','apricot','biscuit']
 const shop=['clock','flame','cup','upgrade','book','task','calendar','cash','heart','star']
 const route=Object.assign({},...Object.values(M.routes).map(q=>q.ui))
 function state(){
  const a=StationDesk.init(M.D,'upgrades')
  return {cash:a.cash,praise:a.praise,levels:a.levels,tasks:StationDesk.init(M.D,'tasks').tasks,signed:false,day:3,
   board:2,mode:'challenge',filter:'all',profile:'mixed',page:0,chapter:3,levelProfile:'promo',claims:{},daily:'heavy_express',tier:'easy'}
 }
 const pagesById=Object.fromEntries(pages.map(p=>[p.id,p]))
 pagesById.selected={group:game,id:'selected',source:'dynamic',title:'选中关卡',note:'所选关卡的开场演示。试按暂停或返回选关。'}
 function preset(id){
  const u=state(),src=pagesById[id]?.source
  if(id==='gate'||id==='end'){u.levelProfile=Q.gallery[src].id;u.chapter=Q.gallery[src].chapter}
  if(['final','props','breath','clear','helper'].includes(id)){u.chapter=10;u.levelProfile='final'}
  if(id==='finale'){u.chapter=10;u.levelProfile='perfect'}
  if(id==='rack'){u.chapter=6;u.levelProfile='night'}
  if(id==='win')u.levelProfile='fresh'
  if(['lesson','rush'].includes(id)){u.chapter=1;u.levelProfile='route'}
  if(['boss','stars'].includes(id)){u.chapter=1;u.levelProfile='gate'}
  if(id==='seventh')u.day=7
  if(id==='poor'){u.cash=180;u.levels.fill(0)}
  if(id==='outside')u.board=1
  if(id==='locked'||id==='detail')Object.assign(u,M.samples.find(t=>t.id===src).view)
  if(['dailyPause','dailyRevive','ranking','best','savedDaily'].includes(id))u.daily='scan_mystery'
  if(['daily','tournament','outside'].includes(id)||u.daily==='scan_mystery')u.mode='daily'
  if(['relax','softPause','done'].includes(id))u.mode='relax'
  if(id==='done')u.tier='mild'
  return u
 }
 async function load(id,i,read,make,u=preset(id)){
  const page=pagesById[id]||pagesById.home,src=page.source
  const o=M.layouts[i],v={id,page,i,o,u,win:o.id,make,parts:{},icons:{},time:0,low:false,depths:new Map(),targets:[],hint:'',clock:0}
  const cache=new Map(),get=p=>{if(!cache.has(p))cache.set(p,read(p));return cache.get(p)}
  const tasks=[]
  const take=(obj,k,f)=>tasks.push(get(f).then(pic=>obj[k]=pic))
  for(const k of tones)take(v.parts,k,'../b16/'+B16Parts[k].src)
  const b16read=p=>get('../b16/'+p)
  if(src==='home'){
   for(const k of shop)take(v.icons,k,'../../../../B02/v0.0.1/mobile/tokens/'+k+'.webp')
   const data=B16HomeData,layout=data.windows[o.id],parts=layout.parts
   const slim={...parts,front:parts.front.filter(a=>['flowers','tape'].includes(a.key)),alerts:[],normal:[],start:[]}
   for(const k of ['challenge','dailyRank','relax'])slim[k]=parts[k].map(p=>({...p,dest:[0,0,0,0]}))
   const home=await B11Home({...data,windows:{[o.id]:{...layout,parts:slim}}},o.id,p=>get('../b11/phase1/'+p))
   const b=await B16.load(B16.scenes[0],i,b16read,make)
   Object.assign(v,{kind:'home',home,layout,ref:b.art})
   v.ref.confirm(u.mode,0,true)
  }else if(typeof src==='number'){
   const sample=Q.gallery[src],kind=sample.group
   const n=kind==='levels'?u.chapter-1:src
   const a=kind==='levels'?{...Q.gallery[n],id:u.levelProfile}:sample
   const key=n+'_'+i,r=Q.renderSets[key],ui=new Set(r.ui)
   // The original sample routes include only visible marks. A different chapter
   // profile or a local receipt can require another of the original marks.
   if(kind==='levels')for(const x of ['lock','flag','A','B','S','full','empty','check'])ui.add('levels/'+x)
   if(kind==='levels')for(const k of ['lock','flag','A','B','S','full','empty','crown'])take(v.icons,k,base+Q.inputs['levels/'+k].file)
   if(kind==='results')for(const x of ['clock','check'])if(Q.inputs['results/'+x])ui.add('results/'+x)
   const q={...Q,gallery:{[n]:a},renderSets:{[key]:{...r,ui:[...ui]}}}
   const oldResult=Q.data.results[a.id]
   if(kind==='results'&&oldResult.mode==='challenge'){
    const goal=OpeningData.cases['L'+oldResult.level].goal
    q.data={...Q.data,results:{...Q.data.results,[a.id]:{...oldResult,goal}}}
   }
   if(kind==='results'&&oldResult.mode==='relax'){
    const tier=OpeningData.cases[u.tier].name
    q.data={...Q.data,results:{...Q.data.results,[a.id]:{...oldResult,tier}}}
   }
   const files={}
   for(const f of B07Candidate.files(q,n,i))take(files,f,base+f)
   for(const k of ['cash','heart','star','clock'])take(v.icons,k,'../../../../B02/v0.0.1/mobile/tokens/'+k+'.webp')
   await Promise.all(tasks)
   const bind=live=>B07Candidate.bind({...q,gallery:{[n]:{...a,live}}},n,i,files,make)
   Object.assign(v,{kind,a,base:bind(a.live),data:kind==='dialogs'?q.data.dialogs.cases[a.id]:q.data[kind][a.id],o:q.screen[kind][i]})
   if(q.data!==Q.data)v.previous=B07Candidate.bind({...q,data:Q.data},n,i,files,make)
  }else if(page.group===meta||src==='dailyBoard'||src==='outside'){
   const a=M.samples.find(t=>t.id===src),catalog=a.group==='catalog',files={},im={}
   const view={...a.view,...catalog?{profile:u.profile,filter:u.filter,page:u.page,selected:u.selected,detail:u.detail}:{}}
   const spec=M.routes[src+'_'+i]
   for(const f of spec.files)take(files,f,base+f)
   const ui={...spec.ui}
   if(a.group==='dailyBoard'){
    const tier=M.D.boards[u.board].tier.id
    ui[tier]=route[tier]
   }
   if(catalog){
    const m=CatalogFX.model(o,M.catalog,view)
    for(const k of ['prev','next','stOff','check','lock','scrim'])ui[k]=route[k]
    for(const t of m.items)if(t.e)ui[(t.unlocked?'card':'lock')+t.e.id]=route[(t.unlocked?'card':'lock')+t.e.id]
    if(m.detail&&m.active.unlocked)ui['detail'+m.active.e.id]=route['detail'+m.active.e.id]
   }else for(const k of ['stCash','check','stPraise','star','calendar','task','flame','cup','claim','stMint','stMain','lock','wait','dot','stOff','progress_track','progress_fill'])ui[k]=route[k]
   for(const [k,f]of Object.entries(ui))if(f)take(im,k,base+f)
   await Promise.all(tasks)
   im.paintRoom=g=>StationLayers.room(g,M.entries[i],a.group==='dailyBoard'?M.D.sortTheme:'region',files)
   Object.assign(v,{kind:catalog?'catalog':'station',im,a,view,ref:StationLayers.bind(M,src,i,files)})
  }else{
   const b=B16.scenes.find(s=>s.id===src)
   let scene=b,g
   if(b)g=await B16.load(b,i,b16read,make)
   else{
    const key=id==='relax'?u.tier:id==='tournament'?u.daily:id==='selected'?'L'+u.level:src
    const r=OpeningData.cases[key],e=OpeningData.frames[r.cards[i]],files={}
    for(const f of Opening.paths(OpeningData,r,e))take(files,f,base+f)
    for(const k of ['carton','contact','well'])take(v.parts,k,'../b16/'+B16Parts[k].src)
    for(const k of ['breath','clear','helper'])take(v.parts,k,base+OpeningData.library['prop'+k])
    await Promise.all(tasks)
    const old=Opening.bind(OpeningData,r,e,files,make)
    const art=e.dock.length?Clay.adapt(make,v.parts,old):old
    g={r,e,old,art,materials:v.parts}
    if(r.intro)for(const k of ['brass','pin','jade','wine','vermilion'])take(v.parts,k,'../b16/'+B16Parts[k].src)
    scene={id,poster:r.lesson?r.lesson.ms+350:r.intro?720:2800,end:r.lesson?r.lesson.ms+750:4800}
   }
   const time=scene.id==='props'?0:scene.poster
   Object.assign(v,{kind:'game',game:g,scene,time,o:{...o,...g.e.o},art:g.art})
   if(scene.trial)v.trial=B16.trial(g)
  }
  await Promise.all(tasks)
  v.bytes=0
  for(const img of cache.values()){const p=await img;v.bytes+=p.width*p.height*4}
  return v
 }
 root.Routes17={pages,pagesById,preset,load,Q,M}
})(globalThis)
