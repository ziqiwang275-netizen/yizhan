'use strict'
const {fs,local,at,here,assert,doc,rows,hash,groups,unique,sum,version,rgba,cut,verifyEdge,gap,p1,p2,out,csv,windows}=require('./source.cjs')
const {atlas,ambient,report,inline,scenes,requested}=require('./inputs.cjs')
const catalog=doc('catalog'),results=doc('budgets'),replay=doc('replay')
const physical=[...catalog.items,...catalog.extras],byFile=new Map(physical.map(r=>[r.file,r]))
const count=(a,n)=>assert.equal(a.length,n)
const read=file=>fs.readFileSync(local(file))
const digest=async(file,buf)=>{
 const {w,h,data}=await rgba(buf)
 return [file,w,h,buf.length,hash(buf),w+'x'+h+':'+hash(data)]
}
const filesIn=(dir,ext)=>fs.readdirSync(here(dir),{recursive:true}).filter(f=>f.endsWith(ext)).map(f=>at(dir+'/'+f)).sort()
async function inventory(){
 const all=rows('../files'),original=new Map(all.map(r=>[r[2],r]))
 count(all,1861)
 for(const row of all)assert.equal(hash(read(row[2])),row[10],row[2])
 const states=rows('../coverage')
 assert.deepEqual(rows('coverage').map(r=>r.slice(0,4)),states.map(r=>r.slice(0,4)))
 count(states,232);count(states.filter(r=>r[3]==='美术通过'),2)
 count(rows('references'),296);count(rows('references').filter(r=>!r[5]),216)
 count(rows('bindings'),314);count(rows('../alternates'),98)
 const aux=inline(),entry=catalog.bindings
 const used=new Set(),alternates=[]
 const lists=[['candidates','正式候选'],['samples','校样数字'],['optional','营业氛围选配']]
 for(const [name,tier]of lists)for(const row of rows(name)){
  const f=row[4],v=byFile.get(f)
  assert(v&&!used.has(f)&&v.tier===tier&&row[1]===tier,f)
  assert(f.startsWith('art-review/')&&!f.includes('..'))
  assert.deepEqual(row.slice(5,11),[v.width,v.height,v.bytes,v.rgba8,v.sha256,v.visible].map(String))
  if(original.has(f))assert.equal(original.get(f)[4],'候选')
  assert(Math.max(v.width,v.height)<=2048)
  assert.equal(v.rgba8,4*v.width*v.height)
  const actual=await digest(f,read(f))
  assert.deepEqual(actual,[f,v.width,v.height,v.bytes,v.sha256,v.visible],f)
  assert.equal(v.sources[0],v.owner)
  assert.equal(v.owner===f||aux.has(v.owner),true)
  for(const id of v.sources){
   assert.deepEqual(entry[id],[f])
   if(id!==f){
    const alternate=aux.has(id)?aux.get(id).buf:read(id)
    assert.equal((await digest(id,alternate))[5],v.visible,id)
    assert(v.bytes<=alternate.length)
    if(id===v.owner)assert.equal(hash(alternate),v.sha256)
    else alternates.push(id)
   }
  }
  used.add(f)
 }
 assert.equal(used.size,physical.length)
 assert.equal(unique(physical.map(v=>v.visible)).length,physical.length)
 assert.deepEqual(rows('aliases').map(r=>r[1]).sort(),alternates.sort())
 const expected=physical.map(v=>v.file)
 for(const dir of ['parts','pages','../phase2','../../b12/phase2/under','../../b12/phase3/under']){
  const actual=filesIn(dir,'.webp'),start=at(dir)+'/'
  assert.deepEqual(actual,expected.filter(f=>f.startsWith(start)).sort(),dir+' unregistered or stale export')
 }
 for(const [,,file]of rows('../files').filter(r=>r[4]==='候选'))assert(entry[file]?.length)
 for(const [,file,,,,,sha]of rows('../phase2/files'))assert.equal(hash(read(p2(file))),sha)
 for(const row of rows('../phase2/resolution'))assert(entry[row[0]])
 for(const [from,to]of Object.entries(entry)){
  for(const f of to)assert(used.has(f),from)
 }
 assert.deepEqual(unique(ambient().flatMap(r=>r.files)).sort(),catalog.extras.map(r=>r.file).sort())
 const dups=groups(all.filter(r=>r[12]),r=>r[12]),prior=new Map(rows('../duplicates').map(r=>[r[0],r[1]]))
 const details=Array.from(dups,([id,v])=>{
  const picks=unique(v.flatMap(r=>entry[r[2]]||[]))
  const policy=v.some(r=>r[4]==='候选')?'收敛到候选':v.some(r=>r[4]==='场景合成参考')?'按档位分层或空状态':'制作或图集输入，保留原稿'
  if(policy==='收敛到候选')assert.equal(picks.length,1)
  assert(prior.has(id))
  return [id,prior.get(id),v[0][13],policy,picks.join(' | '),v.map(r=>r[2]).join(' | ')]
 })
 count(details,23)
 csv('legacy-groups',[['一期重复组','判定','一期比对基准','本轮处理','候选去向','原文件'],...details])
 return {original:all.length,physical:used.size,primary:rows('candidates').length,aliases:alternates.length,
  oldGroups:details.length,samples:rows('samples').length,ambient:rows('optional').length,items:states.length}
}
// Same five-scale alpha test as B09, now run on remapped coordinates.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

