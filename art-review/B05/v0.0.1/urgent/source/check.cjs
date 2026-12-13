'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const {load,layouts,im,rush,total,sample}=require('./proof.cjs')
const {root}=require('./build.cjs')
const report={total,threshold:1.5932,deadlinePairs:0,poses:0,expiryFrames:0,windows:[]}
function test(o){
  const {W,H,work,shelfEnd,lanes:[l]}=o,scale=2
  const g=createCanvas(W*scale,H*scale).getContext('2d')
  g.scale(scale,scale)
  const p=sample(o),head=o.layout.heads[0]
  const paint=opts=>{
    g.clearRect(0,0,W,H)
    return rush.draw(g,im,{...p,...opts})
  }
  const region=(x,y,w,h)=>g.getImageData(Math.ceil(x*scale),Math.ceil(y*scale),
    Math.floor((x+w)*scale)-Math.ceil(x*scale),Math.floor((y+h)*scale)-Math.ceil(y*scale)).data
  function clear(x,y,w,h){
    const data=region(x,y,w,h)
    assert(!data.some((v,i)=>i%4===3&&v),o.id+' overlap '+[x,y,w,h])
  }
  const badgeCheck=([x,y,w,h])=>{
    assert(y>=work&&x>=1&&x+w<=W-1&&y+h<=shelfEnd)
    assert(y+h<=head[1]||y>=head[1]+head[3])
  }
  const local=()=>Buffer.from(region(p.x-p.w/2,work,p.w,l.foot-work+1))
  const expected=paint({})
  badgeCheck(expected.badge)
  assert(expected.badge[1]+expected.badge[3]<=p.y-p.h/2)
  clear(0,0,W,work)
  for(const i of [0,2])clear(W*l.positions[i]-p.w/2,p.y-p.h/2,p.w,p.h)
  const face=()=>region(p.x-p.w*.366,p.y-p.h*.5+p.h*90/321,p.w*.732,p.h*211/321)
  const a=Buffer.from(face())
  g.clearRect(0,0,W,H)
  g.drawImage(p.pic,p.x-p.w/2,p.y-p.h/2,p.w,p.h)
  assert.equal(Buffer.compare(a,Buffer.from(face())),0,o.id+' hidden label')
  for(const seconds of [total,4,2.5,10]){
    for(const left of [seconds,seconds*.35+.0001,seconds*.35,seconds*.35-.0001,.0001]){
      const r=paint({left,total:seconds})
      assert.equal(r.critical,left<seconds*.35)
      assert.equal(r.seconds,Math.ceil(left))
      const clock=local()
      paint({left,total:seconds,stopped:true,reduced:true})
      assert.equal(Buffer.compare(clock,local()),0)
      report.deadlinePairs++
    }
  }
  const exact=paint({left:1.5932})
  assert(!exact.critical&&exact.seconds===2)
  const before=local()
  const low=paint({left:1.5931})
  assert(low.critical&&low.seconds===2)
  assert.notEqual(Buffer.compare(before,local()),0)
  for(const reduced of [true,false])for(const frac of [.08,.38,.795,.925]){
    for(let y=work+p.w*.55;y<shelfEnd-p.w*.54;y+=4){
      const r=paint({x:W*frac,y,dragging:true,angle:Math.PI/45,reduced})
      badgeCheck(r.badge)
      report.poses++
    }
  }
  for(const reduced of [false,true])for(const age of [0,60,120,130,160,180,240]){
    const status=paint({expired:age,left:0,reduced,dragging:true})
    assert.deepEqual(status,{badge:null,critical:false,seconds:0})
    clear(...expected.badge)
    if(age>=(reduced?130:180))clear(0,0,W,H)
    else assert(local().some(v=>v))
    report.expiryFrames++
  }
  report.windows.push({screen:o.id,boxWidth:+p.w.toFixed(2),centerSpacing:+((l.positions[1]-l.positions[0])*W).toFixed(2),
    badge:expected.badge.map(n=>+n.toFixed(2)),hudClearance:+(expected.badge[1]-o.work).toFixed(2)})
}
async function main(){
  await load()
  assert.equal(rush,globalThis.UrgentFX)
  for(const k of Object.keys(rush.files))assert(k.startsWith('rush'))
  for(const o of layouts)test(o)
  fs.writeFileSync(path.join(root,'checks.json'),JSON.stringify(report,null,2)+'\n')
  console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
