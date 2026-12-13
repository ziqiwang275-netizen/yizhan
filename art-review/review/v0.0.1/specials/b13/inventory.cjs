'use strict'
// The ledger covers the same physical exports as alignment. Inputs are read-only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict'),sharp=require('sharp')
const {root,batches,folder,read}=require('../../alignment/measure.cjs')
const version='v0.0.1'
const prefix=b=>'art-review/'+b+'/'+version+'/'
const local=f=>path.resolve(root,f)
const json=f=>JSON.parse(fs.readFileSync(path.join(__dirname,f+'.json'),'utf8'))
const save=(f,v)=>fs.writeFileSync(path.join(__dirname,f),v)
const output=(f,v)=>save(f+'.json',JSON.stringify(v,null,2)+'\n')
function csv(name,rows){
 const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"'
 save(name+'.csv','\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n')
}
function input(name){
 return fs.readFileSync(path.join(__dirname,'../../alignment',name+'.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.slice(1,-1).split('","').map(s=>s.replaceAll('""','"')))
}
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex')
function groups(list,key){
 const g=new Map()
 for(const row of list){
  const v=key(row)
  if(v==null)continue
  if(!g.has(v))g.set(v,[])
  g.get(v).push(row)
 }
 return g
}
const sum=(list,k)=>list.reduce((s,v)=>s+v[k],0)
function inventory(){
 const rows=input('files').map(([batch,file,group,ext,w,h,l,t,r,b,scale,note,bytes])=>{
  const bitmap=['webp','png'].includes(ext)
  return {batch,file,path:prefix(batch)+file,group,ext,w:+w,h:+h,trim:l===''?null:[+l,+t,+r,+b],scale,note,bytes:+bytes,bitmap,rgba8:bitmap?w*h*4:0}
 })
 const actual=batches.flatMap(b=>fs.readdirSync(folder(b),{recursive:true}).filter(f=>/\.(?:png|webp|svg|ora|mp4)$/i.test(f)).map(f=>prefix(b)+f.replaceAll('\\','/')))
 assert.deepEqual(rows.map(r=>r.path).sort(),actual.sort(),'文件增减，请先刷新 alignment/files.cjs')
 return rows
}
async function main(){
 const rows=inventory(),sameSize=groups(rows.filter(r=>r.bitmap),r=>r.w+'x'+r.h)
 sharp.cache(false)
 for(const r of rows){
  const buf=fs.readFileSync(local(r.path))
  assert.equal(buf.length,r.bytes,r.path+' 字节已变，请刷新 alignment/files.cjs')
  r.sha256=hash(buf)
  if(!r.bitmap)continue
  // Only equal dimensions can match. Ignore invisible RGB but preserve RGB at every alpha > 0.
  const key=r.w+'x'+r.h
  if(sameSize.get(key).length<2)continue
  const {data,info}=await sharp(buf).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height,info.channels],[r.w,r.h,4],r.path)
  for(let i=3;i<data.length;i+=4)if(!data[i])data[i-3]=data[i-2]=data[i-1]=0
  r.visual=key+':'+hash(data)
 }
 output('fingerprints',rows.map(({path,sha256,visual})=>({path,sha256,visual})))
 const duplicate=k=>[...groups(rows,r=>r[k]).values()].filter(g=>g.length>1)
 console.log('Files',rows.length,'byte groups',duplicate('sha256').length,'same visible RGBA groups',duplicate('visual').length)
}
module.exports={root,fs,path,assert,batches,folder,read,version,prefix,local,json,save,output,csv,input,hash,groups,sum,inventory}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
