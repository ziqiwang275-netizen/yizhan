'use strict'
const {rows,assert,fs,local,rgba,cut,hash}=require('../b13/phase3/source.cjs')
const path=require('node:path')
const csv=n=>rows('../../b22/'+n)
;(async()=>{
 const manifest=csv('manifest'),sig=new Set(),dups=[],counts={pictures:0,slices:0,placements:0}
 const files=new Map()
 for(const [kind,,file,w,h,,,sha]of manifest){
  const buf=fs.readFileSync(local(file))
  assert.equal(hash(buf),sha)
  if(!+w)continue
  const img=await rgba(buf)
  assert.deepEqual([img.w,img.h],[+w,+h])
  if(['基础','材质'].includes(kind)){
   const key=w+'x'+h+':'+hash(img.data)
   if(sig.has(key))dups.push(file)
   sig.add(key);files.set(file,[+w,+h])
  }
  counts.pictures++
 }
 const pages=new Map()
 for(const [,,role,f,rect,anchor,,,expected]of csv('slices')){
  assert(files.has(f)&&anchor,role)
  if(!pages.has(f))pages.set(f,await rgba(fs.readFileSync(local(f))))
  const [x,y,w,h]=rect.split(',').map(Number)
  assert.equal(hash(cut(pages.get(f),{x,y,w,h})),expected,role)
  counts.slices++
 }
 for(const [group,,,key,f,src,dst]of csv('placement')){
  assert(files.has(f),key)
  if(group!=='daily'){
   const [x,y,w,h]=src.split(',').map(Number),[W,H]=files.get(f)
   assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=W&&y+h<=H,key)
   assert(dst.split(',').length===4&&dst.split(',').map(Number).every(Number.isFinite),key)
  }
  counts.placements++
 }
 assert.deepEqual(dups,[])
 const res={...counts,pages:pages.size,unique:files.size,duplicates:dups}
 console.log(res)
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(res,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1})
