'use strict'
// Audit the actual TS-generated tracks before rendering. Do not rewrite the tracks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {dailyKey,data,scripts}=require('./record.cjs')
const {read,groupPacks}=require('./scene.js')
const {dailyWaveNumber,dailyWaveRateAt,buildDailyLevel,URGENT_RATIO,URGENT_TIMEOUT_PENALTY}=require('./core.cjs')
const disk=JSON.parse(fs.readFileSync(path.join(__dirname,'tracks.json'),'utf8'))
assert.deepEqual(disk,data,'tracks.json differs from fresh Game output. Run record.cjs before reviewing.')
const {level:daily}=buildDailyLevel(dailyKey)
const expect={
  // chronological [event ms, kind, net points] plus final [score, combo, packs, chain, slots].
  rush:[[[850,'leak',0],[1210,'pack',2480],[1310,'pack',2440],[1410,'pack',3240],[2170,'land',60],[3180,'land',40]],[56890,16,16,3,[0,0,0,2,4,3]]],
  stop:[[[900,'breath',0]],[42160,8,13,0,[4,1,4,2,3,3]]],
  loss:[[[730,'leak',0],[1580,'timeout',-50],[3000,'revived',0]],[36500,0,13,0,[3,2,3,1,4,2]]],
  peak:[[[880,'land',15],[1800,'land',15],[2700,'land',20],[3510,'land',20]],[31570,11,13,0,[3,4,3,4,4,2]]],
  wave:[[[780,'land',15],[1680,'land',15],[2590,'land',15],[3390,'land',15]],[14260,9,13,0,[3,4,4,3]]],
  flow:[[[1000,'land',40],[3170,'land',40],[5160,'land',40],[6540,'pack',440]],[2120,15,2,1,[0,2,1]]]
}
assert.deepEqual(Object.keys(data).sort(),Object.keys(expect).sort())
const eq=assert.deepEqual,near=(v,n,k)=>assert(Math.abs(v-n)<.000004,k+' received '+v+' vs '+n)
const inside=(t,a,b)=>t>=a&&t<b
const delta=e=>e.points??(e.cost?-e.cost:0)
const frame=(track,t)=>track.frames.findLast(f=>f.t<=t)
const tests={dailyKey,matchesSavedTracks:true,tickMs:10,records:0,events:0,samples:0,scenarios:{}}
for(const [id,track] of Object.entries(data)){
  const s=scripts[id],dailyMode=id==='wave'
  const [events,final]=expect[id]
  for(const [idx,p] of s.pieces.entries()){
    const born=p[5]??0
    assert(born%tests.tickMs===0&&born<=track.duration,id+' item '+(idx+100)+' birth '+born+' ms is not a source tick')
  }
  eq(track.events.map(e=>[e.t,e.kind,delta(e)]),events,id+' events')
  tests.records+=track.frames.length;tests.events+=events.length
  eq(track.frames[0].t,0)
  eq(track.frames[0].counts,s.counts)
  eq(track.frames[0].score,s.score)
  eq(track.frames[0].combo,s.combo)
  eq(track.frames[0].overflow,s.overflow)
  for(let i=1;i<track.frames.length;i++)assert(track.frames[i-1].t<track.frames[i].t,'unsorted frames')
  for(const e of track.events){
    const before=frame(track,e.t-1),at=frame(track,e.t)
    eq(at.t,e.t,id+' hidden transition')
    eq(at.score-before.score,delta(e),id+' single credit/debit')
    if(e.id!==undefined){
      assert(before.boxes.some(b=>b.id===e.id),id+' missing source')
      assert(!at.boxes.some(b=>b.id===e.id),id+' still on belt')
    }
    if(e.pack){
      eq(e.pack.zone,e.zone)
      eq(e.points,e.gain+e.pack.gain,id+' duplicate VIP credit')
      eq(e.pack.count,before.counts[e.zone]+1)
      eq(at.counts[e.zone],0)
      eq(at.packed,before.packed+1)
      eq(at.chain,e.pack.chain)
    }
    if(e.kind==='leak')eq(at.combo,before.combo)
  }
  const expectedMotions=s.moves.filter(m=>!m[4]).map(([i,start,end,zone,auto,expired])=>[100+i,start,end,zone,!!expired])
  eq(track.motions.map(m=>[m.id,m.start,m.end,m.zone,m.expired]),expectedMotions)
  // At every source tick check exposure by keyframe, independent of the viewer.
  for(let t=0;t<=track.duration;t+=10){
    tests.samples++
    const f=read(track,t),tag=id+' @'+t
    const active=track.events.filter(e=>e.t<=t)
    eq(f.events,active,tag+' no future event')
    eq(f.motion?.id,expectedMotions.find(([n,a,b])=>inside(t,a,b))?.[0],tag+' no residual trail')
    const failed=id==='loss'&&inside(t,1580,3000)
    const revived=id==='loss'&&t>=3000
    const stopped=id==='stop'&&inside(t,900,10900)||id==='loss'&&inside(t,3000,9000)
    const flow=id==='rush'&&t>=1210||id==='stop'&&inside(t,900,6900)||id==='flow'&&inside(t,1000,8000)
    const alarm=id==='rush'&&t>=850||id==='loss'&&inside(t,730,3000)
    const clock=id==='rush'&&t>=1450||id==='stop'&&t>=6200
    const boost=id==='peak'?t>=1400:id!=='flow'
    eq([f.failed,f.revived,f.stopped,f.flow,f.alarm,f.clock,f.boost],[failed,revived,stopped,flow,alarm,clock,boost],tag+' timing')
    eq(f.score,s.score+active.reduce((sum,e)=>sum+delta(e),0),tag+' score')
    const packs=active.filter(e=>e.kind==='pack').length
    eq([f.packed,f.chain],[track.frames[0].packed+packs,packs],tag+' packs')
    const expectedCounts=s.counts.slice()
    for(const e of active){
      if(e.kind==='land')expectedCounts[e.zone]++
      if(e.kind==='pack')expectedCounts[e.zone]=0
    }
    eq(f.counts,expectedCounts,tag+' occupancy')
    const expectedBoxes=s.pieces.flatMap(([,col,,,,born=0],i)=>{
      const key=100+i
      if(born>t||revived&&born<3000||active.some(e=>e.id===key))return []
      return [[key,col,expectedMotions.some(([n,a,b])=>n===key&&inside(t,a,b))]]
    })
    // Input arrays are grouped by lane, actual belt order follows birth time.
    expectedBoxes.sort(([a],[b])=>(s.pieces[a-100][5]||0)-(s.pieces[b-100][5]||0))
    eq(f.boxes.map(b=>[b.id,b.col,b.drag]),expectedBoxes,tag+' exposure/return')
    for(const prop of Object.keys(f))if(prop.endsWith('At'))assert(f[prop]<=t,tag+' future marker '+prop)
    if(dailyMode){
      const now=(Math.round(s.start*1000)+t)/1000
      eq(f.wave,dailyWaveNumber(now),tag+' wave')
      near(f.rate,dailyWaveRateAt(now,daily.spawnInterval),tag+' wave rate')
    }

    const pausedMs=id==='loss'?Math.min(1420,Math.max(0,t-1580)):0
    const elapsed=(t-pausedMs)/1000
    near(f.seconds,track.frames[0].seconds+(dailyMode?elapsed:-elapsed),tag+' clock')
    near(f.pauseLeft,stopped?((id==='stop'?10900:9000)-t)/1000:0,tag+' stall')
    near(f.flowLeft,flow?(({rush:8210,stop:6900,flow:8000}[id])-t)/1000:0,tag+' flow')
    for(const b of f.boxes){
      const move=track.motions.find(m=>m.id===b.id)
      if(b.drag)near(b.p,move.progress,tag+' moving under finger')
      if(b.urgent!=null){
        const frozen=id==='stop'?Math.min(10,Math.max(0,(t-900)/1000)):0
        const initial=s.pieces[b.id-100][4]
        near(b.urgent,initial-elapsed+frozen,tag+' urgent')
        eq(b.urgentTotal,Math.round(f.beltTime*URGENT_RATIO*1000)/1000,tag+' original deadline')
        assert(b.urgent>0&&b.urgent<=b.urgentTotal)
      }
    }
  }
  for(const e of track.events){
    assert(!read(track,e.t-1).events.includes(e),id+' revealed one ms early')
    assert(read(track,e.t).events.includes(e),id+' missing on frame')
  }
  const last=track.frames.at(-1)
  eq([last.score,last.combo,last.packed,last.chain,last.counts],final,id+' final')
  tests.scenarios[id]={frames:track.frames.length,events,score:last.score,combo:last.combo,packed:last.packed,chain:last.chain,counts:last.counts}
}
const {rush,stop,loss,peak,wave,flow}=data
const packs=rush.events.filter(e=>e.pack)
for(const [t,sum,count] of [[1209,0,0],[1210,2480,1],[1309,2480,1],[1310,4920,2],[1409,4920,2],[1410,8160,3]]){
  const groups=groupPacks(read(rush,t).events)
  eq(groups.length,count?1:0)
  const credits=groups[0]?.members??[]
  eq(credits.length,count)
  eq(credits.reduce((n,e)=>n+e.points,0),sum)
}
eq(packs.map(e=>[e.auto,e.pack.multipliers.chain,e.pack.vipBonus||0]),[[false,1,800],[true,1.5,0],[true,2,0]])
assert(packs[2].t-packs[0].t<=250)
eq(packs.reduce((n,e)=>n+e.points,0),8160)
eq(frame(rush,1410).score-frame(rush,1209).score,8160)
eq(frame(rush,1410).combo,14)
eq(frame(rush,850).combo,11)
eq(frame(rush,1210).flowAt,1210)
eq(frame(rush,850).warningAt,850)
eq(frame(rush,1450).clockAt,1450)
eq(frame(rush,2170).counts[5],3)
eq(frame(stop,900).inventory,frame(stop,899).inventory-1)
for(const t of [900,6200,6900,10900]){
  const f=frame(stop,t)
  eq(f.travel,frame(stop,900).travel,'belt must remain still')
  eq(f.boxes,frame(stop,900).boxes,'all belt positions and urgent timers must freeze')
}
eq([frame(stop,900).flowLeft,frame(stop,900).pauseLeft,frame(stop,6900).pauseLeft],[6,10,4])
eq(frame(stop,10900).seconds,5.3)
near(read(stop,12100).boxes.find(b=>b.id===101).urgent,.58,'urgent restarts after stoppage')
eq(read(loss,1579).motion.id,102)
eq(read(loss,1580).motion,undefined)
assert(!read(loss,1580).boxes.some(b=>b.id===102))
eq(read(loss,2999).revived,false)
eq(read(loss,8999).stopped,true)
eq(read(loss,9000).stopped,false)
eq(read(flow,7999).flow,true)
eq(read(flow,8000).flow,false)
eq(frame(loss,1580).score,frame(loss,1579).score-URGENT_TIMEOUT_PENALTY)
eq(frame(loss,1580).combo,0)
eq(frame(loss,1580).overflow,loss.limit)
eq(frame(loss,3000).boxes,[])
eq(frame(loss,3000).counts,frame(loss,1580).counts)
eq(frame(loss,3000).overflow,0)
eq(frame(loss,3000).seconds,frame(loss,1580).seconds)
eq(frame(loss,9000).travel,frame(loss,1580).travel)
eq(frame(loss,3000).clearAt,3000)
eq(frame(loss,3000).pauseLeft,6)
eq(frame(peak,1400).boostAt,1400)
eq([frame(peak,1399).rate,frame(peak,1400).rate],[1.04,1.4])
assert(frame(peak,1400).beltTime<frame(peak,1399).beltTime)
eq(frame(wave,1500).waveAt,1500)
eq([frame(wave,1499).wave,frame(wave,1500).wave],[4,5])
assert(frame(wave,1499).rate>frame(wave,1500).rate&&frame(wave,1500).boost)
eq([frame(flow,1000).combo,frame(flow,1000).flowLeft,frame(flow,8000).flowEndAt],[12,7,8000])
tests.evidence={threePacks:8160,vipIncluded:800,breathMs:10000,breathFlowMs:6000,comboFlowMs:7000,reviveStallMs:6000,timeoutPenalty:URGENT_TIMEOUT_PENALTY,
  waveRates:[frame(wave,1499).rate,frame(wave,1500).rate],peakRates:[frame(peak,1399).rate,frame(peak,1400).rate]}
tests.scope='Fresh TS output, saved tracks, timeline readout, grouped points and exposure. No browser or device assertion.'
fs.writeFileSync(path.join(__dirname,'record-checks.json'),JSON.stringify(tests,null,2)+'\n')
console.log(tests.records,'frames,',tests.events,'events,',tests.samples,'source ticks.',tests.evidence)

