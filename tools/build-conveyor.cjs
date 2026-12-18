'use strict'
// B42：复用已确认的软陶分件。以部件原稿的 256 单位为局部坐标，指针、秤盘和盖子只留活动区域。
const path=require('node:path')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const folder=path.resolve(__dirname,'../docs/美术预览/v0.0.2/分批制作预览/B42/r01/parts')

module.exports=async function machinery(){
 const parts={}
 function paint(key,width,height,draw){
   const ctx=createCanvas(width,height).getContext('2d')
   ctx.imageSmoothingQuality='high'
   draw(ctx)
   parts[key]={width,height,data:ctx.getImageData(0,0,width,height).data}
 }
 for(const [key,file,w,h,x=0,y=0,sw=256,sh=256] of [
   ['weighDial','scale',136,136],
   ['beltInlet','inlet',118,130],['beltBoost','boost',118,130],['beltStop','stop',118,130],
   ['beltOutlet','outlet',112,126],['beltAlarm','alarm',112,126],
   ['rtnBed','bin',122,122],['rtnFace','lilac',110,110],['weighDeck','sky',110,110],
   ['beltWheel','hub',44,44],['weighPan','pan',126,36,0,0,256,72],
   ['weighHand','needle',26,56,102,64,52,112],['rtnLid','lid',126,48,0,0,256,96],
 ]){
   const img=await loadImage(path.join(folder,file+'.png'))
   paint(key,w,h,g=>g.drawImage(img,x*2,y*2,sw*2,sh*2,0,0,w,h))
 }
 // 轨道只沿水平方向拉伸，保留上下搪瓷亮边和轴槽。
 paint('beltRail',16,128,g=>{
   const band=(y,h,...colors)=>{
     const grad=g.createLinearGradient(0,y,0,y+h)
     colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
     g.fillStyle=grad;g.fillRect(0,y,16,h)
   }
   band(0,128,'#ecffce','#87cdad','#458e7f','#204842')
   band(9,86,'#264551','#344962','#344962')
   band(82,40,'#dff8cf','#93d3ad','#5a9f89','#2a6965')
   band(92,21,'#275454','#498074','#4c857b')
 })
 // 预烘斜切，单块占 .47 个带高，首尾透明区域交叠。
 const tread=await loadImage(path.join(folder,'tread.png'))
 paint('beltTread',76,72,g=>{
   g.transform(1,0,-12/72,1,12,0)
   g.drawImage(tread,0,0,64,72)
 })
 paint('beltArrow',50,44,g=>{
   g.lineJoin=g.lineCap='round';g.lineWidth=10
   for(const [dy,color]of [[5,'#38465691'],[0,'#ffffff']]){
     g.strokeStyle=color
     for(const x of [21,42]){
       g.beginPath();g.moveTo(x,6+dy);g.lineTo(x-14,19+dy);g.lineTo(x,32+dy);g.stroke()
     }
   }
 })
 return parts
}

