'use strict'
const {fs,assert,local,hash,prefix,sharp,windows,get,csv,json,unique}=require('./common.cjs')
require('./gallery.js')
const {entries,trial}=SortGallery,delivery=get('delivery')
async function measure(src){
 const bytes=Buffer.from(src.split(',')[1],'base64')
 const {width,height}=await sharp(bytes).metadata()
 return {bytes:bytes.length,rgba8:width*height*4,sha256:hash(bytes)}
}
function sum(rows){
 return {count:rows.length,bytes:rows.reduce((n,r)=>n+r.bytes,0),rgba8:rows.reduce((n,r)=>n+r.rgba8,0)}
}
async function main(){
 const html=fs.readFileSync(local(prefix('B03')+'index.html'),'utf8')
 const source=JSON.parse(html.match(/<script id="data" type="application\/json">([^]*?)<\/script>/)[1])
 const common=await Promise.all([...Object.values(source.packages),...Object.values(source.parts)].map(measure))
 const list=[]
 for(const e of entries){
  const {o,id}=e,v=source.screens.find(s=>s.id===o.id&&s.level===o.level)
  const still=await measure(v.still),plate=await measure(v.plate)
  assert.deepEqual(plate,e.preview)
  const before=sum([still,plate,...common]),after=sum(trial[id].files.map(f=>delivery.assets[f]))
  assert.equal(after.rgba8,trial[id].rgba8)
  const scratch=36*o.W*Math.max(o.deskH,o.hud.h)
  const combined=after.rgba8+scratch
  assert(combined<before.rgba8&&after.bytes<before.bytes,id)
  list.push({id,window:o.id,level:o.level,before,after,scratch,combined,save:1-combined/before.rgba8})
 }
 const peak=rows=>rows.reduce((a,b)=>a.combined>b.combined?a:b)
 const report={mode:'旧版按同时解码的静帧、底图及全套包裹和组件计算。新版按同一次试拖实际分件并加一块3倍局部缓冲计算。两侧均不计主画布、安全区画布及引擎缓存。',
  previousShared:sum(common),peak:peak(list),byWindow:windows.map(w=>peak(list.filter(r=>r.window===w))),list,
  beforePng:entries.reduce((n,v)=>n+v.beforeBytes,0),heroParts:sum(unique(entries.flatMap(e=>e.parts.filter(p=>!p.role.startsWith('empty')).map(p=>p.file))).map(f=>delivery.assets[f]))}
 json('memory',report)
 csv('trial-cost',[['窗口','关卡','旧预览文件字节','旧预览解码字节','新分件数','新分件字节','新分件解码字节','局部缓冲字节','新合计字节','估算节省百分比'],...list.map(r=>[r.window,r.level,r.before.bytes,r.before.rgba8,r.after.count,r.after.bytes,r.after.rgba8,r.scratch,r.combined,(r.save*100).toFixed(2)])])
 console.log(report.peak,report.beforePng,report.heroParts,report.previousShared)
 console.log('save %',Math.min(...list.map(t=>t.save))*100,Math.max(...list.map(t=>t.save))*100)
}
main().catch(e=>{console.error(e);process.exitCode=1})
