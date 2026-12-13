'use strict'
const Zip=require('jszip'),check=require('./check.cjs')
const {fs,local,file,bytes,save,hash,assert,get,json,csv,rows}=require('./common.cjs')
function flow(){
 const fx=rows('../../final/coverage').filter(r=>r[1]==='B05'),scenes=get('scenes')
 const points=[
  ['special-large','对照末格发货与打包台缩格，核对展开后不挤压面单。'],
  ['wrap-manual','护角和杯形标清楚，加固时仍能读出分区。'],
  ['special-scan','遮挡期间不提前出现答案。'],
  ['stations-weigh','上秤时物件在秤盘内，未提前加分。'],
  ['stations-rush','拖起仍可读秒，检查时钟、指引和包裹。'],
  ['stations-returns','退货袋只进入异常箱。'],
  ['dispatch-vip','皇冠不裁边，锁列有区别。'],
  ['stations-busy','新件退回，秤上原件留住。'],
  ['stations-reject','普通件遭拒收，筐内数量不增加。'],
  ['wrap-blocked','拒收后加固，连点不重复发货。'],
  ['special-scan','从遮挡跳到显形，对照自动显形轨道。'],
  ['stations-lock','看等待、解锁、转入和落格，区分秤忙。'],
  ['stations-delay','急件超时撤影，对照退货签贴近箱口。'],
  ['dispatch-gold','满列奖励合签，皇冠件与普通件可辨。'],
  ['dispatch-breath','停带、急件与加倍时间分开显示。'],
  ['dispatch-clear','选列时锁列保留，推荐与确认能区分。'],
  ['dispatch-helper','观察帮手与手中包裹的遮挡关系。'],
  ['dispatch-clerk','工牌保留，店员转入与帮手夹取不同。'],
  ['dispatch-urge','催件铃和锁扣可独立隐藏。'],
  ['dispatch-stall','车辆抛锚与停带、复驶节奏一致。'],
  ['dispatch-group','对照无效团购，锁列不误发。'],
  ['lessons-first','目标高亮与教学条避开可投放区。'],
  ['lessons-lower','双带先下后上，复看上带练习。'],
  ['dispatch-rescue','对照每日救场，确认、等待和清带按序，均为模拟。']
 ]
 assert.equal(fx.length,points.length)
 csv('flow',[['编号','项目','轨道','选择回放','定位毫秒','核对要点','状态','仓库原稿'],...fx.map((r,i)=>{
  assert.equal(r[0],'SPEC-'+String(i+1).padStart(2,'0'))
  const [id,hint]=points[i],s=scenes[id]
  return [r[0],r[2],id,s.title,s.ms,hint,r[3],r[7]]
 })])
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
 for(const f of ['effects.js','gallery.js','draw.js','scenes.json','delivery.json','textures.csv','resolution.csv','flow.csv','budgets.csv','verification.json','states.json','browser.json','movie.json','masters/index.json','proof/viewer.png'])add(f,bytes(f))
 for(const name of ['parcels','events','stations','lessons']){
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
  '驿站不慌　B05　特殊包裹与设备　v0.0.1　独立美术评审',
  '完整解压后打开 index.html。38 段动作可选屏幕、普通或低动效、时间轴和单层开关。仅底景保留空柜、道具底板和静物。',
  'proof 内有四组分层总览、15 份四屏对照、三段原速短片。flow.csv 按 SPEC 编号列出轨道、时间点和复核要点。',
  'masters 内 16 份 ORA 为 390 × 845 双倍像素静帧，图层位置和时间点见 masters/index.json。显示内容因轨道和时刻而异。',
  'gallery.js 含场景、绘制源区和落点，effects.js 含各组离线回放。delivery.json 给出按轨道和屏幕下标读取的去重纹理路径，均从包根目录开始。',
  '原图路径与原稿列只用于工程追溯。解码估算不含画布、缓存或图集。救场仅为模拟。未接入游戏，未验收微信或抖音真机。'
 ].join('\r\n'))
 for(const t of get('masters/index'))add(t.file,bytes(t.file))
 const data=await zip.generateAsync({type:'nodebuffer'}),z=await Zip.loadAsync(data,{checkCRC32:true})
 for(const [f,t]of Object.entries(d.assets))assert.equal(hash(await z.file(f).async('nodebuffer')),t.sha256)
 for(const t of get('masters/index'))assert.equal(hash(await z.file(t.file).async('nodebuffer')),t.sha256)
 for(const r of get('movie'))assert.equal(hash(await z.file('proof/'+r.name+'.mp4').async('nodebuffer')),r.sha256)
 const run=await check(z)
 const name='B05-v0.0.1.zip'
 save(name,data)
 const row={name,bytes:data.length,sha256:hash(data),textures:Object.keys(d.assets).length,crc:true,run}
 json('package-check',row);console.log(row)
}
main().catch(e=>{console.error(e);process.exitCode=1})
