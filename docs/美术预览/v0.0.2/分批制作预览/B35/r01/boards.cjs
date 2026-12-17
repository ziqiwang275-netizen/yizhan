'use strict'
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),path=require('node:path'),fs=require('node:fs')
const root=path.resolve(__dirname,'../../../../../../art-review')
globalThis.AchaiIdle=require(root+'/B02/v0.0.1/actor/idle.js')
require(root+'/B07/v0.0.1/results/actor/pose.js')
require(root+'/review/v0.0.1/specials/b24/actor.js')
require('../../B34/r01/data.js');require('../../B34/r01/motion.js');require('../../B34/r01/paint.js')
require('./data.js');require('./rig.js');require('./motion.js');require('./paint.js')
GlobalFonts.registerFromPath(path.resolve(__dirname,'../../B27/r01/yizhan-round-b27.ttf'),'Round')
const pine='#115546',ink='#38261e',gold='#ffda78',paper='#fffaeb',caramel='#774c37'
const {rect,text}=Paint
let im
async function load(){im=await Stage.load(f=>loadImage(path.resolve(__dirname,f)));return im}
function canvas(w,h){
 const c=createCanvas(w*2,h*2),g=c.getContext('2d');g.scale(2,2);g.imageSmoothingQuality='high'
 return g
}
function frame(k,t,old=false,id='390x845',low=false){
 const {w,h}=B35.windows[id],g=canvas(w,h)
 Stage.phone(g,im,id,Act.sample(k,t,low),low,old)
 return g.canvas
}
function stamp(g,k,t,x,y,w,old=false){
 g.save();g.translate(x,y);g.scale(w/360,w/360)
 g.beginPath();g.roundRect(0,0,360,300,17);g.clip()
 Stage.closeup(g,im,Act.sample(k,t),old);g.restore()
}
function sheet(w,h,title,sub){
 const g=canvas(w,h)
 rect(g,0,0,w,h,0,'#f8ecd3');rect(g,0,0,w,98,0,pine)
 text(g,title,w/2,32,29,paper,w-40);text(g,sub,w/2,70,17,gold,w-22)
 return g
}
function save(file,g){fs.writeFileSync(path.join(__dirname,file+'.png'),g.canvas.toBuffer('image/png'))}
function boards(){
 let g=sheet(924,1078,'阿柴的一天','B35    /    首页抱箱、局内值班、结算收工    ·    同一比例与接触线')
 for(const [i,[k,t,label]] of [
 ['idle',320,'等客  ·  先看前方'],['hug',970,'抱箱  ·  两爪收紧'],['look',1160,'来件  ·  视线跟随'],
 ['send',600,'单笔  ·  爪垫压实'],['chain',750,'连发  ·  只抬一次头'],['alarm',600,'危急  ·  收肩压爪'],
 ['win',555,'通关  ·  举起回执'],['loss',970,'失利  ·  扶箱正帽'],['rest',900,'收工  ·  伸个懒腰']
 ].entries()){
  const x=18+i%3*302,y=119+Math.floor(i/3)*318
  rect(g,x,y,284,300,16,paper);stamp(g,k,t,x+5,y+5,274)
  text(g,label,x+142,y+258,20,pine,270)
  text(g,t+' ms',x+142,y+283,14,caramel,268)
 }
 save('poses',g)
 g=sheet(926,843,'同一只阿柴，三种反应','上排   /   原工程七分件复现　　　　下排   /   B35 表演校样')
 for(const [i,[k,t,title,note]] of [['chain',750,'连续发货','压爪后抬头，只补一次摆尾'],['alarm',600,'危急发货','保持警觉，压爪时不闭眼'],['rest',900,'解压收工','放下包裹，双爪错时伸展']].entries()){
  const x=17+301*i
  text(g,title,x+144,137,23,ink,284)
  stamp(g,k,t,x,166,288,true)
  text(g,'原版',x+144,430,16,caramel,280)
  stamp(g,k,t,x,471,288)
  text(g,note,x+144,745,18,pine,288)
 }
 text(g,'角色按接触线等比陈列，原版取自正式图集与动作参数。',463,804,16,caramel,860)
 save('overview',g)
 g=sheet(1044,832,'从压爪到再次接单','首笔在 400 ms    /    发货后 200 ms 压实    /    警报解除后 200 ms 松肩')
 for(const [j,[k,seq]] of [
 ['send',[[530,'预备'],[600,'压爪'],[740,'抬头'],[1100,'落稳']]],
 ['alarm',[[600,'紧张压爪'],[1280,'解除'],[1380,'松肩'],[1480,'回正']]],
 ['cut',[[695,'警报打断'],[910,'教学让位'],[1230,'恢复待机'],[1640,'新单压爪']]]
 ].entries()){
  const y=119+j*236
  text(g,['普通','危急','中断'][j],46,y+91,21,pine,78)
  for(const [i,[t,title]] of seq.entries()){
   const x=90+i*237;stamp(g,k,t,x,y,223)
   text(g,title+'  '+t+' ms',x+111,y+206,16,ink,221)
  }
 }
 save('contact',g)
 for(const [key,title,shots] of [
 ['screens','首页与柜台占位',[['hug',950,'首页抱箱'],['alarm',600,'危急时守住柜沿'],['dual',740,'双设备让位']]],
 ['results','结算时只动角色',[['win',555,'三星通关'],['loss',970,'爆仓失利'],['rest',900,'解压收工']]]
 ]){
  g=sheet(1120,955,title,'B35    /    390 × 845    ·    '+(key==='screens'?'沿用已确认的按钮、货架与设备位置':'沿用 B07 结算底稿，星数、奖励与按钮保持原位'))
  for(const [i,[k,t,label]] of shots.entries()){
   const x=14+i*369
   text(g,label,x+177,130,20,pine,350)
   g.drawImage(frame(k,t),x,159,354,767)
  }
  save(key,g)
 }
}
if(require.main===module)load().then(boards)
module.exports={load,frame,stamp,canvas}
