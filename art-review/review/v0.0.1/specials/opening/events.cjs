'use strict'
// Isolate each scheduled event. Sample only its receivers, not an invented full playthrough.
const {assert,rows}=require('../b13/phase3/source.cjs')
const {Game,LEVELS,isLocked,VIP_COMBO_STEP,FLOW_COMBO_STEP,DAILY_WAVE_SECONDS}=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const types={urge:'催件',stall:'抛锚',group:'团购'}
const cases={urge:['催件'],stall:['抛锚'],group:['团购发货','团购空列','团购锁列']}
const routes={urge:'SPEC-19',stall:'SPEC-20',group:'SPEC-21'}
const names={large:1,fragile:2,obscured:3,overweight:4,urgent:5,return:6}
const summary={urge:0,group:0,stall:0,changes:0,same:[],packed:0,skipped:0,variants:0,packageRefs:0}
const schedule=[['关卡','分拣主题','触发秒','事件','目标列（从1起）','列牌','波次倍率前','波次倍率后','与换速同刻','反馈编号','反馈要求']]
const specs=Object.fromEntries(rows('../../b05/flow').map(x=>[x[0],x[2]]))
const effects=Object.fromEntries(rows('../../b04/flow').map(x=>[x[0],x[1]]))
const tracks=require('../b05/scenes.json')
for(const id of Object.keys(routes))assert.equal(specs[routes[id]],'dispatch-'+id)
for(const [code,track]of Object.entries(specs))assert(tracks[track],code)
assert(tracks['dispatch-skip']);assert(effects['FX-14'])
const at=(game,t)=>{game.time=t;return game.waveRate}
const round=x=>Math.round(x*1000)/1000
function record(l,r,face){
 for(const kind of Object.keys(l.packageMix)){
  if(kind==='normal')continue
  assert(specs['SPEC-0'+names[kind]],kind);summary.packageRefs++
 }
 if(!l.chapter)return
 const baseline=new Game(l,r.seed,'challenge'),cuts=[]
 const shifts=l.waves.filter(a=>a.at>0)
 for(const w of shifts){
  const t=w.at*l.duration
  const before=at(baseline,t-.0001),after=at(baseline,t+.0001)
  assert.equal(w.rate,after)
  const combined=l.events.some(e=>e.at===w.at)
  if(!combined)schedule.push([r.key,r.title,round(t),'换速','','',before,after,'','FX-14',baseline.rushActive?'高峰，警报优先':'传送带跟随倍率'])
  summary.changes++
 }
 for(const ev of l.events){
  const {kind}=ev,z=ev.zone??0,sec=ev.at*l.duration,same=shifts.some(w=>w.at===ev.at)
  const before=at(baseline,sec-.0001),after=at(baseline,sec+.0001)
  const station=kind!=='stall',title=station?r.labels[z]:'全带'
  assert(title);summary[kind]++
  if(same)summary.same.push(l.id)
  schedule.push([r.key,r.title,round(sec),types[kind],station?z+1:'',title,before,after,same?'是':'',routes[kind]+(same?' / FX-14':''),
    kind==='group'?'只有打包回执触发落章和加分':kind==='urge'?'目标列响铃，保持10秒':'停带3秒，其他计时继续'])
  for(const [k,name]of cases[kind].entries()){
   const lock=k===2||kind==='urge',contents=!station||k===1?[]:lock?['normal','fragile']:['normal','normal']
   const g=new Game({...l,events:[ev],prefill:contents.length?[{zone:z,kinds:contents}]:[]},r.seed,'challenge')
   const stock=g.zones.map(zone=>zone.items.map(face))
   const entry={name,kind,sec:round(sec),z,stock,lock,same,before,after,title}
   // Compute belt displacement directly from the same speed profile used by the game.
   let distance=0
   entry.curve=[0]
   for(let i=1;i<=400;i++){
    g.time=sec-.6+(i-.5)/100
    if(!(kind==='stall'&&i>60&&i<=360))distance+=.01/g.beltTime
    if(i%10===0)entry.curve.push(+distance.toFixed(7))
   }
   g.time=sec-.001;g.update(0)
   assert(!g.packs&&!g.isUrged(z)&&!g.stalled)
   g.time=sec;g.update(0);g.update(0)
   if(kind==='group'){
    assert.equal(g.packs,k?0:1);assert.equal(g.packEvents.length,g.packs)
    if(!k){
     const receipt=g.packEvents[0]
     assert.equal(receipt.zone,z);assert.equal(receipt.gain,g.score);assert.equal(receipt.count,2)
     entry.gain=receipt.gain;summary.packed++
    }else{
     assert.equal(g.score,0);assert.equal(g.zones[z].items.length,contents.length);summary.skipped++
    }
   }
   if(kind==='urge'){assert(g.isUrged(z));assert.equal(g.urgeLeft.get(z),10)}
   if(kind==='stall')assert.equal(g.stallLeft,3)
   if(lock){
    const delay=l.rescueInterval/(g.isUrged(z)?2:1)
    g.advanceRescue(delay-.001);assert(isLocked(g.zones[z]))
    g.advanceRescue(.002);assert(!isLocked(g.zones[z]));assert(!g.packs)
    entry.delay=Math.round(delay*1000)
   }
   cuts.push(entry);summary.variants++
  }
 }
 r.events=cuts
}
function finish(save){
 assert.deepEqual(summary.same,[4,...Array.from({length:29},(_,i)=>71+i).filter(n=>![80,90,99].includes(n))])
 assert.equal(summary.packed,summary.group);assert.equal(summary.skipped,summary.group*2)
 assert.equal(summary.variants,319)
 const control=new Game(LEVELS[4],1213,'challenge')
 for(let n=1;n<=FLOW_COMBO_STEP;n++){
  control.grantPlaceScore(false)
  assert.equal(control.inFlow,n===FLOW_COMBO_STEP)
  assert.equal(control.pendingVip,Number(n>=VIP_COMBO_STEP))
 }
 Object.assign(summary,{rushVipStep:require('../../../../B04/v0.0.1/pressure/source/core.cjs').RUSH_VIP_COMBO_STEP,vipStep:VIP_COMBO_STEP,flowStep:FLOW_COMBO_STEP,dailyWaveSeconds:DAILY_WAVE_SECONDS})
 const output=[schedule[0],...schedule.slice(1).sort((a,b)=>+a[0].slice(1)-b[0].slice(1)||a[2]-b[2])]
 save('timing.csv','\ufeff'+output.map(r=>r.map(x=>'"'+x+'"').join(',')).join('\r\n')+'\r\n')
 return summary
}
module.exports={record,finish}
