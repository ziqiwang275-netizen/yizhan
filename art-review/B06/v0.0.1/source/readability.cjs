'use strict'
// Independent crops for art direction. 1x means one output pixel per logical pixel.
const {loadImage}=require('@napi-rs/canvas')
const {load,im,src,layouts,png,frame}=require('./render.cjs')
const {c,keys,labels}=require('./base.cjs')
const {canvas,rect,label,center}=c.k
const cream='#fffcf4',mint='#98e7c2',muted='#bdd8cf',gold='#ffe396',base='#17332f',navy='#303654'
function type(g,t,x,y,d=16,col=cream,align='left',w=500){
 label(g,t,x,y,d,d>16?'heading':'body',col,align,w)
}
const mono=(img)=>{
 const p=canvas(img.width,img.height,g=>g.drawImage(img,0,0)),g=p.getContext('2d')
 const a=g.getImageData(0,0,p.width,p.height)
 for(let i=0;i<a.data.length;i+=4){
  const k=.2126*a.data[i]+.7152*a.data[i+1]+.0722*a.data[i+2]
  a.data[i]=a.data[i+1]=a.data[i+2]=k
 }
 g.putImageData(a,0,0)
 return p
}
async function make(){
 await load()
 const vip=await loadImage(src('../../B05/v0.0.1/crown/png/vip.png'))
 const unknown=canvas(360,321,g=>globalThis.ScanFX.draw(g,im,{x:180,y:160.5,w:360,ms:-1}))
 const sign=globalThis.PromoSign
 const size=layouts.five[0].layout.heads.at(-1)
 const w0=size[2],h0=size[3]
 const palette=canvas(1120,946,g=>{
  rect(g,0,0,1120,946,0,base)
  type(g,'驿站不慌    /    商品与特殊件辨识',28,44,28)
  type(g,'B06a   ·   实际分件',1090,45,18,mint,'right')
  type(g,'同一套商品图同时用在货架与箱体。下方 1× 行按 360 宽的手机逻辑尺寸输出。',28,85,17,muted,'left',1044)
  for(const [txt,j]of [['带上 120',0],['入柜 107',1],['灰阶 1×',2],['暗底 1×',3]]){
   const y=326+j*68
   rect(g,26,y,1068,60,10,j===3?navy:j===2?'#d9dcda':'#f9e3bf')
   type(g,txt,50,y+31,17,j===3?cream:'#35251f')
  }
  for(let i=0;i<5;i++){
   const cx=240+i*184,icon=im['symbol'+i],box=im['parcel'+i]
   type(g,labels[i],cx,134,21,gold,'center')
   center(g,icon,cx,207,95,95)
   const plaque=(w,h)=>canvas(w,h,g=>sign.draw(g,im,[0,0,w,h],i,labels[i]))
   center(g,plaque(155,65),cx,280,143,60)
   for(let j=0;j<4;j++){
    const y=356+j*68,ww=j===0?120:j===1?107:0
    if(j<2)center(g,box,cx,y,ww/3,ww/3*.891)
    else{
     const tiny=plaque(w0,h0)
     center(g,j===2?mono(tiny):tiny,cx-25,y,tiny.width,tiny.height)
     center(g,j===2?mono(box):box,cx+32,y,107/3,107/3*.891)
    }
   }
  }
  type(g,'易混对象',28,641,23,mint)
  type(g,'上面两行按设计稿尺寸折算为 40 与 35.67 逻辑像素。暗底只换环境，面单保留原色。',1090,641,15,muted,'right',880)
  for(const [i,[a,b,title,note]]of [[im.parcel4,vip,'礼盒与 VIP','紫色蝴蝶结只送礼盒列。皇冠金星能任选可放列。'],
    [unknown,im.parcel2,'扫码前与数码件','问号贴遮住商品。扫码完成后才显示竖屏手机。']].entries()){
   const x=30+i*544
   rect(g,x,681,514,1,0,'#467267')
   type(g,title,x,715,20,gold)
   for(const [k,p]of [a,b].entries()){
    center(g,p,x+80+k*168,811,139,124)
    center(g,mono(p),x+401+k*49,811,40,35.64)
   }
   type(g,note,x,906,17,cream,'left',510)
  }
 })
 png('proofs/readability',palette)
 const sheets=canvas(1144,790,g=>{
  rect(g,0,0,1144,790,0,base)
  type(g,'360 × 640     /     四列与五列灰度对照',20,37,23)
  type(g,'按原大查看  ·  1×',1124,37,16,mint,'right')
  for(const [i,id]of ['four','dense','five'].entries()){
   const x=20+i*372,o=layouts[id][0]
   type(g,['第 21 关  ·  口红与粉盒','第 33 关  ·  食品急件','第 36 关  ·  礼盒'][i],x,83,18,gold)
   const p=frame(o,id,790,false,2)
   g.drawImage(mono(p.c),x,106,360,640)
  }
 })
 png('proofs/gray',sheets)
}
make().catch(e=>{console.error(e);process.exitCode=1})
