'use strict'
const {frame,layouts,load,im,png,fx,createCanvas}=require('./render.cjs')
const {rect,label,canvas}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
const mint='#93eccb',fg='#fafffc',muted='#b5d4c8',gold='#ffda86'
const note=(g,s,x,y,z=16,color=fg,align='left')=>label(g,s,x,y,z,z>15?'heading':'body',color,align)
function sheet(title,sub,w,h,paint){
 return canvas(w,h,g=>{
  rect(g,0,0,w,h,0,'#14312c')
  note(g,title,20,30,22)
  note(g,sub,w-20,30,15,muted,'right')
  rect(g,20,55,w-40,1,0,'#42665e')
  paint(g)
 })
}
const shot=(o,id,t,low=false)=>frame(o,id,t,low).c
function strip(name,title,sub,rows){
 const w=20+rows.reduce((s,[c])=>s+c.width+20,0)
 const h=120+Math.max(...rows.map(([p])=>p.height))
 png(name,sheet(title,sub,w,h,g=>{
  let x=20
  for(const [c,step,caption] of rows){
   note(g,step,x,79,17,mint)
   note(g,caption,x+c.width,79,14,muted,'right')
   g.drawImage(c,x,100);x+=c.width+20
  }
 }))
}
async function main(){
 await load()
 const [short,normal]=layouts
 strip('overview','驿站不慌   /   四屏落章','第 2 关    ·    触底后 310 ms    /    1×',
   layouts.map((o,i)=>[shot(o,'dispatch',1510),['短屏','基准屏','宽屏','长屏'][i],o.W+' × '+o.H]))
 strip('story','驿站不慌   /   从上架到发货','B04    ·    连续分拣    /    390 × 845',
  [[1060,'01   东区悬停','面单与落点'],[1510,'02   爪印压实','已抓起下一件'],[2250,'03   西区落位','第 10 连击'],[3830,'04   南区发货','第 2 连包']].map(([t,a,b])=>[shot(normal,'dispatch',t),a,b]))
 const pairs=[
  ['wrong','错区','断连，保留分数'],['lock','锁列','保留连击，说明原因'],
  ['cancel','取消','首次进度回退，保留连击'],['teach','教学放偏','保留引导，等待重试']]
 png('responses',sheet('驿站不慌   /   四种回带反馈','360 × 640    ·    松手后 310 ms',780,846,g=>{
  pairs.forEach(([id,a,b],i)=>{
   const x=20+i%2*380,y=83+Math.floor(i/2)*389
   note(g,a,x,y,17,mint);note(g,b,x+360,y,14,muted,'right')
   g.drawImage(shot(short,id,1440),0,68,360,333,x,y+20,360,333)
  })
 }))
 const variants=[
  ['dispatch',1510,false,'正常发货','主章接触封签'],['dispatch',1260,true,'低动效','直接压印，无飞屑'],
  ['refill',1560,false,'同列再放','原章让位，新件落稳'],['many',1240,false,'三列连发','一张签，一次主重拍']]
 strip('compare','驿站不慌   /   连续操作','短屏原大    ·    360 × 640',
   variants.map(([id,t,r,a,b])=>[shot(short,id,t,r),a,b]))
 // A normal fast placement into a non-full column. Make the release angle and
 // the landing rebound directly inspectable independently of the pack motion.
 const one=fx.controls(normal,'manual')
 one.boxes[2].col=1
 fx.grab(one,2,0)
 const [x,y,b,h]=normal.layout.cells[1][1]
 fx.move(one,170,x+b*.5,y+h*.7)
 fx.release(one,200)
 const times=[0,70,150,280]
 png('landing',sheet('驿站不慌   /   极速上架','底边接触不变    ·    2× 局部',1040,631,g=>{
  for(const [i,t] of times.entries()){
   const c=createCanvas(normal.W*2,normal.H*2),ctx=c.getContext('2d')
   ctx.scale(2,2);fx.render(ctx,im,one,200+t,false)
   const dx=21+254*i
   note(g,['触底','压实','回弹','落稳'][i],dx,79,17,gold)
   note(g,t+' ms',dx+235,79,14,muted,'right')
   g.drawImage(c,272,740,236,500,dx,100,236,500)
  }
 }))
}
main().catch(e=>{console.error(e);process.exitCode=1})
