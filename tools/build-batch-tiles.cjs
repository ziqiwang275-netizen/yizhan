'use strict'
// B40 将可重复的小形状放入原图集未占用的像素。逐行写入，绝不重采样原件。
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp')
const {createCanvas}=require('@napi-rs/canvas')
const {dir,atlasPath}=require('./clay-paths.cjs')
function tile(width,height,radius){
 const c=createCanvas(width,height),g=c.getContext('2d')
 g.fillStyle='#fff'
 g.beginPath();g.roundRect(0,0,width,height,radius);g.fill()
 return {data:g.getImageData(0,0,width,height).data,width,height}
}
function reserve(table,W,H,key,w,h){
 if(table[key]){
  const [x,y,a,b]=table[key]
  if(a!==w||b!==h)throw Error(key+' size changed')
  return [x,y]
 }
 const parts=Object.values(table)
 for(let y=2;y+h<=H-2;y++){
  let x=2
  while(x+w<=W-2){
   const hit=parts.find(([a,b,c,d])=>x+w+4>a&&a+c+4>x&&y+h+4>b&&b+d+4>y)
   if(!hit)return [x,y]
   x=hit[0]+hit[2]+4
  }
 }
 throw Error('No empty space for '+key)
}
async function build(){
 const index=path.join(dir,'frames.json'),frames=JSON.parse(fs.readFileSync(index,'utf8'))
 const outputs=[]
 const common=atlasPath('common')
 const source=async key=>{
  const [left,top,width,height]=frames.common[key]
  const data=await sharp(common).extract({left,top,width,height}).ensureAlpha().raw().toBuffer()
  return {data,width,height}
 }
 const round=tile(40,40,14),solid=tile(6,6,0)
 const groups={
   common:{flat:solid,curve:round,axle:tile(44,10,4.7)},
   home:{rack_shadow:await source('rack_shadow'),rack_rivet:await source('rack_rivet')},
   daylight:{flat:solid},
 }
 for(const theme of ['region','promo','fresh','night','mega'])groups[theme]={stripe:tile(10,76,4)}
 for(const [group,parts] of Object.entries(groups)){
  const table=frames[group],file=atlasPath(group)
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  for(const [key,part] of Object.entries(parts)){
   const {width:w,height:h}=part,[x,y]=reserve(table,info.width,info.height,key,w,h)
   for(let i=0;i<h;i++)data.set(part.data.subarray(i*w*4,(i+1)*w*4),((y+i)*info.width+x)*4)
   table[key]=[x,y,w,h,0,0]
  }
  outputs.push([file,await sharp(data,{raw:info}).png({compressionLevel:9,adaptiveFiltering:true}).toBuffer()])
 }
 for(const [file,png] of outputs)fs.writeFileSync(file,png)
 fs.writeFileSync(index,JSON.stringify(frames,null,1)+'\n')
 await require('./build-entry.cjs')()
}
module.exports=build
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
