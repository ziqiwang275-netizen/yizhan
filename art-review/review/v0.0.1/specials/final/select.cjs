'use strict'
// Layer decisions over B13. Preserve the phase-3 measurements and sign-off states.
const {fs,path,local,hash,doc,rows,table,p1,unique,sum,assert,version,rgba,cut,windows}=require('../b13/phase3/source.cjs')
const {levels,rows:pairs}=require('./atlas.json')
const {items,extras,bindings}=doc('catalog'),atlas=doc('atlas')
const {layers,budgets}=doc('budgets')
const output=(name,data)=>fs.writeFileSync(path.resolve(__dirname,name),data)
const csv=(name,cols,lines)=>output(name+'.csv','\ufeff'+[cols,...lines].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n')
const stats=a=>({count:a.length,bytes:sum(a,'bytes'),rgba8:sum(a,'rgba8')})
async function main(){
 const original=p1.filter(p=>p.path.includes('/levels/'))
 const pages=atlas.pages.filter(p=>!p.id.startsWith('levels-'))
 const heldPages=atlas.pages.filter(p=>p.id.startsWith('levels-')).map(p=>p.path)
 assert.equal(levels.length,80);assert.equal(pairs.length,480)
 assert(levels.every(r=>r.reference===r.restored))
 const base=items.filter(r=>r.tier==='正式候选'&&!heldPages.includes(r.file))
 const hold=items.filter(r=>heldPages.includes(r.file))
 const activeRoutes=atlas.routes.map(r=>heldPages.includes(r.page)?{...r,page:r.source,xywh:r.original}:r)
 for(const p of original){
  const pixels=await rgba(fs.readFileSync(local(p.path)))
  assert.equal(pixels.w,p.width);assert.equal(pixels.h,p.height)
  const group=levels.filter(r=>p.theme==='选关 '+r.win)
  assert.equal(group.length,20)
  for(const s of p.slices)assert.equal(hash(cut(pixels,s)),s.rgbaSha256)
  base.push({kind:'B07',usage:p.theme,file:p.path,tier:'正式候选',width:p.width,height:p.height,bytes:p.bytes,
   rgba8:p.rgba8,sha256:p.sha256,visible:p.width+'x'+p.height+':'+hash(pixels.data),owner:p.path,sources:[p.path]})
  pages.push({id:'original-'+path.basename(p.path,'.webp'),path:p.path,width:p.width,height:p.height,pad:p.pad,
   bytes:p.bytes,rgba8:p.rgba8,sha256:p.sha256,gap:p.minGap,encoding:p.compression,count:p.slices.length})
 }
 // The fresh night sample is locked to an alarm. Keep its painted patch in the archive.
 const spare=extras.filter(r=>r.usage==='freshNight'),optional=extras.filter(r=>!spare.includes(r))
 const selected=[...base,...optional],names=new Set(selected.map(r=>r.file))
 assert.equal(names.size,selected.length)
 assert.equal(unique(selected.map(r=>r.visible)).length,selected.length)
 for(const r of selected){
  assert(r.file.startsWith('art-review/'))
  const buf=fs.readFileSync(local(r.file))
  assert.equal(buf.length,r.bytes);assert.equal(hash(buf),r.sha256,r.file)
 }
 const lookup={}
 for(const [id,files]of Object.entries(bindings)){
  if(original.some(p=>p.path===id))lookup[id]=[id]
  else if(files.every(f=>names.has(f)))lookup[id]=files
 }
 for(const p of pages)assert(names.has(p.path))
 for(const r of activeRoutes)assert(lookup[r.source].includes(r.page))
 assert.equal(activeRoutes.length,236)
 assert.equal(unique(activeRoutes.map(r=>[r.page,...r.xywh].join('|'))).length,sum(pages,'count'))
 const optionalSets=layers.filter(r=>r.theme!=='freshNight')
 for(const r of optionalSets)assert(r.files.every(f=>names.has(f)))
 for(const r of budgets){
  const sample=r.example.files
  for(const f of (r.pause||r.data).files)assert(names.has(f)||sample.includes(f),f)
  if(r.ambient==='freshNight')assert(r.extra===0&&r.status==='原始警报静景')
 }
 const cols=['评审建议','版本','来源','用途','项目相对路径','宽','高','字节','RGBA8','SHA256','来源键']
 const line=(r,recommendation)=>[recommendation,version,r.kind,r.usage,r.file,r.width,r.height,r.bytes,r.rgba8,r.sha256,r.sources.join(' | ')]
 csv('candidates',cols,base.map(r=>line(r,'优先候选')))
 csv('conditional',cols,optional.map(r=>line(r,'普通营业选配，静景不预载')))
 csv('hold',cols,[...hold.map(r=>line(r,'保留对照，选关使用原坐标')),...spare.map(r=>line(r,'仅供材质校对，鲜活夜景警报锁定'))])
 csv('sprites',['原页','主题','切片','语义','原点','入柜锚点','九宫格','推荐页','xywh','像素SHA256'],
  activeRoutes.map(r=>[r.source,r.theme,r.id,r.key,r.pivot,r.rackPivot,r.nineSliceSource,r.page,r.xywh,r.rgbaSha256]))
 const refs=rows('coverage'),prior=rows('../coverage')
 for(const r of refs){
  const ref=prior.find(q=>q[0]===r[0])
  assert.equal(ref[3],r[3])
  if(r[4]&&heldPages.some(f=>r[4].includes(f)))r[4]=unique(ref[6].split(' | ').flatMap(f=>lookup[f])).join(' | ')
  if(r[4])assert(r[4].split(' | ').every(f=>names.has(f)),r[0])
  if(r[5])assert(r[5].split(' | ').every(k=>activeRoutes.some(a=>k===a.page+'#'+a.xywh.join(','))),r[0])
 }
 csv('coverage',table('coverage')[0],refs)
 const matrix=windows.map(win=>{
  const q=levels.filter(r=>r.win===win)
  const sheet=original.find(p=>p.theme==='选关 '+win)
  const prev=atlas.sources.find(p=>p.source===sheet.path)
  return [win,q.length,q.filter(r=>r.reference===r.compact).length,q.filter(r=>r.reference===r.restored).length,
   Math.max(...q.map(r=>r.diff.max)),Math.max(...q.map(r=>r.diff.pixels)),prev.bytes,sheet.bytes,prev.rgba8,sheet.rgba8,sheet.path]
 })
 csv('level-costs',['窗口','对照数','紧凑页同帧一致','原坐标同帧一致','紧凑页最大通道差','紧凑页单帧最多差异像素','紧凑页字节','原坐标页字节','紧凑页RGBA8','原坐标页RGBA8','优先页'],matrix)
 const summary={base:stats(base),conditional:stats(optional),compactOnHold:stats(hold),staticOnHold:stats(spare),
  atlas:stats(pages),rectangles:sum(pages,'count'),references:activeRoutes.length,scope:refs.length,
  signed:refs.filter(r=>r[3]==='美术通过').length}
 assert.deepEqual([base.length,optional.length,hold.length,spare.length,pages.length],[706,24,5,4,15])
 output('selection.json',JSON.stringify({version,approval:'待美术签收',summary,base,optional,optionalSets,pages,
   routes:activeRoutes,bindings:lookup},null,2)+'\n')
 console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
