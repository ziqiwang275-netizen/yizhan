// 手机逻辑尺寸 390 × 845。所有图形均从已导出的透明 PNG 读回。
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const sharp=require('sharp'),path=require('node:path')
const {base:b,columns}=require('./palette.json')
const {states,navigation,inverse}=require('./shapes.cjs')
const values={...states,...navigation,...inverse}
const at=(f)=>path.join(__dirname,f)
const C=3
const page=createCanvas(390*C,845*C)
const ctx=page.getContext('2d')
ctx.scale(C,C)
function box(x,y,w,h,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
}
function word(t,x,y,size,weight=500,color=b.espresso,align='left'){
  ctx.font=weight+' '+size+'px "PingFang SC", "Microsoft YaHei"'
  ctx.fillStyle=color
  ctx.textAlign=align
  ctx.textBaseline='middle'
  ctx.fillText(t,x,y)
}
const img={}
function stamp(key,cx,cy,w){
  ctx.drawImage(img[key],cx-w/2,cy-w/2,w,w)
}
function title(index,text,y,tail){
  word(index,18,y,13,700,b.pine)
  word(text,50,y,17,700)
  word(tail,372,y,12,500,b.cocoa,'right')
}
function row(keys,y){
  keys.forEach((key,i)=>{
    const x=195+(i-(keys.length-1)/2)*84
    stamp(key,x,y,44)
    word(values[key].title,x,y+34,13,600,b.cocoa,'center')
  })
}
async function draw(){
  for(const key of Object.keys(values))img[key]=await loadImage(at('png/'+key+'.png'))
  box(0,0,390,845,0,'#F4E5CF')
  box(0,0,390,76,0,b.pine)
  word('驿站不慌   /   B01',18,22,13,600,b.mint)
  word('色板与符号',18,51,23,700,b.cream)
  word('03   +   08',372,50,14,600,b.cream,'right')
  title('01','基础色与分区',100,'15 色  /  6 列')
  const colors=Object.values(b)
  colors.forEach((color,i)=>box(18+23.7*i,119,21.5,27,6,color))
  box(16,152,358,35,9,'#E7D1B4')
  columns.forEach((color,i)=>{
    box(18+59.4*i,154,57,31,7,color)
    word('东西南北中郊'[i],46.5+59.4*i,169,15,700,b.espresso,'center')
  })
  title('02','状态提示',211,'7 枚  /  反白 2 枚')
  box(16,231,358,149,18,b.paper)
  row(['check','error','alert','lock'],261)
  row(['disabled','pause','waiting'],330)
  title('03','导航与奖励',403,'9 枚')
  box(16,424,358,209,18,b.paper)
  row(['prev','next','back','close'],451)
  row(['retry','video','double'],518)
  row(['claim','claimed'],585)
  title('04','手机小图校样',657,'24 × 24  /  逻辑像素')
  box(16,677,358,133,18,b.paper)
  const groups=[Object.keys(states),Object.keys(navigation).slice(0,6),Object.keys(navigation).slice(-3)]
  groups.forEach((keys,j)=>keys.forEach((key,i)=>stamp(key,45+50*i,699+42*j,24)))
  box(195,765,167,36,11,b.track)
  stamp('check_cream',218,783,24)
  stamp('pause_cream',257,783,24)
  word('深底',336,782,13,600,b.cream,'right')
  word('v0.0.1',18,828,12,600,b.cocoa)
  word('手机校样  ·  390 × 845',372,828,12,500,b.cocoa,'right')
  const buffer=page.toBuffer('image/png')
  await sharp(buffer).resize(390,845).png().toFile(at('proof.png'))
}
draw().catch(e=>{console.error(e);process.exitCode=1})
