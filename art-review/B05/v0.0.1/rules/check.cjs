'use strict'

const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const {stripTypeScriptTypes}=require('node:module')
const {core,config,build,run,scripts,setup}=require('./record.cjs')
const {Game,isLocked,isWrapping,FAST_PLACE_PROGRESS}=core
const data=require('./game.json')
const fixed=x=>Math.round(x*1e6)/1e6
const counts=g=>g.zones.map(z=>z.items.length)
const at=(c,t)=>c.frames[t/10]
const box=(f,id)=>f.boxes.find(b=>b.id===id)
const event=(c,kind)=>c.events.find(e=>e.kind===kind)

assert.equal(config.tutorial,'fragile')
assert.deepEqual(data.level,{id:4,goal:17500,seconds:60,slots:4,labels:['东区','西区','南区'],
  prefill:[3,0,0],beltTime:8.26,wrapMs:400,rescueMs:3490,limit:3,step:10})
assert.deepEqual(build(),data,'game.json 与当前规则或输入不一致，请核对后重建')

// Execute just GameView's step resolver without importing Cocos or mounting a scene.
// The label formatter only affects text, not the mode, package ID or destination.
const view=fs.readFileSync(path.resolve(__dirname,'../../../../assets/scripts/view/GameView.ts'),'utf8')
const body=view.match(/  private resolveTutorialStep\([\s\S]*?\n  \}/)?.[0]
assert(body)
const source=stripTypeScriptTypes('class Tutorial {'+body+'}\nTutorial')
const Tutorial=vm.runInNewContext(source,{isLocked,isWrapping,zoneDisplayName:(_,i)=>data.level.labels[i]})
const guard=new Tutorial()
assert.match(view,/if \(!modalFrozen && !tutorialPaused\) \{[^}]*\}[\s\S]*?g\.update\(clampedDt\)/)
assert.match(view,/if \(zi !== tutorialStep\.targetZone\) \{\s*g\.setDragging\(id, false\)/)
assert.match(view,/shelfHit === tutorialStep\.targetZone && isLocked[\s\S]*?g\.wrap\(shelfHit\)[\s\S]*?if \(wr\.ok\) \{\s*this\.tutorialDone = true/)
assert.match(view,/tutorialStep\.pkgId && g\.level\.tutorial !== 'fragile'/)
let viewSteps=0
function checkView(game,expected) {
  guard.game=game
  guard.dragging=game.belt.find(p=>p.dragging)
  const step=guard.resolveTutorialStep()
  assert.equal(step?.mode??null,expected)
  if(step)assert.equal(step.targetZone,0)
  if(expected==='drag')assert.equal(step.pkgId,5)
  viewSteps++
}
guard.tutorialDone=false
const fresh=new Game(config,2)
for(let t=0;t<=3680;t+=10) {
  if(t) fresh.update(.01)
  checkView(fresh,t<3680?null:'drag')
}
assert(fresh.belt[1].progress>=.16)
run('teach',scripts.teach,(game,f)=>{
  if(f.t===2650)guard.tutorialDone=true
  checkView(game,f.t<1450?'drag':f.t<2650?'tap_shelf':null)
})

// Absolute expectations are independent of the recorder's own endpoints.
const cases={
  teach:[3050,4150,146],manual:[3050,4150,146],partial:[3050,4050,13],
  flow:[2850,3950,583],auto:[4940,6040,146],late:[4940,6040,146],blocked:[3050,4150,146]
}
const verified={}
for(const [id,[end,duration,total]] of Object.entries(cases)) {
  const c=data.clips[id],last=c.frames.at(-1),flow=id==='flow',teach=id==='teach',full=id!=='partial'
  const tap=id==='auto'?null:id==='late'?4790:2650
  assert.equal(c.seed,full?2:3)
  assert.equal(c.zone,full?0:1)
  assert.equal(c.pkg,5)
  assert.equal(c.duration,duration)
  assert.equal(c.frames.length,duration/10+1)
  assert.equal(event(c,'grab').t,650)
  assert.equal(event(c,'land').t,1450)
  assert.equal(event(c,'land').points,flow?50:13)
  assert(event(c,'land').fast)
  assert.equal(event(c,'wrap')?.t??null,tap)
  assert.equal(event(c,'unlock').t,end)
  assert.equal(event(c,'unlock').source,end===4940?'auto':'manual')
  assert.equal(c.events.filter(e=>e.kind==='unlock').length,1)
  assert.equal(c.events.filter(e=>e.kind==='pack').length,full?1:0)
  assert.equal(last.score,total)
  assert.equal(last.combo,flow?12:1)
  if(full) {
    const e=event(c,'pack')
    assert.equal(e.t,end)
    assert.equal(e.pack.at,fixed(60-at(c,end).seconds))
    assert.equal(e.points,e.pack.gain)
    assert.equal(e.points,flow?533:133)
    assert.equal(e.pack.count,4)
    assert.equal(e.pack.chain,1)
    assert.deepEqual(e.pack.multipliers,{chain:1,combo:flow?2:1,flow:flow?2:1,alert:1})
  }
  for(const [i,f] of c.frames.entries()) {
    const t=i*10,done=t>=end,onShelf=t>=1450&&!done,active=tap!==null&&t>=tap&&!done
    assert.equal(f.t,t)
    assert.equal(f.tutorial,teach&&t<2650?(t<1450?'drag':'tap_shelf'):null)
    assert.equal(f.seconds,fixed(60-c.start-(teach?Math.max(t-2650,0):t)/1000))
    assert.equal(f.flowLeft,flow&&t>=1450?fixed(7-(t-1450)/1000):0)
    assert.equal(f.score,c.events.reduce((sum,e)=>sum+(e.t<=t?e.points:0),0))
    assert.equal(f.combo,(flow?11:0)+(t>=1450?1:0))
    assert.equal(f.packed,Number(done&&full))
    assert.equal(f.chain,f.packed)
    assert.equal(f.overflow,0)
    assert(f.boxes.every(b=>b.kind==='normal'||b.kind==='fragile'))
    assert.equal(f.locked,onShelf)
    assert.equal(f.wrapping,active)
    assert.equal(f.left,active?400-(t-tap)*(flow?2:1):0)
    assert.equal(f.autoLeft,onShelf?3490-Math.max(t-(teach?2650:1450),0):0)
    assert.deepEqual(f.counts,t<1450?[3,0,0]:full?(done?[0,0,0]:[4,0,0]):[3,1,0])
    assert.deepEqual(f.zones.map(z=>z.length),f.counts)
    if(t<1450) {
      assert.equal(box(f,5).drag,t>=650)
      if(t>=650)assert.equal(box(f,5).p,box(at(c,650),5).p)
    } else {
      assert(!box(f,5))
      if(!done||!full) assert.deepEqual(f.zones[c.zone].at(-1),{id:5,kind:'fragile',wrapped:done})
    }
    if(teach&&t<=2650)assert.equal(box(f,4).p,box(c.frames[0],4).p)
  }
  verified[id]={frames:c.frames.length,seed:c.seed,zone:c.zone,tap,unlock:end,source:event(c,'unlock').source,
    points:last.score,combo:last.combo,packed:last.packed,counts:last.counts}
}
const {blocked,late,teach}=data.clips
assert.equal(event(blocked,'reject').reason,'locked')
assert.equal(event(blocked,'repeat').reason,'already_wrapping')
assert.equal(box(at(blocked,1770),4).p,box(at(blocked,2400),4).p)
assert.equal(box(at(blocked,2400),4).drag,false)
assert.equal(at(blocked,2760).left,290)
assert.equal(at(late,4930).left,260)
assert.equal(at(late,4930).autoLeft,10)
assert.equal(at(late,4940).left,0)

// Independent continuation from the actual end of the teaching wrap. Hold the
// normal package across the speed threshold to prove that pickup freezes its p.
function nextEast(grab,release) {
  const g=setup({tutorial:true})
  g.setDragging(5,true)
  assert(g.place(5,0).accepted)
  assert(g.wrap(0).ok)
  for(let t=2660;t<=grab;t+=10)g.update(.01)
  assert.equal(g.packs,1)
  assert.equal(g.score,146)
  const b=g.belt.find(b=>b.id===4)
  assert.equal(b.zone,0)
  assert.equal(b.kind,'normal')
  const p=b.progress
  assert.equal(fixed(p),box(at(teach,grab),4).p)
  g.setDragging(4,true)
  for(let t=grab+10;t<=release;t+=10)g.update(.01)
  assert.equal(b.progress,p)
  const result=g.place(4,0)
  assert(result.accepted&&!result.packed)
  assert.equal(result.fast,grab<=3270)
  assert.equal(result.gain,grab<=3270?13:10)
  assert.equal(g.combo,2)
  assert.equal(g.score,146+result.gain)
  assert.equal(g.chain,1)
  assert.equal(g.packEvents.length,1)
  assert.deepEqual(counts(g),[1,0,0])
  return {grab,release,p:fixed(p),fast:result.fast,points:result.gain,score:g.score,combo:g.combo,
    packed:g.packs,chain:g.chain,counts:counts(g)}
}
const followUp={clip:'teach',id:4,col:0,fastAbove:0,fastThrough:FAST_PLACE_PROGRESS,
  cases:[[3050,3050],[3050,3900],[3270,4050],[3280,4050],[4150,4150]].map(pair=>nextEast(...pair))}
assert.equal(FAST_PLACE_PROGRESS,.38)

// The preview offers one more pickup after the guided wrap. Distinguish an
// incorrect shelf from a cancellation and a second release of the same parcel.
{
  const trial=setup({tutorial:true})
  assert(trial.place(5,0).accepted&&trial.wrap(0).ok)
  for(let t=2660;t<=4150;t+=10)trial.update(.01)
  const parcel=trial.belt.find(b=>b.id===4),position=parcel.progress
  trial.setDragging(4,true)
  const miss=trial.place(4,1)
  assert.equal(miss.reason,'wrong_zone')
  assert.deepEqual([trial.score,trial.combo,parcel.progress],[146,0,position])
  for(let n=0;n<2;n++){
    trial.setDragging(4,true)
    trial.releaseToBelt(4)
    assert.equal(parcel.progress,position-.2)
  }
  trial.setDragging(4,true)
  assert.equal(trial.place(4,0).gain,13)
  assert.deepEqual([trial.score,trial.combo,trial.packs],[159,1,1])
  followUp.afterMiss={p:fixed(position),returned:fixed(parcel.progress),score:trial.score,combo:trial.combo}
}

// A repeated click, rejected correct-zone package and a genuine wrong-zone drop
// have three distinct outcomes. Do not conflate them when rendering a refusal.
const g=setup()
g.place(5,0)
assert(g.wrap(0).ok)
for(let i=0;i<35;i++)g.update(.01)
const left=g.zones[0].items.at(-1).wrappingLeft
const again=g.wrap(0)
assert.deepEqual(again,{ok:false,reason:'already_wrapping'})
assert.equal(g.zones[0].items.at(-1).wrappingLeft,left)
g.setDragging(4,true)
const reject=g.place(4,0)
assert.equal(reject.reason,'locked')
assert(!reject.comboBroken)
assert.equal(g.combo,1)
assert.equal(g.rejected,1)
assert.equal(g.wrong,0)
const mistake=g.place(6,0)
assert.equal(mistake.reason,'wrong_zone')
assert(mistake.comboBroken)
assert.equal(g.combo,0)
assert.equal(g.score,13)

// Unadjusted 10ms steps expose floating-point drift. Keep it observable beside
// the duration in the level data, without changing or patching game code.
const raw=setup()
raw.place(5,0)
let rawTime=0
while(!raw.packs&&rawTime<3600) {raw.update(.01);rawTime+=10}
assert(raw.packs===1&&rawTime>=3490&&rawTime<=3500)
assert.deepEqual(raw.wrap(0),{ok:false,reason:'not_locked'})
const checks={step:10,frames:Object.values(verified).reduce((n,c)=>n+c.frames,0),viewSteps,
  autoBoundary:{configuredMs:3490,raw10msFinish:rawTime},verified,followUp,
  rejected:{whileWrapping:reject.reason,repeatedTap:again.reason,mismatch:mistake.reason}}
fs.writeFileSync(path.join(__dirname,'checks.json'),JSON.stringify(checks,null,2)+'\n')
console.log('L4',Object.keys(verified).length,'clips',checks.frames,'frames',viewSteps,'view steps',followUp.cases.length,'follow-ups')
