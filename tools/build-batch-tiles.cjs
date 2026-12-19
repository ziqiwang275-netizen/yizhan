'use strict'
// B40 将可重复的小形状放入原图集未占用的像素。逐行写入，绝不重采样原件。
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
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
// B41：退货袋和工牌原位替换。B44 按主题输出箱面与面单。
async function packageArt(groups,frames){
 const dir=path.resolve(__dirname,'../docs/美术预览/v0.0.2/分批制作预览/B41/r01/parts')
 const bitmap=async (img,width,height)=>({
   width,height,data:await img.resize(width,height,{fit:'fill'}).ensureAlpha().raw().toBuffer()
 })
 for(const [key,file] of [['rtnMail','return_pouch'],['pkg_tag','clerk']]){
   const [,,w,h]=frames.common[key]
   groups.common[key]=await bitmap(sharp(path.join(dir,file+'.png')),w,h)
 }
}
// B47：沿用定稿的小物分件。底牌和锁定票只烘焙材质，文案与状态由游戏绘制。
function menuArt(groups){
 const parts=require('../docs/美术预览/v0.0.2/分批制作预览/B47/r01/parts.cjs')
 function render(width,height,paint){
  const c=createCanvas(width,height),g=c.getContext('2d')
  g.imageSmoothingQuality='high'
  paint(g)
  return {width,height,data:g.getImageData(0,0,width,height).data}
 }
 for(const [key,draw] of Object.entries(parts)){
  groups.home['mode_'+key]=render(132,132,g=>{
   g.shadowColor='#52230655';g.shadowOffsetY=4;g.shadowBlur=5
   g.drawImage(draw(),1,0,130,130)
  })
 }
 function bevel(w,h,r,colors){
  return render(w*2,h*2,g=>{
   g.scale(2,2)
   const fill=g.createLinearGradient(0,0,w*.12,h)
   colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color))
   g.fillStyle='#49220d77';g.beginPath();g.roundRect(0,1.6,w,h-1.6,r);g.fill()
   g.fillStyle=fill;g.beginPath();g.roundRect(0,0,w,h-2.5,r);g.fill()
   g.strokeStyle='#ffffeb88';g.beginPath();g.roundRect(1.3,1,w-2.6,h-5,r-1);g.stroke()
  })
 }
 groups.home.menu_tag=bevel(82,26,10,['#fffde6','#ffe6b1','#f4c078'])
 // 箭头、投影和红点底圈与首页同批绘制，避免每个入口切换 Graphics。
 groups.home.menu_rim=tile(40,40,14)
 groups.home.menu_go=render(48,48,g=>{
  g.fillStyle='#ffffeee0';g.beginPath();g.arc(24,24,23,0,Math.PI*2);g.fill()
  g.lineCap=g.lineJoin='round';g.strokeStyle='#104f41';g.lineWidth=6
  g.beginPath();g.moveTo(20,15);g.lineTo(29,24);g.lineTo(20,33);g.stroke()
 })
 groups.home.menu_disk=tile(48,48,24)
 groups.common.locked_ticket=bevel(72,54,12,['#d9ead7','#c3dac9','#9dc6b4'])
 groups.common.menu_disk=tile(84,84,42)
}
// 易碎箱的三个泡泡预合成一个图块，随公共图集加载。
async function wrapBubbles(){
 const bubble=await loadImage(path.resolve(__dirname,'../art-review/B05/v0.0.1/fragile/parts/bubble.png'))
 const g=createCanvas(64,64).getContext('2d')
 g.imageSmoothingQuality='high'
 for(const [x,y,d] of [[8,4,24],[38,1,19],[19,21,43]])g.drawImage(bubble,x,y,d,d)
 return {data:g.getImageData(0,0,64,64).data,width:64,height:64}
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
 await packageArt(groups,frames)
 const machinery=await require('./build-conveyor.cjs')()
 Object.assign(groups.common,machinery)
 await require('./build-parcels.cjs')(groups,frames)
 menuArt(groups)
 await require('./build-acting.cjs')(groups,frames)
 groups.common.wrapBubbles=await wrapBubbles()
 for(const [group,parts] of Object.entries(groups)){
  const table=frames[group],file=atlasPath(group)
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  // 新旧机械件比例不同，先释放旧帧，保留其他所有分件的位置与像素。
  if(group==='common')for(const key of Object.keys(machinery)){
    if(!table[key])continue
    const [x,y,w,h]=table[key]
    if(w===machinery[key].width&&h===machinery[key].height)continue
    for(let i=y;i<y+h;i++)data.fill(0,(i*info.width+x)*4,(i*info.width+x+w)*4)
    delete table[key]
  }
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
