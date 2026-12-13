'use strict'
const assert=require('node:assert/strict'),{loadImage}=require('@napi-rs/canvas')
const {out}=require('./build.cjs')
const {canvas,rect,center,block,label,shade,ink,cocoa,base}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const paper='#14312c',milk='#fffcf4',gold='#ffe294',mint='#9ce7c8',note='#b5d4c8',line='#41675c'
const captions=['定位针与小屋','折扣牌与纸箱','嫩叶与冷藏箱','月牙与摩天轮','蓝屋顶与周转筐']
function text(g,t,x,y,s,c=milk,align='center',max=Infinity){
 return label(g,t,x,y,s,s>=19?'heading':'body',c,align,max)
}
function board(w,h,title,sub){
 const c=canvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,paper)
 text(g,'驿站不慌    /    '+title,24,36,27,milk,'left')
 text(g,'B06e    ·    ENV-05    /    '+sub,w-24,36,17,note,'right')
 rect(g,24,70,w-48,1,0,line)
 return [c,g]
}
function save(file,c){out(file+'.png',c.toBuffer('image/png'))}
function proof(items){
 const [c,g]=board(1390,709,'五种主题识别章','软陶分层稿    ·    v0.0.1')
 rect(g,25,91,1340,266,16,milk)
 text(g,'分件',25,502,20,gold,'left')
 text(g,'由底到面，每枚分三组',1365,502,16,note,'right')
 rect(g,25,464,1340,1,0,line)
 for(const [i,t] of items.entries()){
  const x=159+i*268
  if(i){rect(g,x-135,110,1,230,0,'#ead9c4');rect(g,x-135,535,1,104,0,line)}
  center(g,t.full,x,224,236)
  text(g,t.info.title,x,393,26)
  text(g,captions[i],x,430,17,mint)
  t.pieces.forEach((pic,j)=>center(g,pic,x+(j-1)*82,585,80))
  text(g,t.key+'    ·    '+t.info.layers.length+' 层',x,659,17,note)
 }
 save('proof',c)
}
function sizes(items,dims){
 const [c,g]=board(1440,808,'主题章原大试读','100% 查看    ·    24 / 32 / 48 / 72 px')
 const rows=[['面单白',milk,'small'],['夜幕蓝','#303654','small'],['薄荷绿','#79cdb3','small'],['灰度',milk,'gray'],['剪影',milk,'silhouette']]
 text(g,'手机图',24,202,22,gold,'left')
 text(g,'144 × 144 px',24,235,17,note,'left')
 for(const [j,[title]] of rows.entries())text(g,title,24,354+j*97,21,milk,'left')
 for(const [i,t] of items.entries()){
  const x=303+i*248
  text(g,t.info.title,x,106,20,mint)
  g.save();g.imageSmoothingEnabled=false;center(g,t.small,x,212,144);g.restore()
  for(const [j,[,back,key]] of rows.entries()){
   const y=354+j*97
   rect(g,x-119,y-43,238,86,10,back)
   dims.forEach((n,d)=>center(g,t[key],x+[-95,-53,1,75][d],y,n))
  }
 }
 save('sizes',c)
}
async function examples(items){
 const [c,g]=board(1072,755,'主题章局部比例','选关、题头和暂停入口    ·    非整页')
 const pause=await loadImage(base+'/icons/png/pause.png'),light=await loadImage(base+'/icons/png/pause_cream.png')
 const title=['社区片区','星夜双十一潮','双带鲜活狂飙夜','盲盒潮玩夜市','超级云仓年货潮']
 const layout=[]
 const columns=[['分拣主题',113],['选关小标   24 px',302],['模式题头   48 px',573],['暂停键旁   32 px',880]]
 for(const [t,x] of columns)text(g,t,x,109,19,gold)
 for(const [i,t] of items.entries()){
  const y=181+106*i,level=i*20+1,entry=i?'每日无尽':'挑战模式'
  if(i)rect(g,24,y-53,1024,1,0,line)
  text(g,t.info.title,113,y-12,20)
  text(g,t.key,113,y+16,16,mint)
  block(g,239,y-23,126,46,20,'mint',4)
  center(g,t.small,262,y-2,24)
  label(g,'第 '+level+' 关',316,y-2,16,'heading',ink,'center',74)
  block(g,447,y-36,252,72,23,'paper',5)
  center(g,t.small,485,y-2,48)
  label(g,entry,525,y-15,14,'badge',cocoa,'left',154)
  label(g,title[i],525,y+9,20,'heading',ink,'left',155)
  block(g,775,y-30,210,60,28,'cream',5)
  center(g,t.small,803,y-2,32)
  label(g,t.info.title,866,y-2,16,'heading',ink,'center',86)
  rect(g,921,y-18,1,32,1,'#c8844988')
  const bx=956,cy=y-2,edge=37
  shade(g,2.2,1.4,()=>block(g,bx-edge/2,cy-edge/2,edge,edge,edge*.39,'jade',3.2))
  center(g,pause,bx,cy-.9,edge*.68)
  shade(g,.9,.9,()=>center(g,light,bx,cy-1.5,edge*.62),'#24362694')
  const hit=[bx-24,y-24,48,48]
  assert(866+43<hit[0]&&803+16<hit[0])
  layout.push({key:t.key,level,entry,heading:title[i],selection:[250,y-14,24,24],headingIcon:[461,y-26,48,48],pauseVicinity:[787,y-18,32,32],reservedPauseArea:hit})
 }
 rect(g,24,658,1024,1,0,line)
 text(g,'社区片区采用挑战模式。星夜双十一潮与电商售后退货潮共用大促章。',24,689,17,note,'left')
 text(g,'主题章只提示场景，暂停键独立预留 48 × 48 px。此图为静态局部取样。',24,722,17,note,'left')
 save('contexts',c)
 return layout
}
module.exports=async function review(items,dims){proof(items);sizes(items,dims);return examples(items)}
