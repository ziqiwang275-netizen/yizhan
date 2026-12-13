'use strict'
const {loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {weigh:layouts}=require('../../stations/source/layouts.json')
const {src,png,paint,fx,load,rect}=require('./build.cjs')
const fg='#fafffc',mint='#97e6c4',gold='#ffd77c',muted='#b6d4c9',base='#14322c'
function type(g,t,x,y,size=16,color=fg,align='center'){
 label(g,t,x,y,size,size>=16?'heading':'body',color,align)
}
function title(g,w,h,t,line){
 g.imageSmoothingQuality='high'
 g.fillStyle=base;g.fillRect(0,0,w,h)
 type(g,'B05    /    SPEC–04   ·   08   ·   12',32,34,16,mint,'left')
 type(g,t,32,81,32,fg,'left')
 type(g,line,w-32,81,16,muted,'right')
}
async function proof(){
 const im=await load(),pic=await loadImage(src('../stations/promo/box1.png'))
 const hold={ms:800,pic,label:'食品',locked:true}
 const tray={ms:420,error:'磅秤使用中'}
 const delay={...hold,error:'磅秤使用中',pic:await loadImage(src('../stations/promo/box2.png')),label:'数码'}
 const reject={error:'只称超重件'}
 const states=[
  ['待称',{}],['可放上秤',{hover:true}],['接住 · 0 ms',{ms:0}],
  ['下沉 · 85 ms',{ms:85}],['读数 · 420 ms',{ms:420}],['未揭示 · 799 ms',{ms:799}],
  ['等待解锁 · 800 ms',hold],['转出后回弹 · 910 ms',{ms:910}],['误放普通件',reject],
  ['占用期间误放',tray],['等锁期间误放',delay]
 ]
 const board=paint(1140,810,g=>{
  title(g,1140,810,'超重件与磅秤','称重前只看秤标记，称满 800 ms 后揭示面单')
  const hero=(x,w,t,n)=>{
   rect(g,x,126,w,227,20,'#28493f')
   type(g,t,x+w/2,319,19,fg)
   if(n==='heavy')fx.parcel(g,im,{x:x+w/2,y:215,w:158})
   else fx.draw(g,im,{rect:[x+22,149,w-44,(w-44)/3],...n})
  }
  hero(32,214,'钢蓝护边与金色托盘','heavy')
  hero(258,419,'称重中，指针与进度条同步',{ms:420})
  hero(689,419,'目标列锁定，包裹留在秤上',hold)
  type(g,'落盘与退回',32,397,21,gold,'left')
  type(g,'下沉 3.5 px，低动效直接落稳',1108,397,16,muted,'right')
  for(const [i,j] of [1,2,3,5,7,8,9,10].entries()){
   const x=32+(i%4)*272,y=435+172*Math.floor(i/4)
   const [t,state]=states[j]
   rect(g,x,y,260,146,16,'#25483e')
   fx.draw(g,im,{rect:[x+13,y+15,234,78],...state})
   type(g,t,x+130,y+118,17,j>=8?gold:fg)
  }
 })
 png('proof',board)
 const decks=await Promise.all(layouts.map(o=>loadImage(src('../stations/plates/weigh'+o.id+'.webp'))))
 const sheet=paint(1120,1082,g=>{
  title(g,1120,1082,'四屏原大','按 100% 查看，每个画布像素对应一个手机逻辑像素')
  type(g,'带上超重件',32,203,16,mint,'left')
  for(const [i,[t]] of states.entries())type(g,t,32,282+i*74,15,i>=8?gold:muted,'left')
  for(const [i,o] of layouts.entries()){
   const [x,y,w,h]=o.scale,box=o.lanes[0].boxW,cx=286+i*226
   type(g,o.W+' × '+o.H,cx,132,18,fg)
   type(g,[w,h].map(v=>+v.toFixed(2)).join(' × '),cx,156,13,muted)
   fx.parcel(g,im,{x:cx,y:201,w:box})
   type(g,box.toFixed(2)+' px',cx,232,12,muted)
   const left=Math.round(cx-w/2)-Math.floor(x)
   for(const [j,[,state]]of states.entries()){
    const top=282+j*74,dy=Math.round(top-h/2)-Math.floor(y)
    g.save()
    g.beginPath();g.roundRect(cx-103,top-34,206,68,9);g.clip()
    g.translate(left,dy)
    g.drawImage(decks[i],0,0,o.W,o.H)
    fx.draw(g,im,{rect:o.scale,...state})
    g.restore()
   }
  }
 })
 png('sizes',sheet)
}
proof().catch(e=>{console.error(e);process.exitCode=1})

