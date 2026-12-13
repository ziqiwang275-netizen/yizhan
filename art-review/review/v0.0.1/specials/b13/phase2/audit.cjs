'use strict'
// Compare the same review scenes, counting a shared file only once per window and state.
const {fs,path,assert,hash,local,csv,output,version}=require('../inventory.cjs')
const sharp=require('sharp')
const home=require('./home/manifest.json'),play=require('./play/manifest.json')
const daily=require('./daily/manifest.json'),workshop=require('./workshop/manifest.json')
const {scenes}=require('../scenes/scenes.json')
const browser=require('./browser.json'),joint=require('./integrated.json')
const pending=fs.readFileSync(path.join(__dirname,'../pending.csv'),'utf8').trim()
 .split(/\r?\n/).slice(1).map(s=>s.slice(1,-1).split('","'))
const unique=list=>[...new Set(list)]
const pct=(a,b)=>+(100*(a-b)/a).toFixed(2)
const textureMap=new Map()
const sourceMap=new Map()
const pathFor=f=>f.startsWith('art-review/')?local(f):path.join(__dirname,f)
function add(file,{width,height,bytes,rgba8,sha256}){
 const item={width,height,bytes,rgba8,sha256}
 if(textureMap.has(file))assert.deepEqual(textureMap.get(file),item,file)
 textureMap.set(file,item)
}
function budget(files){
 const paths=unique(files),sum=k=>paths.reduce((n,f)=>n+textureMap.get(f)[k],0)
 return {count:paths.length,bytes:sum('bytes'),rgba8:sum('rgba8')}
}
function collect(group,entry){
 const files=unique(entry.parts.map(p=>group+'/'+p.file))
 const cost=budget(files)
 assert.equal(cost.bytes,entry.afterBytes??entry.bytes,entry.source)
 assert.equal(cost.rgba8,entry.afterRGBA8??entry.rgba8,entry.source)
 assert(!sourceMap.has(entry.source))
 sourceMap.set(entry.source,{group,entry,files,cost})
}
function index(){
 for(const e of home.entries)for(const p of e.parts)add('home/'+p.file,p)
 for(const p of home.actors)add(p.file,p)
 for(const [group,items]of Object.entries({daily:daily.resources,play:play.files,workshop:workshop.textures}))
  for(const [f,m]of Object.entries(items))add(group+'/'+f,m)
 for(const [group,items]of Object.entries({home,play,workshop}))
  for(const e of items.entries)collect(group,e)
}
async function validateFiles(){
 const physical=fs.readdirSync(__dirname,{recursive:true}).filter(f=>/\.webp$/i.test(f)).map(f=>f.replaceAll('\\','/'))
 const exported=[...textureMap.keys()].filter(f=>!f.startsWith('art-review/'))
 assert.deepEqual(physical.sort(),exported.sort(),'Unregistered or missing WebP')
 const rows=[['类别','分件路径','宽','高','文件字节','RGBA8字节','SHA-256']]
 for(const f of [...textureMap.keys()].sort()){
  const rec=textureMap.get(f),buf=fs.readFileSync(pathFor(f)),meta=await sharp(buf).metadata()
  assert.equal(meta.format,'webp',f)
  assert.deepEqual([meta.width,meta.height,buf.length,4*meta.width*meta.height,hash(buf)],Object.values(rec),f)
  rows.push([f.startsWith('art-review/')?'复用 B02':f.split('/')[0],f,...Object.values(rec)])
 }
 csv('phase2/files',rows)
 return {exports:exported.length,bytes:budget(exported).bytes,existing:home.actors.length,hashes:unique(exported.map(f=>textureMap.get(f).sha256)).length}
}
function resolvePending(){
 assert.equal(pending.length,56)
 const expected=[...sourceMap].filter(([,v])=>v.group!=='home'||home.defaultKeys.includes(v.entry.key))
 assert.deepEqual(pending.map(r=>r[0]).sort(),expected.map(([f])=>f).sort())
 const rows=[['原始参考图','涉及场景','窗口','一期建议','候选清单','层或题目','原预览字节','候选字节','原预览RGBA8','候选RGBA8','分件数','分件路径']]
 const groups={}
 for(const [src,ids,win,bytes,rgba8,reason]of pending){
  const {group,entry:e,cost,files}=sourceMap.get(src)
  assert.equal(e.window,win);assert.equal(fs.statSync(local(src)).size,+bytes)
  if(group!=='home'){
   assert.equal(e.beforeBytes,+bytes);assert.equal(e.beforeRGBA8,+rgba8)
   assert.equal(hash(fs.readFileSync(local(src))),e.beforeSHA256??e.originalHash)
  }
  for(const id of ids.split('、')){
   const s=scenes.find(x=>x.id===id&&x.window===win)
   assert(s.files.includes(src),src)
  }
  groups[group]=(groups[group]||0)+1
  rows.push([src,ids,win,reason,group+'/manifest.json',e.key??e.id,e.beforeBytes,cost.bytes,e.beforeRGBA8,cost.rgba8,cost.count,files.join(' | ')])
 }
 csv('phase2/resolution',rows)
 return groups
}
function costs(s){
 const {id,window,previewBytes:beforeBytes,previewRGBA8,scratchRGBA8,plate}=s
 const beforeRGBA8=previewRGBA8+scratchRGBA8,beforeCount=s.files.length
 let after,cache=0,pause=null
 const match=t=>t.id===id&&t.window===window
 if(id==='home'){
  const h=home.windows.find(v=>v.window===window)
  assert.deepEqual([beforeBytes,beforeRGBA8],[h.beforeBytes,h.beforeRGBA8])
  const layers=home.entries.filter(e=>e.window===window&&home.defaultKeys.includes(e.key))
  after=budget([...layers.flatMap(e=>sourceMap.get(e.source).files),...home.actors.map(p=>p.file)])
  cache=h.afterCacheRGBA8
  assert.deepEqual([after.bytes,after.rgba8+cache,after.count],[h.afterBytes,h.afterRGBA8,h.defaultParts])
 }else{
  const {group,entry:e,cost,files}=sourceMap.get(plate)
  assert.equal(e.window,window)
  if(group==='play'){
   assert(e.id===id||e.also.includes(id))
   cache=scratchRGBA8
   after={count:beforeCount-1+cost.count,bytes:beforeBytes-e.beforeBytes+cost.bytes,rgba8:previewRGBA8-e.beforeRGBA8+cost.rgba8}
  }else{
   const d=daily.scenes.find(match),b=browser.rows.find(match),j=joint.checks.find(match)
   assert(d&&b&&j&&match(e)&&d.key===e.key)
   assert.deepEqual([d.originalCoreBytes+d.plateBytes,d.originalCoreRGBA8+d.plateRGBA8,d.originalCache,d.coreFrames,j.core],
    [beforeBytes,previewRGBA8,scratchRGBA8,s.frames,s.frames])
   const combined=keys=>budget([...files,...keys.map(f=>'daily/'+f)])
   after=combined(d.coreFiles);pause=combined(d.files)
   assert.deepEqual([after.count,after.bytes,after.rgba8],[b.core,d.coreBytes+cost.bytes,d.coreRGBA8+cost.rgba8])
   assert.deepEqual([pause.count,pause.bytes,pause.rgba8],[b.withPause,d.bytes+cost.bytes,d.rgba8+cost.rgba8])
  }
 }
 const afterBytes=after.bytes,afterRGBA8=after.rgba8+cache
 assert(afterBytes<beforeBytes&&afterRGBA8<beforeRGBA8,id+' '+window)
 return {id,title:s.title,window,beforeCount,afterCount:after.count,beforeBytes,afterBytes,fileDropPct:pct(beforeBytes,afterBytes),
  beforeCache:scratchRGBA8,afterCache:cache,beforeRGBA8,afterRGBA8,savedRGBA8:beforeRGBA8-afterRGBA8,rgbaDropPct:pct(beforeRGBA8,afterRGBA8),pause}
}
async function main(){
 index()
 const files=await validateFiles(),resolved=resolvePending()
 assert.equal(browser.pages,20);assert.deepEqual(browser.errors,[])
 assert.equal(joint.scenes,20);assert.equal(joint.core,2800)
 const rows=scenes.map(costs)
 assert.equal(unique(rows.map(r=>r.id+'/'+r.window)).length,36)
 csv('phase2/budgets',[['场景ID','场景','窗口','原引用','新引用','原预览字节','新预览字节','文件降幅%','原缓存字节','新缓存字节','原含缓存RGBA8','新含缓存RGBA8','节约RGBA8','解码降幅%','含暂停引用','含暂停文件字节','含暂停RGBA8'],
 ...rows.map(r=>[r.id,r.title,r.window,r.beforeCount,r.afterCount,r.beforeBytes,r.afterBytes,r.fileDropPct,r.beforeCache,r.afterCache,r.beforeRGBA8,r.afterRGBA8,r.savedRGBA8,r.rgbaDropPct,r.pause?.count,r.pause?.bytes,r.pause?.rgba8])])
 const report={version,files,resolved,scenes:rows.length,windows:unique(rows.map(r=>r.window)),rows}
 output('phase2/report',report)
 console.log({files,resolved,scenes:rows.length})
}
main().catch(e=>{console.error(e);process.exitCode=1})
