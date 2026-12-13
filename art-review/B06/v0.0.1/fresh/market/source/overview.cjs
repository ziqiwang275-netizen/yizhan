'use strict'
const {c,image,items,signs,png}=require('./base.cjs')
const r=require('./render.cjs'),sign=require('./sign.js')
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
 flat(g,0,0,w,102,'#123c35')
 text(g,name,32,51,35,white,'left')
 text(g,end,w-32,52,20,'#c5ecdb','right','normal')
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
 const props=await Promise.all(['posy','cooler','rider'].map(k=>image('signs/png/'+k+'.png')))
 const {im,layouts,frame}=r
 png('proofs/overview',canvas(1240,1510,g=>{
  const W=1240
  flat(g,0,0,W,1510,'#123c35')
  text(g,'驿站不慌    /    B06b',41,40,21,'#acdcca','left')
  text(g,'同城鲜活',39,100,53,white,'left')
  text(g,'六类挂牌与二十四件商品',310,105,26,'#dff6e7','left','normal')
  props.forEach((a,k)=>center(g,a,835+k*143,77,127))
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
  text(g,'柜头看类别，包裹看单品',38,1474,21,'#d3f6e8','left')
  text(g,'第 41–60 关    /    手机美术校样    v0.0.1',W-38,1474,19,'#acdcca','right','normal')
 }))
 png('proofs/stages',canvas(1180,842,g=>{
  const W=1180
  flat(g,0,0,W,842,'#123c35')
  mast(g,W,'同城鲜活   /   三种分拣场景','360 × 640   ·   原大 1×   ·   拿取前')
  for(const [i,id]of ['single','lower','twin'].entries()){
   const o=layouts[id][0],x=25+i*385
   g.drawImage(frame(o,id,860,false,1,undefined,{interactive:true}).c,x,102)
   text(g,['第 42 关    单带五列 · 龙虾','第 51 关    双带五列 · 果汁','第 56 关    双带六列 · 便当'][i],x+180,790,22,white)
  }
 }))
 for(const alert of [false,true]){
  png('proofs/'+(alert?'pressure':'monochrome'),canvas(1640,1094,g=>{
   flat(g,0,0,1640,1094,'#123c35')
   mast(g,1640,'同城鲜活    /    第 56 关    ·    '+(alert?'临界警报':'灰阶原大'),(alert?'剩余 9 秒    /    溢出 2 格':'对照两种花形与两种月牙轮廓')+'    /    1×')
   let x=20
   for(const o of layouts.twin){
    const sample=alert?{...o,hud:{...o.hud,overflow:2,seconds:9.8,clockAge:122,warningAge:200}}:o
    const a=frame(sample,'twin',800).c
    text(g,o.W+' × '+o.H,x+o.W*.5,119,19,white)
    g.drawImage(a,x,142)
    if(!alert)gray(g,x,142,o.W,o.H)
    x+=o.W+20
   }
  }))
 }
 const min=layouts.twin[0]
 png('proofs/gray',canvas(1216,916,g=>{
  const W=1216
  flat(g,0,0,W,916,'#123c35')
  mast(g,W,'同城鲜活   /   最小尺寸试读','第 56 关     ·     360 × 640     ·     1×')
  const snap=frame(min,'twin',860).c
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
    text(g,String(i+1).padStart(2,'0'),x+j*47+17,y+82,12,mint,'center','normal')
   }
  }
  text(g,'复看花盘与卷瓣、牛角包与饺子、带柄杯与无柄盏。号码对应 ITEM 编号。',28,859,19,'#dcf2e3','left','normal')
  text(g,'B06b   /   v0.0.1',W-28,859,18,'#acdcca','right')
 }))
}
run().catch(e=>{console.error(e);process.exitCode=1})
