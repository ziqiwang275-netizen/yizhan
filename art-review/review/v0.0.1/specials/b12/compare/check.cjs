'use strict'
const assert=require('node:assert/strict')
const {windows,open,modes,canvas,render,read,json}=require('./source.cjs')
const current=require('./current.json'),original=require('./original.json')
const summary={environmentSamples:0,comparisons:[],gates:[],scoreChecks:0,rawAlarmChecks:0,earlyReleases:0}
function compare(){
 assert.equal(current.rows.length,20)
 for(const next of current.rows){
  const prev=original.rows.find(r=>r.win===next.win&&r.theme===next.theme)
  const lower=next.theme==='fresh'||next.theme==='community'
  assert(next.peak>0&&next.active>0)
  if(lower){
   assert(next.average<prev.average&&next.fast<prev.fast&&next.peak<prev.peak)
  }else assert.deepEqual(next,prev)
  summary.environmentSamples+=current.hz*current.period/1000
 }
 for(const theme of new Set(current.rows.map(r=>r.theme))){
  function mean(before,k){return before.rows.filter(r=>r.theme===theme).reduce((s,r)=>s+r[k],0)/4}
  const ratio=mean(current,'average')/mean(original,'average')
  summary.comparisons.push({theme,previous:+mean(original,'average').toFixed(3),after:+mean(current,'average').toFixed(3),
   reduction:+((1-ratio)*100).toFixed(1)})
 }
}
function gates(v){
 const a=v.api.ShopFocus
 assert(a.danger({mode:'challenge',seconds:10,overflow:0,limit:3}))
 assert(a.danger({mode:'daily',seconds:28,overflow:2,limit:3}))
 assert(!a.danger({mode:'daily',seconds:2,overflow:0,limit:3}))
 assert(!a.danger({mode:'relax',seconds:0,overflow:2,limit:3}))
 const g=a.focus()
 g.press(0);g.release(20,620);g.press(203);g.release(224,180)
 assert.equal(g.sample(639),0,'second cancellation stole previous stamp')
 assert.equal(g.sample(1400),1);summary.earlyReleases++
 for(const fps of [15,30,60]){
  const gate=a.focus()
  gate.press(0)
  const end=1000/fps*Math.ceil(.18*fps)
  assert.equal(gate.sample(end),0)
  gate.release(400,660)
  assert.equal(gate.sample(1060),0)
  assert.equal(gate.sample(1820),1)
 }
}
async function trial(v){
 if(v.id==='play'){
  const {quietFor}=v.api.ShopFocus
  for(const [type,zone,cancel,expected] of [['wrong',2,false,660],['cancel',1,true,180],['pack',0,false,620]]){
   const m=v.api.B11Sort.practice(v.o,false),b=m.boxes[2],pos=v.api.SortFX.belt(m,b,0)
   assert(v.api.SortFX.grab(m,2,0,pos.x,pos.y))
   const [x,y,w,h]=m.o.layout.cells[zone][1]
   v.api.SortFX.move(m,300,x+w/2,y+h/2)
   const e=v.api.B11Sort.release(m,300,cancel,false)
   assert.equal(e.kind,type);assert.equal(quietFor(e),expected)
  }
 }else{
  for(const [mode,target,delay]of [['wrong',(v.zone+1)%v.o.layout.targets.length,660],['cancel',v.zone,180],['ok',v.zone,v.pack?620:360]]){
   const tr=v.api.ShopTrial(v)
   const p=v.fx.boxAt(v.o,v.id,v.q.start)
   assert(tr.begin(0,p.x,p.y,[]))
   assert.equal(tr.frame(180,false).level,0)
   const [x,y,w,h]=v.o.layout.targets[target]
   tr.move(300,x+w/2,y+h/2);tr.end(300,false,mode==='cancel')
   assert.equal(tr.finished,mode==='ok')
   assert.equal(tr.frame(300+delay,false).level,0)
   assert(Math.abs(tr.frame(300+delay+380,false).level-.5)<1e-8)
   assert.equal(tr.frame(300+delay+760,false).level,1)
  }
 }
 summary.gates.push({win:v.o.id,id:v.id,tests:['wrong','cancel','success']})
}
async function check(win){
 const views={}
 const [W,H]=win.split('x').map(Number)
 const {c,g}=canvas(W,H,1),bytes=()=>Buffer.from(c.data())
 for(const [mode,clip] of Object.entries(modes)){
  for(const id of clip.ids){
   const v=views[id]??=await open(win,id)
   if(mode==='idle'){
    gates(v);await trial(v)
   }
   const offsets=mode==='lift'?[360,450,540,1200,1500,2180,3710]:mode==='busy'?[320,920,1750,2550,3400]:
    mode==='alarm'?[0,860,2060,2460,3400]:[0,v.peak,10800]
   for(const t of offsets){
    const r=render(g,v,mode,t),live=bytes(),calm=render(g,v,mode,t,false,true),off=bytes()
    assert.equal(r.score,calm.score)
    assert.equal(calm.level,0)
    const edge=v.o.hud.y*W*4
    assert(live.subarray(edge).equals(off.subarray(edge)),mode+' '+id+' moving HUD')
    if(!r.level)assert(live.equals(off))
    if(mode==='alarm'){
     assert.equal(r.level,0);assert(r.danger)
     assert(live.equals(off));summary.rawAlarmChecks++
    }
    if(mode==='lift'){
     if(t===360)assert.equal(r.level,1)
     if(t===450)assert(Math.abs(r.level-.5)<1e-8)
     if(t===540||t===1200)assert.equal(r.level,0)
    }
    const low=render(g,v,mode,t,true)
    assert.equal(low.level,0);assert.equal(r.score,low.score)
    summary.scoreChecks++
   }
  }
 }
 // Real warnings cannot be switched off in either of the B06-based viewers.
 for(const id of ['dual_turbo','rush','finale']){
  const v=views[id],normal=v.draw(g,v.peak),ref=bytes()
  const off=v.draw(g,v.peak,{risk:false})
  assert(off.state.danger&&normal.state.danger&&!off.changed&&off.risk)
  assert(ref.equals(bytes()))
 }
 console.log(win,'feedback and visibility ok')
}
;(async()=>{
 compare()
 for(const win of windows)await check(win)
 for(const n of [1,2,3]){
  const src=read('../phase'+n+'/index.html')
  assert(src.includes(read('../rhythm.js'))&&src.includes(read('../phase'+n+'/viewer.js')))
  assert.deepEqual(require('../phase'+n+'/browser.json').errors,[])
 }
 assert.equal(summary.environmentSamples,12960)
 assert.equal(summary.gates.length,20);assert.equal(summary.scoreChecks,400)
 assert.equal(summary.rawAlarmChecks,100)
 json('checks.json',summary)
 console.log(summary.comparisons)
})().catch(e=>{console.error(e);process.exitCode=1})
