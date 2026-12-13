'use strict'
const {load,frame,fx,screens,refs,data,im,src,json,assert}=require('./render.cjs')
const {build}=require('./data.cjs')
const {sample}=require('./motion.js')
const matrix=require('../actor/pose.js')
const lin=Array.from({length:256},(_,v)=>v/255<=.04045?v/3294.6:((v/255+.055)/1.055)**2.4)
const lum=(r,g,b)=>lin[r]*.2126+lin[g]*.7152+lin[b]*.0722
const overlap=([x,y,w,h],[a,b,c,d])=>Math.min(x+w,a+c)-Math.max(x,a)>.1&&Math.min(y+h,b+d)-Math.max(y,b)>.1
const gap=([x,y,w,h],[a,b,c,d])=>Math.max(x-a-c,y-b-d,a-x-w,b-y-h)
const audit={screens:[],numberOfLayouts:0,staticComposites:0,labels:0,ratio:99,minFont:100,minFit:1,minWidth:999,minHeight:999,minGap:999,
 worst:[],timings:{open:200,stars:[215,305,395],reward:620,close:180,low:'final pose'},assets:{}}
function trace(o,id,state){
 return (g,{bounds,color,word,size,fit})=>{
  const [x,y,w,h]=bounds.map(Math.round),px=g.getImageData(x,y,w,h).data
  const fg=lum(...color.slice(1).match(/../g).map(v=>parseInt(v,16)))
  let ratio=99
  for(let i=0;i<px.length;i+=4){
   const bg=lum(px[i],px[i+1],px[i+2])
   ratio=Math.min(ratio,(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05))
  }
  audit.ratio=Math.min(ratio,audit.ratio)
  audit.labels++
  audit.minFont=Math.min(size,audit.minFont)
  audit.minFit=Math.min(fit,audit.minFit)
  if(ratio<5.4||fit<.9)audit.worst.push({id,size:o.id,state,word,contrast:+ratio.toFixed(3),fit})
  assert(ratio>=4.5,JSON.stringify({id,state,word,bounds,ratio}))
  assert(size>=12&&fit>.83,JSON.stringify({size,fit,word}))
  assert(x>=0&&x+w<=o.W*2&&y>=o.inset*2&&y+h<=(o.H-o.bottom)*2)
  for(const cap of [o.wx,o.dy])assert(!overlap(bounds,cap.map(v=>v*2)))
 }
}
function geometry(o,id){
 const d=data[id]
 const states=d.offer?['ready','pending','claimed','cancelled','error']:['ready']
 let status
 for(const state of states){
  const props={claim:state,trace:trace(o,id,state)}
  const s=frame(o,id,props,2)
  audit.staticComposites++
  for(const [i,a]of s.texts.entries())for(const b of s.texts.slice(i+1)){
   assert(!overlap(a.bounds,b.bounds),[o.id,id,a.word,b.word,a.bounds,b.bounds].join(' '))
  }
  if(state==='ready')status=s
  assert.equal(s.rows,d.mode==='daily'?8:11)
  assert.equal(s.stars,d.s.stars||0)
  assert(s.targets.every(b=>b.act!=='double'||b.enabled===!['pending','claimed'].includes(state)))
  if(d.offer)assert.equal(s.reward.total,d.total+(state==='claimed'?d.cash:0))
  if(d.mode==='relax')assert(!s.targets.some(b=>b.act==='double'))
 }
 const {targets,rows,l}=status
 for(const [i,b]of targets.entries()){
  const [x,y,w,h]=b.rect
  assert(x>=0&&y>=o.inset+43&&x+w<=o.W&&y+h<=o.H-o.bottom)
  assert(w>=44&&h>=44)
  audit.minWidth=Math.min(w,audit.minWidth);audit.minHeight=Math.min(h,audit.minHeight)
  for(const cap of [o.wx,o.dy])assert(!overlap(b.rect,cap))
  for(const other of targets.slice(i+1)){
   const space=gap(b.rect,other.rect)
   audit.minGap=Math.min(space,audit.minGap)
   assert(space>=7.999)
  }
  if(b.enabled){
   const f=frame(o,id,{press:b.act,push:1,trace:trace(o,id,'press:'+b.act)},2)
   assert.deepEqual(f.targets,targets)
   audit.staticComposites++
  }
 }
 const low=frame(o,id,{t:0,low:true},2),skipped=frame(o,id,{t:6,skip:true},2)
 assert(Buffer.from(low.c.data()).equals(Buffer.from(skipped.c.data())))
 assert(Buffer.from(low.c.data()).equals(Buffer.from(status.c.data())))
 if(d.s.failed||d.s.cleared===false)assert(d.pose==='loss'&&d.s.stars===0)
 if(d.id==='gate')assert(!targets.some(b=>b.act==='next'))
 if(d.id==='finale')assert(targets.some(b=>b.act==='board'))
 if(d.id==='daily')assert(d.newToday&&d.newBest&&d.gap>0)
 if(d.id==='top')assert(d.rank===1&&d.gap===0)
 const stars=d.s.stars||0
 for(const t of [0,79,80,199,200,214,215,304,305,394,395,606,620,880,1450]){
  const beat=sample(d,{t})
  assert.equal(beat.star.filter(Boolean).length,Math.min(stars,Math.max(0,1+Math.floor((t-215)/90))))
  assert.equal(beat.open===1,t>=200)
  assert.equal(sample(d,{t,revisit:true}).reward,0)
  assert.equal(sample(d,{t,low:true}).reward,0)
 }
 audit.numberOfLayouts++
 return {id:o.id,sample:id,rows,targets,header:l.header*o.s,statsLine:l.rowH*o.s,slip:[14*o.s,l.y*o.s,332*o.s,l.h*o.s],wx:o.wx,dy:o.dy}
}
async function main(){
 assert.deepEqual(build(),data)
 await load()
 for(const [k,a]of Object.entries(im))audit.assets[k]={source:require('node:path').relative(src('.'),refs[k]).replaceAll('\\','/'),pixels:[a.width,a.height]}
 for(const kind of ['win','loss','rest']){
  const end=matrix.sample(kind,1500)
  assert.deepEqual(matrix.sample(kind,0,true),end)
  if(kind==='win')assert(end.lift===1)
  if(kind==='loss')assert(end.cap===0&&end.steady===1&&end.reach===0)
  if(kind==='rest')assert(end.stretch===0)
 }
 for(const o of screens)for(const id of Object.keys(data))audit.screens.push(geometry(o,id))
 audit.worst.sort((a,b)=>a.contrast-b.contrast)
 for(const k of ['ratio','minFont','minWidth','minHeight','minGap','minFit'])audit[k]=+audit[k].toFixed(4)
 json('checks/scenes.json',audit)
 const {screens:q,assets,worst,...report}=audit;console.log(report,worst.slice(0,2))
}
main().catch(e=>{console.error(e);process.exitCode=1})
