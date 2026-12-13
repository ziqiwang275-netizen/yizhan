'use strict'
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {high,base}=require('../../dispatch/source/layouts.json')
const {png,paint,fx,load,rect}=require('./build.cjs')
const fg='#fafffc',mint='#97e6c4',gold='#ffd77c',muted='#b6d4c9',paper='#14322c'
function text(g,t,x,y,size=16,c=fg,align='center'){
 label(g,t,x,y,size,size>=16?'heading':'body',c,align)
}
function title(g,w,h,t,line){
 g.imageSmoothingQuality='high'
 g.fillStyle=paper;g.fillRect(0,0,w,h)
 text(g,'B05    /    SPEC–07   ·   14   ·   16   ·   19   ·   20',32,32,16,mint,'left')
 text(g,t,32,77,30,fg,'left')
 text(g,line,w-32,77,16,muted,'right')
}
function tab(g,im,x,y,pressed){
 g.save();g.translate(x,y);g.scale(2.2,2.2)
 fx.seal(g,im,{rect:[-44,-17,88,34],pressed})
 g.restore()
}
async function main(){
 const im=await load()
 const W=1080
 png('proof',paint(W,748,g=>{
  title(g,W,748,'VIP 金礼箱与事件标志','入列和打包的分数由外层统一显示')
  const hero=['静态礼箱','到货 · 冠尖短亮','入列 · 金边反馈','清仓 · 待选与按住']
  for(const [i,t]of hero.entries()){
   const x=154+i*257
   rect(g,x-122,122,244,278,25,'#264c42')
   if(i===3){tab(g,im,x,193,false);tab(g,im,x,287,true)}
   else{
    fx.parcel(g,im,{x,y:235,w:202,ms:i===1?175:-1})
    if(i===2)g.drawImage(im.crRim,x-101,145,202,180)
   }
   text(g,t,x,361,18,fg)
  }
  text(g,'催件与抛锚',32,456,22,gold,'left')
  text(g,'双箭头只在锁列出现。扳手随复驶收起。',1048,456,16,muted,'right')
  const tags=['指定列催件','锁列加快自动加固','抛锚 · 车轮静止','复驶 · 恢复爪印']
  for(const [i,t]of tags.entries()){
   const x=154+i*257,y=582
   rect(g,x-122,495,244,218,24,'#264c42')
   if(i<2)fx.bell(g,im,{x,y,w:132,locked:i===1,ms:65})
   else fx.van(g,im,{x,y,w:176,ms:i===2?430:3290})
   text(g,t,x,680,18,fg)
  }
 }))
 png('sizes',paint(W,924,g=>{
  title(g,W,924,'四屏原大与极限尺寸','按 100% 查看，单位为手机逻辑像素')
  const rows=['传送带来件','五格高货架','四格高货架','冠尖亮起','催件与锁列','抛锚与复驶','清仓与按住']
  for(const [j,t]of rows.entries()){
   const y=209+j*85
   text(g,t,32,y,16,mint,'left')
   rect(g,160,y-40,W-192,80,14,j<4?'#3a535d':'#2e5e51')
  }
  for(const [i,o]of base.entries()){
   const x=272+i*221
   text(g,o.W+' × '+o.H,x,140,20,fg)
   const belt=o.lanes[0].boxW
   for(const [j,w]of [belt,high[i].layout.boxW,o.layout.boxW,belt].entries()){
    const y=209+j*85
    fx.parcel(g,im,{x:x-32,y,w,ms:j===3?180:-1})
    text(g,w.toFixed(2),x+35,y,14,fg)
   }
   const bw=24+3*i,vw=44+i*20/3,sw=75+25*i/3,sh=30+i*2
   for(const k of [-1,1]){
    fx.bell(g,im,{x:x+k*27,y:549,w:bw,locked:k>0})
    fx.van(g,im,{x:x+k*40,y:634,w:vw,ms:k<0?225:3300})
    fx.seal(g,im,{rect:[x+k*52-sw/2,719-sh/2,sw,sh],pressed:k>0})
   }
  }
  text(g,'边界试读',32,836,16,gold,'left')
  for(const [i,w]of [35.67,68].entries()){
   const x=246+i*201
   fx.parcel(g,im,{x:x-42,y:836,w})
   text(g,w+' px',x+18,836,14,fg)
  }
  text(g,'铃铛 24–33   /   三轮车 44–64   /   封条 75 × 30 至 100 × 36',1048,836,15,muted,'right')
 }))
}
main().catch(e=>{console.error(e);process.exitCode=1})

