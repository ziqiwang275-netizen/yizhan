'use strict'
const {art}=require('./setup.cjs')
require('./data.js');require('./paint.js')
const fs=require('node:fs'),path=require('node:path'),{createCanvas,loadImage}=require('@napi-rs/canvas')
const {themes,keys}=Room38,im={},id='390x845'
const paper='#fbf0d8',jade='#114e40',ink='#462f24',gold='#ffdb83'
async function load(){
 for(const [k,f] of Object.entries(B38.files))im[k]=await loadImage(path.resolve(__dirname,f))
 for(const [k,f] of Object.entries(B38.before))im['old'+k]=await loadImage(path.resolve(__dirname,f))
 for(const k of keys)im['pin'+k]=await loadImage(art+'/B06/v0.0.1/modes/badges/mobile/'+k+'.png')
 return im
}
function rect(g,x,y,w,h,c,r=0){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function text(g,t,x,y,pt,col=ink,limit=900,align='center'){
 g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';g.font='bold '+pt+'px "Heiti TC","PingFang SC",sans-serif';g.fillText(t,x,y,limit)
}
function canvas(w,h,s=2){
 const c=createCanvas(Math.round(w*s),Math.round(h*s)),g=c.getContext('2d');g.scale(s,s);g.imageSmoothingQuality='high';return g
}
function sheet(w,h,title,sub,s){
 const g=canvas(w,h,s)
 rect(g,0,0,w,h,paper);rect(g,0,0,w,91,jade)
 text(g,'驿站不慌    /    '+title,w/2,31,28,paper,w-44);text(g,'B38     ·     '+sub,w/2,67,16,gold,w-32)
 return g
}
const save=(name,g)=>fs.writeFileSync(path.join(__dirname,name+'.png'),g.canvas.toBuffer('image/png'))
function phone(key,win=id,t=0,mode='idle',old=false){
 const {W,H}=B38.screens[win],g=canvas(W,H)
 Frame38.frame(g,im,win,key,t,mode,old);return g.canvas
}
function lineup(name,type,title,caption,win,w){
 const {W,H}=B38.screens[win],h=H*w/W
 const g=sheet((w+12)*5+12,h+166,title,caption,1.5)
 for(const [i,k] of keys.entries()){
  const x=12+i*(w+12),key=Frame38.sample(k,type)
  text(g,themes[k][0]+(type==='light'?'':'  ·  第 '+themes[k][2]+' 关'),x+w/2,118,20,jade)
  g.drawImage(phone(key,win,themes[k][3]),x,144,w,h)
 }
 save(name,g)
}
function column(name,old=false){
 const g=sheet(960,old?1510:956,old?'同关同帧  ·  上窗前后':'五种营业光色',old?'左为 B32 绘制基线，右为 B38 分层稿。下方对齐同一组高压来件。':'五种窗景用同一方向的室内暖光。右侧固定看鲜鱼、奶茶与柜内接触影。')
 for(const [i,k] of keys.entries()){
  const y=105+i*(old?278:167),t=themes[k][3]
  if(old){
   const key=k+'Busy',a=phone(key,id,t,'idle',true),b=phone(key,id,t)
   text(g,themes[k][0]+'   /   第 '+themes[k][2]+' 关',480,y+12,17,jade)
   for(const [j,p] of [a,b].entries())g.drawImage(p,0,0,780,404,18+j*468,y+30,456,236.18)
  }else{
   const a=phone(k+'Light',id,t)
   g.drawImage(im['pin'+k],18,y+7,34,34)
   text(g,themes[k][0],64,y+25,21,jade,170,'left')
   text(g,themes[k][1],205,y+25,17,ink,194,'left')
   g.drawImage(a,0,0,780,190,18,y+47,440,107.18)
   g.drawImage(a,0,318,780,274,472,y+3,332,116.63)
   g.drawImage(a,18,970,244,269,814,y+3,128,141.1)
   text(g,['叶影落在玻璃后','斜光避开白面单','冷色止于窗框','灯光只在屋檐','货柜和机械臂退后'][i],638,y+140,16,jade)
  }
  if(i<4)rect(g,18,y+(old?276:161),924,1,'#dfc39a')
 }
 save(name,g)
}
function pair(k){
 const key=k+'Busy',g=sheet(834,1010,themes[k][0]+'   /   第 '+themes[k][2]+' 关','同一批包裹、同一档余量、剩余 8 秒。警报期间窗外停动。')
 for(const [i,old] of [true,false].entries()){
  text(g,old?'B32 视觉基线':'B38 主题光影',213+408*i,117,20,jade)
  g.drawImage(phone(key,id,0,'risk',old),18+408*i,143,390,845)
 }
 save('compare-'+k,g)
}
async function boards(){
 await load()
 column('windows');column('compare',true)
 lineup('light','light','同件同格  /  五景试光','统一使用鲜活六列试光台，柜格、来件与机位固定。仅供材质对照。',id,298)
 lineup('levels','normal','五景常态','各关采用实际列数和开局预置，传送带为定点试件。',id,312)
 lineup('pressure','risk','临界警报  /  短屏停动','360 × 640     ·     剩 8 秒与 1 格容错，观察急件、溢出端与落点。','360x640',304)
 for(const k of keys)pair(k)
}
module.exports={im,load,phone,canvas,rect,text,sheet,save}
if(require.main===module)process.argv.includes('--compare')?load().then(()=>column('compare',true)):boards()
