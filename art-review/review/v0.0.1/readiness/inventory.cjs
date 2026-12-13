'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const sharp=require('sharp'),Zip=require('jszip')
const {root,folder,batches}=require('../alignment/measure.cjs')
const csv=file=>fs.readFileSync(file,'utf8').trim().split(/\r?\n/).slice(1).map(r=>r.slice(1,-1).split('","').map(v=>v.replaceAll('""','"')))
const files=csv(path.join(__dirname,'../alignment/files.csv'))
const plan=csv(path.join(root,'docs/美术重制资源清单_v0.0.1.csv'))
const reviewed=csv(path.join(__dirname,'../alignment/items.csv'))
const sample=plan.filter(row=>row[9]==='本轮')
const report={items:sample.length,states:{},batches:{},count:files.length,ora:0,layers:0,video:0,videoFrames:0,images:0,spaces:{},atlases:[],unnamed:[],exceptions:[],documents:0,links:0}
const exists=f=>fs.existsSync(f)&&fs.statSync(f).size>0
async function main(){
 assert.equal(sample.length,232)
 assert.equal(new Set(sample.map(r=>r[0])).size,232)
 assert.deepEqual(plan.filter(r=>r[9]!=='本轮').map(r=>r[0]),['CAT-06'])
 assert.deepEqual(reviewed.map(r=>r[0]),sample.map(r=>r[0]))
 for(const [i,r]of sample.entries()){
  report.states[r[10]]=(report.states[r[10]]||0)+1
  const rec=reviewed[i]
  assert(rec[7]===r[11]&&r[12]&&exists(path.join(root,r[11]))&&exists(path.join(root,rec[6])),r[0])
 }
 for(const b of batches){
  const base=folder(b)
  const names=fs.readdirSync(base,{recursive:true}).map(x=>x.replaceAll('\\','/')).filter(s=>/\.(png|webp|mp4|svg|ora)$/i.test(s)).sort()
  const all=files.filter(r=>r[0]===b)
  assert.deepEqual(names,all.map(r=>r[1]).sort())
  const row=report.batches[b]={items:sample.filter(r=>r[1]===b).length,files:all.length,reviewBytes:0,taggedTextures:0,taggedBytes:0,largestRGBA8:0}
  for(const [,name,role,ext,w,h,,,,,,,bytes]of all){
   const f=path.join(base,name)
   assert(exists(f)&&+bytes===fs.statSync(f).size,f)
   row.reviewBytes+=+bytes
   if(role.startsWith('手机')){
    row.taggedTextures++
    row.taggedBytes+=+bytes
    row.largestRGBA8=Math.max(row.largestRGBA8,w*h*4)
    if(role==='手机图集')report.atlases.push([b,name,+w,+h])
    assert(Math.max(w,h)<=2048)
   }
   if(ext==='ora'){
    const z=await Zip.loadAsync(fs.readFileSync(f),{checkCRC32:true})
    const xml=await z.file('stack.xml').async('string')
    const layers=Array.from(xml.matchAll(/<layer\b[^>]*?\bsrc="([^"]+)"/g),m=>m[1])
    assert(layers.length>0&&layers.every(k=>z.file(k)),f)
    report.ora++;report.layers+=layers.length
   }else if(ext==='mp4'){
    const stdout=execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_frames,nb_read_frames','-of','json',f],{windowsHide:true})
    const v=JSON.parse(stdout).streams[0]
    assert(+v.nb_read_frames>0&&v.nb_read_frames===v.nb_frames,f)
    report.video++;report.videoFrames+=+v.nb_read_frames
   }else{
    const image=sharp(f,{failOn:'error'}),meta=await image.metadata()
    const thumb=await image.resize({width:48,height:48,fit:'inside',withoutEnlargement:true}).raw().toBuffer()
    assert(thumb.length>0&&meta.width==w&&meta.height==h,name)
    report.images++;report.spaces[meta.space]=(report.spaces[meta.space]||0)+1
    if(meta.space!=='srgb')report.exceptions.push([b,name,meta.space])
   }
  }
  console.log(b,row.items,row.files)
 }
 const runtime=fs.readdirSync(path.join(root,'assets'),{recursive:true})
 report.runtimeImages=runtime.filter(v=>/\.(png|jpg|jpeg|webp|svg|atlas|ktx|pvr)$/i.test(v)).length
 const docs=['docs/美术重制分批制作计划_v0.0.1.md','docs/美术制作规范_v0.0.1.md','art-review/review/v0.0.1/alignment/README.md','art-review/review/v0.0.1/alignment/items.md','art-review/review/v0.0.1/readiness/README.md','art-review/review/v0.0.1/style/README.md','art-review/review/v0.0.1/polish/README.md','art-review/review/v0.0.1/atmosphere/README.md','art-review/review/v0.0.1/specials/README.md']
 for(const sub of ['','atlas/','scenes/','phase2/','phase2/home/','phase2/play/','phase2/daily/','phase2/workshop/','phase3/'])docs.push('art-review/review/v0.0.1/specials/b13/'+sub+'README.md')
 for(const sub of ['','home/','dialog/','reward/'])docs.push('art-review/review/v0.0.1/specials/b11/phase1/'+sub+'README.md')
 for(const sub of ['','landing/','seal/','pressure/','movie/'])docs.push('art-review/review/v0.0.1/specials/b11/phase2/'+sub+'README.md')
 for(const name of ['README.md','home/README.md','play/README.md','survey.md'])docs.push('art-review/review/v0.0.1/specials/b12/phase1/'+name)
 docs.push('art-review/review/v0.0.1/specials/b12/phase2/README.md')
 docs.push('art-review/review/v0.0.1/specials/b12/phase3/README.md')
 docs.push('art-review/review/v0.0.1/specials/b12/compare/README.md')
 docs.push('art-review/review/v0.0.1/specials/final/README.md')
 docs.push('art-review/review/v0.0.1/specials/b07/README.md')
 docs.push('art-review/review/v0.0.1/specials/b08/README.md')
 docs.push('art-review/review/v0.0.1/specials/b03/README.md')
 docs.push('art-review/review/v0.0.1/specials/b04/README.md')
 docs.push('art-review/review/v0.0.1/specials/b05/README.md')
 docs.push('art-review/review/v0.0.1/specials/b06/README.md')
 docs.push('art-review/review/v0.0.1/specials/cross/README.md')
 docs.push('art-review/review/v0.0.1/specials/opening/README.md')
 for(const b of batches)for(const name of fs.readdirSync(folder(b),{recursive:true}))if(/README\.md$/i.test(name))docs.push(path.relative(root,path.join(folder(b),name)))
 for(const name of docs){
  const f=path.join(root,name)
  if(!fs.existsSync(f)){report.unnamed.push(name);continue}
  report.documents++
  for(const [,part]of fs.readFileSync(f,'utf8').matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)){
   if(/^https?:/.test(part))continue
   report.links++
   if(!fs.existsSync(path.resolve(path.dirname(f),decodeURIComponent(part))))report.unnamed.push([name,part])
  }
 }
 fs.writeFileSync(path.join(__dirname,'inventory.json'),JSON.stringify(report,null,2)+'\n')
 console.log(report)
 assert.deepEqual(report.unnamed,[])
}
main().catch(e=>{console.error(e);process.exitCode=1})
