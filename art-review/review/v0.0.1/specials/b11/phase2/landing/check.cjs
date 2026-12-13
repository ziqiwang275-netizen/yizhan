'use strict'
// Exercise B04's original outcome generator; expose only the stock painter for measurement.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
const {adapt}=require('./bundle.cjs')
const {createCanvas}=require('@napi-rs/canvas')
const art=path.resolve(__dirname,'../../../../../..')
const src=path.join(art,'B04/v0.0.1/source')
const {load,layouts,im}=require(path.join(src,'render.cjs'))
const {label}=require(path.join(art,'B01/v0.0.1/foundation/source/kit.cjs'))
const scene=fs.readFileSync(path.join(src,'scene.js'),'utf8')
const write=(name,bytes)=>fs.writeFileSync(path.join(__dirname,name),bytes)
const approx=(a,b,msg)=>assert(Math.abs(a-b)<.002,msg+' '+a+' vs '+b)
function expose(text){
 const env={SlotFX:globalThis.SlotFX,PackFX:globalThis.PackFX}
 vm.runInNewContext(text.replace('const api={scenes','const api={stock,scenes'),env)
 return env.SortFX
}
async function check(){
 await load()
 const orig=expose(scene),modern=expose(adapt(scene))
 const report={windows:[],samples:0,handoffs:0,checks:0,stars:0,low:0}
 const names=['原落位','接触','压实','回弹','极速','低动效','再放前','再放后']
 const panel=createCanvas(1322,858),p=panel.getContext('2d')
 p.fillStyle='#10362d';p.fillRect(0,0,panel.width,panel.height)
 const txt=(s,x,y,w=18,c='#a6eacd')=>label(p,s,x,y,w,'heading',c,'left')
 txt('普通上架与同列接力',18,27,23,'#fff8e9');txt('B11    /    货架局部    ·    1×',1044,27,17)
 const subtitle=['70 ms','0 ms','70 ms','150 ms','70 ms','70 ms','99 ms','100 ms']
 for(const [i,name] of names.entries()){
  const x=137+i*148
  txt(name,x,68,18,'#fff8e9');txt(subtitle[i],x,90,14)
 }
 for(const [wi,o] of layouts.entries()){
  const {boxW:w,cells}=o.layout,zone=1,slot=cells[zone]
  const [x,y,b,h]=slot[1],bottom=slot[0][1]+slot[0][3],bh=w*.891
  const can=createCanvas(o.W*2,o.H*2),g=can.getContext('2d')
  g.scale(2,2)
  let packages=[],ticks=[],particles=[]
  const draw=g.drawImage
  g.drawImage=function(image,...a){
   if(image===im.pkg1){
    const mat=g.getTransform(),[x,y,w,h]=a
    packages.push({base:mat.f/2+y+h,w,h})
   }
   if(image===im.check_cream)ticks.push(g.getTransform().f/2)
   return draw.call(g,image,...a)
  }
  const ctx=globalThis.PackFX,originalParticle=ctx.particle
  ctx.particle=function(g,kind,...args){particles.push(kind);return originalParticle.call(this,g,kind,...args)}
  const state=(times,fast=false)=>{
   const m=modern.controls(o,'refill');m.counts[zone]=0
   for(const t of times)modern.accept(m,zone,t,modern.resolve(m,zone,fast ? .25 : .61,t))
   return m
  }
  let count=0
  function paint(m,t,low=false,fx=modern){
   packages=[];ticks=[];particles=[]
   g.drawImage(im[o.id],0,0,o.W,o.H)
   const before=JSON.stringify(m)
   const n=fx.stock(g,im,m,t,low,zone)
   assert.equal(n,particles.length);assert.equal(JSON.stringify(m),before)
   assert.equal(packages.length,m.counts[zone]);assert(ticks.length<=1)
   for(const [i,v] of packages.entries()){
    approx(v.base,slot[i][1]+slot[i][3],'base')
    assert(v.w<=w*1.081&&v.h<=bh*1.041&&v.h>=bh*.899)
    if(low){approx(v.w,w,'low width');approx(v.h,bh,'low height')}
   }
   if(low){assert.equal(n,0);report.low++}
   count++;report.samples++;report.checks+=ticks.length;report.stars+=particles.filter(p=>p==='star').length
   return {packages,ticks,n,particles}
  }
  const m=state([0,600]),quick=state([0,600],true),single=state([0]),double=state([0])
  modern.accept(double,zone,100,modern.resolve(double,zone,.25,100))
  const top=104+wi*186
  txt(o.id.replace('x',' × '),13,top+78,17)
  txt('西区',13,top+104,14)
  function proof(i,m,t,low=false,fx=modern){
   paint(m,t,low,fx)
   const sx=Math.floor(x-4),sy=Math.floor(y-4),sw=Math.ceil(x+b+4)-sx,sh=Math.ceil(bottom+5)-sy
   p.drawImage(can,sx*2,sy*2,sw*2,sh*2,132+i*148+(148-sw)/2,top+(182-sh)/2,sw,sh)
  }
  proof(0,m,670,false,orig);proof(1,m,600);proof(2,m,670);proof(3,m,750)
  proof(4,quick,670);proof(5,quick,670,true);proof(6,single,99);proof(7,double,100)
  for(const age of [0,1,32,69,70,71,100,129,149,150,151,159,160,161,213,279,280,285,300,419,420,421,610]){
   const current=paint(quick,600+age)
   assert.deepEqual(current.particles,age<160?['arc','star']:[])
   assert.equal(current.ticks.length,Number(age<420))
   assert.equal(paint(m,600+age).n,0)
   assert.equal(paint(quick,600+age,true).ticks.length,Number(age<420))
  }
  const pressure=paint(m,670).packages,rebound=paint(m,750).packages
  approx(pressure[1].h,.9*bh,'press');approx(pressure[1].w,1.08*w,'press')
  approx(pressure[0].h,.97*bh,'lower');approx(rebound[1].h,1.04*bh,'rebound')
  for(const v of paint(m,880).packages){approx(v.h,bh,'rest');approx(v.w,w,'rest')}
  let jump=0,oldJump=0
  for(const gap of [0,10,32,70,100,149,150,220,280]){
   const earlier=paint(single,gap).packages[0]
   const continuation=paint(state([0,gap]),gap)
   const previous=paint(state([0,gap]),gap,false,orig)
   jump=Math.max(jump,Math.abs(earlier.h-continuation.packages[0].h))
   oldJump=Math.max(oldJump,Math.abs(earlier.h-previous.packages[0].h))
   assert.equal(continuation.ticks.length,1)
   assert(continuation.ticks[0]<y+h)
  }
  approx(jump,0,'handoff');assert(oldJump>4)
  const after=state([0,100,155],true)
  assert.equal(after.counts[1],0)
  assert.equal(paint(after,155).ticks.length,0)
  const hovered=state([0,100],true);hovered.drag={target:zone}
  assert.equal(paint(hovered,160).ticks.length,0)
  const refused=state([0,100],true);refused.events.push({t:120,zone,from:{},kind:'wrong'})
  assert.equal(paint(refused,155).ticks.length,0)
  const refill=state([0,100,155,181])
  assert.equal(paint(refill,181).ticks.length,1)
  approx(packages[0].h,bh,'after dispatch')
  ctx.particle=originalParticle
  report.windows.push({id:o.id,count,oldMaxJumpPx:+oldJump.toFixed(4),newMaxJumpPx:+jump.toFixed(4)})
  report.handoffs+=9
 }
 write('contact.png',panel.toBuffer('image/png'))
 write('checks.json',JSON.stringify(report,null,2)+'\n')
 console.log(report)
}
check().catch(e=>{console.error(e);process.exitCode=1})
