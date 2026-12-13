'use strict'
// A recommendation per physical file. Entries here never rewrite the master CSV.
const {fs,path,assert,folder,read,prefix,input,local}=require('./inventory.cjs')
const join=path.posix.join
const items=input('items'),sourceOf=new Map(items.map(i=>[i[7],i[0]]))
const icon=read('B01','foundation/inventory').components
const home=read('B02','mobile/inventory').assets
const scripts=[
 ['B04','actor/shift','FX-16'],['B04','seal/pack','FX-07'],['B04','meter/meter','FX-15'],['B04','reward/ticket','FX-12'],
 ['B05','fragile/parcel','SPEC-02'],['B05','large/parcel','SPEC-01'],['B05','scan/parcel','SPEC-03'],
 ['B05','urgent/parcel','SPEC-05'],['B05','weigh/device','SPEC-08'],['B05','returns/device','SPEC-09'],
 ['B05','crew/art','SPEC-17'],['B05','crown/art','SPEC-07'],['B05','guide/teach','SPEC-23'],['B05','mark/teach','SPEC-23'],
 ['B08','station/source/chrome','META-01']
]
const refs=new Map()
for(const [b,name,id]of scripts){
 const file=prefix(b)+name+'.js'
 for(const [key,rel]of Object.entries(require(local(file)).files)){
  const target=join(path.posix.dirname(file),rel)
  assert(fs.existsSync(local(target)),target)
  if(!refs.has(target))refs.set(target,[])
  refs.get(target).push({file,key,id})
 }
}
const categories=[],goods=new Map()
for(const [dir,theme,env]of [['','电商大促','ENV-01'],['fresh/market/','同城鲜活','ENV-02'],['night/','夜市潮玩','ENV-03'],['mega/','超级云仓','ENV-04']]){
 const p=read('B06',dir+'source/parts')
 for(const v of [...p.sources,...p.items||[]]){
  const isItem=v.id.startsWith('ITEM')
  const base=prefix('B06')+dir
  const original=join(base,isItem?v.dir+'/png/'+v.key+'.png':v.icon)
  const variant=original.replace('/png/','/mobile/'),ora=original.replace('/png/','/source/').replace('.png','.ora')
  const composite=join(base,isItem?'packages/'+v.key+'.png':v.tag||v.testSign)
  for(const f of [original,variant,ora,composite])assert(fs.existsSync(local(f)),f)
  const record={theme,env,id:v.id,name:v.name||v.label,category:v.label,variant,ora,original,composite,reuse:goods.has(variant)}
  categories.push(record)
  if(!goods.has(variant))goods.set(variant,record)
 }
}
const names={B01:'基础',B02:'首页',B03:'局内',B04:'发货与反馈',B05:'特殊件与装置',B06:'主题',B07:'流程',B08:'经营与图鉴'}
function classify(r,slices){
 const {file:f,batch:b,path:p,group:g}=r,base=prefix(b)
 const stem=path.posix.parse(f).name
 const source=rel=>base+rel
 const ref=refs.get(p)||[]
 const result=(kind,why,ids='',origin='',extra={})=>({kind,why,ids:ids?ids.split(','):[],source:origin,scope:names[b],refs:ref,...extra})
 const take=(...args)=>result('候选',...args)
 const alt=(...args)=>result('变体备选',...args)
 const keep=(...args)=>result('制作分件',...args)
 const proof=why=>result('评审专用',why)
 if(!r.bitmap||g==='源稿或模板')return r.ext==='mp4'?proof('动作校样，不作贴图'):result('源稿与模板','保留可编辑稿及复建输入')
 if(r.note==='全透明')return proof('无提醒状态，仅保留位置和状态定义')
 if(g==='手机图集'){
  const id=b==='B03'?'PLAY-02,PLAY-05,PLAY-10,PLAY-12,PLAY-13,PLAY-14':b==='B07'?'FLOW-01,FLOW-02':
   f.startsWith('modes/')?'ENV-06':f.startsWith('fresh/')?'ENV-02':f.startsWith('night/')?'ENV-03':f.startsWith('mega/')?'ENV-04':'ENV-01'
  const scope=b==='B07'?'选关':b==='B03'?'局内':f.startsWith('modes/')?'每日与解压':categories.find(c=>c.env===id).theme
  return take(b==='B07'?'四档互斥，只选当前窗口':'图集按入口引用，不再叠加切片原图',id,'art-review/review/v0.0.1/specials/b13/atlas/atlases.json',{scope,pivot:'图集左上，切片另表',variant:b==='B07'?'选关窗口':'',atlas:true})
 }
 if(g==='合成图层')return result('场景合成参考','固定窗口的评审底图或图层，保留分层导出需求')
 if(b==='B01'){
  const m=icon.find(c=>'foundation/'+c.file===f)
  if(m){
   const fn=f==='foundation/lighting/png/counter.png'?alt:take
   return fn(fn===alt?'完整柜台与前后分层二选一':'通用界面与光影，按需取用',m.id,source('foundation/'+m.source),{scope:'通用界面',pivot:m.anchor?.join(','),slice:m.slice?.join(','),display:m.displayWidth?.join('–')+' 宽'})
  }
  if(f==='mobile/parts/button.png')return take('手机主按钮，高清母版单独保留','BASE-05',source('source/base_05_button.ora'),{scope:'通用界面',pivot:'0.5,0.5'})
  if(f==='mobile/parts/box_micro.png')return take('窄格简化纸箱','BASE-11',source('source/base_11_box.ora'))
  if(f==='png/parts/play.png')return take('每日和弹窗的按钮图标','BASE-05',source('source/base_05_button.ora'),{scope:'通用界面'})
  if(f.startsWith('mobile/parts/'))return alt('静态阿柴或整柜，优先用相应动态分件',stem.startsWith('achai')?'BASE-09':'BASE-12',source('mobile/README.md'))
  if(f.startsWith('png/tiles/'))return take('货架九块按布局重组，不与整柜重复计','BASE-12',source('README.md'),{scope:'局内'})
  if(f==='png/button.png')return keep('超 2048 高清母版，使用 mobile/parts/button.png','BASE-05')
 }
 if(b==='B02'){
  const m=home.find(a=>a.src===f)
  if(m){
   const ids=m.src.includes('/actor/')?'HOME-07,HOME-13':({canopy:'HOME-03',leaves:'HOME-06',sign:'HOME-04',stockroom:'HOME-05',street:'HOME-01',van_far:'HOME-02',vine:'HOME-06',cash:'HOME-08',heart:'HOME-08',star:'HOME-08',book:'HOME-11',calendar:'HOME-11',upgrade:'HOME-11'})[stem]||'HOME-06'
   return take('首页手机分件，沿用原排版比例',ids,source(m.from),{display:m.logicalPx.join('–')+' '+(m.layout==='width'?'宽':m.layout.includes('actor/')?'整角色参考':'适配框'),scope:'首页'})
  }
  if(f==='actor/hold.png')return alt('静态抱箱与九件待机互斥','HOME-07',source('source/home.ora'))
  if(f.includes('motion'))return proof('动作前后对照，仅作评审')
 }
 if(b==='B03'){
  if(f.startsWith('packages/'))return take('第 56 关与教学直接读取的带面单箱',stem.startsWith('fresh')?'PLAY-03':'PLAY-06',source('source/play.cjs'),{pivot:'带上中心，入柜底中'})
  if(f==='props/breath_clay.png')return take('喘息底板，与沙漏图标共同绘制','PLAY-12',source('source/breath.js'))
  if(f.startsWith('actor/stamp_'))return take('与 B04 发货共用','PLAY-11',source('actor/source/stamp.cjs'))
  if(/^actor\/.+_left\.png$/.test(f))return alt('反向角色，按朝向选用','PLAY-10',source('actor/source/build.cjs'))
  if(f.startsWith('props/')&&!slices.length)return alt('拆分动作件，先核 B05 的动态装置','PLAY-14',source('source/atlas.cjs'))
 }
 if(b==='B04'&&f.endsWith('crown_demo.png'))return keep('演示占位，使用 B05 的 VIP 正式候选')
 if((b==='B04'||b==='B05')&&ref.length){
  const ids=ref.map(t=>t.id)
  if(f==='weigh/png/heavy.png')ids.push('SPEC-04')
  if(f==='returns/png/mail.png')ids.push('SPEC-06')
  return take('绘制器直接引用，保留原画布与局部原点',[...new Set(ids)].join(','),ref[0].file)
 }
 if(b==='B05'&&f.includes('/png/'))return proof('静态过程样片或组合示意，装置由绘制器分件构成')
 if(b==='B06'){
  if(goods.has(p)){
   const a=goods.get(p)
   if(a.id.startsWith('CAT'))return alt('分类图标备用，主题图集已有符号；每日可按需单取',a.id,a.ora,{scope:a.theme})
   return alt('144 单品用于重组；不与主题整箱切片同时计入',a.id,a.ora,{scope:a.theme})
  }
  if(f.startsWith('afternoon/mobile/'))return take('大促窗景独立道具','ENV-01',source('afternoon/source/afternoon.ora'),{scope:'电商大促'})
  if(f.includes('signs/mobile/')){
   const fresh=f.startsWith('fresh/')
   return take('主题窗景道具，随场景使用',fresh?'ENV-02':'ENV-04',source(f.replace('/mobile/','/source/').replace('.png','.ora')),{scope:fresh?'同城鲜活':'超级云仓'})
  }
  if(/^modes\/(badges|relax)\/mobile\//.test(f))return take('模式标记或档位专用件',f.includes('relax')?'ENV-07':'ENV-05',source(f.replace('/mobile/','/source/').replace('.png','.ora')),{scope:'每日与解压'})
  if(/^(?:fresh\/market\/)?parts\/(paper|plaque)_/.test(f)&&!slices.length)return alt('改类或每日独立绘牌时使用，先查图集可用性','ENV-06',source('modes/source/render.cjs'))
  if(/\/png\//.test(f)||/^modes\/relax\/cards/.test(f))return keep('合成母图或制卡输入，优先手机分件或图集')
 }
 if(b==='B07'){
  const scope=f.startsWith('levels/')?'选关':f.startsWith('dialogs/')?'弹窗':'结算'
  if(f.includes('/mobile/')||f.startsWith('results/actor/')){
   const id=scope==='选关'?(f.includes('marks')?'FLOW-01':'FLOW-03'):scope==='结算'?(f.includes('actor/')?'FLOW-13':'FLOW-08'):f.includes('rescue')?'FLOW-06':f.includes('signs')?'FLOW-07':'FLOW-04,FLOW-05'
   const ora=f.replace('/mobile/','/source/').replace('.png','.ora')
   return take('独立分件，按界面与状态选用',id,source(fs.existsSync(local(source(ora)))?ora:f.split('/')[0]+'/source/render.cjs'),{scope})
  }
 }
 if(b==='B08'){
  if(/^book\/(card|lock|detail)\//.test(f)){
   const ora=source('book/source/'+stem+'.ora'),role=f.split('/')[1]
   return take(({card:'已收集卡面',lock:'未收集剪影',detail:'仅在打开详情时取当前条目'})[role],sourceOf.get(ora),ora,{scope:'图鉴',variant:stem})
  }
  if(f.startsWith('station/mobile/')){
   const ora=source('station/source/'+stem+'.ora')
   return take('经营设施或段位章',sourceOf.get(ora)||'META-14',ora,{scope:'经营'})
  }
  if(f.includes('/png/'))return keep('合成母图，沿用手机小图')
 }
 if(slices.length)return result('图集输入','已收进图集，保留原图用于重建')
 if(g==='造型与分件')return keep('制作或拆分素材，保留源文件')
 if(g==='手机分件')throw new Error('未分组的手机分件 '+p)
 return proof('整屏、姿态校样或对照，排除在候选之外')
}
module.exports={classify,items,categories,goods,refs,home}
