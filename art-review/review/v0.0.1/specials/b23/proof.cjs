'use strict'
const {file,save,load,createCanvas,rig,assert}=require('./source.cjs')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const {scenes,prepare,request,paint,carton}=Studio23
const {draw,takes}=Actor24
function board(w,h){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#fff5dc';g.fillRect(0,0,w,h)
 g.fillStyle='#204c42';g.textBaseline='middle'
 return {c,g}
}
function label(g,s,x,y,size=26){
 g.fillStyle='#214b41';g.font='700 '+size+'px "Microsoft YaHei"';g.fillText(s,x,y)
}
async function plates(a){
 const pan=board(3*752+32,2*1370+32),poses=board(1040,888),mat=board(1510,1280)
 let ref
 for(let i=0;i<6;i++){
  const {id,u}=request(i),v=await load(id,0,u),pair=prepare(v)
  const [title,,,foo,n]=scenes[i],k=scenes[i][2]
  const x=32+i%3*752,y=24+Math.floor(i/3)*1370,g=pan.g
  label(g,title+(n?'   /   第 '+n+' 关':'   /   驿站不慌'),x,y+24,32)
  const frame=createCanvas(720,1280),f=frame.getContext('2d');f.scale(2,2)
  paint(f,pair,true,k,takes[k][2]);g.drawImage(frame,x,y+60)
  if(i===1)ref=v.art.im.region0
  if(i===0)continue
  const top=94+(i-1)*230,m=mat.g
  label(m,title,35,top+96,31)
  for(const [j,after]of [false,true].entries()){
   paint(f,pair,after,k,takes[k][2])
   const pic=after?carton(ref,v.make,v.art.r.topic):ref
   const left=140+678*j
   m.drawImage(pic,left,top,224,200)
   const shelf=v.art.e.parts.find(p=>p.role==='shelves')
   m.drawImage(frame,56,2*shelf.dst[1]-64,258,136,left+250,top,386,204)
  }
 }
 label(mat.g,'原稿    /    同一纸箱与当地货架',140,49,30)
 label(mat.g,'精修    /    封箱带、暗部与格口反光',818,49,30)
 for(const [i,k] of Object.keys(takes).entries()){
  const x=20+i%3*340,y=18+Math.floor(i/3)*290,g=poses.g
  g.save();g.translate(x,y);draw(g,a,k,takes[k][2],false);g.restore()
  label(g,takes[k][0]+'    '+takes[k][2]+' ms',x+8,y+255,20)
 }
 for(const [n,b] of [['panorama',pan],['materials',mat],['../b24/poses',poses]])save(n+'.png',b.c.toBuffer('image/png'))
}
async function movie(a){
 const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','640x560','-r','30','-i','pipe:0','-an','-c:v','libx264','-crf','16','-preset','fast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',file('../b24/motion.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const exited=once(ff,'close'),{c,g}=board(640,560)
 let frames=0
 for(const [i,k] of Object.keys(takes).entries()){
  const [title,duration]=takes[k]
  const end=k==='idle'?3680:duration
  for(let j=0;j<Math.ceil(end*.03);j++){
   const t=j*1000/30
   g.fillStyle='#fff5dc';g.fillRect(0,0,640,560)
   g.save();g.scale(2,2);draw(g,a,k,t,false);g.restore()
   label(g,'0'+(i+1)+'   /   '+title,36,510,32)
   for(let n=0;n<9;n++){
    g.fillStyle=n===i?'#d95930':n<i?'#217260':'#ddcba9'
    g.beginPath();g.arc(365+28*n,510,n===i?9:6,0,7);g.fill()
   }
   frames++
   if(!ff.stdin.write(Buffer.from(c.data())))await once(ff.stdin,'drain')
  }
 }
 ff.stdin.end();assert.equal((await exited)[0],0);console.log(frames,'frames')
}
;(async()=>{const a=await rig();await plates(a);await movie(a)})()
