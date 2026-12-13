'use strict'
// A self-contained art handoff for offline review. Preserve project-relative addresses.
const Zip=require('jszip'),{chromium}=require('playwright')
const {fs,local,file,save,rel,hash,assert,read,json}=require('./common.cjs')
const bytes=n=>fs.readFileSync(file(n)),text=n=>bytes(n).toString('utf8')
async function main(){
 const d=read('delivery'),zip=new Zip()
 const add=(name,buf)=>{
  assert(!name.includes('..')&&!name.startsWith('/')&&!zip.file(name),name)
  zip.file(name,buf,{date:new Date('2026-12-13T00:00:00Z'),compression:/\.(js|html|json|csv|txt)$/.test(name)?'DEFLATE':'STORE'})
 }
 for(const [f,r] of Object.entries(d.assets)){
  assert(f.startsWith('art-review/')&&!f.includes('/plates/')&&!f.includes('/proof/'))
  const b=fs.readFileSync(local(f))
  assert.equal(hash(b),r.sha256)
  add(f,b)
 }
 for(const n of ['manifest.json','delivery.json','textures.csv','targets.csv','budgets.csv','swaps.csv','resolution.csv','flow.csv','masters/index.json'])add(n,bytes(n))
 for(const t of read('masters/index')){
  const raw=bytes(t.file)
  assert.equal(hash(raw),t.sha256)
  add(t.file,raw)
 }
 let html=text('index.html').replace('<button data-k="original">原底图对照</button>','')
  .replace('原底图对照保留当前界面，切回原整屏背景。','离线包只含重组版。')
  .replace('href="README.md"','href="readme.txt"')
 html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,n)=>{
  const id=rel(file(n))
  assert(id.startsWith('art-review/')&&id.endsWith('.js'))
  if(n==='viewer.js'){
   const localView=text(n).replace("const root='../../../../../'","const root='./'")
   assert(localView!==text(n))
   add(id,localView)
  }else add(id,bytes(n))
  return '<script src="'+id+'"></script>'
 })
 assert(!html.includes('../')&&!html.includes('data-k="original"'))
 add('index.html',html)
 add('readme.txt','\ufeff'+[
  '驿站不慌　B07 分层美术校样　v0.0.1　2026-12-13',
  '完整解压目录后，用桌面浏览器打开 index.html。可切换手机尺寸、显示热区，或单独查看场景与界面图层。',
  '仅供离线美术评审。此包不含游戏、平台接口或整屏参考。母稿、试按数据和校样不进入游戏包。',
  'masters 仅供美术编辑。三张双倍像素 ORA 以 390 × 845 为基准，文字与动作保留当前帧，参数在项目绘制脚本中。',
  'manifest.json 按背景定位。delivery.json 的 assets 是 '+Object.keys(d.assets).length+' 份实际引用文件。坐标、路径以包根目录为准。',
  'flow.csv 记录 14 项的查看顺序。renderSets 以状态序号和窗口序号定位，demand 记录每组引用和触摸区。gallery.js 提供离线样例。预算按单个样例计算。',
  'resolution.csv 的原底图、swaps.csv 的备用整页和 input 来源在项目中保留。本包只取实际使用的分件，不必另取原图。',
  '选关用原坐标页。遮罩下的货架和库存按状态绘制。结算展示样例金额、等级与阿柴姿态，不提供任何发奖能力。',
  '全部画面待美术签收。微信、抖音真机表现与运行时内存尚未验收。'
 ].join('\r\n'))
 const data=await zip.generateAsync({type:'nodebuffer'})
 const z=await Zip.loadAsync(data,{checkCRC32:true})
 for(const [f,t] of Object.entries(d.assets))assert.equal(hash(await z.file(f).async('nodebuffer')),t.sha256)
 // Intercept every page request in memory. No server, LAN or file-system unpack is needed.
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--disable-accelerated-2d-canvas']})
 const errors=[],served=new Set()
 try{
  const p=await browser.newPage({viewport:{width:390,height:845},isMobile:true,hasTouch:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
  await p.route('**/*',async route=>{
   const u=new URL(route.request().url()),key=decodeURIComponent(u.pathname.slice(1))
   const item=z.file(key)
   if(!item||u.hostname!=='b07.invalid'){errors.push(key);return route.abort()}
   served.add(key)
   const type={html:'text/html',js:'text/javascript',png:'image/png',webp:'image/webp'}[key.split('.').pop()]
   return route.fulfill({contentType:type+(type.startsWith('text/')?'; charset=utf-8':''),body:await item.async('nodebuffer')})
  })
  await p.goto('https://b07.invalid/index.html?sample=18')
  await p.waitForFunction(()=>document.getElementById('phone').dataset.ready==='18_1_full',null,{timeout:4800})
  for(const [group,id] of [['levels',9],['dialogs',18],['dialogs',27],['dialogs',31],['dialogs',63],['results',45]]){
   await p.locator('[data-k="'+group+'"]').tap()
   await p.selectOption('#sample',String(id))
   await p.waitForFunction(key=>document.getElementById('phone').dataset.ready===key||document.querySelector('[data-error]'),id+'_1_full',{timeout:4800})
   assert.deepEqual(errors,[])
  }
  assert.equal(await p.locator('[data-k="original"]').count(),0)
 }finally{await browser.close()}
 const name='B07-v0.0.1.zip'
 save(name,data)
 const row={name,bytes:data.length,sha256:hash(data),textures:Object.keys(d.assets).length,crc:true,served:served.size,errors}
 json('package-check',row);console.log(row)
}
main().catch(e=>{console.error(e);process.exitCode=1})
