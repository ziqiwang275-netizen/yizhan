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
 flat(g,0,0,w,102,'#162e42')
 text(g,name,32,51,35,white,'left')
 text(g,end,w-32,52,20,'#a5e5e3','right','normal')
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
 const depot=require('./window.cjs'),previous=require('./catalog.cjs')
 await depot.load()
 const {im,layouts,frame}=r
 png('proofs/overview',canvas(1240,1510,g=>{
  const W=1240
  flat(g,0,0,W,1510,'#162e42')
  text(g,'驿站不慌    /    B06d',41,40,21,'#a5e5e3','left')
  text(g,'超级云仓',39,100,53,white,'left')
  text(g,'六类挂牌与二十四件商品',310,105,26,'#d2eafa','left','normal')
  const sky=canvas(1080,210,p=>{
   p.scale(3,3)
   const o=layouts.arrival[0]
   for(const k of ['晴天天窗','拱架与玻璃','周转筐','取货臂'])depot.layers[k](p,o)
  })
  g.save();g.beginPath();g.roundRect(691,24,513,100,16);g.clip()
  g.drawImage(sky,691,24,513,100);g.restore()
  g.save();g.beginPath();g.roundRect(24,155,W-48,1284,22);g.clip()
  flat(g,24,155,W-48,1284,'#fffdf7')
  for(let z=0;z<6;z++){
   const top=155+214*z,cy=top+107
   if(z)flat(g,255,top,W-320,1,'#e2ded4')
   flat(g,24,top,201,214,c.k.palette.columns[z])
   center(g,tags[z],124,cy-44,161)
   center(g,im['parcel'+[1,7,10,12,17,23][z]],124,cy+48,91)
   for(let j=0;j<4;j++){
    const i=z*4+j,x=348+243*j
    g.save();g.shadowColor='#74412323';g.shadowBlur=8;g.shadowOffsetY=6
    center(g,icons[i],x,cy-19,155);g.restore()
    text(g,items[i].name,x,cy+76,24,ink)
   }
  }
  g.restore()
  text(g,'新增 18 件商品，沿用 6 件原稿',38,1474,21,'#ebeeff','left')
  text(g,'第 81–99 关    /    手机美术校样    v0.0.1',W-38,1474,19,'#a5e5e3','right','normal')
 }))
 png('proofs/stages',canvas(1180,842,g=>{
  const W=1180
  flat(g,0,0,W,842,'#162e42')
  mast(g,W,'超级云仓   /   三种分拣场景','360 × 640   ·   原大 1×   ·   拿取前')
  for(const [i,id]of ['arrival','finale','brisk'].entries()){
   const o=layouts[id][0],x=25+i*385
   g.drawImage(frame(o,id,860,false,1,undefined,{interactive:true}).c,x,102)
   text(g,['第 81 关    奶茶归美食','第 99 关    手柄归数码','解压 · 轻快    单带三列'][i],x+180,790,22,white)
  }
 }))
 for(const motion of [false,true]){
  png('proofs/'+(motion?'reduced':'monochrome'),canvas(1640,1094,g=>{
   flat(g,0,0,1640,1094,'#162e42')
   mast(g,1640,'超级云仓    /    第 99 关    ·    '+(motion?'低动效':'灰阶原大'),(motion?'满列发货    ·    落位后 80 ms':'临界警报与柜格对照')+'    /    1×')
   let x=20
   for(const o of layouts.finale){
    const a=motion?frame(o,'finale',1840,true).c:frame(o,'finale',860).c
    text(g,o.W+' × '+o.H,x+o.W*.5,119,19,white)
    g.drawImage(a,x,142)
    if(!motion)gray(g,x,142,o.W,o.H)
    x+=o.W+20
   }
  }))
 }
 png('proofs/reuse',canvas(1152,992,g=>{
  flat(g,0,0,1152,992,'#162e42')
  mast(g,1152,'超级云仓   /   同一商品的归类','6 件原稿复用    ·    3 件改变类别')
  for(const [txt,x]of [['商品',89],['原主题',244],['面单与挂牌',464],['云仓挂牌与面单',844],['主要变化',1045]])
   text(g,txt,x,112,21,'#bce7eb')
  for(const [j,i]of [7,10,5,8,9,0].entries()){
   const a=previous.find(v=>v.i===i),y=193+j*127
   rect(g,26,y-57,1100,116,12,j%2?'#243e51':'#29495e')
   text(g,a.name,89,y-11,26,white)
   text(g,a.id,89,y+21,15,'#c6d8e5','center','normal')
   text(g,a.from,244,y-14,22,white)
   text(g,'第 '+(a.zone+1)+' 列',244,y+18,17,'#c6d8e5')
   center(g,im['earlier'+i],367,y,104)
   center(g,im['heading'+i],516,y,164)
   text(g,'→',637,y,35,'#aae5e4')
   center(g,tags[a.target],758,y,164)
   center(g,im['parcel'+i],923,y,104)
   text(g,a.old!==a.now?'换类别':a.zone!==a.target?'移列':'沿用',1045,y-14,22,a.old!==a.now?'#ffdb8b':'#a5e5e3')
   text(g,'第 '+(a.target+1)+' 列',1045,y+18,17,'#c6d8e5')
  }
  text(g,'按当前货架的类名分拣。商品造型不变，面单边色跟随货架列位。',31,948,21,'#d1e4eb','left','normal')
  text(g,'B06d    /    v0.0.1',1120,948,19,'#a5e5e3','right')
 }))
 const min=layouts.finale[0]
 png('proofs/gray',canvas(1216,916,g=>{
  const W=1216
  flat(g,0,0,W,916,'#162e42')
  mast(g,W,'超级云仓   /   最小尺寸试读','第 99 关     ·     360 × 640     ·     1×')
  const snap=frame(min,'finale',860).c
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
    text(g,items[i].id.slice(-2),x+j*47+17,y+82,12,mint,'center','normal')
   }
  }
  text(g,'复看手表与妆镜、收腰裙与宠衣、白底骨头与拼图。号码对应 ITEM 编号。',28,859,19,'#f4f3ff','left','normal')
  text(g,'B06d   /   v0.0.1',W-28,859,18,'#a5e5e3','right')
 }))
}
run().catch(e=>{console.error(e);process.exitCode=1})
