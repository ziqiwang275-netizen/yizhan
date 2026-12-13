'use strict'
// Local articulation tests only. Full-stage timing, trajectory and scores live in dispatch.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {fx,art,images,png}=require('./build.cjs')
const dark='#14312c',panel='#29433b',fg='#fafffc',mint='#93eccb',muted='#c5dbcf',gold='#ffda86'
const screens=[[360,640],[390,845],[430,932],[360,840]].map(([W,H])=>({
  name:W+' × '+H,drone:Math.min(68,58*W/360),tag:42*W/360,box:41.76*W/360
}))
const limits=[{name:'下限',drone:51,tag:34,box:41.76},{name:'上限',drone:70,tag:54,box:49.88}]
function text(g,s,x,y,size=16,col=fg,align='center'){
 label(g,s,x,y,size,size>15?'heading':'body',col,align)
}
function board(g,title,right){
 rect(g,0,0,g.canvas.width,g.canvas.height,0,dark)
 text(g,title,26,33,24,fg,'left');text(g,right,g.canvas.width-26,33,16,mint,'right')
}
function parcel(g,im,x,top,w){
 g.drawImage(im.box,x-w/2,top,w,.891*w)
}
function grip(g,im,x,y,w,box,ms=0,reduced=false){
 parcel(g,im,x,y+.33*w,box)
 fx.drone(g,im,{x,y,w,ms,grip:1,reduced})
}
function stills(im,mobile){
 png('proof',art(g=>{
   board(g,'双旋翼帮手与常驻店员','B05  ·  SPEC-17 / 18')
   rect(g,20,66,658,325,17,panel)
   text(g,'限次帮手',46,100,21,gold,'left')
   text(g,'双旋翼出勤，夹住箱沿',46,137,16,fg,'left')
   fx.drone(g,im,{x:182,y:246,w:268,ms:30})
   grip(g,im,500,153,230,165,89)
   text(g,'张开',182,365,16,muted)
   rect(g,694,66,336,325,17,panel)
   text(g,'常驻店员',720,100,21,mint,'left')
   text(g,'只收普通件，工牌轻摆一次',720,137,16,fg,'left')
   fx.tag(g,im,{x:862,y:259,w:207,ms:37})
   text(g,'夹爪与工牌',26,431,19,fg,'left')
   text(g,'低动效停桨、停摆，保留接件结果',1024,431,15,muted,'right')
   const states=['向下张开','向内收拢','扣住箱沿','工牌接件','余摆','回稳']
   for(const [i,name]of states.entries()){
     const x=100+i*170
     rect(g,x-80,462,160,157,13,i<3?'#593f32':panel)
     if(i===2)grip(g,im,x,504,112,78,80)
     else if(i<3)fx.drone(g,im,{x,y:533,w:135,ms:i*40,grip:i*.5})
     else fx.tag(g,im,{x,y:540,w:121,ms:[38,128,260][i-3]})
     text(g,name,x,644,16,fg)
     text(g,i<3?'收爪 '+i*50+'%':[38,128,260][i-3]+' ms',x,669,14,muted)
   }
   text(g,'独立分件',26,713,19,fg,'left')
   const names=['机身与脸屏','左夹爪','右夹爪','保护圈','投影前桨叶','桨毂','围裙','工牌']
   for(const [i,key]of Object.keys(fx.files).entries()){
     const x=80+i*127,im0=im[key],s=Math.min(105/im0.width,81/im0.height)
     rect(g,x-60,743,120,98,11,i%2===0?panel:'#f8deb8')
     g.drawImage(im0,x-im0.width*s*.5,793-im0.height*s*.5,im0.width*s,im0.height*s)
     text(g,names[i],x,863,15,muted)
   }
 },1050,890))
 png('sizes',art(g=>{
   im=mobile
   board(g,'帮手与工牌  /  手机原大','四档局部试排  ·  1×')
   const xs=[264,379,499,624,744,860]
   for(const [i,cap]of ['张开','抓取','停桨','静止','轻摆','低动效'].entries())text(g,cap,xs[i],86,16,fg)
   const fmt=x=>Number(x.toFixed(2))
   const rows=[...screens,...limits,{...limits[0],name:'下限灰度'},{...limits[0],name:'下限剪影'}]
   for(const [i,o]of rows.entries()){
     const y=160+i*104,pale=i===1||i===4||i===7
     rect(g,18,y-48,903,96,11,pale?'#f8deb8':i%2?panel:'#553c32')
     text(g,o.name,36,y-13,18,pale?'#3a2c23':fg,'left')
     text(g,'机 '+fmt(o.drone)+'   牌 '+fmt(o.tag),36,y+14,14,pale?'#5e442c':muted,'left')
     g.save()
     if(i===6)g.filter='grayscale(100%)'
     if(i===7)g.filter='brightness(0%)'
     const yy=y-o.box*.4455-o.drone*.035
     fx.drone(g,im,{x:xs[0],y:y-3,w:o.drone,ms:64})
     grip(g,im,xs[1],yy,o.drone,o.box,17)
     grip(g,im,xs[2],yy,o.drone,o.box,170,true)
     for(let j=0;j<3;j++)fx.tag(g,im,{x:xs[3+j],y,w:o.tag,ms:j===0?-1:33,reduced:j===2})
     g.restore()
   }
 },940,955))
}
const smooth=u=>u<0?0:u>1?1:u*u*(3-2*u)
function pose(g,im,x,top,w,box,t,reduced){
 const down=smooth((t-175)/265)-smooth((t-1280)/250)
 const lift=smooth((t-530)/300)-smooth((t-900)/275)
 const grasp=smooth((t-380)/150)-smooth((t-1180)/135)
 const h=reduced?0:.21*w*lift
 parcel(g,im,x,top-h,box)
 const air=reduced?(grasp>.5?0:.21):.21*(1-down)
 fx.drone(g,im,{x,y:top-w*(.33+air)-h,w,ms:t,grip:reduced?+(grasp>.5):grasp,reduced})
}
function frame(g,im,t,mobile){
 const i=Math.floor(t/2000),ms=t%2000,reduced=i===2
 g.save();g.scale(2,2)
 rect(g,0,0,390,566,0,dark)
 text(g,'出勤与接件',20,33,20,fg,'left')
 text(g,['夹爪试合','工牌试摆','低动效'][i],370,33,16,mint,'right')
 rect(g,18,66,354,340,16,panel)
 if(i===1){
   fx.tag(g,im,{x:195,y:212,w:232,ms:ms-615})
   text(g,ms<615?'待命':ms<875?'接到普通件':'工牌回稳',195,377,17,gold)
 }else{
   pose(g,im,195,228,184,130,ms,reduced)
   text(g,ms<380?'张开':ms<530?'收爪':ms<1180?'扣住箱沿':ms<1315?'放下':'松开',195,377,17,gold)
 }
 rect(g,18,416,354,100,12,'#553c32')
 pose(g,mobile,120,468,58,41.76,ms,reduced)
 fx.tag(g,mobile,{x:270,y:469,w:42,ms:ms-615,reduced})
 text(g,'短屏原大   /   无人机与工牌',195,538,14,muted)
 g.restore()
}
async function video(im,mobile){
 const c=createCanvas(780,1132),g=c.getContext('2d')
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','780x1132','-r','60','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',path.resolve(__dirname,'../crew.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const close=once(ff,'close')
 for(let i=0;i<360;i++){
   frame(g,im,i*1000/60,mobile)
   if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 if((await close)[0])throw Error('crew.mp4')
}
async function main(){
 const im={},mobile=await images()
 for(const [key,rel]of Object.entries(fx.files))im[key]=await loadImage(path.resolve(__dirname,"..",rel.replace("mobile/","parts/")))
 im.box=mobile.box=await loadImage(path.resolve(__dirname,'../../../../B03/v0.0.1/packages/region_0.png'))
 if(process.argv[2]!=='video')stills(im,mobile)
 if(process.argv[2]!=='stills')await video(im,mobile)
}
module.exports={screens,limits,frame}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
