'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const basic=require('../../../B04/v0.0.1/source/render.cjs')
const busy=require('../../../B04/v0.0.1/pressure/source/render.cjs')
const {draw}=require('../../../B04/v0.0.1/reward/ticket.js')
const log={screens:[],protectedHud:0,names:0,correctiveLabels:0,deadlines:0,merged:0}
function capture(c){
 const g=c.getContext('2d')
 const labels=[]
 const ctx=new Proxy(g,{get(raw,k){
  if(k==='fillText')return (s,...args)=>{labels.push(s);raw.fillText(s,...args)}
  return typeof raw[k]==='function'?raw[k].bind(raw):raw[k]
 },set(raw,k,v){raw[k]=v;return true}})
 const pixels=([x,y,w,h])=>Buffer.from(g.getImageData(Math.ceil(x),Math.ceil(y),Math.floor(w),Math.floor(h)).data)
 return {g:ctx,labels,pixels}
}
async function main(){
 await basic.load();await busy.load()
 const fx=basic.fx
 for(const [index,o] of basic.layouts.entries()){
  log.screens.push(o.id)
  const {g,labels,pixels}=capture(createCanvas(o.W,o.H))
  const top=[0,o.hud.y,o.W,o.hud.h]
  for(const low of [false,true]){
   const m=fx.controls(o,'manual')
   const paint=(t=500)=>{labels.length=0;return fx.render(g,basic.im,m,t,low)}
   paint()
   const hud=pixels(top)
   const title=([l,y,w,h])=>[l+10,y+5,w-20,h-10]
   const names=o.layout.heads.map(h=>pixels(title(h)))
   fx.grab(m,2,0)
   for(const x of [4,o.W-36,o.W*.5]){
    fx.move(m,300,x,o.hud.y+42);paint()
    assert(pixels(top).equals(hud),'obscured HUD '+o.id)
    assert.equal(m.drag.target,-1);log.protectedHud++
   }
   for(const [j,[x,y,w,h]]of o.layout.heads.entries()){
    for(const py of [y+h*.5,y+h+17,y+h+28]){
     fx.move(m,340,x+w*.5,py);paint()
     assert.equal(m.drag.target,j)
     assert(names[j].equals(pixels(title(o.layout.heads[j]))),'missing name '+j)
     assert(!labels.some(s=>s.includes('请放')))
     log.names++
    }
   }
   fx.move(m,550,o.W*.5,o.layout.heads[1][1]+20)
   assert.equal(fx.release(m,630,false,low).kind,'wrong')
   paint(908);assert(labels.includes('请放东区'))
   fx.grab(m,2,1000);paint(1001)
   assert(!labels.includes('请放东区'),'old rejection over retry')
   log.correctiveLabels++
   const six=busy.layouts.six[index],q=busy.tracks.rush
   labels.length=0
   const {stats}=busy.fx.render(g,busy.im,six,q,1560,low)
   assert.equal(stats.ticketSum,8160)
   assert(labels.includes('+8160')&&labels.includes('危急×2'))
   assert(!labels.includes('×2')&&!labels.includes('打包 ×2'))
   log.merged++
   // Revise one recorded result solely to exercise the mixed-bonus renderer.
   const mixed={...q,events:q.events.map(e=>e.pack?.chain===1?{...e,pack:{...e.pack,multipliers:{...e.pack.multipliers,alert:1}}}:e)}
   labels.length=0;busy.fx.render(g,busy.im,six,mixed,1560,low)
   assert(!labels.includes('危急×2')&&labels.includes('+8160'))
   log.merged++
   labels.length=0
   draw(g,basic.im,{x:25,y:40,w:114,h:78,packed:true,points:320,chain:2,multiplier:1.5,ms:320,reduced:low})
   assert(labels.includes('×1.5')&&labels.includes('2 连包'))
   const state=busy.fx.read(q,0)
   const b=state.boxes.find(b=>b.urgent!=null)
   assert(b)
   const p=busy.fx.px(six,b.p)
   assert.equal(busy.fx.pick(six,state,p,six.lanes[b.l].cy).id,b.id)
   busy.fx.render(g,busy.im,six,q,0,low)
   const clean=pixels(top)
   const near=busy.fx.render(g,busy.im,six,q,0,low,{id:b.id,x:six.W-10,y:0})
   assert.equal(near.stats.held.z,-1)
   assert(pixels(top).equals(clean),'timer outside work area')
   log.protectedHud++
   for(const t of [1440,1441,1560]){
    const u=busy.fx.read(q,t).boxes.find(o=>o.id===b.id)
    assert.equal(busy.fx.deadline(u).late,t>1440)
    log.deadlines++
   }
  }
 }
 for(const [urgent,total,late] of [[1.4,4,false],[1.399,4,true],[1.25,5,true],[.92,2,false]]){
  assert.equal(busy.fx.deadline({urgent,urgentTotal:total}).late,late);log.deadlines++
 }
 console.log(log)
 fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(log,null,2)+'\n')
}
main().catch(e=>{console.error(e);process.exitCode=1})

