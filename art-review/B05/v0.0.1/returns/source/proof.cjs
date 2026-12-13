'use strict'
// Isolated drawing proof; scoring and rejected mail's return path live in the full scene.
const {createCanvas}=require('@napi-rs/canvas')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const path=require('node:path')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {fx,art,images,png}=require('./build.cjs')
const layouts=require('../../stations/source/layouts.json').returns
const dark='#14312c',panel='#29433b',fg='#fafffc',mint='#93eccb',muted='#c5dbcf',gold='#ffda86'
function text(g,s,x,y,size=16,col=fg,align='center'){
 label(g,s,x,y,size,size>15?'heading':'body',col,align)
}
function board(g,title,right){
 rect(g,0,0,g.canvas.width,g.canvas.height,0,dark)
 text(g,title,26,33,24,fg,'left');text(g,right,g.canvas.width-26,33,16,mint,'right')
}
function tray(g,im,x,y,w,state){
 fx.draw(g,im,{rect:[x-w*.5,y-w/6,w,w/3],...state})
}
function stills(im){
 png('proof',art(g=>{
   board(g,'退货邮袋与异常箱','B05  ·  SPEC-06 / 09 / 13')
   rect(g,20,64,1010,217,16,panel)
   fx.parcel(g,im,{x:151,y:171,w:209})
   text(g,'同向回转箭头',293,115,20,gold,'left')
   text(g,'退货放右下',293,159,18,fg,'left')
   text(g,'给上架分和连击',293,195,16,muted,'left')
   tray(g,im,748,173,504,{count:3})
   const poses=[['经过筐口',{count:3,hover:true}],['投入  ·  48 ms',{count:4,ms:48}],['压合  ·  218 ms',{count:4,ms:218}],
     ['回位  ·  420 ms',{count:4,ms:420}],['投错  ·  64 ms',{count:4,error:'wrong',ms:64}],['低动效  ·  确认',{count:4,ms:0,reduced:true}]]
   poses.forEach(([title,state],i)=>{
     const x=184+341*(i%3),y=i<3?390:568
     text(g,title,x,y-77,17,fg)
     rect(g,x-164,y-55,328,122,11,i===4?'#51382d':panel)
     tray(g,im,x,y+5,302,state)
   })
   text(g,'分件',24,667,18,fg,'left')
   const ids=['rtnMail','rtnBed','rtnLid','rtnArrow','rtnFace']
   const names=['翻盖邮袋','开口筐','铰链翻盖','回转箭头','前沿与计数牌']
   for(const [j,id]of ids.entries()){
     const x=120+j*202,pic=im[id],s=Math.min(175/pic.width,96/pic.height)
     rect(g,x-96,690,192,114,11,j%2?panel:'#fbe5c2')
     g.drawImage(pic,x-s*pic.width*.5,747-pic.height*s*.5,pic.width*s,pic.height*s)
     text(g,names[j],x,829,15,muted)
   }
 },1050,856))
 png('sizes',art(g=>{
   board(g,'右下异常箱  /  手机原大','第 42 关  ·  1× 局部')
   const cols=[244,390,598,803,1007]
   const caps=['来件','空闲','接收','拒绝','低动效']
   for(let i=0;i<5;i++)text(g,caps[i],cols[i],87,16,fg)
   for(const [i,o]of layouts.entries()){
     const y=154+i*103,w=o.lanes[0].boxW,[,,a,b]=o.bin
     rect(g,18,y-46,1099,91,12,i%2?'#51382d':panel)
     text(g,o.W+' × '+o.H,36,y-15,17,fg,'left')
     text(g,'邮袋 '+w.toFixed(2),36,y+5,13,muted,'left')
     text(g,'筐 '+Number(a.toFixed(2))+' × '+Number(b.toFixed(2)),36,y+24,13,muted,'left')
     fx.parcel(g,im,{x:cols[0],y,w})
     const opts=[{}, {count:1,ms:30},{count:1,error:'wrong'},{ms:10,count:12,reduced:true}]
     for(let j=0;j<4;j++)fx.draw(g,im,{rect:[cols[j+1]-a*.5,y-b*.5,a,b],...opts[j]})
   }
   text(g,'短屏  /  深浅底与灰度',27,541,18,fg,'left')
   for(let i=0;i<2;i++){
     const y=600+90*i
     rect(g,18,y-37,1099,76,12,i?'#273949':'#fce5c2')
     text(g,i?'灰度':'原色',36,y,17,i?fg:'#382a25','left')
     g.save()
     if(i)g.filter='grayscale(100%)'
     fx.parcel(g,im,{x:cols[0],y,w:41.76})
     const opts=[{hover:true},{ms:220,count:8},{error:'wrong',count:8},{ms:60,count:108,reduced:true}]
     for(let j=0;j<4;j++)tray(g,im,cols[j+1],y,150,opts[j])
     g.restore()
   }
 },1135,746))
}
function frame(g,im,t){
 const i=Math.floor(t/1600),ms=t%1600-540
 const failure=i===1,reduced=i===2,received=ms>=0&&!failure
 const opts={ms,count:received?4:3,hover:ms<0,error:failure&&ms>=0?'wrong':'',reduced}
 g.save();g.scale(2,2)
 rect(g,0,0,390,550,0,dark)
 text(g,'退货与异常箱',20,33,20,fg,'left')
 text(g,['接收','投错','低动效'][i],370,33,16,mint,'right')
 rect(g,18,69,354,290,16,panel)
 tray(g,im,195,261,318,opts)
 // This visual hand-off ends at exactly the anchor consumed by draw().
 const entry=fx.anchor([36,208,318,106])
 const ramp=n=>{n=Math.min(1,Math.max(0,n));return n*n*(3-2*n)}
 if(ms<0||failure){
   const u=reduced?0:ms<0?ramp((ms+288)/288):1-ramp(ms/190)
   const w=96+(entry.w-96)*u
   const p={x:entry.x,y:138+(entry.y-138)*u,w}
   if(failure)g.drawImage(im.example,p.x-w*.5,p.y-w*.4455,w,w*.891)
   else fx.parcel(g,im,p)
 }
 text(g,ms<0?'经过筐口':failure?'只收退货':ms<420?'已收 1 件':'回到待收状态',195,335,16,gold)
 rect(g,18,390,354,83,12,'#51382d')
 if(failure)g.drawImage(im.example,73.12,432-41.76*.4455,41.76,41.76*.891)
 else fx.parcel(g,im,{x:94,y:432,w:41.76})
 tray(g,im,248,432,150,opts)
 text(g,'短屏原大   /   来件与异常箱',195,510,14,muted)
 g.restore()
}
async function video(im){
 const c=createCanvas(780,1100),g=c.getContext('2d')
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','780x1100','-r','60','-i','pipe:0','-an','-c:v','libx264','-threads','3','-preset','fast','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',path.resolve(__dirname,'../returns.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const close=once(ff,'close')
 for(let i=0;i<288;i++){
   frame(g,im,i*1000/60)
   if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 if((await close)[0])throw Error('returns.mp4')
}
async function main(){
 const im=await images()
 im.example=await require('@napi-rs/canvas').loadImage(path.resolve(__dirname,'../../../../B03/v0.0.1/packages/fresh_1.png'))
 if(process.argv[2]!=='video')stills(im)
 if(process.argv[2]!=='stills')await video(im)
}
main().catch(e=>{console.error(e);process.exitCode=1})