// Mobile filtering model. Compare the page at fractional edge coordinates
// against a standalone sprite using clamp-to-edge, including the corner samples.
function edgeSample(data,width,x,y,w,h,scale){
 const channel=(u,v)=>data[(v*width+u)*4+3]
 const alpha=(u,v,isolated)=>{
  const a=Math.floor(u),b=Math.floor(v),dx=u-a,dy=v-b
  const get=(l,t)=>isolated?channel(clamp(l,x,x+w-1),clamp(t,y,y+h-1)):channel(l,t)
  return (1-dy)*((1-dx)*get(a,b)+dx*get(a+1,b))+dy*((1-dx)*get(a,b+1)+dx*get(a+1,b+1))
 }
 let tested=0,errors=0
 const at=(u,v)=>{
  const d=Math.abs(alpha(u,v,false)-alpha(u,v,true))
  tested++;if(d>1e-6)errors++
 }
 // Half a target pixel is the default sample centre. Quarter-pixel shifts
 // exercise non-integral offsets at both ends of all four sides.
 const delta=.25/scale-.5
 for(let j=0;j<=Math.ceil(h*scale);j++){
  const v=y+Math.min((j+.25)/scale-.5,h-1-delta)
  at(x+delta,v);at(x+w-1-delta,v)
 }
 for(let i=0;i<=Math.ceil(w*scale);i++){
  const u=x+Math.min((i+.25)/scale-.5,w-1-delta)
  at(u,y+delta);at(u,y+h-1-delta)
 }
 return {tested,errors}
}
async function atlasCheck(){
 let samples=0,slots=0
 const scales=[.5,.75,1,1.25,1.5],perScale=scales.map(scale=>({scale,tested:0,errors:0}))
 const original=new Map(p1.flatMap(p=>p.slices.map(r=>[p.path+'#'+r.id,r])))
 const requests=new Set()
 for(const a of atlas.pages){
  const buf=read(a.path),decoded=await rgba(buf)
  assert.equal(hash(buf),a.sha256);assert.equal(a.bytes,buf.length)
  assert.deepEqual([decoded.w,decoded.h],[a.width,a.height])
  assert(a.pad>=2&&a.pad<=4)
  const rects=atlas.slots.filter(s=>s.page===a.path)
  count(rects,a.count)
  for(const [i,s]of rects.entries()){
   const [x,y,w,h]=s.xywh,r={x,y,w,h,id:s.id}
   for(const other of rects.slice(0,i)){
    const [x,y,w,h]=other.xywh;assert(gap(r,{x,y,w,h})>=8)
   }
   verifyEdge(decoded,r,s.pad,a.encoding.includes('Q94'))
   assert.equal(hash(cut(decoded,r,s.pad)),s.edge)
   const visible=hash(cut(decoded,r))
   assert.equal(w+'x'+h+':'+visible,s.key)
   const refs=atlas.routes.filter(t=>t.slot===s.key)
   assert(refs.length);slots++
   for(const ref of refs){
    const id=ref.source+'#'+ref.id,from=original.get(id)
    assert(!requests.has(id)&&from,id);requests.add(id)
    assert.equal(ref.page,a.path);assert.deepEqual(ref.xywh,s.xywh)
    assert.equal(visible,from.rgbaSha256,id)
    assert.deepEqual(ref.original,[from.x,from.y,from.w,from.h])
    for(const field of ['key','pivot','rackPivot','nineSliceSource','logicalSize','catalogId','label','usage','anchorSource'])assert.deepEqual(from[field],ref[field],id)
    for(const item of perScale){
     const test=edgeSample(decoded.data,decoded.w,x,y,w,h,item.scale)
     samples+=test.tested;item.tested+=test.tested;item.errors+=test.errors
     assert.equal(test.errors,0,id)
    }
   }
  }
 }
 assert.equal(requests.size,original.size);assert.equal(samples,923198)
 assert.equal(slots,unique(atlas.routes.map(r=>r.slot)).length)
 for(const a of atlas.sources){
  assert.deepEqual(unique(atlas.routes.filter(r=>r.source===a.source).map(r=>r.page)).sort(),a.pages.slice().sort())
  assert(a.bytes<=a.wasBytes&&a.rgba8<=a.wasRGBA8)
  for(const key of ['bytes','rgba8'])assert.equal(sum(a.pages.map(f=>byFile.get(f)),key),a[key])
 }
 count(atlas.routes,236);count(atlas.slots,206)
 return {pages:atlas.pages.length,slots,requests:requests.size,samples,perScale}
}
function totals(r){
 const files=unique(r.files).map(f=>byFile.get(f))
 assert.deepEqual([r.count,r.bytes,r.rgba8],[files.length,sum(files,'bytes'),sum(files,'rgba8')])
}
function budgetCheck(){
 const {budgets,transitions,layers,states,overlaps}=results
 count(budgets,36);count(transitions,32);count(layers,24);count(states,96);count(overlaps,15)
 for(const r of [...transitions,...layers,...states])totals(r)
 for(const d of overlaps){
  assert.equal(byFile.get(d.file).visible,d.slot.key)
  assert(atlas.slots.some(r=>r.key===d.slot.key&&r.page===d.slot.page))
 }
 const key=a=>a.window+'/'+a.id
 assert.deepEqual(budgets.map(key).sort(),report.rows.map(key).sort())
 for(const r of budgets){
  totals(r.data)
  const source=scenes.find(s=>key(s)===key(r)),prior=report.rows.find(s=>key(s)===key(r))
  assert.deepEqual(unique(requested(source).flatMap(f=>catalog.bindings[f])).sort(),r.data.files.slice().sort())
  assert.equal(r.oldRGBA8,prior.afterRGBA8)
  assert.equal(r.retained,r.data.rgba8+r.cache)
  assert(r.retained<=r.oldRGBA8&&r.data.bytes<=prior.afterBytes)
  if(r.id==='night'){
   assert.equal(r.oldRGBA8-r.steady,4194304)
   assert.equal(r.loadPeak-r.steady,Math.max(...replay.steps.map(v=>v.peak))-r.cache)
  }else assert.equal(r.oldRGBA8,r.steady)
  if(r.pause){
   totals(r.pause)
   assert.equal(r.pause.count,r.data.count+5)
   assert(r.data.files.every(f=>r.pause.files.includes(f)))
   assert(r.pageOption.increment>0&&r.pageOption.bytesDelta>0)
  }
  if(r.frame){totals(r.frame);assert(r.frame.steady<=r.steady)}
  if(r.id==='daily_dual_turbo'||r.id==='night')assert(r.extra===0&&r.preloadedExtra>0)
 }
 for(const t of transitions){
  const at=id=>budgets.find(s=>s.window===t.window&&s.id===id)
  assert.deepEqual(t.files.slice().sort(),unique([...at('home').data.files,...at(t.to).data.files]).sort())
 }
 for(const w of windows){
  for(const scale of [1,2])for(const low of [false,true]){
   const frames=replay.rows.filter(f=>f.window===w&&f.low===low&&f.scale===scale)
   count(unique(frames.map(f=>f.ms)),10)
   for(const f of frames)assert.equal(f.sha256,f.oldSHA256)
  }
  assert(fs.existsSync(here('proof/night-'+w+'.png')))
 }
 assert(fs.existsSync(here('proof/overview.png')))
 return {scenes:budgets.length,pauses:budgets.filter(r=>r.pause).length,overlays:layers.length,home:states.length,transitions:transitions.length,replay:replay.summary}
}
async function main(){
 out('checks',{status:'复核中'})
 const inventoryReport=await inventory(),pages=await atlasCheck(),budgets=budgetCheck()
 const sources=['../../b11/phase1/checks.json','../../b11/phase2/checks.json','../../b12/rhythm.js','../../b12/compare/current.json','../../b12/compare/checks.json','../../b12/phase2/under/anchors.json','../../b12/phase3/under/anchors.json','../phase2/report.json','../atlas/atlases.json','../files.csv']
 const fingerprints=Object.fromEntries(sources.map(f=>[at(f),hash(read(at(f)))]))
 count(doc('../../b12/compare/current').rows,20)
 const result={version,status:'离线复核通过',inventory:inventoryReport,atlas:pages,budgets,fingerprints}
 out('checks',result);console.log(result.status,inventoryReport,pages,budgets)
}
main().catch(e=>{console.error(e);process.exitCode=1})
