'use strict'
const {c,image,items,signs,png}=require('./base.cjs')
const r=require('./render.cjs'),sign=require('../../fresh/market/source/sign.js')
const {center,canvas,rect,fade}=c
const ink='#36271f',mint='#164c41',white='#f3fcf5'
function text(g,s,x,y,size,color=ink,align='center',weight='bold'){
 g.save();g.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
 g.fillStyle=color;g.textAlign=align;g.textBaseline='alphabetic'
 const m=g.measureText(s)
 g.fillText(s,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);g.restore()
}
const flat=(g,x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
function mast(g,w,name,end){
 flat(g,0,0,w,102,'#192039')
 text(g,name,32,51,35,white,'left')
 text(g,end,w-32,52,20,'#ffdc99','right','normal')
}
function gray(g,x,y,w,h){
 const p=g.getImageData(x,y,w,h)
 for(let k=0;k<p.data.length;k+=4){
  const l=p.data[k]*.2126+p.data[k+1]*.7152+p.data[k+2]*.0722
  p.data[k]=p.data[k+1]=p.data[k+2]=l
 }
 g.putImageData(p,x,y)
}
async function run(){
 await r.load()
 const icons=await Promise.all(items.map(i=>image(i.dir+'/png/'+i.key+'.png')))
 const tags=await Promise.all(signs.map(k=>image('tags/'+k+'.png')))
 const window=require('./window.cjs')
 await window.load()
 const {im,layouts,frame}=r
 png('proofs/overview',canvas(1240,1510,g=>{
  const W=1240
  flat(g,0,0,W,1510,'#192039')
  text(g,'驿站不慌    /    B06c',41,40,21,'#ffdc99','left')
  text(g,'夜市潮玩',39,100,53,white,'left')
  text(g,'六类挂牌与二十四件商品',310,105,26,'#d2dbf7','left','normal')
  const sky=canvas(1080,210,p=>{
   p.scale(3,3)
   const o=layouts.open[0]
   for(const k of ['靛蓝城市','摩天轮','近景摊篷','暖灯串'])window.layers[k](p,o)
  })
  g.save();g.beginPath();g.roundRect(718,25,498,99,14);g.clip()
  g.drawImage(sky,718,25,498,99);g.restore()
  g.save();g.beginPath();g.roundRect(24,155,W-48,1284,22);g.clip()
  flat(g,24,155,W-48,1284,'#fffdf7')
  for(let z=0;z<6;z++){
   const top=155+214*z,cy=top+107
   if(z)flat(g,255,top,W-320,1,'#e2ded4')
   flat(g,24,top,201,214,c.k.palette.columns[z])
   center(g,tags[z],124,cy-44,161)
   center(g,im['parcel'+[0,6,10,12,17,23][z]],124,cy+48,91)
   for(let j=0;j<4;j++){
    const i=z*4+j,x=348+243*j
    g.save();g.shadowColor='#74412323';g.shadowBlur=8;g.shadowOffsetY=6
    center(g,icons[i],x,cy-19,155);g.restore()
    text(g,items[i].name,x,cy+76,24,ink)
   }
  }
  g.restore()
  text(g,'盲盒看熊形剪影，问号贴先扫码',38,1474,21,'#ebeeff','left')
  text(g,'第 61–80 关    /    手机美术校样    v0.0.1',W-38,1474,19,'#ffdc99','right','normal')
 }))
 png('proofs/stages',canvas(1180,842,g=>{
  const W=1180
  flat(g,0,0,W,842,'#192039')
  mast(g,W,'夜市潮玩   /   三种分拣场景','360 × 640   ·   原大 1×   ·   拿取前')
  for(const [i,id]of ['open','scan','rush'].entries()){
   const o=layouts[id][0],x=25+i*385
   g.drawImage(frame(o,id,id==='scan'?320:1260,false,1,undefined,{interactive:true}).c,x,102)
   text(g,['第 61 关    直接拖动盲盒','第 70 关    轻点问号扫码','第 80 关    临界警报下的影碟'][i],x+180,790,22,white)
  }
 }))
 for(const motion of [false,true]){
  png('proofs/'+(motion?'reduced':'monochrome'),canvas(1640,1094,g=>{
   flat(g,0,0,1640,1094,'#192039')
   mast(g,1640,'夜市潮玩    /    '+(motion?'第 70 关    ·    低动效':'第 80 关    ·    灰阶原大'),(motion?'显形后首帧    ·    600 ms':'临界警报与灯串对照')+'    /    1×')
   let x=20
   for(const o of (motion?layouts.scan:layouts.rush)){
    const a=motion?frame(o,'scan',920,true).c:frame(o,'rush',800).c
    text(g,o.W+' × '+o.H,x+o.W*.5,119,19,white)
    g.drawImage(a,x,142)
    if(!motion)gray(g,x,142,o.W,o.H)
    x+=o.W+20
   }
  }))
 }
 png('proofs/reveal',canvas(1240,830,g=>{
  const W=1240
  flat(g,0,0,W,830,'#192039')
  mast(g,W,'夜市潮玩   /   盲盒与扫码贴','第 61、70 关    ·    商品与状态对照')
  const put=(x,y,w,ms,reduced=false)=>{
   if(ms===null)center(g,im.parcel10,x,y,w,w*.891)
   else globalThis.ScanFX.draw(g,im,{x,y,w,h:w*.891,zone:10,ms,reduced})
  }
  rect(g,25,105,1190,268,18,'#2e3856')
  const shots=[null,-1,350,599,600]
  for(const [i,ms]of shots.entries()){
   const x=157+i*231
   put(x,228,192,ms)
   text(g,['普通盲盒','待扫码','扫描中  350 ms','揭开前  599 ms','显形  600 ms'][i],x,333,21,white)
  }
  text(g,'手机原大',40,414,23,'#ffdc99','left')
  text(g,'双带包裹宽 40    /    柜格宽 35.67    /    360 × 640',1202,414,18,white,'right','normal')
  for(const [j,mode]of ['常规','低动效','灰阶'].entries()){
   const y=479+72*j
   flat(g,25,y-34,1190,68,j%2?'#283455':'#384769')
   text(g,mode,47,y,18,white,'left')
   for(const [i,ms]of shots.entries()){
    const x=157+i*231
    put(x,y,40,ms,j===1)
    if(j===2)gray(g,x-23,y-22,46,44)
   }
  }
  const pairs=[[10,11],[8,14],[21,23],[17,19]]
  for(const [j,[a,b]]of pairs.entries()){
   const x=165+302*j
   text(g,items[a].name+'    /    '+items[b].name,x,701,20,'#ffdc99')
   for(const [i,n]of [a,b,a,b].entries())putPair(x-89+i*56+(i>1?10:0),757,n,i>1)
  }
  function putPair(x,y,n,mono){
   center(g,im['parcel'+n],x,y,35.67,35.67*.891)
   if(mono)gray(g,x-20,y-20,40,40)
  }
 }))
 const min=layouts.rush[0]
 png('proofs/gray',canvas(1216,916,g=>{
  const W=1216
  flat(g,0,0,W,916,'#192039')
  mast(g,W,'夜市潮玩   /   最小尺寸试读','第 80 关     ·     360 × 640     ·     1×')
  const snap=frame(min,'rush',860).c
  g.drawImage(snap,830,161);gray(g,830,161,360,640)
  text(g,'六列双带 · 灰阶',1010,125,20,white)
  const cols=[['移动  40',176,40],['入柜  35.67',390,min.layout.boxW],['灰阶  35.67',604,min.layout.boxW]]
  for(const [label,x]of cols)text(g,label,x+88,125,19,white)
  for(let z=0;z<6;z++){
   const y=161+z*107.5
   rect(g,26,y,770,102,9,z%2?'#f8ebd3':'#fffaee')
   sign.draw(g,im,[77,y+12,...min.layout.heads[z].slice(2)],z,min.rack.labels[z])
   text(g,items.slice(z*4,z*4+2).map(i=>i.name).join('　'),100,y+58,14,ink)
   text(g,items.slice(z*4+2,z*4+4).map(i=>i.name).join('　'),100,y+80,14,ink)
   for(const [label,x,w]of cols)for(let j=0;j<4;j++){
    const i=z*4+j
    center(g,im['parcel'+i],x+j*47+17,y+46,w,w*.891)
    if(x===604)gray(g,x+j*47-4,Math.floor(y+25),43,44)
    text(g,String(i+25).padStart(2,'0'),x+j*47+17,y+82,12,mint,'center','normal')
   }
  }
  text(g,'复看盲盒与手办、手柄与墨镜、黑胶与影碟。号码对应 ITEM 编号。',28,859,19,'#f4f3ff','left','normal')
  text(g,'B06c   /   v0.0.1',W-28,859,18,'#ffdc99','right')
 }))
}
run().catch(e=>{console.error(e);process.exitCode=1})
