'use strict'
// Aggregate the executed offline reviews; fail on stale hashes or incomplete cross-references.
const {fs,path,assert,local,hash,doc,windows,unique,rows,sharp,rgba,cut,verifyEdge}=require('../b13/phase3/source.cjs')
const dir=f=>path.resolve(__dirname,f),read=f=>fs.readFileSync(dir(f),'utf8').replaceAll('\r','')
const load=f=>JSON.parse(read(f+'.json'))
async function main(){
 const checks=doc('checks'),catalog=doc('catalog'),visual=load('atlas'),touch=load('browser'),trial=load('handoff')
 const {summary,base,optional,optionalSets,pages,routes,bindings}=load('selection')
 assert.equal(checks.status,'离线复核通过')
 for(const [file,h]of Object.entries(checks.fingerprints))assert.equal(hash(fs.readFileSync(local(file))),h,file)
 const browser={}
 for(const dir of ['b11/phase1','b11/phase2','b12/phase1','b12/phase2','b12/phase3','b12/compare']){
  const test=load('../'+dir+'/browser')
  assert(test.offline);assert.deepEqual(test.errors,[])
  assert(read('../'+dir+'/index.html').includes(read('../'+dir+'/viewer.js')),dir+' old bundle')
  if(test.rows){
   assert.equal(test.rows.length,8)
   for(const win of windows)for(const low of [true,false])assert(test.rows.some(r=>r.win===win&&(r.low??r.reduced)===low))
   if(dir==='b12/phase1')assert(test.rows.every(r=>r.homeConfirmations===6))
   if(dir==='b12/phase2'||dir==='b12/phase3')assert(read('../'+dir+'/index.html').includes(read('../b12/return.js')))
  }else assert.deepEqual(test.devices.map(r=>r.win).sort(),[...windows,'1500x912'].sort())
  browser[dir]=test.groups||test.devices.length
 }
 assert.equal(trial.rows.length,192)
 assert.equal(touch.rows.length,32);assert.deepEqual(touch.errors,[])
 for(const win of windows)for(const low of [true,false]){
  const selected=r=>r.win===win&&r.low===low
  const subset=trial.rows.filter(selected)
  for(const wrong of [true,false])assert.equal(unique(subset.filter(r=>r.wrong===wrong).map(r=>r.id)).length,12)
  const live=touch.rows.filter(selected)
  assert.equal(unique(live.map(r=>r.id)).length,4)
  for(const r of live)assert(subset.some(s=>s.id===r.id&&s.wrong&&s.score===r.score))
 }
 assert.equal(visual.rows.length,480);assert.equal(visual.levels.length,80)
 assert(visual.levels.every(r=>r.reference===r.restored))
 const records=[...base,...optional],files=new Set(records.map(r=>r.file))
 assert.equal(files.size,records.length)
 assert.equal(unique(records.map(r=>r.visible)).length,records.length)
 for(const row of records){
  const f=fs.readFileSync(local(row.file))
  assert.equal(row.sha256,hash(f));assert.equal(row.bytes,f.length)
  for(const k of row.sources)assert.deepEqual(bindings[k],[row.file])
 }
 assert.equal(catalog.items.filter(r=>r.tier==='正式候选'&&!files.has(r.file)).length,5)
 assert(!catalog.items.some(r=>r.tier==='校样数字'&&files.has(r.file)))
 assert(catalog.extras.every(r=>files.has(r.file)===(r.usage!=='freshNight')))
 assert.equal(optionalSets.length,20)
 let count=0
 for(const p of pages){
  assert(files.has(p.path))
  const im=await rgba(fs.readFileSync(local(p.path)))
  const entries=routes.filter(r=>r.page===p.path)
  assert.equal(unique(entries.map(r=>r.xywh.join(','))).length,p.count)
  for(const r of entries){
   const [x,y,w,h]=r.xywh
   assert.equal(hash(cut(im,{x,y,w,h})),r.rgbaSha256)
   verifyEdge(im,{x,y,w,h,id:r.id},p.pad,p.encoding.includes('Q94'))
   count++
  }
 }
 assert.equal(count,236)
 assert.equal(summary.signed,rows('coverage').filter(r=>r[3]==='美术通过').length)
 for(const win of windows){
  const {width,height}=await sharp(dir('proof/'+win+'.png')).metadata()
  const [w,h]=win.split('x').map(Number)
  assert(width>=w*5&&height>=h)
 }
 assert(fs.existsSync(dir('proof/retry.png')))
 const prior=load('../b12/compare/checks'),b11=load('../b11/phase2/checks')
 const report={scope:'B11–B13 独立评审，未接入游戏',browser,handOffs:trial.rows.length,chromeCatches:touch.rows.length,
  feedback:b11.totals,ambientSamples:prior.environmentSamples,feedbackScores:prior.scoreChecks,alarmChecks:prior.rawAlarmChecks,
  atlas:visual.summary,selection:summary,candidateSprites:count,files:records.length}
 fs.writeFileSync(dir('checks.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
