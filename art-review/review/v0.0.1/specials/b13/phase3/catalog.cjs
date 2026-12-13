'use strict'
const {fs,local,hash,assert,groups,sum,unique,path,at,doc,version,p2,rows,table,save,csv,out,rgba}=require('./source.cjs')
const {inline,atlas,plates,ambient}=require('./inputs.cjs')
const original=rows('../files'),primary=rows('../candidates'),p0=rows('../phase2/files')
const oldPages=new Map(atlas.sources.filter(a=>!a.pages.includes(a.source)).map(a=>[a.source,a.pages]))
const samples=new Set(plates.filter(r=>r.type==='home'&&['normal','large','zero'].includes(r.key)).flatMap(r=>r.files))
const records=[],aliases={},bindings={},items=[],extras=[],duplicates=[],embedded=inline()
const join=a=>unique(a).join(' | ')
async function register(id,kind,usage,expected={},file=id){
 const input=embedded.get(id),buf=input?.buf||fs.readFileSync(local(file))
 const {w,h,data}=await rgba(buf)
 const r={id,kind,usage,file,width:w,height:h,bytes:buf.length,rgba8:w*h*4,sha256:hash(buf),visible:w+'x'+h+':'+hash(data)}
 if(expected.sha256)assert.equal(r.sha256,expected.sha256,id)
 if(expected.w)assert.deepEqual([w,h],[+expected.w,+expected.h],id)
 if(expected.bytes)assert.equal(buf.length,+expected.bytes,id)
 if(input){
  r.original=input.src;r.location=input.location
  r.file=at('parts/'+path.basename(input.src,'.png')+'-'+r.sha256.slice(0,12)+'.webp')
 }
 records.push(r)
}
async function collect(){
 for(const row of original){
  const buf=fs.readFileSync(local(row[2]))
  assert.equal(buf.length,+row[8],row[2]);assert.equal(hash(buf),row[10],row[2])
 }
 for(const r of primary){
  if(!oldPages.has(r[5]))await register(r[5],r[1],r[3],{w:r[8],h:r[9],bytes:r[10],sha256:r[20]})
 }
 for(const a of atlas.pages.filter(a=>a.path.startsWith(at('pages')+'/')))await register(a.path,'图集',a.id,{...a,w:a.width,h:a.height})
 for(const [type,name,w,h,bytes,,sha256] of p0){
  const file=p2(name),found=records.find(r=>r.id===file)
  if(found){assert.equal(found.sha256,sha256);continue}
  await register(file,'二期',type,{w,h,bytes,sha256})
 }
 for(const [id,e] of embedded)await register(id,'局内分件',e.key,e)
 for(const f of unique(ambient().flatMap(e=>e.files)))await register(f,'B12 选配',join(ambient().filter(e=>e.files.includes(f)).map(e=>e.theme)))
}
function resolve(){
 const pools=groups(records,r=>(r.kind==='B12 选配'?'optional/':'main/')+r.visible)
 for(const list of pools.values()){
  list.sort((a,b)=>a.bytes-b.bytes||Number(embedded.has(a.id))-Number(embedded.has(b.id))||a.id.localeCompare(b.id,'en'))
  const first=list[0]
  if(embedded.has(first.id))save(first.file.slice(at('.').length+1),embedded.get(first.id).buf)
  const review=list.every(q=>samples.has(q.id))
  const tier=review?'校样数字':first.kind==='B12 选配'?'营业氛围选配':'正式候选'
  const r={...first,owner:first.id,tier,sources:list.map(q=>q.id)}
  delete r.id
  if(r.kind==='B12 选配')extras.push(r)
  else items.push(r)
  for(const q of list){
   aliases[q.id]=first.file
   if(q!==first)duplicates.push([q.sha256===first.sha256?'文件一致':'同尺寸可见像素一致',q.id,first.file,q.bytes,first.bytes,q.rgba8,q.sha256,first.sha256,q.visible])
  }
 }
 for(const [k,v] of Object.entries(aliases))bindings[k]=[v]
 for(const [f,v] of oldPages)bindings[f]=v.map(k=>aliases[k])
 for(const p of plates)bindings[p.source]=unique(p.files.map(k=>aliases[k]))
 assert.equal(unique(items.map(r=>r.file)).length,items.length)
 assert(Object.values(bindings).every(v=>v.every(Boolean)))
}
function exportMappings(){
 const files=rows('../phase2/resolution').map(a=>a[0])
 const ref=original.filter(r=>r[4]==='场景合成参考')
 const referenceRows=ref.map(r=>{
  const p=plates.find(p=>p.source===r[2])
  const action=!p?'保留参考，按实际采用场景再分层':p.files.length===0?'空状态，无需纹理':files.includes(r[2])?'二期采样替换':'首页互斥状态'
  return [r[1],r[2],action,p?.window,p?.key,p?at('../phase2/'+p.type+'/manifest.json'):'',p?join(bindings[p.source]):'',r[8],r[9]]
 })
 assert.equal(ref.filter(r=>plates.some(p=>p.source===r[2])).length,80)
 assert(files.every(f=>bindings[f]))
 csv('references',[['批次','合成参考','去向（均不作为整屏候选）','档位','状态','定位依据','候选分件','原字节','原RGBA8'],...referenceRows])
 const byPiece=new Map(atlas.routes.map(r=>[r.source+'#'+r.id,r]))
 const linked=rows('../coverage').map(([id,batch,label,status,source,proof,main,alt,slices,note])=>{
  const direct=main?main.split(' | ').flatMap(f=>{assert(bindings[f],f);return bindings[f]}):[]
  const clips=slices?slices.split('、').map(k=>{const r=byPiece.get(k);assert(r,k);return r.page+'#'+r.xywh.join(',')}):[]
  return [id,batch,label,status,join(direct),join(clips),alt,source,proof,note]
 })
 csv('coverage',[['ID','批次','需求','原美术状态','候选文件','对应切片（页#xywh）','备选（互斥）','源稿','校样','原说明'],...linked])
 csv('bindings',[[...table('../candidates')[0],'三期实际文件（锚点与尺寸按原条目，重排图集另查切片）'],...primary.map(r=>[...r,join(bindings[r[5]])])])
 csv('embedded',[['离线引用键','原稿路径','校样页与键','独立候选','原嵌入字节','宽','高','原嵌入SHA256'],...records.filter(r=>embedded.has(r.id)).map(r=>[r.id,r.original,r.location,aliases[r.id],r.bytes,r.width,r.height,r.sha256])])
 const cols=['版本','层级','来源','用途','路径','宽px','高px','文件字节','RGBA8字节','SHA-256','可见像素指纹','全部来源键']
 const row=r=>[version,r.tier,r.kind,r.usage,r.file,r.width,r.height,r.bytes,r.rgba8,r.sha256,r.visible,join(r.sources)]
 csv('candidates',[cols,...items.filter(a=>a.tier==='正式候选').map(row)])
 csv('samples',[cols,...items.filter(a=>a.tier==='校样数字').map(row)])
 csv('optional',[cols,...extras.map(row)])
 csv('aliases',[['去重依据','原引用键','保留文件','原引用字节','保留文件字节','省去的重复解码字节','原SHA256','保留SHA256','可见像素指纹'],...duplicates])
}
;(async()=>{
 await collect();resolve();exportMappings()
 const stats=v=>({count:v.length,bytes:sum(v,'bytes'),rgba8:sum(v,'rgba8')})
 const main=records.filter(r=>r.kind!=='B12 选配')
 const summary={checked:original.length,primary:primary.length,alternates:rows('../alternates').length,replacedPages:oldPages.size,
  p0:p0.length,reused:p0.length-main.filter(r=>r.kind==='二期').length,embedded:embedded.size,
  before:stats(main),pool:stats(items),main:stats(items.filter(a=>a.tier==='正式候选')),samples:stats(items.filter(a=>a.tier==='校样数字')),optional:stats(extras),aliases:duplicates.length,exact:duplicates.filter(r=>r[0]==='文件一致').length,
  groups:items.filter(r=>r.sources.length>1).length,byKind:Object.fromEntries(Array.from(groups(items.filter(a=>a.tier==='正式候选'),r=>r.kind),([k,v])=>[k,stats(v)]))}
 out('catalog',{version,summary,items,extras,bindings})
 console.log(summary)
})().catch(e=>{console.error(e);process.exitCode=1})
