'use strict'
const {createCanvas}=require('@napi-rs/canvas')
const path=require('node:path')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {load,art,png}=require('./build.cjs')
const {dims}=require('./check.cjs')
const {draw}=require('../parcel.js')
const dark='#14312c',panel='#29433b',fg='#fafffc',mint='#93eccb',muted='#b5d4c8',gold='#ffda86'
function text(g,s,x,y,size=16,col=fg,align='center'){
 label(g,s,x,y,size,size>15?'heading':'body',col,align)
}
function board(g,title,right){
 rect(g,0,0,g.canvas.width,g.canvas.height,0,dark)
 text(g,title,27,32,24,fg,'left')
 text(g,right,g.canvas.width-27,32,16,mint,'right')
}
function sample(im){
 png('proof',art(g=>{
   board(g,'遮挡件  /  扫描与揭贴','B05   ·   SPEC-03   /   SPEC-11')
   const stages=[[-1,'待扫码'],[180,'移动光条'],[430,'扫至下沿'],[510,'揭起贴纸'],[600,'读到分区'],[752,'卷边收净']]
   rect(g,20,63,1010,211,14,panel)
   for(let i=0;i<stages.length;i++){
     const [ms,cap]=stages[i],x=106+i*167.5
     text(g,cap,x,86,16,ms===600?gold:fg)
     draw(g,im,{x,y:164,w:139,zone:3,ms})
     text(g,ms<0?'按下前':ms+' ms',x,250,15,ms===600?gold:muted)
   }
   text(g,'四区同一张遮挡贴',25,308,18,fg,'left')
   text(g,'显形前不绘制地区字或色带',1024,308,15,muted,'right')
   for(let i=0;i<4;i++){
     const x=146+i*253
     rect(g,x-122,332,244,174,13,i%2?'#493327':panel)
     draw(g,im,{x:x-58,y:406,w:92,zone:i,ms:599})
     draw(g,im,{x:x+58,y:406,w:92,zone:i,ms:600})
     text(g,'599 ms',x-58,473,15,muted)
     text(g,'600 ms',x+58,473,15,gold)
   }
   text(g,'独立分件',25,540,18,fg,'left')
   text(g,'扫描光与卷边按面单坐标单独移动',1024,540,15,muted,'right')
   const ids=['Base','Cover','Finder','Mark','Beam','Roll']
   const names=['中性底纸','深色贴','取景角','问号','扫描光','背纸卷边']
   ids.forEach((id,i)=>{
     const x=106+i*167.5,img=im['scan'+id],scale=138/img.width
     rect(g,x-80,565,160,147,10,i%2?'#f7dfb7':'#385b60')
     g.drawImage(img,x-69,639-scale*img.height*.5,138,img.height*scale)
     text(g,names[i],x,740,16,fg)
   })
 },1050,770))
 png('sizes',art(g=>{
   board(g,'手机试读  /  扫码前后','第 14 关  ·  1× 局部')
   const options=[{ms:-1},{ms:225},{ms:510},{ms:600},{ms:270,reduced:true},{auto:true}]
   const headings=['遮挡','扫码','揭贴','显形','低动效','自动显形']
   const cols=[270,380,490,600,710,820]
   for(const [i,title]of headings.entries())text(g,title,cols[i],86,16,i===3?gold:fg)
   for(const [zone,[w,h,belt,rack]]of dims.entries()){
     const y=149+zone*98
     rect(g,18,y-43,858,86,12,zone%2?'#4b3427':panel)
     text(g,w+' × '+h,34,y-13,17,fg,'left')
     text(g,'带上 '+belt.toFixed(2)+'   柜内 '+rack.toFixed(2),34,y+14,14,muted,'left')
     for(const [i,opt]of options.entries()){
       draw(g,im,{x:cols[i],y,w:i===5?rack:belt,zone,...opt})
     }
   }
   text(g,'最小来件  /  深浅底与灰度',24,522,17,fg,'left')
   for(let j=0;j<2;j++){
     const y=581+j*80
     rect(g,18,y-34,858,68,11,j?'#223b46':'#fae5c4')
     text(g,j?'灰度':'原色',34,y,16,j?fg:'#392b24','left')
     g.save()
     if(j)g.filter='grayscale(100%)'
     for(const [i,opt]of options.entries())draw(g,im,{x:cols[i],y,w:dims[0][2],zone:0,...opt})
     g.restore()
   }
 },894,718))
}
function movie(g,im,t){
 const i=Math.floor(t/1600),ms=t%1600-400
 const auto=i===2,reduced=i===1
 const opts={zone:[3,1,2][i],ms,auto,reduced}
 g.save();g.scale(2,2);g.imageSmoothingQuality='high'
 rect(g,0,0,390,550,0,dark)
 text(g,'遮挡件显形',20,33,21,fg,'left')
 text(g,['手动扫码  ·  600 ms','低动效  ·  600 ms','自动显形'][i],370,33,15,mint,'right')
 rect(g,18,66,354,291,18,panel)
 draw(g,im,{x:195,y:196,w:232,...opts})
 const caption=auto?'出现即显示目标':ms<0?'点包裹扫码':ms<600?(ms<432||reduced?'正在扫码':'揭起遮挡贴'):'扫码完成'
 text(g,caption,195,286+42,16,gold)
 rect(g,18,365,354,87,14,'#4a3427')
 // A moving belt is independent of the scan. The reduced-motion comparison
 // stays fixed so the stationary scan indicator can be checked at 1×.
 const x=auto||reduced?195:320-t%1600*.155
 draw(g,im,{x,y:408,w:45.24,...opts})
 text(g,'基准屏带上宽 45.24',195,476,14,muted)
 text(g,'第 14 关   /   局部校样',195,519,14,mint)
 g.restore()
}
async function video(im){
 const c=createCanvas(780,1100),g=c.getContext('2d')
 const out=path.resolve(__dirname,'../scan.mp4')
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','780x1100','-r','60','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',out],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const closed=once(ff,'close')
 for(let j=0;j<288;j++){
   movie(g,im,j*1000/60)
   if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 if((await closed)[0])throw Error('scan.mp4 encode failed')
}
async function main(){
 const im=await load()
 if(process.argv[2]!=='video')sample(im)
 if(process.argv[2]!=='stills')await video(im)
}
main().catch(e=>{console.error(e);process.exitCode=1})
