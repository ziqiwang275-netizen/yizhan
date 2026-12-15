'use strict'
const Zip=require('jszip'),{chromium}=require('playwright')
const {fs,local,hash}=require('../b13/phase3/source.cjs')
const {file,assert,save,data}=require('./render.cjs')
const res=require('./resources.json'),meta=require('./summary.json')
const read=f=>fs.readFileSync(file(f)),name='opening-preview-v0.0.1.zip'
async function main(){
 const z=new Zip(),expected=new Map()
 const add=(f,buf)=>{
  assert(!expected.has(f)&&!f.includes('..')&&!f.startsWith('/'))
  z.file(f,buf,{date:new Date('2026-12-14T00:00:00Z'),createFolders:false})
  expected.set(f,hash(buf))
 }
 const flags=['gallery.js','opening.js','painters.js','resources.json','levels.csv','timing.csv','summary.json']
 for(const f of flags)add(f,read(f))
 const js=read('viewer.js').toString().replace("root='../../../../../'","root='./'")
 assert(js.includes("root='./'"))
 add('viewer.js',Buffer.from(js))
 add('index.html',Buffer.from(read('index.html').toString().replace('README.md','readme.txt')))
 add('readme.txt',Buffer.from('\ufeff驿站不慌 · 玩法与美术校样 v0.0.1\r\n基线 '+meta.baseline+'\r\n全部解压后打开 index.html。点画面播放，选章节、关卡、场次和尺寸，切换低动效。\r\n107 场开局为固定种子、无升级样本，教学停在首次引导。319 段事件样本采用独立预置，片段第 0.60 秒触发。\r\n另有 82 段冲分、Boss、重玩校样。第 99 关选择爆单或团购，点试按道具后可操作底部三张卡片。\r\nlevels.csv 记录玩法配置，timing.csv 列出挑战关的非起始换速与事件。素材按需读取，勿单独移动入口文件。\r\n仅供美术评审，无游戏存档或平台接入。'))
 for(const [f,a]of Object.entries(res)){
  assert(f.startsWith('art-review/'))
  const b=fs.readFileSync(local(f));assert.equal(hash(b),a.sha256);add(f,b)
 }
 const buf=await z.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:6}})
 save(name,buf)
 const test=await Zip.loadAsync(read(name),{checkCRC32:true}),map=new Map()
 assert.equal(Object.keys(test.files).length,expected.size)
 for(const [f,h]of expected){
  const b=await test.file(f).async('nodebuffer')
  assert.equal(hash(b),h,f);map.set(f,b)
 }
 // Serve only the read-back archive in memory, without any repository fallback.
 const engine=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas','--disable-gpu']})
 const errors=[],samples=['L99','L99/9','L4/3','L41','L42','L4/0','L73/1','L73/2','L73/3','L83/3','dual_turbo','brisk']
 try{
  const page=await engine.newPage({viewport:{width:360,height:640},reducedMotion:'reduce'})
  page.on('pageerror',e=>errors.push(e.message))
  const types={html:'text/html',js:'application/javascript',png:'image/png',webp:'image/webp',jpg:'image/jpeg'}
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url()),f=decodeURIComponent(url.pathname.slice(1))
   if(url.hostname!=='preview.invalid'||!map.has(f)){errors.push(f);return route.abort()}
   return route.fulfill({contentType:types[f.split('.').at(-1)],body:map.get(f)})
  })
  for(const k of samples){
   const [id,j]=k.split('/')
   assert(data.cases[id])
   await page.goto('https://preview.invalid/index.html?sample='+id+(j??'')+'#'+k)
   await page.waitForFunction(key=>document.getElementById('phone').dataset.ready===key,id+'_0'+(j==null?'':'_'+j),{timeout:5500})
   assert.equal(await page.getAttribute('#low','aria-pressed'),'true')
  }
 }finally{await engine.close()}
 assert.deepEqual(errors,[])
 const report={name,files:expected.size,textures:Object.keys(res).length,bytes:buf.length,sha256:hash(buf),samples,errors}
 save('archive.json',JSON.stringify(report,null,2)+'\n')
 console.log(report)
}
main().catch(e=>{console.error(e.stack.slice(-900));process.exitCode=1})
