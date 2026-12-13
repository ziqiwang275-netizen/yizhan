'use strict'
// Test only the standalone transparent artwork. No runtime or game inputs.
const assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const path=require('node:path'),fs=require('node:fs')
const {createCanvas}=require('@napi-rs/canvas')
const {layouts,marks,px,im,steps,load,prepare}=require('./proof.cjs')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const rect=({x,y,w,h})=>[x-w/2,y-h/2,w,h]
const report={sampleMs:25,scale:px,frames:0,hiddenComparisons:0,states:[]}
function test(i,step){
  const {o,boxes,params}=prepare(i,step)
  const {W,H,s,layout,tray,work,shelfEnd}=o
  const g=createCanvas(W*px,H*px).getContext('2d')
  g.scale(px,px)
  const card=[0,shelfEnd,W,tray-shelfEnd],workArea=[0,work,W,shelfEnd-work]
  const {foot,beltH}=o.lanes[0]
  const stop=[W*.426-beltH*.32,foot+beltH*(.264-.367/2),beltH*.64,beltH*.367]
  const handBand=[0,foot,W,layout.heads[0][1]-foot]
  const scan=step==='scan'
  const period=scan?1450:1800
  const read=([x,y,w,h])=>{
    const left=Math.ceil(x*px), top=Math.ceil(y*px)
    return g.getImageData(left,top,Math.floor((x+w)*px)-left,Math.floor((y+h)*px)-top).data
  }
  const clear=(r,id,label)=>{
    const data=read(r)
    for(let j=3;j<data.length;j+=4)if(data[j]) {
      const n=(j-3)/4,w=Math.floor((r[0]+r[2])*px)-Math.ceil(r[0]*px)
      assert.fail(id+' '+label+' overlaps '+[(Math.ceil(r[0]*px)+n%w)/px,(Math.ceil(r[1]*px)+Math.floor(n/w))/px])
    }
  }
  const hasInk=r=>read(r).some((n,j)=>j%4===3&&n>150)
  const paint=(t,options={})=>{
    g.clearRect(0,0,W,H)
    marks.draw(g,im,{...params,t,...options})
  }
  const samples=new Set()
  let original
  const ID=o.id+'/'+step
  for(let t=0;t<=period;t+=report.sampleMs){
    const id=ID+'/'+t
    paint(t)
    clear(stop,id,'pause marker')
    for(const [n,b] of boxes.entries())clear(rect(b),id,'parcel '+n)
    for(const [j,head] of layout.heads.entries())clear(head,id,'heading '+j)
    if(scan)clear([0,o.sy,W,shelfEnd-o.sy],id,'shelf hint')
    else {
      for(const cells of layout.cells)for(const [x,y,w,h] of cells){
        clear([x+8*s,y+3*s,w-16*s,h-6*s],id,'shelf interior')
      }
      const [x,y,w,h]=params.cell
      assert(hasInk([x+w-7*s,y+h/2-3*s,5*s,6*s]),id+' arrow tip')
    }
    const frozen=hash(read(card))
    if(t===0){original=frozen;assert(hasInk(card),id+' empty card');assert(hasInk(handBand),id+' missing gesture')}
    else assert.equal(frozen,original,id+' shifting card')
    if(t%200===0){
      clear([0,0,W,work],id,'HUD and pause button')
      clear([0,tray,W,H-tray],id,'dock')
      for(const x of [0,W-3])clear([x,0,3,H],id,'outer edge')
    }
    samples.add(hash(read(handBand)))
    report.frames++
  }
  assert(samples.size>=12,ID+' no animation')
  for(const opts of [{reduced:true},{reduced:true,retry:true},{dragging:true}]) {
    paint(0,opts)
    const motion=hash(read(workArea)), stationary=hash(read(card))
    if(opts.retry)assert.notEqual(stationary,original)
    else assert.equal(stationary,original)
    if(opts.dragging)clear(workArea,ID,'gesture during input')
    else assert(hasInk(handBand),ID+' missing low motion indicator')
    for(const t of [210,500,990,4200]){
      paint(t,opts)
      assert.equal(hash(read(workArea)),motion,ID+' static hand drift')
      assert.equal(hash(read(card)),stationary,ID+' static card drift')
    }
  }
  if(scan){
    // Throw even if a hidden value is read but never painted. Independently
    // compare the output with each destination, in regular, retry and low modes.
    const blind={...o}
    Object.defineProperty(blind,'rack',{get(){throw new Error('Read hidden destination')}})
    for(const opts of [{},{retry:true},{reduced:true},{dragging:true}]){
      for(const t of [0,255,565,1000]){
        paint(t,{...opts,o:blind})
        const before=hash(read([0,0,W,H]))
        for(const [zone,cells] of layout.cells.entries()){
          paint(t,{...opts,zone,cell:cells[0]})
          assert.equal(hash(read([0,0,W,H])),before,ID+' exposed zone '+zone)
          report.hiddenComparisons++
        }
      }
    }
  }
  for(const state of ['scanning','done']){
    paint(0,{step:state})
    clear([0,0,W,H],ID,'leftover '+state)
  }
  report.states.push({step,screen:o.id,frames:period/report.sampleMs+1,distinctPoses:samples.size,
    beltX:+params.box.x.toFixed(2),targetRows:scan?0:step==='large'?2:1,cardBandPx:tray-shelfEnd})
}
async function main(){
  await load()
  assert.equal(globalThis.MarkFX,marks)
  for(const name of Object.keys(marks.files))assert(name.startsWith('mark'))
  for(const i of layouts.large.keys())for(const step of steps)test(i,step)
  fs.writeFileSync(path.join(__dirname,'..','checks.json'),JSON.stringify(report,null,2)+'\n')
  console.log(report.frames+' frames, '+report.hiddenComparisons+' hidden destination comparisons')
}
main().catch(e=>{console.error(e);process.exitCode=1})
