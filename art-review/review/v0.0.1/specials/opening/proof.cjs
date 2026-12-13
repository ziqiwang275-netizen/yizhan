'use strict'
const {data,view,frame,createCanvas,save,windows}=require('./render.cjs')
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
function sheet(w,h,title,caption){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#10352f';g.fillRect(0,0,w,h)
 const text=(s,x,y,px=20,color='#ffda8b',align='left')=>label(g,s,x,y,px,'heading',color,align)
 text(title,22,36,27,'#f4fbf7');text(caption,w-22,36,18,'#ace9ce','right')
 return {g,text,write:n=>save('proof/'+n+'.png',c.toBuffer('image/png'))}
}
async function compare(i,ids,n,title,info,cols=ids.length){
 const [W,H]=windows[i].split('x').map(Number),rows=Math.ceil(ids.length/cols)
 const a=sheet((W+18)*cols+18,64+(H+55)*rows,title,windows[i].replace('x',' × ')+'　/　'+info)
 for(const [j,[id,ms,s,cut]] of ids.entries()){
  const v=await view(id,i,cut),x=(W+18)*(j%cols)+18,y=100+Math.floor(j/cols)*(H+55)
  const t=v.r.lesson
  a.text(v.r.name+'　'+(s||v.r.title),x,y-22,19)
  a.text(((t?t.ms:ms)/1000).toFixed(2)+' s',x+W,y-22,17,'#ace9ce','right')
  a.g.drawImage(frame(v,ms),x,y)
 }
 a.write(n)
}
async function main(){
 for(const [i,n] of windows.entries())await compare(i,[['L8',3330,'片区分拣'],['L21',1570],['L41',1570],['L61',1570],['L81',1570]],n,'五种分拣场景　/　开场提示','片区不提示，品类与单品分开引导')
 const labels=['拖拽','满列','大件','易碎','扫码','称重','急件','退货','双带']
 await compare(0,require('./summary.json').tutorials.map(([id],i)=>[id,4000,labels[i]]),'teaching','九次首次教学　/　时停','右侧标注首次触发时间',3)
 await compare(0,[['L41',2900,'仅磅秤'],['L42',4000,'新增异常箱'],['L51',4000,'首次双带'],['L56',3600,'首次六列']],'devices','工位变化　/　同城鲜活','首停时刻或指定帧')
 await compare(0,Object.values(data.cases).filter(r=>!r.chapter).map(r=>[r.key,1550,r.date?r.date.slice(5):'']),'modes','五个每日主题与三档解压','固定样本种子',4)
 await compare(0,[['L4',800,'爆单与催件',0],['L81',800,'第六列催件',1],['L83',1500,'抛锚停带',3],
  ['L73',910,'团购 · 有回执',1],['L73',910,'团购 · 空列',2],['L73',910,'团购 · 锁列',3]],'events','换速同刻　/　事件反馈','独立预置，片段第 0.60 秒触发',3)
 const sheetFix=sheet(1332,918,'短屏单带　/　相邻来件与秒牌','360 × 640　/　传送带右侧放大')
 const {text,g}=sheetFix
 text('旧尺寸套用实测节拍',20,85);text('调整后　/　落点不变，秒牌对齐急件',676,85)
 for(const [j,[id,t]] of [['L42',4000],['L38',2710],['L47',3420]].entries()){
  const v=await view(id,0),y=110+j*270
  for(const [k,oldPitch]of [true,false].entries()){
   const c=createCanvas(1080,1920),a=c.getContext('2d');a.scale(3,3)
   const state=Opening.render(a,v,t,{oldPitch})
   const x=20+k*656
   g.drawImage(c,95*3,146*3,265*3,94*3,x,y,636,226)
   text(v.r.name+'　'+(state.t/1000).toFixed(2)+' s',x,y+244,17,'#c7eddf')
  }
 }
 sheetFix.write('fix')
}
main().catch(e=>{console.error(e);process.exitCode=1})
