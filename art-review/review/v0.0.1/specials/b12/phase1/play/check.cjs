'use strict'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {label}=require('../../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const {scripts,adapt}=require('./bundle.cjs')
const {data,code,local,layouts}=require('../../../b11/phase2/build.cjs')
const next={},base={}
vm.runInNewContext(code,base)
vm.runInNewContext([...scripts,adapt(code)].join('\n'),next)
const save=(f,bytes)=>fs.writeFileSync(path.join(__dirname,f),bytes)
const load=url=>loadImage(url.startsWith('data:')?url:local(url))
const report={periodMs:10800,sampleMs:3600,maskHz:60,windows:[]}

function checkWindow(o){
 const {W,s,hud,inset,wx,dy}=o
 const sill=hud.y-20*s
 const leafBounds=[W,hud.y,-1,-1]
 const center=next.B12Transom.pose(o,3600)
 assert(Math.abs(center.y-(inset+sill)/2)<.001)
 let previous=null
 const c=createCanvas(W,hud.y+8),g=c.getContext('2d')
 const bounds=[W,hud.y,-1,-1]
 let frames=0,visible=0,maxArea=0,leafPixels=0
 for(let frame=0;frame<648;frame++){
  const ms=frame*1000/60
  const pose=next.B12Transom.pose(o,ms)
  if(pose.leaf&&previous?.leaf){
   assert(Math.hypot(pose.x-previous.x,pose.y-previous.y)<2*s,'Discontinuity in flight')
  }
  previous=pose
  g.clearRect(0,0,c.width,c.height)
  next.B12Transom.draw(g,o,{ms,amount:1});frames++
  const rgba=c.data()
  let n=0
  for(let j=3;j<rgba.length;j+=4){
   if(!rgba[j])continue
   const i=j>>2,x=i%W,y=(i/W)|0
   // Keep the actual wood strokes, outer sill and future top controls clear.
   assert(y>=Math.floor(7*s)&&y<Math.ceil(hud.y-20*s))
   assert(x>=Math.floor(12*s)&&x<Math.ceil(.61*W))
   assert(x<.315*W-1||x>.315*W+7*s)
   assert(x<Math.min(wx[0],dy[0]),'Unexpected pixel near a host control')
   if(ms===3600&&x>.315*W){
    // Include the stem and antialiasing, not just opaque pixels of the blade.
    assert(x>.35*W&&y>=inset&&y+1<=sill,'Open leaf outside the visible pane')
    leafBounds[0]=Math.min(x,leafBounds[0]);leafBounds[1]=Math.min(y,leafBounds[1])
    leafBounds[2]=Math.max(x,leafBounds[2]);leafBounds[3]=Math.max(y,leafBounds[3])
    if(rgba[j]>=128)leafPixels++
   }
   bounds[0]=Math.min(x,bounds[0]);bounds[1]=Math.min(y,bounds[1])
   bounds[2]=Math.max(x,bounds[2]);bounds[3]=Math.max(y,bounds[3]);n++
  }
  if(n)visible++
  maxArea=Math.max(maxArea,n)
 }
 assert(visible>0&&visible<frames*.5)
 assert(leafPixels>=75,'Expected a broad blade at the peak of the updraft')
 return {id:o.id,frames,visible,maxArea,bounds,inset,sill,leafBounds,leafPixels}
}

function sheetCanvas(){
 const c=createCanvas(1184,1210),g=c.getContext('2d')
 g.fillStyle='#12352e';g.fillRect(0,0,c.width,c.height)
 const text=(msg,x,y,size,tone='#fcf3d4')=>label(g,msg,x,y,size,'heading',tone,'left')
 text('社区驿站   /   局内气窗',26,34,28)
 text('同一时刻 · 3.60 s        按手机逻辑尺寸的 2 倍显示',540,34,20,'#b4d9ca')
 text('静景',26,85,21)
 text('叶片经过第二格气窗',604,85,21)
 let y=106
 function draw(o,still,live,render){
  const h=o.hud.y
  text(o.W+' × '+o.H,24,y+12,17,'#98cfb5')
  y+=30
  for(const [x,img] of [[24,still],[604,live]]){
   const w=Math.round(o.W*1.28)
   g.drawImage(img,0,0,w,h*2,x,y,w,h*2)
  }
  y+=h*2+17
  if(o.W!==390)return
  const key=[ [2670,70,'叶缘探入'],[3120,70,'转出窗棂'],[3450,100,'风托住叶面'],[4030,131,'落至窗沿'] ]
  for(const [i,[ms,left,caption]] of key.entries()){
   const {img}=render(ms)
   g.drawImage(img,left*2,0,270,182,24+i*289,976,270,182)
   text((ms/1000).toFixed(2)+' s   '+caption,24+i*289,1181,18)
  }
 }
 return {c,draw}
}

async function main(){
 const sheet=sheetCanvas()
 for(const o of layouts){
  const row=checkWindow(o)
  const scene=await next.B11Sort.open(data.standard,o.id,load)
  const old=base.SortFX,now=next.SortFX
  const draw=(ms,amount=1,t=0,key='idle',low=false,fx=now)=>{
   const m=key==='idle'?next.B11Sort.practice(o,false):next.B11Sort.sample(o,key,t,low)
   if(ms!=null)m.air={ms,amount}
   const img=createCanvas(o.W*2,o.H*2),g=img.getContext('2d')
   g.scale(2,2)
   const stats=fx.render(g,scene.im,m,t,low)
   return {img,bytes:Buffer.from(img.data()),stats:JSON.stringify(stats)}
  }
  const still=draw(3600,0),live=draw(3600,1)
  sheet.draw(o,still.img,live.img,draw)
  assert(still.bytes.equals(draw(null,0,0,'idle',false,old).bytes))
  assert(draw(0).bytes.equals(draw(10800).bytes))
  assert(draw(0).bytes.equals(draw(10799).bytes))
  assert(draw(3600).bytes.equals(draw(14400).bytes))
  assert(!draw(1090).bytes.equals(draw(0).bytes),'Idle blink should follow air.ms')
  assert(draw(1090,1,0,'idle',true).bytes.equals(draw(3600,1,0,'idle',true).bytes))
  const pairs=[['idle',0],['dispatch',890],['dispatch',1500],['many',1140],['retry',766],['cancel',1130]]
  for(const [key,t] of pairs){
   const original=draw(null,0,t,key,false,old),normal=draw(null,0,t,key)
   assert(original.bytes.equals(normal.bytes))
   assert(draw(t,0,t,key).bytes.equals(original.bytes))
   assert(draw(3600,1,t,key,true).bytes.equals(draw(null,0,t,key,true,old).bytes))
   const off=draw(3600,0,t,key),on=draw(3600,1,t,key)
   assert.equal(on.stats,original.stats)
   const hud=o.hud.y*2*o.W*2*4
   assert(on.bytes.subarray(hud).equals(off.bytes.subarray(hud)))
   assert(!on.bytes.equals(off.bytes))
  }
  row.framePairs=pairs
  let changed=0
  for(let i=0;i<live.bytes.length;i+=4)if(live.bytes.readUInt32LE(i)!==still.bytes.readUInt32LE(i))changed++
  assert(changed>200)
  row.changedAt2x=changed
  report.windows.push(row)
  console.log(o.id,row.visible+'/'+row.frames,'bounds',row.bounds,'changed',changed)
 }
 save('transom.png',sheet.c.toBuffer('image/png'))
 save('checks.json',JSON.stringify(report,null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})
