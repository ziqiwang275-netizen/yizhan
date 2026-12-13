'use strict'
const {load,frame,data,im,screens,src,png,json,createCanvas,loadImage,assert,fx}=require('./render.cjs')
const actor=require('../actor/pose.js')
const mint='#a0e4c1',gold='#ffcf80',white='#fff8ed'
function type(g,str,x,y,size,color=white,align='left'){
 g.font='bold '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
 g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(str,x,y)
}
function board(w,h,title,sub,badge){
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.fillStyle='#152f2b';g.fillRect(0,0,w,h)
 type(g,'驿站不慌   /   '+title,26,39,30)
 type(g,sub,26,81,18,mint)
 type(g,badge,w-26,44,19,gold,'right')
 return {c,g}
}
async function phones(id){
 const w=screens.reduce((sum,o)=>sum+o.W+18,32),h=1094
 const {c,g}=board(w,h,data[id].label,'手机原大   ·   四档安全区   /   发货清单','B07   ·   '+({daily:'FLOW-10',relax:'FLOW-11',challenge:'FLOW-09'})[data[id].mode])
 let x=25;const checks=[]
 for(const o of screens){
  const p=frame(o,id)
  type(g,o.W+' × '+o.H,x,122,18,gold)
  g.drawImage(p.c,x,145)
  checks.push({x,bytes:Buffer.from(p.c.data()),o})
  x+=o.W+18
 }
 png('proofs/'+id,c)
 const read=await loadImage(src('proofs/'+id+'.png')),f=createCanvas(w,h).getContext('2d');f.drawImage(read,0,0)
 const parts=[]
 for(const {x,bytes,o}of checks){
  const pix=Buffer.from(f.getImageData(x,145,o.W,o.H).data)
  assert(bytes.equals(pix));parts.push({id:o.id,x,y:145,W:o.W,H:o.H,exact:true})
 }
 return {id,parts}
}
function overview(){
 const {c,g}=board(1640,1004,'结算 · 发货清单','先看结果，再核对本局明细和奖励。所有金额与排名来自离线样例。','B07   /   FLOW-08–14')
 for(const [i,[title,id]]of [['三星通关','win'],['爆仓未通关','burst'],['每日双纪录','daily'],['主动收工','relax']].entries()){
  const x=22+i*402
  type(g,title,x,121,18,gold)
  type(g,'390 × 845',x+390,121,16,mint,'right')
  g.drawImage(frame(screens[1],id).c,x,143)
 }
 png('proofs/overview',c)
}
function poses(){
 const {c,g}=board(1884,1220,'结算阿柴','视线先看向目标。爪子跟随单角、箱边和帽檐。最右列是低动效的落稳姿态。','FLOW-13   /   分件与接触')
 const times=[
  [[0,'准备'],[96,'看向单据'],[250,'举起'],[425,'亮出爪印'],[1500,'举稳']],
  [[0,'扶住歪箱'],[421,'箱底落稳'],[710,'碰到帽檐'],[960,'帽子归位'],[1500,'收爪']],
  [[0,'收工'],[275,'抬起左爪'],[560,'舒展'],[1090,'放松'],[1500,'落稳']]
 ]
 for(const [i,k]of ['win','loss','rest'].entries()){
  const y=121+i*294
  for(const [j,[t,word]]of times[i].entries()){
   const x=31+j*368
   g.fillStyle='#ffe9c9';g.beginPath();g.roundRect(x,y,350,278,16);g.fill()
   type(g,word,x+14,y+22,17,'#724127')
   type(g,t+' ms',x+333,y+22,16,'#724127','right')
   actor.draw(g,im,k,t,x+29,y+27,292)
  }
 }
 for(const [i,[pic,label]]of [['dispatch','签收单'],['parcel','纸箱'],['cap','工作帽']].entries()){
  const x=105+i*607,o=im[pic],k=Math.min(172/o.width,161/o.height)
  g.drawImage(o,x,1100-o.height*k/2,o.width*k,o.height*k)
  type(g,label,x+204,1075,22,gold)
  type(g,o.width+' × '+o.height+'  ·  透明分件',x+204,1119,16,mint)
 }
 png('proofs/actor',c)
}
function rewards(){
 const {c,g}=board(1640,1040,'多奖励与双倍到账','上排为四档手机最小展示。下面以相同的发货单复核重试和领取状态。','FLOW-12   /   金额与状态')
 let x=28
 for(const o of screens){
  const {c:s,l}=frame(o,'win'),y=Math.floor((l.rewardY-6)*o.s),h=Math.ceil((l.rewardH+12)*o.s)
  type(g,o.W+' × '+o.H,x,122,17,gold)
  g.drawImage(s,0,y,o.W,h,x,140,o.W,h);x+=o.W+16
 }
 for(const [i,[title,claim]]of [['可领取','ready'],['按下','ready'],['等待模拟反馈','pending'],['中途取消','cancelled'],['未能播放','error'],['额外到账一次','claimed']].entries()){
  const x=26+i%2*802,y=287+Math.floor(i/2)*243
  type(g,title,x,y,19,gold)
  const o=screens[1],{c:s,l}=frame(o,'win',{claim,...(i===1?{press:'double',push:1}:{})},2)
  const top=Math.round((l.rewardY-4)*o.s*2)
  g.drawImage(s,0,top,780,208,x,y+20,780,208)
 }
 png('proofs/rewards',c)
}
function motion(){
 const {c,g}=board(1560,970,'展开、压印与收束','触碰跳过剩余演出。切页后停止角色动作，回看不再播放入账。','FLOW-14   /   毫秒')
 const o=screens[0]
 for(const [i,[label,t]]of [['首次展开',0],['折页打开',120],['第一枚',215],['第二枚',305],['第三枚',395],['奖励落入',750],['点击收起',970],['低动效',0]].entries()){
  const x=27+i%4*381,y=124+Math.floor(i/4)*423
  type(g,label,x,y,18,gold)
  type(g,t+' ms',x+360,y,15,mint,'right')
  const f=frame(o,'win',{t,low:i===7,...(i===6?{destination:'下一关 · 第 31 关',skip:true,closeMs:95}:{})})
  if(i===6)g.drawImage(f.c,0,123,360,357,x,y+21,360,357)
  else{
   g.drawImage(f.c,0,60,360,148,x,y+21,360,148)
   g.drawImage(f.c,0,407,360,155,x,y+179,360,155)
  }
 }
 png('proofs/motion',c)
}
async function main(){
 await load();overview();poses();rewards();motion()
 const figures=[]
 for(const id of Object.keys(data))figures.push(await phones(id))
 json('checks/proofs.json',figures)
 console.log(figures.length,'1:1 sets',figures.length*screens.length,'verified screens')
}
module.exports={type,board}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
