'use strict'
const {canvas,rect,label,center}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {out}=require('./build.cjs')
const paper='#162e42',ink='#fffdf4',accent='#a5e5e3',gold='#ffe294',edge='#426681',mute='#bdd7ea'
function text(g,t,x,y,s,c=ink,align='center'){
 label(g,t,x,y,s,s>=19?'heading':'body',c,align)
}
function plate(w,h,title,sub){
 const c=canvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,paper)
 text(g,'驿站不慌    /    '+title,24,36,27,ink,'left')
 text(g,'B07    ·    FLOW-03    /    '+sub,w-24,36,17,mute,'right')
 rect(g,24,70,w-48,1,0,edge)
 return [c,g]
}
function proof(items){
 const [c,g]=plate(1488,650,'评级章与星章','软陶分层稿    ·    v0.0.1')
 rect(g,24,90,1440,249,18,'#fff3dd')
 for(const [i,t] of items.entries()){
  const x=144+240*i
  if(i)rect(g,x-120,119,1,190,0,'#d9bfa2')
  center(g,t.full,x,215,208)
  text(g,t.info.title,x,375,23)
  text(g,['蜂蜜金','珊瑚橘','薄荷绿','天空蓝','奶酪黄填芯','可可棕镂空'][i],x,408,17,accent)
  const shift=(t.pieces.length-1)*.5
  rect(g,x-114,491,228,88,12,'#fffcf4')
  t.pieces.forEach((im,j)=>center(g,im,x+(j-shift)*73,535,70))
  text(g,t.info.layers.length+' 层',x,599,17,mute)
 }
 rect(g,24,436,1440,1,0,edge)
 text(g,'分件',24,466,19,gold,'left')
 text(g,'评级章的章底、章面、字母分组展示，星章逐层展示',1464,466,16,mute,'right')
 out('proof.png',c.toBuffer('image/png'))
}
function grayscale(img){
 return canvas(144,144,g=>{
  g.imageSmoothingEnabled=false;g.drawImage(img,0,0)
  const layer=g.getImageData(0,0,144,144),p=layer.data
  for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2]
  g.putImageData(layer,0,0)
 })
}
function sizes(items,gradeSizes,starSizes){
 const rows=[0,1,2,3].map(n=>[0,1,2].map(i=>i<n?'full':'empty'))
 const [c,g]=plate(1220,742,'手机原大试读','100% 查看    ·    评级与星数独立')
 text(g,'评级章',88,108,21,gold)
 text(g,'星章',686,108,21,gold)
 for(let j=0;j<4;j++){
  text(g,'SABC'[j],181+115*j,108,18,accent)
  text(g,j+' 星',784+113*j,108,18,accent)
 }
 for(const [a,mode] of ['彩色','灰度'].entries()){
  const pics=Object.fromEntries(items.map(t=>[t.key,a?grayscale(t.small):t.small]))
  const y0=145+286*a
  text(g,mode,24,y0,17,mute,'left')
  text(g,'面单白    /    浅奶油配送单',1196,y0,16,mute,'right')
  for(let i=0;i<4;i++){
   const y=y0+42+57*i,grade=gradeSizes[i],star=starSizes[i]
   const sample=(im,x,d)=>g.drawImage(im,Math.round(x-d/2),Math.round(y-d/2),d,d)
   text(g,grade+' px',69,y,18)
   text(g,star+' px',675,y,18)
   for(const x of [123,728]){
    rect(g,x,y-25,458,50,9,x===123?'#fffcf4':'#fff3dd')
   }
   for(let j=0;j<4;j++){
    sample(pics['SABC'[j]],181+j*115,grade)
    rows[j].forEach((key,k)=>sample(pics[key],784+j*113+(k-1)*(star+1),star))
   }
  }
 }
 rect(g,24,679,1172,1,0,edge)
 text(g,'左侧单独核对字母，右侧从左至右填星。两组分别取样，实际评级和星数由成绩记录提供。',24,709,17,mute,'left')
 out('sizes.png',c.toBuffer('image/png'))
 return rows
}
module.exports=(items,g,s)=>{proof(items);return sizes(items,g,s)}
