'use strict'
const {assert,doc,csv,out,unique,windows,sum,p1,mib}=require('./source.cjs')
const {atlas,report,scenes,home,plates,requested,ambient,inline}=require('./inputs.cjs')
const catalog=doc('catalog'),replay=doc('replay'),bindings=catalog.bindings
const pool=new Map([...catalog.items,...catalog.extras].map(r=>[r.file,r]))
const old=new Map([...pool,...p1.map(p=>[p.path,p])])
for(const [id,r]of inline())old.set(id,{bytes:r.buf.length,rgba8:r.w*r.h*4})
const folder=ids=>unique(ids.flatMap(f=>{assert(bindings[f],f);return bindings[f]}))
function take(files,index=pool){
 files=unique(files)
 const records=files.map(f=>{assert(index.has(f),f);return index.get(f)})
 return {count:files.length,bytes:sum(records,'bytes'),rgba8:sum(records,'rgba8'),files}
}
const metrics=a=>[a.count,a.bytes,a.rgba8]
const base=report.rows,artGoal=3200000,night=atlas.sources.find(r=>r.theme==='夜市潮玩')
const join=a=>a.join(' | ')
const equal=(a,b)=>a.id===b.id&&a.window===b.window
const matchFile=r=>atlas.slots.find(s=>s.key===r.visible)
const overlaps=catalog.items.filter(matchFile).map(r=>({file:r.file,slot:matchFile(r),bytes:r.bytes,rgba8:r.rgba8}))
assert(overlaps.every(o=>pool.get(o.file).usage==='daily'))
const layers=ambient().map(r=>{
 const texture=take(folder(r.files))
 return {...r,...texture,total:texture.rgba8+r.cache}
})
const variants={daily:'mega',daily_night_rush:'promoNight',daily_scan_mystery:'night',daily_dual_turbo:'freshNight',night:'night'}
function evaluate(s){
 const {id,window,title}=s,b=base.find(r=>equal(r,s)),raw=requested(s),before=take(raw,old)
 assert.deepEqual([before.count,before.bytes,before.rgba8+b.afterCache],[b.afterCount,b.afterBytes,b.afterRGBA8],title)
 const data=take(folder(raw)),[w,h]=window.split('x').map(Number)
 const example=take(data.files.filter(f=>pool.get(f).tier==='校样数字'))
 const pause=b.pause?take(folder(requested(s,'pause'))):null
 if(pause){
  assert.deepEqual(metrics(take(requested(s,'pause'),old)),metrics(b.pause))
  assert.equal(pause.count-data.count,5)
 }
 const opt=layers.find(l=>l.window===window&&l.theme===variants[id])
 const alarm=id==='night'||id==='daily_dual_turbo'
 const extra=opt&&!alarm?opt.total:0
 const status=alarm?'原始警报静景':opt?'待选配':id==='home'?'社区程序绘制':'无对应选配'
 const r={id,title,window,oldCount:before.count,oldBytes:before.bytes,oldRGBA8:b.afterRGBA8,oldCache:b.afterCache,
  data,example,cache:b.afterCache,retained:data.rgba8+b.afterCache,steady:data.rgba8+b.afterCache,loadPeak:data.rgba8+b.afterCache,
  buffer2x:w*h*16,pause,ambient:opt?.theme,status,extra,preloadedExtra:opt?.total||0}
 if(id==='night'){
  assert.equal(replay.summary.frames,replay.summary.exact)
  assert.equal(night.wasCache,replay.summary.kept)
  assert(night.pages.every(f=>data.files.includes(f)))
  r.steady=data.rgba8-night.rgba8+replay.summary.kept
  r.loadPeak=data.rgba8-night.rgba8+replay.summary.peak
 }
 r.reduction=r.oldRGBA8-r.steady
 if(['six','peak','night'].includes(id)){
  const frame=take(folder(requested(s,'frame')))
  r.frame={...frame,ms:s.maxFrame.ms,low:s.maxFrame.low,steady:frame.rgba8+r.steady-data.rgba8}
 }
 if(id.startsWith('daily')){
  const same=overlaps.filter(o=>data.files.includes(o.file))
  const needed=take(same.map(o=>o.slot.page)),small=take(same.map(o=>o.file))
  r.pageOption={small,needed,increment:needed.rgba8-small.rgba8,bytesDelta:needed.bytes-small.bytes}
 }
 assert(r.steady<=r.loadPeak&&r.loadPeak<=r.retained&&r.retained<=r.oldRGBA8)
 assert(data.bytes<=before.bytes)
 return r
}
const budgets=scenes.map(evaluate)
const states=[],transitions=[]
for(const window of windows){
 const entry=budgets.find(r=>r.window===window&&r.id==='home')
 for(const number of ['normal','large','zero'])for(const mode of ['challenge','dailyRank','dailySeed','relax'])for(const notices of ['alerts','quiet']){
  const keys=['back','leaf','front','start',number,mode,notices]
  const layers=plates.filter(e=>e.type==='home'&&e.window===window&&keys.includes(e.key))
  assert.equal(layers.length,keys.length)
  const data=take(folder([...home.actors.map(a=>a.file),...layers.flatMap(e=>e.files)]))
  if(keys.every(k=>home.defaultKeys.includes(k)))assert.deepEqual(data.files.slice().sort(),entry.data.files.slice().sort())
  states.push({window,number,mode,notices,...data})
 }
 for(const r of budgets.filter(a=>a.window===window&&a.id!=='home')){
  const combined=take([...entry.data.files,...r.data.files])
  transitions.push({window,to:r.id,...combined,shared:entry.data.count+r.data.count-combined.count,
   ifStaged:combined.rgba8+r.loadPeak-r.data.rgba8,ifHeld:combined.rgba8+r.cache,remaining:artGoal-combined.bytes})
 }
}
const highest=(rows,key)=>rows.reduce((a,b)=>a[key]>=b[key]?a:b)
const summary={rows:budgets.length,pauses:budgets.filter(a=>a.pause).length,homeStates:states.length,transitions:transitions.length,
 night:budgets.filter(r=>r.id==='night').length,maxSteady:highest(budgets,'steady').steady,maxLoad:highest(budgets,'loadPeak').loadPeak,
 maxTransition:highest(transitions,'ifStaged').ifStaged,maxHeld:highest(transitions,'ifHeld').ifHeld,
 maxFile:Math.max(...budgets.map(r=>r.data.bytes)),maxJoint:highest(transitions,'bytes').bytes,
 overlap:{count:overlaps.length,bytes:sum(overlaps,'bytes'),rgba8:sum(overlaps,'rgba8')}}
