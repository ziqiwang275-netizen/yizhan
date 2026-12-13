'use strict'
const {loadImage}=require('@napi-rs/canvas'),sharp=require('sharp')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {open,canvas,windows}=require('./offline.cjs')
const {write}=require('./source.cjs')
const mint='#abecd1',gold='#ffdb8b',paper='#fffaf0'
const sharpCanvas=c=>sharp(Buffer.from(c.data()),{raw:{width:c.width,height:c.height,channels:4}})
function board(W,H){
 const {g,c}=canvas(W,H,1)
 g.fillStyle='#13362e';g.fillRect(0,0,W,H)
 const word=(t,x,y,sz=17,color=paper,align='left')=>label(g,t,x,y,sz,'heading',color,align)
 async function put(image,x,y,w,h){
  const buf=await sharpCanvas(image).resize(w,h,{fit:'fill'}).png().toBuffer()
  g.drawImage(await loadImage(buf),x,y,w,h)
 }
 const save=async file=>write('proof/'+file+'.png',await sharpCanvas(c).removeAlpha().png({compressionLevel:9}).toBuffer())
 return {g,word,put,save}
}
async function phones(){
 const grid=board(1640,2060)
 grid.word('B12    /    夜市潮玩与超级云仓',24,32,26)
 grid.word('上排  ·  灯串轻摆  1.52 s　　　 下排  ·  夹爪下探  2.68 s',1616,32,19,mint,'right')
 let left=24
 for(const win of windows){
  const [W,H]=win.split('x').map(Number)
  const sheet=board(4*W+84,H+151)
  sheet.word('B12    /    分拣与警报',24,31,24)
  sheet.word(win.replace('x',' × ')+'　   1× 画幅',sheet.g.canvas.width-24,31,19,mint,'right')
  for(const [row,id] of ['open','arrival','scan','heavy_express','rush','finale'].entries()){
   const view=await open(win,id),{g,c}=canvas(W,H)
   if(row<2){
    const y=68+row*994
    grid.word(win.replace('x',' × '),left,y,18,gold)
    grid.word(row===0?'第 61 关':'第 81 关',left+W,y,17,mint,'right')
    view.draw(g,view.peak)
    await grid.put(c,left,y+21,W,H)
   }else{
    const x=24+(row-2)*(W+12)
    const [ms,title]=[[919,'第 70 关 · 揭面前'],[2130,'每日云仓 · 称重中'],[0,'第 80 关 · 夜市临界'],[2000,'第 99 关 · 满列发货']][row-2]
    sheet.word(title,x,73,18,gold)
    view.draw(g,ms,{pass:true})
    await sheet.put(c,x,96,W,H)
   }
  }
  sheet.word('扫码和称重时，窗景收静。右两屏保留原有临界警报，留意倒计时、面单与六列双带。',24,H+124,17,mint)
  await sheet.save(win);left+=W+16
 }
 await grid.save('phones')
}
async function details(){
 const win='390x845',W=1200,b=board(W,1134)
 b.word('灯下开市，云仓取货',24,38,30)
 b.word('驿站不慌    /    B12     03',1176,38,19,mint,'right')
 for(const [i,config] of [
  ['open','01　夜市潮玩','两盏常亮灯相隔 184 毫秒轻摆，摩天轮保持静止。',[[0,'原景'],[1520,'向右轻摆'],[2790,'回摆减弱']]],
  ['arrival','02　超级云仓','夹爪先动，小筐跟随。停稳后一起收回。',[[0,'原景'],[2680,'轻放停稳'],[3920,'向上收回']]]
 ].entries()){
  const [id,title,sub,shots]=config,view=await open(win,id)
  const {o}=view,{g,c}=canvas(o.W,o.H)
  const y=98+i*318
  b.word(title,24,y,22,gold);b.word(sub,1176,y,18,mint,'right')
  const span=(i?75:70)*o.s
  for(const [j,[ms,desc]]of shots.entries()){
   const dx=24+388*j
   view.draw(g,ms)
   b.g.drawImage(c,2*o.s*(i?173:47),i?2*(o.hud.y-45*o.s):11*o.s,span*2,span*211/188,dx,y+27,376,211)
   b.word(desc,dx,y+264,18)
   b.word((ms/1000).toFixed(2)+' s',dx+376,y+264,17,mint,'right')
  }
 }
 b.word('03　倒计时与临界警报',24,735,22,gold)
 b.word('两边都停住环境动作，保留警示灯和倒计时。',1176,735,18,mint,'right')
 for(const [i,id]of ['rush','finale'].entries()){
  const view=await open(win,id),{o}=view,{g,c}=canvas(o.W,o.H)
  const dx=24+582*i
  view.draw(g,0,{pass:true})
  b.g.drawImage(c,0,0,780,372,dx,762,570,272)
  b.word(i?'第 99 关　/　夹爪保持原位':'第 80 关　/　灯芯常亮，停止摆动',dx,1063,18)
 }
 b.word('局部放大　 /　390 × 845',24,1106,15,mint)
 b.word('上两排为营业节拍，下排为原警报首帧。',1176,1106,15,mint,'right')
 await b.save('motion')
}
async function main(){await details();await phones();console.log('proof/ · 4 native boards, theme pair and motion details')}
main().catch(e=>{console.error(e);process.exitCode=1})
