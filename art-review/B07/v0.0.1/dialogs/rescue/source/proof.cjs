'use strict'
const {canvas,rect,label,center}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {out}=require('./build.cjs')
const paper='#162e42',ink='#fffdf4',mint='#a5e5e3',gold='#ffe294',edge='#426681',mute='#bdd7ea'
const cream='#fff3dd',white='#fffcf4'
function text(g,t,x,y,s,c=ink,align='center'){
 label(g,t,x,y,s,s>=19?'heading':'body',c,align)
}
function board(w,h,title,sub){
 const c=canvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,paper)
 text(g,'驿站不慌    /    '+title,24,36,27,ink,'left')
 text(g,'B07    ·    FLOW-06    /    '+sub,w-24,36,17,mute,'right')
 rect(g,24,70,w-48,1,0,edge)
 return [c,g]
}
const save=(name,c)=>out(name+'.png',c.toBuffer('image/png'))
function proof(items){
 const [c,g]=board(1128,798,'复活效果图标','软陶分层稿    ·    v0.0.1')
 const notes=['扫掉传送带上的积压包裹','弧形箭头复位三枚溢出槽','蓝色双杆停住传送带']
 rect(g,24,90,1080,294,18,cream)
 for(const [i,t]of items.entries()){
  const x=204+360*i
  if(i)rect(g,x-180,112,1,250,0,'#d9bfa2')
  center(g,t.full,x,237,265)
  text(g,t.info.title,x,421,25)
  text(g,notes[i],x,459,17,mint)
  rect(g,x-172,548,344,126,12,white)
  t.pieces.forEach((piece,j)=>center(g,piece,x+(j-1)*104,611,100))
  text(g,t.key+'    ·    '+t.info.layers.length+' 层',x,708,17,mute)
 }
 rect(g,24,491,1080,1,0,edge)
 text(g,'分件',24,519,19,gold,'left')
 text(g,'按结构分组展示，时间由面板单独排版',1104,519,16,mute,'right')
 rect(g,24,741,1080,1,0,edge)
 text(g,'三种效果只在确认复活成功后生效。货架上的包裹保留，停带不额外触发得分加倍。',24,767,17,mute,'left')
 save('proof',c)
}
function sizes(items,dims){
 const [c,g]=board(1080,825,'复活图标原大试读','100% 查看    ·    32 / 44 / 48 / 54 px')
 text(g,'手机图',24,216,20,gold,'left')
 text(g,'192 × 192 px',24,249,17,mute,'left')
 const rows=[['暖纸底',cream,'small'],['面单白',white,'small'],['夜幕蓝','#303654','small'],['暖纸灰度',cream,'gray'],['剪影',white,'silhouette']]
 for(const [j,[title]]of rows.entries())text(g,title,24,400+j*90,20,ink,'left')
 for(const [i,t]of items.entries()){
  const x=304+i*298
  text(g,t.info.title,x,107,21,mint)
  g.save();g.imageSmoothingEnabled=false;center(g,t.small,x,234,192);g.restore()
  for(const [j,[,back,key]]of rows.entries()){
   const y=400+j*90
   rect(g,x-144,y-38,288,76,11,back)
   dims.forEach((n,d)=>center(g,t[key],x+[-106,-36,34,104][d],y,n))
  }
 }
 save('sizes',c)
}
module.exports=(items,dims)=>{proof(items);sizes(items,dims)}
