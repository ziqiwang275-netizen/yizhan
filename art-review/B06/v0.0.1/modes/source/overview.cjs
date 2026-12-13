'use strict'
// 1:1 review boards. Each phone is rendered directly, no page captures or rescaling.
const {load,layouts,im,frame,createCanvas,png}=require('./render.cjs')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const paper='#142f2a',ink='#fff9ec',mint='#9ae7c3',gold='#ffda8b',muted='#c4dcd4'
const themes=['region','promo','fresh','night','mega']
const daily=['night_rush','scan_mystery','heavy_express','return_storm','dual_turbo']
const tiers=['easy','mild','brisk']
function write(g,str,x,y,px,color=ink,align='left'){
 return label(g,str,x,y,px,px<18?'body':'heading',color,align)
}
function board(w,h,title,note,icons=false){
 const c=createCanvas(w,h),g=c.getContext('2d')
 rect(g,0,0,w,h,0,paper)
 write(g,title,28,39,30)
 write(g,note,29,78,17,muted)
 if(icons)themes.forEach((theme,i)=>g.drawImage(im['badge_'+theme],w-420+78*i,15,70,70))
 rect(g,28,106,w-56,1,0,'#40635a')
 return {c,g}
}
function screen(g,id,idx,x,y,t,stage='play',low=false){
 const o=layouts[id][idx],shot=frame(o,id,t,low,1,undefined,{stage}).c
 g.drawImage(shot,x,y)
}
function overview(){
 const {c,g}=board(1274,1037,'驿站不慌    /    每日与解压','B06e    ·    主题识别章、每日主题卡与三档节奏    /    390 × 845',true)
 const rows=[['scan_mystery','entry','盲盒潮玩夜市','入场',0],['heavy_express','play','超级云仓年货潮','称重',2180],['mild','pause','解压 · 舒缓','切档',850]]
 rows.forEach(([id,stage,text,name,t],i)=>{
  const x=28+i*414
  write(g,text,x,136,21,gold);write(g,name,x+390,136,17,mint,'right')
  screen(g,id,1,x,162,t,stage)
 })
 png('proofs/overview',c)
}
function devices(){
 const {c,g}=board(1936,1050,'每日挑战    /    题头与投放位置','五场分别读取对应分类、柜格、传送带与设备。第一场和第四场共用电商大促章。    ·    360 × 640',true)
 const notes=['易碎加固','问号扫码','只放磅秤','只放异常箱','双带与警报']
 for(const [i,id] of daily.entries()){
  const x=28+i*380,d=layouts[id][0].sample
  DailyCard.draw(g,im,{id,x:x+24,y:132,w:312})
  write(g,notes[i],x,343,19,gold)
  write(g,d.cols+' 列 × '+d.rows+' 格    /    '+(d.belts===2?'双带':'单带'),x+360,343,16,mint,'right')
  screen(g,id,0,x,374,[700,600,2150,1910,1250][i])
 }
 png('proofs/devices',c)
}
function switches(){
 const {c,g}=board(1184,1522,'解压    /    切档后重新开始','每列上方是当前暂停卡，下方为切换后新一档的演示首帧。    ·    360 × 640')
 for(const [i,id] of tiers.entries()){
  const x=28+384*i,{title,next,nextTitle}=layouts[id][0].sample
  write(g,title+'档',x,137,20,gold)
  write(g,'当前',x+360,137,16,muted,'right')
  screen(g,id,0,x,162,2200,'pause')
  write(g,'换到'+nextTitle,x,835,20,mint)
  write(g,'新档首帧',x+360,835,16,muted,'right')
  screen(g,next,0,x,855,0)
 }
 png('proofs/tiers',c)
}
function reduced(){
 const {c,g}=board(1568,838,'发货反馈    /    常规与减弱动效','左两屏为双带鲜活，右两屏为悠闲。发货分数和柜格一致，减弱时取消飞屑，警报和波次保留。    ·    360 × 640')
 for(const [i,id]of ['dual_turbo','dual_turbo','easy','easy'].entries()){
  const x=28+384*i,low=!!(i%2)
  write(g,low?'减弱动效':'常规动效',x,137,20,low?mint:gold)
  write(g,'2.14 s',x+360,137,16,muted,'right')
  screen(g,id,0,x,164,2140,'play',low)
 }
 png('proofs/motion',c)
}
load().then(()=>{overview();devices();switches();reduced()}).catch(e=>{console.error(e);process.exitCode=1})

