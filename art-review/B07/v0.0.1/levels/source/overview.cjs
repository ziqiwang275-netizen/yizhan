'use strict'
const {load,frame,im,fx,layouts,data,png,createCanvas}=require('./render.cjs')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const ink='#fff9ee',mint='#9ae7c3',gold='#ffda8b',muted='#c4dcd4'
function write(g,str,x,y,px,color=ink,align='left'){
 return label(g,str,x,y,px,px<18?'body':'heading',color,align)
}
function board(w,h,name,caption,icons=[]){
 const c=createCanvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,'#142f2a')
 write(g,name,28,38,30)
 write(g,caption,28,79,17,muted)
 for(const [i,key]of icons.entries())g.drawImage(im[key],w-(icons.length-i)*78-20,13,66,66)
 rect(g,28,106,w-56,1,0,'#40635a')
 return {c,g}
}
function phones(key,idx,title,note,rows,icons){
 const o=layouts[idx],w=o.W,step=w+24
 const {c,g}=board(32+3*step,o.H+192,title,note,icons)
 for(const [i,[name,ch,caption,side]]of rows.entries()){
  const x=28+i*step
  write(g,caption,x,136,21,gold);write(g,side,x+w,136,16,mint,'right')
  g.drawImage(frame(o,name,ch).c,x,162)
 }
 png('proofs/'+key,c)
}
function faces(){
 const {c,g}=board(1274,1100,'驿站不慌    /    十章站牌','390 × 845    ·    按累计星章比较门槛，高窗与主题章每两章同步切换。')
 const o=layouts[1]
 for(const [i,ch]of data.chapters.entries()){
  const row=Math.floor(i/2),col=i%2
  const x=28+615*col,y=128+row*191
  const screen=frame(o,'perfect',ch.n).c
  g.drawImage(screen,0,12,o.W,170,x,y,o.W,170)
  write(g,ch.name,x+414,y+67,21,gold)
  write(g,ch.need?'累计 '+ch.need+' 星章':'初始开放',x+414,y+100,17,mint)
 }
 png('proofs/chapters',c)
}
function states(){
 const {c,g}=board(1150,766,'配送单    /    关卡与成绩','上排原大，下排灰度。独立「未过」卡仅用于检查零星，无通关记录时正式选关不展示评级。',['flag','lock','crown'])
 const o=layouts[0],slots=[
  ['教学 · 通过','route',1,0],['普通 · 当前','route',1,6],['冲分 · 锁关','route',1,7],
  ['普通 · 锁章','gate',2,0],['未过 · 试排','route',1,6],['Boss · 通过','perfect',1,9]
 ]
 for(const [i,[title,p,n,k]]of slots.entries()){
  const x=29+i*186
  write(g,title,x,139,18,gold)
  const m=fx.model(o,data,p,n),item={...m.cards[k],rect:[0,0,...o.positions[0].slice(2)]}
  if(i===4)item.state='unpassed'
  const tile=createCanvas(161,72),a=tile.getContext('2d')
  fx.ticket(a,im,o,item,{})
  g.drawImage(tile,x,164)
  g.save();g.filter='grayscale(1)';g.drawImage(tile,x,249);g.restore()
 }
 rect(g,28,347,1094,1,0,'#40635a')
 for(const [i,[text,p]]of [['终章未开','new'],['终章待挑战','final'],['终章满星','perfect']].entries()){
  const x=29+i*381
  write(g,text,x,379,18,mint)
  const m=fx.model(o,data,p,10),item={...m.cards[8],rect:[x,402,...o.wide.slice(2)]}
  fx.ticket(g,im,o,item,{})
 }
 rect(g,28,503,1094,1,0,'#40635a')
 write(g,'回弹与确认',29,541,20,gold)
 write(g,'同一张卡在四个时间点的外观，白色短线标明固定热区。',191,541,17,muted)
 for(const [i,[name,push,age]]of [['待按',0,-1],['压实 70 ms',1,-1],['释放 110 ms',0,110],['减弱动效',1,-1]].entries()){
  const x=68+i*279,y=585
  const item={...fx.model(o,data,'route',1).cards[6],rect:[x,y,...o.positions[0].slice(2)]}
  fx.ticket(g,im,o,item,{press:item.act,push,notice:age<0?'':item.act,noticeMs:age,low:i===3})
  g.save();g.beginPath();g.roundRect(...item.rect,11)
  g.lineWidth=1.1;g.setLineDash([4,4]);g.strokeStyle='#fff';g.stroke();g.restore()
  write(g,name,x+80.5,693,17,mint,'center')
 }
 png('proofs/states',c)
}
async function main(){
 await load()
 phones('overview',1,'驿站不慌    /    章节选关','B07    ·    站点牌、关卡配送单与成绩章    /    390 × 845',[
  ['route',1,'开业第一天','当前关小旗'],['night',7,'星夜大促','冲分关'],['final',10,'驿站之巅','第 99 关通栏']
 ],['S','A','B','C'])
 phones('gates',0,'第二章    /    开放条件','同一章的三种进度    ·    360 × 640',[
  ['route',2,'星章够，前关未过','14 星章'],['gate',2,'前关已过，还缺一星','11 星章'],['exact',2,'刚好达标','12 星章']
 ],['lock','full','flag'])
 faces();states()
}
main().catch(e=>{console.error(e);process.exitCode=1})

