'use strict'
// Independently read what was delivered, including hashes, source links and scene references.
const {fs,path,assert,batches,prefix,local,read,input,json,output,hash,groups,sum,csv}=require('./inventory.cjs')
const sharp=require('sharp')
const table=name=>{
 const [cols,...rows]=fs.readFileSync(path.join(__dirname,name+'.csv'),'utf8').trim().split(/\r?\n/).map(r=>r.slice(1,-1).split('","').map(v=>v.replaceAll('""','"')))
 rows.forEach(r=>assert.equal(r.length,cols.length,name+' columns'))
 return rows
}
const stats=json('summary'),master=input('items'),files=table('files'),raw=new Map(files.map(r=>[r[2],r])),candidates=table('candidates'),variants=table('alternates')
const byFile=new Map(candidates.map(c=>[c[5],c])),indices=table('coverage'),{scenes}=json('scenes/scenes')
const {atlases}=json('atlas/atlases'),routes=json('routes'),sources=table('routes')
const exists=p=>assert(fs.existsSync(local(p)),p)
const total=(rs,k)=>rs.reduce((a,r)=>a+Number(r[k]),0)
const resolve=(p,s)=>path.resolve(path.dirname(p),decodeURIComponent(s))
async function main(){
 // The handoff links to this very report. During a rebuild no previous success is current.
 output('checks',{status:'复核未完成'})
 assert.equal(files.length,raw.size)
 assert.equal(files.length,1861)
 assert.equal(indices.length,232)
 assert.deepEqual(indices.map(x=>x.slice(0,4)),master.map(x=>x.slice(0,4)))
 assert(!indices.some(i=>i[0]==='CAT-06'))
 assert.equal(indices.filter(i=>i[3]==='美术通过').length,2)
 assert.deepEqual([...new Set(indices.map(i=>i[1]))].sort(),batches)
 for(const row of indices){
  exists(row[4]);exists(row[5]);assert(row[9])
  for(const f of [row[6],row[7]].filter(Boolean).flatMap(s=>s.split(' | ')))assert(raw.has(f),f)
 }
 const byteGroups=[...groups(files,f=>f[10]).values()].filter(g=>g.length>1)
 const visualGroups=[...groups(files.filter(r=>r[11]),r=>r[11]).values()].filter(g=>g.length>1)
 assert.equal(byteGroups.length,stats.duplicate.binary)
 assert.equal(visualGroups.length,table('duplicates').length)
 for(const g of visualGroups){
  assert.equal(new Set(g.map(r=>r[12])).size,1)
  assert(g.some(r=>r[2]===g[0][13]))
  assert(g.filter(f=>byFile.has(f[2])).length<=1)
 }
 assert.equal(byFile.size,candidates.length)
 assert.deepEqual([candidates.length,total(candidates,10),total(candidates,11)],Object.values(stats.primary))
 assert.equal(total(candidates.filter(r=>r[1]==='B02'),10),read('B02','mobile/inventory').bytes)
 assert.equal(total(candidates.filter(r=>r[1]==='B02'),11),read('B02','mobile/inventory').rgba8)
 for(const r of variants)assert(!byFile.has(r[5]))
 for(const r of [...candidates,...variants]){
  const f=raw.get(r[5]),buf=fs.readFileSync(local(r[5]))
  assert.equal(r[4],f[4])
  assert.equal(hash(buf),r.at(-1))
  assert.equal(buf.length,+r[10])
  const {width,height}=await sharp(buf).metadata()
  assert.deepEqual([width,height,width*height*4], [+r[8],+r[9],+r[11]])
  assert(!/\/(proofs?|screens|plates|layers|hd|checks|source)\//.test(r[5]),r[5])
  assert(r[2]&&r[7]&&r[6])
  exists(r[7]);if(r[16])exists(r[16])
 }
 assert.equal(atlases.length,11)
 assert.equal(atlases.flatMap(a=>a.slices).length,236)
 for(const a of atlases){
  assert.equal(byFile.get(a.path).at(-1),a.sha256)
  assert(a.minGap>=2&&a.pad>=2&&a.height<=2048&&a.width<=2048)
  for(const s of a.slices)if(s.source)assert(raw.has(s.source),s.source)
 }
 const timeline=new Map(scenes.map(s=>[s.id+'/'+s.window,s]))
 assert.equal(timeline.size,36)
 assert.equal(routes.length,timeline.size)
 const pending=new Set()
 for(const r of routes){
  const s=timeline.get(r.id+'/'+r.window),linked=sources.filter(t=>t[0]===s.id&&t[1]===s.window)
  assert.deepEqual(linked.map(t=>t[2]).sort(),s.files.slice().sort())
  const picked=[...new Set(linked.map(t=>t[4]).filter(Boolean))]
  assert.deepEqual(picked,r.candidates)
  const list=picked.map(p=>byFile.get(p))
  assert.equal(total(list,10),r.bytes)
  assert.equal(total(list,11),r.rgba8)
  for(const p of r.pending){pending.add(p);assert(!byFile.has(p))}
  for(const t of linked){
   if(!t[4])assert(r.pending.includes(t[2]))
   if(t[5])assert(atlases.find(a=>a.path===t[4]).slices.some(v=>v.id===t[5]))
  }
 }
 assert.deepEqual([...pending].sort(),table('pending').map(r=>r[0]).sort())
 const themes=table('themes')
 assert.equal(new Set(themes.map(t=>t[1])).size,83)
 assert.equal(themes.filter(t=>t[6]!=='无').length,3)
 for(const t of themes)for(const col of [7,8,9])exists(t[col])
 for(const test of stats.startup){
  assert.equal(test.bytes,total(test.paths.map(f=>byFile.get(f)),10))
  assert.equal(test.headroom,3200000-test.bytes)
 }
 const book=prefix('B08')+'book/',silhouettes=[]
 for(const r of candidates.filter(f=>f[5].startsWith(book+'card/'))){
  const p=r[5],lock=p.replace('/card/','/lock/'),detail=p.replace('/card/','/detail/')
  assert(byFile.has(lock)&&byFile.has(detail))
  const alpha=f=>sharp(local(f)).extractChannel('alpha').raw().toBuffer()
  assert((await alpha(p)).equals(await alpha(lock)),p)
  silhouettes.push([r[2],p,lock,detail,'相同',byFile.get(lock)[10],byFile.get(lock)[11]])
 }
 assert.equal(silhouettes.length,30)
 csv('book',[['编号','卡面','锁定','详情','卡面与剪影Alpha','剪影字节','剪影RGBA8字节'],...silhouettes])
 const docs=['README.md','scenes/README.md','atlas/README.md','../README.md','../../readiness/README.md','../../../../../docs/美术重制分批制作计划_v0.0.1.md']
 let links=0
 for(const fn of docs){
  const doc=path.join(__dirname,fn)
  for(const [,href]of fs.readFileSync(doc,'utf8').matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)){
   if(/^https?:/.test(href))continue
   assert(fs.existsSync(resolve(doc,href)),fn+' '+href)
   links++
  }
 }
 const report={status:'离线复核通过',files:raw.size,items:indices.length,primary:byFile.size,alternate:variants.length,duplicateGroups:visualGroups.length,bitIdenticalGroups:byteGroups.length,atlases:atlases.length,slices:sum(atlases.map(a=>({n:a.slices.length})),'n'),scenes:timeline.size,sourceRefs:sources.length,pending:pending.size,alphaPairs:silhouettes.length,lockBytes:total(silhouettes,5),lockRGBA8:total(silhouettes,6),docs:docs.length,links}
 output('checks',report)
 console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
