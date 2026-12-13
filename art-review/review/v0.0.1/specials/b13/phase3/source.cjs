'use strict'
// All paths written to catalogs are project-relative. Inputs are immutable.
const base=require('../inventory.cjs')
const {fs,path,root,hash,local,assert}=base
const sharp=require('sharp')
const rel=file=>path.relative(root,file).replaceAll('\\','/')
const here=f=>path.resolve(__dirname,f),at=f=>rel(here(f))
const save=(f,bytes)=>{
 const file=here(f)
 assert(file.startsWith(__dirname+path.sep),'Output must belong to B13 phase 3')
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes)
}
const read=f=>fs.readFileSync(here(f),'utf8')
const doc=f=>JSON.parse(read(f+'.json'))
const out=(name,obj)=>save(name+'.json',JSON.stringify(obj,null,2)+'\n')
const table=name=>read(name+'.csv').trim().split(/\r?\n/).map(l=>{
 assert(l.startsWith('"')&&l.endsWith('"'),name)
 return l.slice(1,-1).split('","').map(v=>v.replaceAll('""','"'))
})
const rows=n=>table(n).slice(1)
const csv=(n,arr)=>base.csv('phase3/'+n,arr)
const p2=f=>f.startsWith('art-review/')?f:at('../phase2/'+f)
const p1=doc('../atlas/atlases').atlases
const {windows}=doc('../phase2/report')
const unique=a=>[...new Set(a)]
const mib=n=>+(n/1048576).toFixed(3)
function clear(buf){
 for(let i=3;i<buf.length;i+=4)if(!buf[i])buf.writeUInt32LE(0,i-3)
 return buf
}
async function rgba(buf){
 const {data,info}=await sharp(buf).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true})
 assert.equal(info.channels,4)
 return {w:info.width,h:info.height,data:clear(data)}
}
function cut(src,{x,y,w,h},p=0){
 assert(x>=p&&y>=p&&x+w+p<=src.w&&y+h+p<=src.h)
 const n=4*(w+p*2),out=Buffer.alloc(n*(h+2*p))
 for(let j=-p;j<h+p;j++){
  const pos=((y+j)*src.w+x-p)*4
  src.data.copy(out,n*(j+p),pos,pos+n)
 }
 return out
}
function verifyEdge(src,r,p,lossy=false){
 const {x,y,w,h}=r
 for(let j=-p;j<h+p;j++)for(let i=-p;i<w+p;i++){
  if(i>=0&&i<w&&j>=0&&j<h)continue
  const a=((y+j)*src.w+x+i)*4
  const b=((y+Math.max(0,Math.min(j,h-1)))*src.w+x+Math.max(0,Math.min(i,w-1)))*4
  assert.equal(src.data[a+3],src.data[b+3],r.id+' edge alpha')
  if(!lossy)assert.equal(src.data.readUInt32LE(a),src.data.readUInt32LE(b),r.id+' edge RGBA')
 }
}
const gap=(a,b)=>Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h)
module.exports={...base,sharp,rel,here,at,read,save,doc,out,table,rows,csv,p1,p2,windows,unique,mib,clear,rgba,cut,verifyEdge,gap}
