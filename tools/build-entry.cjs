'use strict'
// 从通用图集逐行拷贝首页必需的分件。保留透明像素、尺寸和九宫格边界。
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {atlasPath,dir}=require('./clay-paths.cjs')
async function buildEntry(){
 const index=path.join(dir,'frames.json'),frames=JSON.parse(fs.readFileSync(index,'utf8'))
 const keys='mint cream rack_rivet rack_shadow cash heart star clock flame cup upgrade book task calendar startCap play'.split(' ')
 const {data,info}=await sharp(atlasPath('common')).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const width=684,rows=[],table={}
 let y=2
 for(const key of keys.sort((a,b)=>frames.common[b][3]-frames.common[a][3])){
  const [,,w,h,dx,dy]=frames.common[key]
  let row=rows.find(r=>r.x+w<=width-2&&h<=r.h)
  if(!row){row={x:2,y,h};rows.push(row);y+=h+4}
  if(row.x+w>width-2||y-2>2048)throw Error('entry atlas overflow: '+key)
  table[key]=[row.x,row.y,w,h,dx,dy]
  row.x+=w+4
 }
 const height=y-2,rgba=Buffer.alloc(width*height*4)
 for(const [key,[x,y,w,h]] of Object.entries(table)){
  const [u,v]=frames.common[key]
  for(let j=0;j<h;j++){
   const start=((v+j)*info.width+u)*4
   data.copy(rgba,((y+j)*width+x)*4,start,start+w*4)
  }
 }
 const png=await sharp(rgba,{raw:{width,height,channels:4}}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()
 frames.entry=table
 fs.writeFileSync(atlasPath('entry'),png)
 fs.writeFileSync(index,JSON.stringify(frames,null,1)+'\n')
 console.log('entry',keys.length,width,height,png.length)
}
module.exports=buildEntry
if(require.main===module)buildEntry().catch(e=>{console.error(e);process.exitCode=1})
