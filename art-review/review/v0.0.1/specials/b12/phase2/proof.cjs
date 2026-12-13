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
 grid.word('B12    /    电商大促与同城鲜活',24,32,26)
 grid.word('上排  ·  胶带抬起  1.78 s　　　 下排  ·  篷边错峰  2.68 s',1616,32,19,mint,'right')
 let left=24
 for(const win of windows){
  const [W,H]=win.split('x').map(Number)
  const sheet=board(4*W+84,H+151)
  sheet.word('B12    /    分拣与每日夜景',24,31,24)
  sheet.word(win.replace('x',' × ')+'　   1× 画幅',sheet.g.canvas.width-24,31,19,mint,'right')
  for(const [row,id] of ['five','twin','dense','lower','night_rush','dual_turbo'].entries()){
   const view=await open(win,id),{g,c}=canvas(W,H)
   if(row<2){
    const y=68+row*994
    grid.word(win.replace('x',' × '),left,y,18,gold)
    grid.word(row===0?'第 36 关':'第 56 关',left+W,y,17,mint,'right')
    view.draw(g,view.peak)
    await grid.put(c,left,y+21,W,H)
   }else{
    const x=24+(row-2)*(W+12)
    const [ms,title]=[[1140,'食品急件 · 拿起'],[1370,'下带果汁 · 对位'],[1780,'星夜大促 · 急件在场'],[2680,'鲜活夜景 · 警报中']][row-2]
    sheet.word(title,x,73,18,gold)
    view.draw(g,ms,{pass:row<=3})
    await sheet.put(c,x,96,W,H)
   }
  }
  sheet.word('左两屏为分拣回放。右两屏沿用每日样例的读数，双带警报出现时，篷边保持静止。',24,H+124,17,mint)
  await sheet.save(win);left+=W+16
 }
 await grid.save('phones')
}
async function details(){
 const win='390x845',W=1200,b=board(W,1066)
 b.word('窗边的一阵风',24,38,30)
 b.word('驿站不慌    /    B12     02',1176,38,19,mint,'right')
 for(const [i,config] of [
  ['five','01　电商大促','卷芯不动，带头抬起后重新贴回窗台。',[[0,'静帧'],[1780,'末端抬起'],[2190,'回卷']]],
  ['twin','02　同城鲜活','两片软篷相隔 263 毫秒起伏，接缝始终相连。',[[0,'静帧'],[2430,'前片抬起'],[2940,'后片跟随']]]
 ].entries()){
  const [id,title,sub,shots]=config,view=await open(win,id)
  const {o,layer}=view,[x,,w]=layer.box,{g,c}=canvas(o.W,o.H)
  const y=98+i*318
  b.word(title,24,y,22,gold);b.word(sub,1176,y,18,mint,'right')
  const span=(i?104:81)*o.s
  for(const [j,[ms,desc]]of shots.entries()){
   const dx=24+388*j
   view.draw(g,ms)
   b.g.drawImage(c,x*2+w-span,i?0:2*(o.hud.y-49*o.s),span*2,span*211/188,dx,y+27,376,211)
   b.word(desc,dx,y+264,18)
   b.word((ms/1000).toFixed(2)+' s',dx+376,y+264,17,mint,'right')
  }
 }
 b.word('03　夜色与警报',24,735,22,gold)
 b.word('远景冷光止于玻璃，货品保留室内暖光。',1176,735,18,mint,'right')
 for(const [i,[id,desc,risk]]of [
  ['night_rush','星夜大促  ·  急件在场，动作减弱',false],
  ['dual_turbo','鲜活夜色  ·  独立篷布样片',false],
  ['dual_turbo','鲜活夜色  ·  原样警报，停风',true]
 ].entries()){
  const view=await open(win,id),{o,layer}=view,[x,,w]=layer.box,{g,c}=canvas(o.W,o.H)
  const dx=24+388*i,span=(i?119:115)*o.s
  if(view.alarm&&!risk){
   // Isolated, unmetered material swatch only. Preserve the actual warning.
   g.drawImage(view.plate,0,0,o.W,o.H);view.layer.draw(g,view.peak,1)
  }else view.draw(g,view.peak,{risk})
  b.g.drawImage(c,x*2+w-span,i?0:2*(o.hud.y-64*o.s),span*2,span*211/188,dx,762,376,211)
  b.word(desc,dx,1003,17)
 }
 b.word('局部放大　 /　390 × 845',24,1040,15,mint)
 b.word('中间只取篷布校色，局内保留警报。',1176,1040,15,mint,'right')
 await b.save('motion')
}
async function main(){await details();await phones();console.log('proof/ · 4 native boards, day pair and motion details')}
main().catch(e=>{console.error(e);process.exitCode=1})
