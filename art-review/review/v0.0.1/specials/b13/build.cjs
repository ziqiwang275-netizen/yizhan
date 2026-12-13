'use strict'
const {fs,path,assert,read,version,prefix,local,json,output,csv,hash,groups,sum,inventory}=require('./inventory.cjs')
const {classify,items,categories,goods,refs,home}=require('./rules.cjs')
const {atlases}=json('atlas/atlases'),{scenes}=json('scenes/scenes')
const fp=new Map(json('fingerprints').map(f=>[f.path,f]))
const ids=new Map(items.map(i=>[i[0],i]))
const slices=groups(atlases.flatMap(a=>a.slices.map(s=>({...s,atlas:a.path}))),s=>s.source)
const comps=read('B01','foundation/source/components')
const all=inventory().map(r=>{
 const uses=slices.get(r.path)||[]
 const v={...r,...fp.get(r.path),...classify(r,uses),slices:uses.map(t=>t.atlas+'#'+t.id)}
 assert(v.sha256&&v.sha256===hash(fs.readFileSync(local(r.path))),r.path+' 请重新运行 inventory.cjs')
 if(v.source)assert(fs.existsSync(local(v.source)),v.source)
 for(const id of v.ids)assert(ids.has(id),id)
 if(v.kind==='候选'){
  assert(v.bitmap&&v.ids.length&&v.source&&Math.max(v.w,v.h)<=2048,v.path)
  v.placement=v.source
  if(v.file.startsWith('foundation/png/')){
   v.slice=comps[path.posix.parse(v.file).name]?.slice?.join(',')
   v.placement=prefix('B01')+'foundation/source/components.json'
  }
  if(v.file==='mobile/parts/button.png'){
   v.slice='横向两端各约182';v.display='266–342 宽';v.placement=prefix('B01')+'mobile/README.md'
  }
  if(v.file==='mobile/parts/box_micro.png'){
   v.pivot='中心198,198 落点198,353 px';v.display='双带40–48 六列36–43 宽';v.placement=prefix('B01')+'mobile/README.md'
  }
  if(v.batch==='B02')v.placement=prefix('B02')+'mobile/inventory.json'
  if(v.batch==='B04'&&v.file.startsWith('actor/'))v.pivot='整体底中，分件用950×824局部坐标'
  if(v.scope==='图鉴'){
   v.pivot='0.5,0.5';v.placement=prefix('B08')+'catalog/source/scene.js'
  }
  if(!v.pivot&&v.refs.length)v.pivot='随绘制器定位'
  assert(fs.existsSync(local(v.placement)),v.placement)
 }
 return v
})
const rows=new Map(all.map(r=>[r.path,r]))
const selected=all.filter(r=>r.kind==='候选')
const alt=all.filter(r=>r.kind==='变体备选')
const csvPath=(c,s)=>c.map(v=>v[s]).join(' | ')
const tag=txt=>txt.join('、')
const same=[...groups(all,r=>r.visual).values()].filter(g=>g.length>1)
const order=r=>r.kind==='候选'?0:r.path.includes('/mega/')?4:r.path.includes('/fresh/market/')?1:2
const dup=[]
for(const [i,g] of same.entries()){
 const id='D'+String(i+1).padStart(2,'0'),type=g.every(r=>r.sha256===g[0].sha256)?'文件相同':'可见像素相同'
 const [first,...rest]=g.slice().sort((a,b)=>order(a)-order(b)||a.bytes-b.bytes)
 assert(g.filter(r=>r.kind==='候选').length<=1,'候选重复 '+id)
 for(const f of g){f.duplicate=id;f.canonical=first.path}
 const action=first.kind==='候选'?'优先引用候选，保留原图和语义':first.kind==='评审专用'||first.kind==='场景合成参考'?'仅评审，保留窗口与状态':'可共用制作输入，保留主题与落点'
 dup.push([id,type,first.path,csvPath(rest,'path'),g.length,first.w,first.h,sum(rest,'bytes'),sum(rest,'rgba8'),action])
}
csv('duplicates',[['组','判断','优先引用或比对基准','其余路径','文件数','宽','高','额外源文件字节','重复矩形解码字节','处理建议'],...dup])
const allTable=[['规范版本','批次','文件路径','原分组','交付分类','用途或排除依据','像素宽','像素高','文件字节','单层RGBA8字节','文件SHA256','可见像素指纹（仅同尺寸）','重复组','比对基准','图集引用','源稿或依据']]
for(const r of all)allTable.push([version,r.batch,r.path,r.group,r.kind,r.why,r.w,r.h,r.bytes,r.bitmap?r.rgba8:'',r.sha256,r.visual,r.duplicate,r.canonical,tag(r.slices),r.source])
csv('files',allTable)
const fields=['版本','原批次','关联条目（非签收）','用途','交付分类','路径','说明','原图或导出依据','宽px','高px','文件字节','RGBA8字节','透明边距LTRB','锚点或定位方式','手机逻辑尺寸','切分保护LTRB或说明','定位依据','其他图集中的用途','程序绘制引用','变体组','文件SHA256']
function candidate(r){
 return [version,r.batch,tag(r.ids),r.scope,r.kind,r.path,r.why,r.source,r.w,r.h,r.bytes,r.rgba8,r.trim?.join(',')||r.note,r.pivot||'待确认',r.display||(r.atlas?'逐片核对':'待补测'),r.slice||(r.atlas?'见 atlas/slices.csv':'未登记，保持原画布'),r.placement,tag(r.slices),r.refs.map(t=>t.file+'#'+t.key).join(' | '),r.variant,r.sha256]
}
csv('candidates',[fields,...selected.map(candidate)])
csv('alternates',[fields,...alt.map(candidate)])
const cross=read('B06','mega/checks/reuse')
const topic=new Map(categories.filter(c=>!c.reuse).map(c=>[c.id,c]))
const sameId=categories.filter(c=>c.reuse&&c.id.startsWith('ITEM-'))
for(const x of cross){
 const a=sameId.find(t=>t.id===x.id)
 assert(a&&a.category===x.now&&a.original===path.posix.join(prefix('B06'),'mega',x.file))
 assert.equal(rows.get(a.original).sha256,x.sha256)
}
assert.equal(sameId.length,cross.length)
csv('themes',[['主题','条目','名称','本主题类别','首次类别','复用图形','分类变化','分层稿','手机独立变体','主题合成件','合成件切片引用'],...categories.map(t=>{
 const origin=topic.get(t.id)
 return [t.theme,t.id,t.name,t.category,origin.category,t.reuse?'是':'否',t.category===origin.category?'无':'保留新分类和投放区',t.ora,t.variant,t.composite,tag(rows.get(t.composite).slices)]
})])
// Report every source item, including assets implemented as drawing logic or composite previews.
const assemblies=require('./assemblies.cjs')
const coverage=[['编号','批次','名称','原状态','源稿或绘制器','校样','关联独立候选','互斥变体','图集切片或组合输入','处理方式']]
for(const [id,b,name,status,,,proof,source] of items){
 for(const f of [proof,source])assert(fs.existsSync(local(f)),f)
 const files=selected.filter(r=>r.ids.includes(id)||r.refs.some(t=>t.id===id))
 const vars=alt.filter(r=>r.ids.includes(id))
 const look=categories.filter(t=>t.id===id)
 const links=new Set(look.flatMap(t=>[...rows.get(t.composite).slices,...rows.get(t.variant).slices]))
 const how=links.size?'按主题取图集，保留独立分件供重组':files.length?'有直接关联，仍须核定组合与状态':vars.length?'保留变体，按用途择一':assemblies.get(id)?.join(' · ')
 assert(how,'缺少非纹理交付分类 '+id)
 coverage.push([id,b,name,status,source,proof,csvPath(files,'path'),csvPath(vars,'path'),tag([...links]),how])
}
csv('coverage',coverage)
const costs=list=>({files:list.length,bytes:sum(list,'bytes'),rgba8:sum(list,'rgba8')})
const budget=(list,by)=>Object.fromEntries([...groups(list,r=>r[by])].map(([k,g])=>[k,costs(g)]))
const batches=budget(selected,'batch'),scopes=budget(selected,'scope'),kinds=budget(all,'kind')
const compare=[
 ['首页手机分件',selected.filter(r=>r.batch==='B02')],
 ['首页分件及无字主按钮',selected.filter(r=>r.batch==='B02'||r.file==='mobile/parts/button.png')],
 ['首页分件及五件通用组件',selected.filter(r=>r.batch==='B02'||['mobile/parts/button.png','foundation/png/secondary_up.png','foundation/png/secondary_selected.png','foundation/png/secondary_down.png','foundation/png/paper.png'].includes(r.file))],
 ['首页分件及全部通用界面',selected.filter(r=>r.batch==='B02'||r.scope==='通用界面')]
]
const cap=3200000
const startup=compare.map(([name,list])=>({name,...costs(list),headroom:cap-sum(list,'bytes'),paths:list.map(r=>r.path)}))
const totals=[['统计口径','组别','文件数','文件字节','RGBA8字节','RGBA8 MiB','距主包3.2MB目标剩余字节（仅首页组合）']]
for(const [axis,data] of [['交付分类',kinds],['候选按批次',batches],['候选按用途',scopes],['首页选材试算',Object.fromEntries(startup.map(s=>[s.name,s]))]]){
 for(const [name,d]of Object.entries(data))totals.push([axis,name,d.files,d.bytes,d.rgba8,(d.rgba8/1048576).toFixed(2),d.headroom])
}
csv('budgets',totals)
// Map offline draw sources onto their possible delivery equivalents. Never silently count a baked scene as a runtime sprite.
const conversions=new Map(home.map(t=>[prefix('B02')+t.from,prefix('B02')+t.src]))
for(const t of categories)conversions.set(t.original,t.variant)
const use=[['场景','窗口','当前引用','处理','推荐路径','切片','仍需匹配']]
const plans=[]
for(const s of scenes){
 const target=new Set(),defer=new Set(),requested=({night:'夜市潮玩',daily:'超级云仓',daily_night_rush:'电商大促',daily_return_storm:'电商大促',daily_scan_mystery:'夜市潮玩',daily_dual_turbo:'同城鲜活'})[s.id]
 const theme=atlases.find(a=>a.theme===requested)
 for(const p of s.files){
  const raw=rows.get(p)
  assert(raw,p)
  let r=raw,action='沿用',left='',id=''
  if(r.kind!=='候选'&&conversions.has(p)){r=rows.get(conversions.get(p));action='优先用手机导出';left='核对比例与色差'}
  if(r.kind!=='候选'&&r.canonical&&rows.get(r.canonical).kind==='候选'){r=rows.get(r.canonical);action='共用相同文件'}
  if(r.kind!=='候选'){
   const options=slices.get(r.path)||[]
   const part=options.find(t=>t.atlas===theme?.path)||options.find(t=>t.atlas.startsWith(prefix('B03')))||options[0]
   if(part){
    r=rows.get(part.atlas);id=part.id;action='引用图集，整页去重';left='核对缩小后的识别度与锚点'
   }
  }
  if(r.kind!=='候选'){
   action='保留待拆层';defer.add(p);left='合成参考须回查原始分层，不能直接入包'
   assert.equal(raw.kind,'场景合成参考',p)
  }else target.add(r.path)
  use.push([s.id,s.window,p,action,defer.has(p)?'':r.path,id,left])
 }
 const list=[...target].map(p=>rows.get(p))
 plans.push({id:s.id,window:s.window,...costs(list),candidates:[...target],pending:[...defer]})
}
csv('routes',use)
output('routes',plans)
const pending=groups(plans.flatMap(s=>s.pending.map(file=>({file,id:s.id,window:s.window}))),v=>v.file)
csv('pending',[['原始参考图','涉及场景','窗口','源图字节','源RGBA8字节','后续拆分处理'],...[...pending].map(([p,uses])=>{
 const r=rows.get(p)
 const name=path.posix.parse(p).name
 const next=({normal:'上下数值带分开并保留偏移，见 scenes/home-bands.csv',alerts:'红点依附入口，清空态无需纹理',back:'按街景、店内和陈设分层',front:'复用柜台和前景，评估合成缓存',leaf:'与首页叶片分件复核裁切',challenge:'模式卡按状态排版，文案分离',start:'引用主按钮，按下态和文字分离'})[name]||'拆分窗景、货架和工位，避免打包关卡整屏底图'
 return [p,tag(uses.map(u=>u.id)),uses[0].window,r.bytes,r.rgba8,next]
})])
const clip=atlases.flatMap(a=>a.slices),sames=[...groups(clip,s=>s.duplicateGroup).values()]
const stats={version,files:all.length,items:items.length,kinds,batches,scopes,primary:costs(selected),startup,
 duplicate:{binary:dup.filter(g=>g[1]==='文件相同').length,pixelOnly:dup.filter(g=>g[1]!=='文件相同').length,extraFiles:dup.reduce((n,g)=>n+g[4]-1,0),rawBytes:dup.reduce((n,g)=>n+g[7],0)},
 atlas:{...costs(atlases),slices:clip.length,duplicateGroups:sames.length,extra:sames.reduce((n,g)=>n+g.length-1,0)},
 metadata:{fixedOrByRenderer:selected.filter(r=>r.pivot).length,display:selected.filter(r=>r.display).length,slice:selected.filter(r=>r.slice).length},
 scenarios:{count:scenes.length,frames:sum(scenes,'frames'),references:use.length-1,unresolved:[...new Set(plans.flatMap(p=>p.pending))].length},
 themes:{ids:topic.size,uses:categories.length,shared:sameId.length,reclassified:cross.filter(x=>x.old!==x.now).length}}
output('summary',stats)
console.log(stats.primary,stats.duplicate,stats.metadata,stats.scenarios,stats.themes,stats.atlas)
