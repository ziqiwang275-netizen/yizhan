'use strict'
// Check only this transparent overlay. The full tutorial is exercised by B05's viewer.
const {createCanvas}=require('@napi-rs/canvas')
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {load,props,beltBox,cellBox,im,px,layouts,teaching}=require('./proof.cjs')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
function test(o){
  const {W,H,s,layout,tray,shelfEnd,work}=o
  const width=W*px, height=H*px
  const c=createCanvas(width,height),g=c.getContext('2d')
  g.scale(px,px)
  const extract=([x,y,w,h])=>{
    const left=Math.ceil(x*px), top=Math.ceil(y*px)
    const right=Math.floor((x+w)*px), bottom=Math.floor((y+h)*px)
    return g.getImageData(left,top,right-left,bottom-top).data
  }
  const clear=(r,id,label)=>{
    const data=extract(r)
    for(let i=3;i<data.length;i+=4)if(data[i]>0) {
      const n=(i-3)/4,w=Math.floor((r[0]+r[2])*px)-Math.ceil(r[0]*px)
      assert.fail(id+' '+label+' overlap at '+[(Math.ceil(r[0]*px)+n%w)/px,(Math.ceil(r[1]*px)+Math.floor(n/w))/px]+' alpha='+data[i])
    }
  }
  const boxRect=({x,y,w,h})=>[x-w*.5,y-h*.5,w,h]
  const label=({x,y,w,h})=>[x-w*.34,y-h*.24,w*.68,h*.69]
  const cards=[0,shelfEnd,W,tray-shelfEnd]
  const workArea=[0,work,W,shelfEnd-work]
  const paint=(step,t,opt={})=>{
    g.clearRect(0,0,W,H)
    teaching.draw(g,im,props(o,step,t,opt))
  }
  const stats={screen:o.id,sampledFrames:0}
  for(const step of ['drag','tap']) {
    const [x,y,w,h]=layout.cells[0].at(-1)
    const end=step==='tap'?1450:1800
    const {foot,beltH}=o.lanes[0]
    const badge=[W*.426-beltH*.32,foot+beltH*(.264-.367*.5),beltH*.64,beltH*.367]
    const hashes=new Set()
    let cardHash
    for(let t=0;t<=end;t+=25) {
      const id=[o.id,step,t].join('/')
      paint(step,t)
      clear(badge,id,'belt stop marker')
      for(const [i,r] of layout.heads.entries())clear(r,id,'heading '+i)
      for(const i of [0,1,2]) {
        clear(boxRect(beltBox(o,i)),id,'belt parcel '+i)
        clear(label(cellBox(o,i)),id,'shelf label '+i)
      }
      if(step==='drag') {
        clear([x+7*s,y+4*s,w-14*s,h-8*s],id,'landing area')
      } else {
        clear(boxRect(cellBox(o,3)),id,'fragile parcel')
      }
      if(t%200===0) {
        clear([0,0,W,work],id,'HUD and pause')
        clear([0,tray,W,H-tray],id,'dock')
        for(const left of [0,W-3])clear([left,0,3,H],id,'left/right edge')
        hashes.add(digest(extract(workArea)))
      }
      const frameHash=digest(extract(cards))
      if(t===0)cardHash=frameHash
      else assert.equal(frameHash,cardHash,id+' card moved')
      stats.sampledFrames++
    }
    assert(hashes.size>2,step+' did not animate')
    for(const opt of [{reduced:true},{reduced:true,retry:true},{dragging:true}]) {
      paint(step,0,opt)
      const atZero=digest(extract(workArea))
      const change=digest(extract(cards))
      if(opt.retry)assert.notEqual(change,cardHash)
      else assert.equal(change,cardHash)
      if(opt.dragging)clear(workArea,step,'gesture during drag')
      else assert(extract(workArea).some(n=>n>0))
      for(const t of [180,350,640,1020,8400]){
        paint(step,t,opt)
        assert.equal(digest(extract(workArea)),atZero,step+' static pose drift')
      }
    }
  }
  paint('done',0)
  clear([0,0,W,H],o.id,'stale guide')
  return stats
}
async function main(){
  await load()
  const result=layouts.map(test)
  const report={sampleIntervalMs:25,scale:px,level:4,zone:0,results:result}
  fs.writeFileSync(path.join(__dirname,'..','checks.json'),JSON.stringify(report,null,2)+'\n')
  console.log(report)
}
main().catch(e=>{console.error(e);process.exitCode=1})
