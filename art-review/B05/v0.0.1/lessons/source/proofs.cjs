'use strict'
// Art plates, cropped detail and synchronized motion from the same local renderer.
const assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {load,frame,layouts,fx,src,out,png}=require('./render.cjs')
const {label,rect}=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const paper='#14312c',ink='#fafffc',mint='#93eccb',muted='#b5d4c8',gold='#ffe399',edge='#41675c'
const write=(g,text,x,y,size,col=ink,side='left',max=Infinity)=>
  label(g,text,x,y,size,size>17?'heading':'body',col,side,max)
const pick=(id,i=1)=>layouts[fx.family(id)][i]
const detail=[]
function plate(w,h){
  const c=createCanvas(w,h),g=c.getContext('2d')
  g.imageSmoothingQuality='high'
  rect(g,0,0,w,h,0,paper)
  return {c,g}
}
function cut(g,c,x,y,w,h,dx,dy,dw,dh){
  assert(x>=0&&y>=0&&x+w<=c.width+.1&&y+h<=c.height+.1)
  assert(dx>=0&&dy>=0&&dx+dw<=g.canvas.width&&dy+dh<=g.canvas.height)
  assert(Math.abs(w/h-dw/dh)<.001,'crop aspect ratio')
  g.drawImage(c,x,y,w,h,dx,dy,dw,dh)
}
function overview(){
  const w=1160,h=982
  const {c,g}=plate(w,h)
  write(g,'驿站不慌    /    跟着面单分拣',20,36,28)
  write(g,'B05    ·    第 1、2、51 关教学',w-20,36,18,muted,'right')
  rect(g,20,65,w-40,1,0,edge)
  const rows=[
   ['first','第 1 关','首件上架','西区未满，先收一件','+13'],
   ['pack','第 2 关','放满打包','东区第三件，合并计分','+113'],
   ['lower','第 51 关','下带优先','下带先放，再试上带','+13']]
  for(const [i,[id,level,title,note,gain]]of rows.entries()){
   const x=20+i*380,o=pick(id,0),ms=190
   write(g,level,x,97,18,gold)
   write(g,title,x+108,97,21)
   const a=frame(o,id,ms,false,2)
   cut(g,a.c,0,0,720,1280,x,122,360,640)
   write(g,note,x,790,18,mint)
   write(g,gain,x+360,790,20,gold,'right')
   const b=frame(o,id,1920,false,2)
   const [cx,cy,cw,ch]=b.cell
   const top=id==='first'?o.shelfEnd-148:id==='pack'?o.sy:o.shelfEnd-148
   cut(g,b.c,0,top*2,720,296,x,814,360,148)
   detail.push({id,ms,score:b.score,packed:b.packed})
  }
  png('overview',c)
  return {width:w,height:h,scenes:detail}
}
function phones(id){
  const [title,sub,t]={
    first:['把西区包裹拖到西区','第 1 关    ·    未满列',190],
    pack:['拖到东区，放满就发货','第 2 关    ·    预置两件',190],
    lower:['把下带奶茶拖到饮品列','第 51 关    ·    双带教学',190]
  }[id]
  const a=layouts[fx.family(id)],m=20
  const w=m+a.reduce((n,o)=>n+o.W+m,0),h=120+Math.max(...a.map(o=>o.H))
  const {c,g}=plate(w,h)
  write(g,'驿站不慌    /    '+title,m,30,23)
  write(g,sub+'    /    '+t+' ms    /    1×',w-m,30,16,muted,'right')
  rect(g,m,55,w-2*m,1,0,edge)
  const screens=[]
  g.imageSmoothingEnabled=false
  let x=m
  for(const [i,o] of a.entries()){
    const {c:screen}=frame(o,id,t)
    assert.deepEqual([screen.width,screen.height],[o.W,o.H])
    const A=write(g,['短屏','基准屏','宽屏','长屏'][i],x,79,18,mint)
    const B=write(g,o.W+' × '+o.H,x+o.W,79,15,muted,'right')
    assert(A+B+15<o.W&&x+o.W<=w-m&&100+o.H<=h-m)
    g.drawImage(screen,x,100)
    const raw=screen.getContext('2d').getImageData(0,0,o.W,o.H).data
    assert.equal(Buffer.compare(Buffer.from(raw),Buffer.from(g.getImageData(x,100,o.W,o.H).data)),0,id+' must stay 1:1')
    screens.push({width:o.W,height:o.H,x,y:100})
    x+=o.W+m
  }
  assert.equal(x,w)
  png(id,c)
  return {width:w,height:h,t,screens}
}
load().then(()=>{
 const report={overview:overview()}
 for(const id of ['first','pack','lower'])report[id]=phones(id)
 out('checks/proofs.json',JSON.stringify(report,null,2)+'\n')
 console.log('lessons: overview + 3 × 4 1:1 screens')
}).catch(e=>{console.error(e);process.exitCode=1})
