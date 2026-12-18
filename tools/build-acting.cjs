'use strict'
// B49 将定稿的眼睑裁切和小型光效烘焙到现有图集。首屏不加载局内纹理。
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {atlasPath}=require('./clay-paths.cjs')
function paint(width,height,draw){
 const g=createCanvas(width,height).getContext('2d')
 draw(g)
 return {width,height,data:g.getImageData(0,0,width,height).data}
}
function shine(g){
 g.beginPath()
 for(const [x,y] of [[12,0],[14,9],[21,12],[14,15],[12,24],[10,15],[3,12],[10,9]])g.lineTo(x,y)
 g.closePath();g.fillStyle='#fff';g.fill()
}
function beam(width,height,span,slope){
 return paint(width,height,g=>{
   const dx=span*slope
   g.transform(1,0,-dx/height,1,(width+dx)/2,0)
   const r=(width-dx)/2,light=g.createLinearGradient(-r,0,r,0)
   light.addColorStop(0,'#fff4b300');light.addColorStop(.54,'#fff6c1');light.addColorStop(1,'#fff4b300')
   g.fillStyle=light;g.fillRect(-r,0,r*2,height)
 })
}
module.exports=async function acting(groups,frames){
 const [home,actor,day]=await Promise.all(['home','actor','daylight'].map(k=>loadImage(atlasPath(k))))
 const [cx,cy]=frames.home.coat
 // 去掉围裙原画中固定的手臂和尾巴，颈部遮挡区留在头后。
 groups.home.torso=paint(180,146,g=>{
   g.translate(-121,-215);g.beginPath()
   for(const [x,y] of [[119,354],[120,280],[140,216],[185,195],[261,195],[286,226],[302,281],[303,361],[119,361]])g.lineTo(x,y)
   g.closePath();g.clip();g.drawImage(home,cx,cy,268,166,63,195,268,166)
 })
 for(const k of ['glint','blade']){
   const [x,y,w,h]=frames.daylight[k]
   groups.home[k]=paint(w,h,g=>g.drawImage(day,x,y,w,h,0,0,w,h))
 }
 groups.actor={}
 const [ex,ey]=frames.home.dog_eyes
 const [ax,ay,aw,ah]=frames.actor.eye
 // 上下眼皮相向闭合，保留原瞳孔和高光的大小。
 for(let i=0;i<5;i++){
   const opening=1-i/5
   for(const side of [0,1])groups.home['eye'+side+'_'+i]=paint(25,26,g=>{
     g.beginPath();g.ellipse(12.5,13,13,13*opening,0,0,2*Math.PI);g.clip()
     g.drawImage(home,ex+86*side,ey+(side?0:12),25,26,0,0,25,26)
   })
   groups.actor['eye_'+i]=paint(aw,ah,g=>{
     g.beginPath();g.ellipse(aw/2,ah/2,aw*.52,aw*.5*opening,0,0,2*Math.PI);g.clip()
     g.drawImage(actor,ax,ay,aw,ah,0,0,aw,ah)
   })
 }
 for(const group of [groups.actor,groups.home]){
   for(const sad of [false,true]){
     if(sad&&group===groups.home)continue
     group[sad?'sad_lid':'lid']=paint(32,16,g=>{
       g.beginPath();g.moveTo(3,9);g.quadraticCurveTo(16,sad?19:-2,29,8)
       g.strokeStyle='#482518';g.lineWidth=3.7;g.lineCap='round';g.stroke()
     })
   }
 }
 groups.actor.shine=paint(24,24,shine)
 groups.actor.drop=paint(54,72,g=>{
   g.translate(27,39);g.scale(.5,.5)
   g.beginPath();g.moveTo(0,-69);g.bezierCurveTo(-95,41,-20,58,0,58);g.bezierCurveTo(36,58,78,30,0,-69)
   g.fillStyle='#66ddfa';g.fill();g.strokeStyle='#235972';g.lineWidth=9;g.stroke()
   g.beginPath();g.ellipse(-13,2,9,15,0,0,2*Math.PI);g.fillStyle='#eaffff';g.fill()
 })
 groups.daylight.sun=beam(140,20,55,.44)
 groups.daylight.ray=beam(91,16,55,1.36)
 groups.daylight.flash=beam(38,20,23,1)
 groups.daylight.shine=paint(24,24,shine)
 groups.daylight.dot=paint(12,12,g=>{g.fillStyle='#fff';g.beginPath();g.arc(6,6,6,0,2*Math.PI);g.fill()})
}
