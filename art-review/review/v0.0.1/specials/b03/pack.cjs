'use strict'
// A self-contained art handoff for offline review. Preserve project-relative addresses.
const Zip=require('jszip'),{chromium}=require('playwright')
const {fs,local,file,save,rel,hash,assert,get,json}=require('./common.cjs')
const bytes=n=>fs.readFileSync(file(n)),text=n=>bytes(n).toString('utf8')
async function main(){
 const d=get('delivery'),zip=new Zip()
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
 for(const n of ['manifest.json','delivery.json','textures.csv','targets.csv','budgets.csv','memory.json','trial-cost.csv','proof/double.mp4','proof/layers.png','proof/feedback.png','resolution.csv','flow.csv','masters/index.json'])add(n,bytes(n))
 for(const t of get('masters/index')){
  const raw=bytes(t.file)
  assert.equal(hash(raw),t.sha256)
  add(t.file,raw)
 }
 const scripts=new Set()
 for(const name of ['index.html','trial.html']){
  let html=text(name).replace('<button data-k="original">原稿对照</button>','')
   .replace('原稿对照仅在各关第一帧开放。','压缩包仅含分层版。')
   .replace('href="README.md"','href="readme.txt"')
   .replace("const root='../../../../../'","const root='./'")
  html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,n)=>{
   const id=rel(file(n))
   assert(id.startsWith('art-review/')&&id.endsWith('.js'))
   if(!scripts.has(id)){
    scripts.add(id)
    if(n==='viewer.js'){
     const view=text(n).replace("const root='../../../../../'","const root='./'")
     assert(view!==text(n));add(id,view)
    }else add(id,bytes(n))
   }
   return '<script src="'+id+'"></script>'
  })
  assert(!html.includes('../')&&!html.includes('data-k="original"'))
  add(name,html)
 }
 add('readme.txt','\ufeff'+[
  '驿站不慌　B03 局内核心场景分层校样　v0.0.1　2026-12-13',
  '完整解压后打开 index.html，选关卡和尺寸，逐层查看合成、空台与操作区。trial.html 支持停带试拖和运行抓取。仅供离线美术评审。',
  '短屏第 56 关先提起下带的鲜鱼，放向生鲜列。取消时包裹回到原带。演示不改变库存和分数。原速片段见 proof/double.mp4。',
  'masters 包含 3 张 390 × 845 基准的双倍像素 ORA。文字和动作保留当前帧。原工程母稿、连续动作和绘制脚本留在仓库。',
  'manifest.json 按底景定位，delivery.json 中 assets 为实际依赖的去重图片。routes 以状态和窗口编号定位。分件路径从包根目录开始。',
  'flow.csv 记录 16 项查看顺序。项目源稿、原校样和 resolution.csv 的原底图只作追溯，包内分件可独立使用。',
  '单状态纹理在 budgets.csv，试拖预算在 trial-cost.csv。微信与抖音真机表现、实际包体与运行时峰值尚未验收。'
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
   if(!item||u.hostname!=='b03.invalid'){errors.push(key);return route.abort()}
   served.add(key)
   const type={html:'text/html',js:'text/javascript',png:'image/png',webp:'image/webp'}[key.split('.').pop()]
   return route.fulfill({contentType:type+(type.startsWith('text/')?'; charset=utf-8':''),body:await item.async('nodebuffer')})
  })
  await p.goto('https://b03.invalid/index.html?sample=L2-hero')
  await p.waitForFunction(()=>document.getElementById('phone').dataset.ready==='L2-hero_1_full',null,{timeout:4800})
  const picks=[['L1','L1-hero'],['L1','L1-teach'],['L2','L2-vacant'],['L2','L2-clear'],['L2','L2-wrong'],['L56','L56-hero'],['L56','L56-moving'],['L56','L56-hover11'],['L56','L56-empty']]
  for(const [group,id] of picks){
   await p.locator('[data-k="'+group+'"]').tap()
   await p.selectOption('#sample',String(id))
   await p.waitForFunction(key=>document.getElementById('phone').dataset.ready===key||document.querySelector('[data-error]'),id+'_1_full',{timeout:4800})
   for(const f of d.routes[id+'_1'].files)assert(served.has(f),f+' was not loaded')
   assert.deepEqual(errors,[])
  }
  assert.equal(await p.locator('[data-k="original"]').count(),0)
  await p.locator('.trial').tap()
  await p.waitForSelector('#screen[data-ready=true][data-view=drag]',{timeout:5000})
  await p.locator('#leave').tap()
  await p.locator('#level-56').tap()
  await p.waitForSelector('#screen[data-ready=true][data-level="56"]',{timeout:5000})
  await p.locator('#tab-trial').tap()
  await p.locator('#view-drag').tap()
  await p.waitForSelector('#screen[data-view="drag"]',{timeout:5000})
  assert.equal(await p.evaluate(()=>Object.keys(icons).length),6)
  for(const f of d.trial.L56_390x845.files)assert(served.has(f),f)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
 for(const t of get('masters/index'))assert.equal(hash(await z.file(t.file).async('nodebuffer')),t.sha256)
 assert.deepEqual(errors,[])
 assert.equal(hash(await z.file('proof/double.mp4').async('nodebuffer')),get('movie').sha256)
 const name='B03-v0.0.1.zip'
 save(name,data)
 const row={name,bytes:data.length,sha256:hash(data),textures:Object.keys(d.assets).length,crc:true,served:served.size,errors}
 json('package-check',row);console.log(row)
}
main().catch(e=>{console.error(e);process.exitCode=1})
