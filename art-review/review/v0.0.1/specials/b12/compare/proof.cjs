'use strict'
const {loadImage}=require('@napi-rs/canvas')
const {open,canvas,windows,local,save,idle,render,modes,names,focus}=require('./source.cjs')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const gold='#ffda8b',mint='#abecd1'
function sheet(W,H){
 const {c,g}=canvas(W,H,1)
 g.fillStyle='#10352f';g.fillRect(0,0,W,H)
 const word=(s,x,y,size=20,col='#f4fbf7',align='left')=>label(g,s,x,y,size,'heading',col,align)
 const done=name=>save('proof/'+name+'.png',c.toBuffer('image/png'))
 return {g,word,done}
}
async function native(win){
 const [w,h]=win.split('x').map(Number)
 const W=5*w+4*16+48,{g,word,done}=sheet(W,h+168)
 word('五景营业　/　同幅对照',24,34,29)
 word(win.replace('x',' × ')+'   ·   1× 逻辑窗口',W-24,34,21,mint,'right')
 for(const [i,id]of modes.idle.ids.entries()){
  const v=await open(win,id),{c,g:ctx}=canvas(w,h,1),x=24+(w+16)*i
  word(names[i],x,85,22,gold)
  word((v.peak/1000).toFixed(2)+' s',x+w,85,18,mint,'right')
  idle(v,ctx,v.peak)
  g.drawImage(c,x,112)
 }
 word('上方分别选取各主题的动作关键帧。同步播放请用五景同屏校样。',24,h+140,19,mint)
 done(win)
}
async function change(){
 const {g,word,done}=sheet(1272,956)
 const a=await loadImage(local('proof/original.png')),b=await loadImage(local('proof/current.png'))
 word('把视线留给手中件',26,37,31)
 word('驿站不慌    /    五景横向校对       390 × 845',1246,37,19,mint,'right')
 for(const [r,[title,note,k,x,y,w]]of [
  ['社区驿站   ·   3.60 秒','缩短落叶的横移，减弱左窗的透光。',0,18,0,228],
  ['同城鲜活   ·   2.68 秒','两片篷边收小起伏，保留前后跟随。',2,204,0,174]
 ].entries()){
  const top=98+r*298
  word(title,26,top,24,gold);word(note,1246,top,19,mint,'right')
  for(const [i,img] of [a,b].entries()){
   const dx=26+622*i
   g.drawImage(img,x,k*91+y,w,w/3,dx,top+23,598,199)
   word(i?'修订后':'修订前',dx,top+249,18)
  }
 }
 word('其余三景   ·   保留原幅度',26,703,23,gold)
 word('统一操作时序，保留各自的材质与动作。',1246,703,19,mint,'right')
 for(const [j,k]of [1,3,4].entries()){
  const v=await open('390x845',modes.idle.ids[k]),[u,y,w,h]=focus(v,k)
  const x=26+j*412
  g.drawImage(b,u,k*91+y,w,h,x,733,396,139)
  word(names[k],x,902,18);word(modes.idle.labels[k],x+396,902,17,mint,'right')
 }
 done('change')
}
async function priority(){
 const {g,word,done}=sheet(1920,1488)
 word('操作反馈与窗景避让',28,36,31)
 word('驿站不慌    /    B12    ·    360 × 640 局部',1892,36,20,mint,'right')
 const scenes={}
 for(const [r,[mode,ms,y,from,h,title,hint]]of [
  ['idle',0,126,0,71,'01　营业关键帧','各取一帧。窗景只在仪表上方变化。'],
  ['lift',540,271,0,317,'02　同步拿起后 180 毫秒','同一时刻。五景的环境动作停止，手中件和放置目标继续响应。'],
  ['busy',[1500,920,2060,920,2130],658,60,305,'03　操作关键帧','压章 1.50 s　　 急件 0.92 s　　 满列 2.06 s　　 揭面 0.92 s　　 称重 2.13 s'],
  ['alarm',0,1030,0,317,'04　临界警报首帧','社区与大促模拟溢出 2/3，鲜活、夜市和云仓保留原警报。']
 ].entries()){
  word(title,28,y-32,24,gold);word(hint,1892,y-32,19,mint,'right')
  for(const [i,id]of modes[mode].ids.entries()){
   const v=scenes[id]??=await open('360x640',id),{g:ctx,c}=canvas(360,640,1)
   const x=28+376*i
   render(ctx,v,mode,mode==='idle'?v.peak:Array.isArray(ms)?ms[i]:ms)
   g.drawImage(c,0,from,360,h,x,y,360,h)
   if(r===3)word(names[i],x+180,1381,21,mint,'center')
  }
 }
 word('低动效保留判定和计分。横向校样可切换同一帧的静景及低动效。',28,1450,20)
 done('priority')
}
;(async()=>{
 await change();await priority()
 for(const win of windows)await native(win)
 console.log('Five-theme native boards, revisions and pressure sheet ready')
})().catch(e=>{console.error(e);process.exitCode=1})
