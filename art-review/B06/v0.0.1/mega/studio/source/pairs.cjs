'use strict'
// Side-by-side comparisons read both batches, but only write in mega/studio.
const {loadImage}=require('@napi-rs/canvas')
const {canvas,rect,label,center}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {src,out}=require('./build.cjs')
const assert=require('node:assert/strict')
const cream='#fffcf4',paper='#14312c',mint='#9ce7c8'
const groups=[
 ['云仓','ITEM-56','跑鞋','低帮 · 鞋头向左','runner'],
 ['夜市','ITEM-37','球鞋','高帮 · 鞋头向右','sneaker'],
 ['云仓','ITEM-58','手袋','双短提手 · 直立','tote'],
 ['夜市','ITEM-38','潮包','宽肩带 · 斜挎','bag']
]
function silhouette(img){
 const c=canvas(144,144),g=c.getContext('2d')
 g.imageSmoothingEnabled=false
 g.drawImage(img,0,0)
 g.globalCompositeOperation='source-in'
 g.fillStyle='#262628'
 g.fillRect(0,0,144,144)
 return c
}
function mask(img,n){
 const g=canvas(n,n).getContext('2d')
 g.drawImage(img,0,0,n,n)
 const data=g.getImageData(0,0,n,n).data
 return data.filter((v,i)=>i%4===3).map(v=>Number(v>=128))
}
function compare(a,b,n){
 const l=mask(a,n),r=mask(b,n)
 const delta=l.reduce((s,v,i)=>s+Number(v!==r[i]),0)
 assert(delta>0)
 return delta
}
async function proof(){
 const dims=[16,18,21,32],images=await Promise.all(groups.map(([theme,,,,key])=>loadImage(src((theme==='夜市'?'../../night/style/':'')+'mobile/'+key+'.png'))))
 const width=1176,height=635,board=canvas(width,height),g=board.getContext('2d')
 const draw=(s,x,y,px,color=cream,align='center')=>label(g,s,x,y,px,px>19?'heading':'body',color,align)
 rect(g,0,0,width,height,0,paper)
 draw('云仓与夜市    /    鞋包对照',24,37,26,cream,'left')
 draw('B06d    ·    100% 下查看原大缩样',width-24,37,18,mint,'right')
 for(const [i,[theme,id,name,note]] of groups.entries()){
  const x=330+i*232+(i>1?18:0),img=images[i],shadow=silhouette(img)
  draw(theme+'  ·  '+name,x,97,23)
  draw(id+'    '+note,x,134,15,mint)
  rect(g,x-110,160,220,178,14,cream)
  center(g,img,x,247,144)
  for(const [j,y] of [388,466].entries()){
   rect(g,x-110,y-31,220,62,11,cream)
   dims.forEach((n,k)=>g.drawImage(j?shadow:img,Math.round(x+[-78,-28,22,75][k]-n/2),Math.round(y-n/2),n,n))
  }
  rect(g,x-110,511,220,69,11,cream)
  const little=canvas(16,16)
  little.getContext('2d').drawImage(shadow,0,0,16,16)
  g.save();g.imageSmoothingEnabled=false;center(g,little,x,546,64);g.restore()
 }
 draw('手机原图',24,233,21,cream,'left')
 draw('144 × 144 px',24,264,16,mint,'left')
 for(const [y,title,subtitle] of [[388,'面单白','16 / 18 / 21 / 32 px'],[466,'轮廓','16 / 18 / 21 / 32 px'],[546,'放大查看','16 px 放大四倍']]){
  draw(title,24,y-14,21,cream,'left')
  draw(subtitle,24,y+14,16,mint,'left')
 }
 for(const [i,name] of [[0,'鞋'],[2,'包']]){
  const differences=dims.map(n=>compare(images[i],images[i+1],n))
  console.log(name+'轮廓不同像素',differences)
  draw('16 px 轮廓相差 '+differences[0]+' 个像素',446+(i?482:0),607,16,mint)
 }
 out('pairs.png',board.toBuffer('image/png'))
}
proof().catch(e=>{console.error(e);process.exitCode=1})
