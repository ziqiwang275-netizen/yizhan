'use strict'
const Zip=require('jszip'),check=require('./check.cjs')
const {fs,local,file,bytes,save,hash,assert,get,json,csv,rows}=require('./common.cjs')
function flow(){
 const fx=rows('../../final/coverage').filter(r=>r[1]==='B04')
 const points=[
  ['proof/buttons.mp4','按下、移出与松手分开核对。B11 通用试按另见仓库。'],
  ['dispatch / peak','对照静止与双带提速，来件和滚轮同向。'],
  ['dispatch 450 / 1010','抓取后带上留影，包裹经过列牌时不压字。'],
  ['dispatch 1270 / refill 1560','检查回弹与新件交接。'],
  ['cancel / lock / wrong / teach','原路退回与放错分辨清楚，教学偏放保留引导。'],
  ['wrong 1440 / rush 900','错列、急件与溢出符号可辨。'],
  ['dispatch 1360–1510','关闭封箱与发货签检查空格。'],
  ['dispatch 1270–1630','看合盖、拉带、落章和再抓衔接。'],
  ['dispatch 1510','切低动效，保留读数并去除粒子。'],
  ['dispatch 1510 / flow 1400','发货签与加分提示对准发生列。'],
  ['dispatch 3720 / flow 1000','里程提示不盖住同列发货签。'],
  ['many 1140 / rush 1560','三列并发合签，急件时钟可读。'],
  ['flow 1350 / 7850','检查充能、狂热与尾秒。'],
  ['wave 1400–1930 / peak','换波前后查列牌和夜窗对比。'],
  ['loss 760–3060 / stop 6400','检查警报、超时、复活和喘息。'],
  ['dispatch 1510 / wave 1890','阿柴与投影分开，动作不压住道具。'],
  ['rush 1560 / many 1140','普通及低动效分别查看合签与遮挡。']
 ]
 assert.equal(fx.length,points.length)
 csv('flow',[['编号','项目','查看位置 / 毫秒','核对要点','状态','仓库原稿'],...fx.map((r,i)=>{
  assert.equal(r[0],'FX-'+String(i+1).padStart(2,'0'))
  return [r[0],r[2],...points[i],r[3],r[7]]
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
 for(const f of ['effects.js','gallery.js','draw.js','scenes.json','delivery.json','textures.csv','resolution.csv','flow.csv','budgets.csv','verification.json','browser.json','movie.json','masters/index.json','proof/layers.png','proof/dispatch.mp4','proof/dispatch.png','proof/flow.png','proof/wave.png','proof/rush.png'])add(f,bytes(f))
 add('proof/buttons.mp4',bytes('../../../../B04/v0.0.1/buttons/buttons.mp4'))
 const js=bytes('viewer.js').toString().replace("root='../../../../../'","root='./'")
 assert(!js.includes('../'))
 add('viewer.js',js)
 add('index.html',bytes('index.html').toString().replace('README.md','readme.txt'))
 add('readme.txt','\ufeff'+[
  '驿站不慌　B04　发货与高峰　v0.0.1　离线美术校样',
  '完整解压后打开 index.html。可选 13 段动作、四种屏幕、低动效、空台与单层开关。拖时间轴到起点后从头播放。',
  'proof/dispatch.mp4 为 360 × 640 二倍输出。proof/buttons.mp4 单独回看 FX-01。flow.csv 最后一栏仅供原仓库追溯。',
  'masters 内四份 ORA 为 390 × 845 二倍像素静帧。角色、动画和读数在 effects.js 与 draw.js 绘制。',
  'gallery.js 保存场景、分件源区与落点，路径从包根算起。delivery.json 只列入使用的纹理，按轨道及窗口下标 0–3 查询。',
  '预算按纹理解码 RGBA8 计算，不含画布、缓存和图集开销。原整屏参考与复建工具保留在工程。未接入游戏，未验收真机。'
 ].join('\r\n'))
 for(const t of get('masters/index'))add(t.file,bytes(t.file))
 const data=await zip.generateAsync({type:'nodebuffer'}),z=await Zip.loadAsync(data,{checkCRC32:true})
 for(const [f,t]of Object.entries(d.assets))assert.equal(hash(await z.file(f).async('nodebuffer')),t.sha256)
 for(const t of get('masters/index'))assert.equal(hash(await z.file(t.file).async('nodebuffer')),t.sha256)
 assert.equal(hash(await z.file('proof/dispatch.mp4').async('nodebuffer')),get('movie').sha256)
 const run=await check(z)
 const name='B04-v0.0.1.zip'
 save(name,data)
 const row={name,bytes:data.length,sha256:hash(data),textures:Object.keys(d.assets).length,crc:true,run}
 json('package-check',row);console.log(row)
}
main().catch(e=>{console.error(e);process.exitCode=1})