out('budgets',{summary,budgets,overlaps,layers,states,transitions})
csv('budgets',[['场景','尺寸','二期文件数','三期文件数','二期字节','三期字节','二期解码含缓存','三期全部纹理','解包切片缓存','三期全保留','逐页加载峰值','逐页释放后常驻','相比二期少用','常驻MiB','其中校样数字','2倍单显示面另计','首停文件数','首停总字节','首停总RGBA8','环境策略','可选增量含局部缓存','预载即使关闭仍占用','选配常驻含首停','最高采样帧ms','该帧引用数','该帧RGBA8含缓存','引用路径'],
 ...budgets.map(r=>[r.title,r.window,r.oldCount,r.data.count,r.oldBytes,r.data.bytes,r.oldRGBA8,r.data.rgba8,r.cache,r.retained,r.loadPeak,r.steady,r.reduction,mib(r.steady),r.example.rgba8,r.buffer2x,r.pause?.count,r.pause?.bytes,r.pause?.rgba8,r.status,r.extra,r.preloadedExtra,(r.pause?.rgba8??r.steady)+r.extra,r.frame?.ms,r.frame?.count,r.frame?.steady,join(r.data.files)])])
csv('transitions',[['首页同档叠加','目标','共享文件数','合并数','合并字节','对3200000字节差额（不含代码等）','逐页峰值','全部保留','逐页峰值MiB'],...transitions.map(r=>[r.window,r.to,r.shared,r.count,r.bytes,r.remaining,r.ifStaged,r.ifHeld,mib(r.ifStaged)])])
csv('home-states',[['尺寸','数值校样','模式','提示','文件数','文件字节','RGBA8','合计MiB','所需文件'],...states.map(r=>[r.window,r.number,r.mode,r.notices,...metrics(r),mib(r.rgba8),join(r.files)])])
csv('ambient',[['选配主题','尺寸','局部框','文件数','文件字节','纹理RGBA8','3倍缓存张数','缓存RGBA8','合计RGBA8','所需文件'],...layers.map(r=>[r.theme,r.window,r.box,...metrics(r),r.copies,r.cache,r.total,join(r.files)])])
csv('daily-reuse',[['每日单图','仅当同页或对应切片已在内存时复用','xywh','节省文件字节','节省解码字节','像素指纹'],...overlaps.map(r=>[r.file,r.slot.page,r.slot.xywh,r.bytes,r.rgba8,r.slot.key])])
csv('daily-costs',[['每日直进','档位','对应小图数','小图文件字节','小图RGBA8','整页数','整页字节','整页RGBA8','冷启强制整页多用字节','冷启强制整页多用RGBA8'],...budgets.filter(r=>r.pageOption).map(r=>{
 const o=r.pageOption;return [r.id,r.window,...metrics(o.small),...metrics(o.needed),o.bytesDelta,o.increment]
})])
console.log(summary)
console.table(budgets.filter(r=>r.window===windows[2]).map(r=>[r.id,r.data.count,r.data.bytes,mib(r.oldRGBA8),mib(r.steady),mib(r.loadPeak),mib(r.retained),mib(r.extra)]))
