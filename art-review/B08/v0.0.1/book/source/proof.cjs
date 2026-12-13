'use strict'
const {canvas,label,rect,center}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {out}=require('./build.cjs')
const category={normal:['普通件','#bb582c'],special:['特殊件','#1d716b'],weird:['奇葩件','#765399']}
function board(w,h,title,caption){
 const c=canvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,'#412f2c')
 label(g,title,32,42,28,'heading','#fff1da','left')
 label(g,caption,w-32,42,17,'meta','#f5d4b5','right')
 return [c,g]
}
module.exports=function proof(items,dims){
 const [c,g]=board(1160,1554,'驿站收藏册   /   包裹图鉴','B08    ·    普通件 8    /    特殊件 12    /    奇葩件 10')
 for(const [i,{art,info}] of items.entries()){
  const x=20+224*(i%5),y=83+242*Math.floor(i/5)
  rect(g,x,y,214,232,19,'#fff4de')
  const [,color]=category[info.category]
  rect(g,x+9,y+7,37,24,8,color)
  label(g,info.index.slice(-2),x+28,y+19,15,'meta','#ffffff')
  center(g,art.detail,x+107,y+113,172)
  label(g,info.name,x+107,y+211,20,'heading','#442a27','center',198)
 }
 out('proof.png',c.toBuffer('image/png'))
 const [z,h]=board(1590,1620,'卡片缩样   /   彩色、灰度与锁定','BOOK-01—30     ·     1∶1 像素校样')
 for(let k=0;k<2;k++){
  const x=22+778*k
  rect(h,x,76,765,1523,17,'#fff3de')
  for(const [col,d]of [0,1].entries())for(const [j,n]of dims.entries()){
   label(h,(col?'灰 ':'彩 ')+n,x+87+col*307+j*76,106,15,'meta','#513630')
  }
  label(h,'锁 48',x+702,106,15,'meta','#334b51')
  for(let i=0;i<15;i++){
   const {info,art}=items[i+15*k],y=181+i*97
   rect(h,x+663,y-42,82,84,13,'#dbe6dd')
   if(i)rect(h,x+12,y-48,739,1,0,'#e9d9bd')
   label(h,info.index.slice(-2),x+28,y,16,'meta',category[info.category][1])
   for(const [j,n]of dims.entries())for(const [col,im]of [art.small,art.gray].entries()){
    center(h,im,x+87+col*307+j*76,y,n)
   }
   center(h,art.silhouette,x+702,y,48)
  }
 }
 out('sizes.png',z.toBuffer('image/png'))
}
