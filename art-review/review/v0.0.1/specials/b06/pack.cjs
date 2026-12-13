'use strict'
const Zip=require('jszip'),check=require('./check.cjs')
const {fs,local,file,bytes,save,hash,assert,get,json,csv,rows}=require('./common.cjs')
function flow(){
 const data=get('manifest'),fx=rows('../../final/coverage').filter(r=>r[1]==='B06'),scenes=get('scenes'),catalog=rows('../../b06/goods')
 const themes={
  'ENV-01':['promo-five','礼盒第五列、胶带与夹取退让'],
  'ENV-02':['fresh-twin','六列双带、薄荷篷和鲜活面单'],
  'ENV-03':['night-open','灯串、摩天轮与前景盲盒。再看临界警报'],
  'ENV-04':['mega-arrival','取货臂、周转筐与前景奶茶。再看末关发货'],
  'ENV-05':['modes-easy','左上主题识别章。对照每日四种其他主题'],
  'ENV-06':['modes-heavy_express','切换入口、暂停和结束，五种每日挑战逐一查看'],
  'ENV-07':['modes-mild','核对悠闲、舒缓、轻快三档，分别查看模式卡与局内']
 }
 const list=[['编号','项目','分组','回放','定位毫秒','复核要点','状态','仓库原稿']]
 const sets=['promo-five','fresh-twin','night-open','mega-arrival']
 for(const [key,,name,status,,,,src]of fx){
  let ids=[],hint=''
  if(themes[key]){
   ids=[themes[key][0]];hint=themes[key][1]
  }else if(key.startsWith('CAT-')){
   ids=sets.filter(k=>getEntry(k).o.rack.labels.includes(name))
   hint='确认列牌与对应包裹的图形、文字及颜色'
  }else{
   const slots=catalog.filter(r=>r[0]===key)
   assert(slots.length&&slots.every(r=>r[1]===name),key)
   ids=slots.map(r=>r[4]);hint=slots.map(r=>r[2]+'选「'+name+'」送至'+r[3]).join(' / ')
  }
  assert(ids.length,name)
  list.push([key,name,ids.map(k=>getEntry(k).group).join(' / '),ids.map(k=>scenes[k].title).join(' / '),ids.map(k=>scenes[k].ms).join(' / '),hint,status,src])
 }
 function getEntry(k){
  const s=scenes[k]
  return data.entries.find(e=>e.group===s.group&&e.family===s.family)
 }
 assert.equal(list.length,91);csv('flow',list)
}
async function main(){
 flow()
 const d=get('delivery'),zip=new Zip()
 function add(n,data){
  assert(!n.includes('..')&&!n.startsWith('/')&&!zip.file(n)&&!n.includes('/plates/'))
  zip.file(n,data,{date:new Date('2026-12-13T00:00:00Z'),compression:/\.(js|html|json|csv|txt)$/.test(n)?'DEFLATE':'STORE'})
 }
 for(const [f,r]of Object.entries(d.assets)){
  const buf=fs.readFileSync(local(f));assert.equal(hash(buf),r.sha256);add(f,buf)
 }
 for(const f of ['effects.js','gallery.js','draw.js','scenes.json','delivery.json','textures.csv','resolution.csv','flow.csv','budgets.csv','verification.json','states.json','goods.csv','wind.json','browser.json','movie.json','masters/index.json','proof/viewer.png'])add(f,bytes(f))
 for(const name of ['themes','shelves','peak','daily','relax','cards','goods']){
  const f='proof/'+name+'.png';add(f,bytes(f))
 }
 for(const name of fs.readdirSync(file('proof/phones'))){
  assert(name.endsWith('.png')&&get('scenes')[name.slice(0,-4)])
  const f='proof/phones/'+name;add(f,bytes(f))
 }
 for(const r of get('movie')){
  const f='proof/'+r.name+'.mp4';add(f,bytes(f))
 }
 const js=bytes('viewer.js').toString().replace("root='../../../../../'","root='./'")
 assert(!js.includes('../'))
 add('viewer.js',js)
 add('index.html',bytes('index.html').toString().replace('README.md','readme.txt'))
 add('readme.txt','\ufeff'+[
  '驿站不慌　B06　主题驿站分层校样　v0.0.1　微信与抖音竖屏',
  '完整解压后打开 index.html，在 22 个场景间切换。鲜活、夜市和云仓可换商品，列数较少时只展示对应商品。每日和解压另有三种卡面。',
  '点时间轴、播放或关键帧回到分拣。营业动效沿用 B12 指定窗口，低动效和临界警报时保持静止。页面仅用于离线评审。',
  'flow.csv 是 90 项复核表。goods.csv 给出商品、列名与图集取图坐标。仓库原稿路径仅供追溯。',
  'proof 目录含三段短片、分层及商品总览、四档对照。masters 内为 24 份静帧 ORA，索引包含各片位置与时间。',
  'gallery.js 记录分层和回放数据，delivery.json 按轨道与屏幕下标列出包内纹理。预算包括校样所需图像，实际性能和真机体验尚待验收。'
 ].join('\r\n'))
 for(const t of get('masters/index'))add(t.file,bytes(t.file))
 const data=await zip.generateAsync({type:'nodebuffer'}),z=await Zip.loadAsync(data,{checkCRC32:true})
 for(const [f,t]of Object.entries(d.assets))assert.equal(hash(await z.file(f).async('nodebuffer')),t.sha256)
 for(const t of get('masters/index'))assert.equal(hash(await z.file(t.file).async('nodebuffer')),t.sha256)
 for(const r of get('movie'))assert.equal(hash(await z.file('proof/'+r.name+'.mp4').async('nodebuffer')),r.sha256)
 const run=await check(z)
 const name='B06-v0.0.1.zip'
 save(name,data)
 const row={name,bytes:data.length,sha256:hash(data),textures:Object.keys(d.assets).length,crc:true,run}
 json('package-check',row);console.log(row)
}
main().catch(e=>{console.error(e);process.exitCode=1})
