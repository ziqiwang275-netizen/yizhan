'use strict'
const fs=require('node:fs'),path=require('node:path')
const {loadImage,createCanvas,GlobalFonts}=require('@napi-rs/canvas')
require('./data.js');require('./motion.js');require('./paint.js')
GlobalFonts.registerFromPath(path.join(__dirname,'../../B27/r01/yizhan-round-b27.ttf'),'Round')
const im={},base='390x845',pine='#0e5646',ink='#3a271c',cream='#fff6e2',muted='#79513d',gold='#ffdb76'
async function load(){
 for(const [k,file] of Object.entries(B34.files))im[k]=await loadImage(path.join(__dirname,file))
 im.old=await loadImage(path.join(__dirname,'../../../../v0.0.1/正式合并/burst.png'))
}
function frame(key,ms,id=base,low=false,lesson=false,c){
 const l=B34.geometry[id];c=c||createCanvas(l.w*2,l.h*2)
 const g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);g.imageSmoothingQuality='high'
 Paint.render(g,im,id,Seal.state(key,ms,low,lesson))
 return c
}
const save=(file,c)=>fs.writeFileSync(path.join(__dirname,file+'.png'),c.toBuffer('image/png'))
const {rect,text}=Paint
function poster(w,h,title,sub){
 const c=createCanvas(w*2,h*2),g=c.getContext('2d')
 g.scale(2,2);g.imageSmoothingQuality='high';rect(g,0,0,w,h,0,'#f8ecd4')
 rect(g,0,0,w,101,0,pine)
 text(g,title,w/2,34,31,cream,w-50);text(g,sub,w/2,73,18,gold,w-36)
 return g
}
function boards(){
 let g=poster(888,1050,'发货时，分数只报一次','B34   /   第 99 关    ·    两列各补一件    ·    同一组 526 分')
 for(const [i,v] of ['原版  /  正式工程留档','精修  /  合签与压印'].entries()){
  const x=30+i*438
  text(g,v,x+195,135,22,i?pine:muted,388)
  g.drawImage(i?frame('pair',600):im.old,x,164,390,845)
 }
 save('overview',g.canvas)
 g=poster(1100,740,'合盖、贴带、落章','B34   /   放大发货列    ·    每行共用同一时间轴    ·    声音与爪印在 200 ms 接触')
 const marks=[48,95,145,200,265,350,480]
 for(const [i,t] of marks.entries()){
  const x=143+i*134
  text(g,['收拢','合盖','封带','落章','抬起','飞离','退场'][i],x+60,130,19,t===200?pine:ink,120)
  text(g,t+' ms',x+60,155,15,muted,120)
 }
 for(const [k,key] of ['plain','vip','alert'].entries()){
  const y=181+178*k,s=Seal.state(key,600)
  rect(g,12,y,1074,170,15,'#fffbef')
  for(const [i,t] of marks.entries()){
   const x=143+i*134
   rect(g,x,y+4,121,160,10,t===200?'#ffd984':'#f5dfb8')
   if(t===200)rect(g,x,y+4,121,160,10,'#c2771b',2)
   g.save();g.beginPath();g.rect(x,y+4,121,160);g.clip()
   if(t<480){
    if(t>=200)for(let j=0;j<5;j++)Paint.particle(g,'star',x+60+51*Math.cos(j*1.5),y+105+40*Math.sin(j*1.5),6,j)
    Paint.seal(g,im,Seal.state(key,t+400).boxes[0],x+60,y+148,93,false)
   }else text(g,'已腾空',x+60,y+83,16,muted,108)
   g.restore()
  }
  text(g,s.a.title,79,y+42,22,pine,125)
  Paint.ticket(g,im,s.tickets[0],78,y+65,112,true)
 }
 save('contact',g.canvas)
 g=poster(820,656,'三笔合签，给下一件留出位置','第 56 关    /    2480 + 2440 + 3240 = 8160    ·    皇冠表示已含 VIP 赏金')
 for(const [i,[t,low,label]] of [[600,false,'200 ms  /  落章'],[740,false,'340 ms  /  再抓'],[740,true,'同一帧  /  低动效']].entries()){
  const x=15+i*265
  text(g,label,x+130,138,19,pine,246)
  g.drawImage(frame('rush',t,base,low,true),0,590,648,668,x,168,258,266)
  g.drawImage(frame('rush',t,base,low,true),0,102,780,228,x,469,258,75.4)
  text(g,['一声主音，三列腾空','原列撤章，签向右让位','保留分数和落点'][i],x+129,584,17,ink,252)
 }
 text(g,'观察蓝框内的松手位置和烘焙列的教学目标。两者均在庆祝效果前方。',410,626,16,muted,777)
 save('rush',g.canvas)
}
if(require.main===module)load().then(boards)
module.exports={load,frame,im}
