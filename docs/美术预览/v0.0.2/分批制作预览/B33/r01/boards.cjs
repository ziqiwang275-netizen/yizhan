'use strict'
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path')
require('./data.js');require('./motion.js');require('./paint.js')
GlobalFonts.registerFromPath(path.resolve(__dirname,'../../B27/r01/yizhan-round-b27.ttf'),'Round')
const palettes={},green='#145943',red='#93422b',ink='#38271e',muted='#765b49'
async function load(id){
 const images={}
 const files=Object.keys(B33.kinds).map(k=>[k,k+'.png'])
 for(const k of ['board','lesson','busy','lock','home','mid','down','reduced'])files.push([k,id+'-'+k+(['mid','down','reduced'].includes(k)?'.png':'.webp')])
 for(const [k,file] of files)images[k]=await loadImage(path.join(__dirname,'art',file))
 palettes[id]=images
}
function render(key,t,mode='A',id='360x640',low=false){
 const s=Motion.replay(id,key,t,low),c=createCanvas(s.g.w*2,s.g.h*2)
 paint33(c.getContext('2d'),s,palettes[id],mode)
 return c
}
let ctx,c
function note(t,x,y,n=16,col=ink,align='left'){
 ctx.fillStyle=col;ctx.font='bold '+n+'px "Heiti TC","Microsoft YaHei"';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y)
}
function board(title,tag,w,h,scale=1.5){
 c=createCanvas(Math.round(w*scale),Math.round(h*scale));ctx=c.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#f7f1e5';ctx.fillRect(0,0,w,h)
 note(title,21,31,24);note('B33   /   R01     '+tag,w-21,31,16,green,'right')
 ctx.fillStyle='#deceb5';ctx.fillRect(21,57,w-42,1.4)
}
function shot(image,x,y,sy=0,h=640,w=360){
 ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,10);ctx.clip();ctx.drawImage(image,0,sy*2,w*2,h*2,x,y,w,h);ctx.restore()
}
function write(k){fs.writeFileSync(path.join(__dirname,k+'.png'),c.toBuffer('image/png'))}
function pairs(){
 board('普通拖动 · 悬停提示','相同触点   /   360 × 640',786,1118)
 for(const [i,mode] of ['A','B'].entries()){
  const x=24+i*378
  note(i?'B   只标落点，松手后判定':'A   保留正误预告',x,89,19,i?muted:green)
  shot(render('wrong',550,mode),x,119)
  note('同一件草莓移到正确的生鲜列',x,793,16,muted)
  shot(render('left',550,mode),x,815,223,263)
 }
 note('上图悬停在饮品列。两案松手均判错，只有提前显示的信息不同。',24,1098,15,green)
 write('hover')
 board('拿起包裹 · 面单露出','双带跨列',1550,797,1)
 for(let [i,k] of ['left','right'].entries())for(let [j,mode] of ['old','A'].entries()){
  const x=22+i*766+j*374
  note((i?'上带 → 热食':'下带 → 生鲜')+(j?'    /    B33':'    /    改前复排'),x,88,18,j?green:muted)
  shot(render(k,465,mode),x,114)
 }
 note('白圈是指尖。短屏原偏移约 22 px，精修后以面单中心离开指尖约 42 px 为目标。',22,775,16,green)
 write('overview')
}
function series(file,title,keys,ys,ht,footer){
 board(title,'360 × 640   /   逐帧',1158,135+Math.ceil(keys.length/3)*(ht+54),1.25)
 keys.forEach(([k,t,label,mode='A',low=false],i)=>{
  const x=21+i%3*378,y=90+Math.floor(i/3)*(ht+54)
  note(label,x,y,17,i%3===2?green:ink)
  shot(render(k,t,mode,undefined,low),x,y+22,ys,ht)
 })
 note(footer,21,107+Math.ceil(keys.length/3)*(ht+54),15,muted)
 write(file)
}
;(async()=>{
 await load('360x640');pairs()
 board('跨双带 · 左右手轨迹','第 56 关    /    360 × 640',786,835)
 for(const [i,k] of ['right','left'].entries()){
  const x=24+i*378,top=119
  note(i?'右手   /   下带草莓往左':'左手   /   上带拉面往右',x,88,18,green)
  shot(render(k,555),x,top)
  ctx.save();ctx.translate(x,top)
  for(const [j,col] of ['#713914','#fff5b5'].entries()){
   ctx.beginPath()
   for(let t=170;t<=535;t+=5){
    const a=Motion.replay('360x640',k,t).active
    ctx.lineTo(a.at.x,a.at.y)
   }
   ctx.strokeStyle=col;ctx.lineWidth=j?2:4;ctx.lineCap='round';ctx.setLineDash([4,7]);ctx.stroke()
  }
  for(const t of [170,345,535]){
   const {at}=Motion.replay('360x640',k,t).active
   ctx.fillStyle=green;ctx.strokeStyle='white';ctx.lineWidth=2;ctx.beginPath();ctx.arc(at.x,at.y,6,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
  ctx.restore()
 }
 note('虚线为模拟指尖轨迹，圆点表示起点、中途与松手前位置。',24,796,16,muted)
 write('paths')
 series('return','错列后，从可见位置重抓',[
 ['again',590,'01   悬停 · 草莓放到鲜花列'],['again',620,'02   松手 · 错列断连'],['again',690,'03   回程 70 ms'],
 ['again',705,'04   回程 85 ms · 原位抓起'],['again',995,'05   移向生鲜列'],['again',1430,'06   重新上架 · 新连击 1']
 ],75,415,'错列回程原速 190 ms。重抓即撤掉旧提示，已结算的错放结果保留。')
 series('press','固定按钮 · 接触与五态',[
 ['press',0,'待按'],['press',131,'改前复排 · 整体缩放','old'],['press',144,'快速松手 · 键帽压低'],
 ['selected',0,'已选中 · 闯关挑战'],['disabled',0,'禁用 · 不可提交'],['pending',0,'处理中 · 拦截重复输入'],
 ['press',130,'低动效 · 加深内框','A',true],['slide',293,'滑出再移入 · 不执行'],['press',300,'回位 · 只执行一次']
 ],327,205,'沿用 B31 R02 主键和选中勾。首触 100 ms，短按 43 ms，松手后 110 ms 回位。禁用和处理中为样本。')
 series('landing','跨带与同列补件',[
 ['repeat',355,'01   下带草莓 · 跨列'],['repeat',640,'02   草莓飞入第一格'],['repeat',690,'03   已可拿起上带鲜鱼'],
 ['repeat',1020,'04   同列第二格预告'],['repeat',1280,'05   接触 · 箱底轻压'],['repeat',1430,'06   两件落稳']
 ],76,412,'逻辑落位立即生效。第一件仍在运动时，第二件可以拿取。')
 series('reject','拒收、重试与取消',[
 ['gap',665,'列缝松手 · 保留连击'],['lock',665,'目标锁列 · 提示加固'],['lesson',665,'教学放偏 · 保持时停'],
 ['device',668,'普通件投磅秤 · 保留连击'],['busy',668,'磅秤忙 · 保留连击'],['bin',668,'普通件投异常箱 · 断连']
 ],76,473,'固定 120 分、3 连击起步。教学样本为第 14 关显形后，其余取第 56 关。')
})().catch(e=>{console.error(e);process.exitCode=1})
