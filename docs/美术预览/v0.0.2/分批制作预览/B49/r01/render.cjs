'use strict'
// 仓库根目录执行 node <本目录>/render.cjs <采样目录> gif
// 或 node <本目录>/render.cjs <采样目录> video | <编译后的 movie.swift> <输出.mp4>
const r=require('./rig.cjs'),pane=require('./windows.cjs')
const {loadImage}=require('@napi-rs/canvas'),sharp=require('sharp')
const fs=require('fs'),path=require('path'),{once}=require('events')
const src=process.argv[2],mode=process.argv[3]
const pine='#124e42',cream='#fff4de',paper='#f8edd9',gold='#ffd992',bark='#794d31'
const text=(c,s,x,y,size,color=pine,align='center')=>{
 c.font='bold '+size+'px "PingFang SC","Hiragino Sans GB",sans-serif';c.fillStyle=color
 c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)
}
function rect(c,x,y,w,h,color,rad=0){
 c.beginPath();c.roundRect(x,y,w,h,rad);c.fillStyle=color;c.fill()
}
const scenes={
 home:['首页 · 抱箱迎客','低头看箱，收爪提起。箱子落稳后，阿柴抬头摇尾。',[0,9,390,335]],
 desk:['柜台 · 压爪与警觉','连包只压一次爪。爆仓预警时收住庆祝，解除后眨眼放松。',[0,19,96,83]],
 win:['通关 · 举单','抬爪带起面单，纸角轻轻回摆，露出红色爪印。',[231,67,159,137]],
 loss:['失败 · 扶箱正帽','左爪先稳住纸箱，右爪沿着帽檐抬起，最后轻轻点头。',[236,70,151,130]],
 rest:['解压 · 收工伸展','两爪先后伸开，头跟着偏向一侧，呼气时慢慢放下。',[177,81,213,183]],
 windows:['场景 · 五套上窗','时长 10.8 秒，运动范围限定在窗台以上。']
}
const themes=[['region','片区派送','日光与落叶'],['promo','大促','胶带回弹'],['fresh','鲜活','棚布起伏'],['night','夜市','暖灯轻摆'],['mega','云仓','夹爪提箱']]
async function pair(key,i){
 i=Math.min(i,r.poses[key].poses.length-1)
 return [await loadImage(path.join(src,key,i+'.png')),r.after(key,i)]
}
function picture(c,img,[x,y,w,h],X,Y,W,H,rad=16){
 c.save();c.beginPath();c.roundRect(X,Y,W,H,rad);c.clip()
 c.drawImage(img,2*x,2*y,2*w,2*h,X,Y,W,H);c.restore()
}
function rows(c,i,scale=1){
 c.save();c.scale(scale,scale)
 themes.forEach(([k,n,desc],j)=>{
   const y=159+j*124
   text(c,n,101,y+36,27);text(c,desc,101,y+72,21,bark)
   for(const v of [0,1]){
      const x=200+v*614
      picture(c,pane(k,i,!!v),[0,0,390,55],x,y+9,596,84,10)
   }
   if(j<4)rect(c,34,y+112,1372,2,'#e6d4b7')
 })
 c.restore()
}
function labels(c,l,r,y,size){
 text(c,'改版前',l,y,size,bark);text(c,'改版后',r,y,size,pine)
}
async function movie(key,i,n){
 const [title,note,crop]=scenes[key],win=key==='windows'
 const pics=win?null:await pair(key,i)
 return r.canvas(1440,900,c=>{
   rect(c,0,0,1440,900,paper)
   rect(c,0,0,1440,92,pine)
   rect(c,32,21,109,50,gold,25);text(c,'B49',86,46,30)
   text(c,'驿站不慌',165,46,31,cream,'left')
   text(c,title,720,45,39,cream)
   text(c,key==='desk'?'脚本触发  /  1×':'离线对比  /  1×',1403,46,25,gold,'right')
   labels(c,win?498:369,win?1112:1071,130,30)
   if(win)rows(c,i)
   else pics.forEach((p,j)=>picture(c,p,crop,30+j*702,166,678,Math.round(crop[3]*678/crop[2]),23))
   text(c,note,720,818,31)
   rect(c,36,862,1368,9,'#e4d1b2',5);rect(c,36,862,1368*(i+1)/n,9,'#db733f',5)
 })
}
const layouts={
 home:[756,672,[['home','首页 · 抱箱迎客',[57,105,288,228],358,284],['desk','柜台 · 连包与预警',[0,25,96,75],332,259]]],
 acting:[620,830,[['win','通关 · 举单',[231,68,159,135],276,234],['loss','失败 · 扶箱正帽',[238,75,149,126],276,233],['rest','解压 · 收工伸展',[178,81,212,180],276,234]]]
}
async function sheet(kind,i){
 if(kind==='windows')return r.canvas(960,522,c=>{
   rect(c,0,0,960,522,paper)
   rect(c,0,0,960,50,pine);text(c,'B49     五套上窗  ·  场景氛围',480,25,23,cream)
   labels(c,332,741,78,23);rows(c,i,2/3)
 })
 const [w,h,list]=layouts[kind],images=await Promise.all(list.map(row=>pair(row[0],i)))
 return r.canvas(w,h,c=>{
   rect(c,0,0,w,h,paper);rect(c,0,0,w,42,pine)
   text(c,'改版前',w*.25,21,21,cream);text(c,'改版后',w*.75,21,21,gold)
   let y=42
   for(const [j,[key,title,crop,W,H]]of list.entries()){
     const bar=kind==='home'?39:27
     text(c,title,w/2,y+bar/2,kind==='home'?20:17)
     y+=bar
     images[j].forEach((p,v)=>picture(c,p,crop,w*(v?.75:.25)-W/2,y,W,H,11))
     y+=H
   }
 })
}
async function gif(k){
 const data=[],delay=[]
 const step=k==='windows'?3:2,frames={home:114,acting:78,windows:324}[k]
 let width,pageHeight
 for(let i=0;i<frames;i+=step){
  const board=await sheet(k,i)
  width=board.width;pageHeight=board.height
  data.push(Buffer.from(board.data()))
  delay.push(10*(Math.round((i+step)*10/3)-Math.round(i*10/3)))
 }
 const info=await sharp(Buffer.concat(data),{raw:{width,height:pageHeight*data.length,pageHeight,channels:4}})
    .gif({loop:0,delay,dither:.08,effort:3,interFrameMaxError:1}).toFile(path.join(__dirname,k+'.gif'))
 console.error(k,info.size)
}
;(async()=>{
 await r.init()
 if(mode==='gif'){
   for(const k of process.argv[4]?[process.argv[4]]:['home','acting','windows'])await gif(k)
 }else if(mode==='video'){
   for(const k of Object.keys(scenes)){
     const n=k==='windows'?324:r.poses[k].poses.length
     for(let i=0;i<n;i++){
       const frame=await movie(k,i,n)
       if(!process.stdout.write(Buffer.from(frame.data())))await once(process.stdout,'drain')
     }
   }
 }else{
   for(const [k,i] of Object.entries({home:48,acting:22,windows:67})){
     fs.writeFileSync(src+'/'+k+'-qa.png',(await sheet(k,i)).toBuffer('image/png'))
   }
   for(const [k,i]of Object.entries({home:48,desk:79,win:18,loss:16,rest:25,windows:68})){
     fs.writeFileSync(src+'/'+k+'-movie.png',(await movie(k,i,100)).toBuffer('image/png'))
   }
 }
})().catch(e=>{console.error(e.message);process.exitCode=1})

