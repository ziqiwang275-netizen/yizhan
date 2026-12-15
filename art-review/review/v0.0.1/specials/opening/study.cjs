'use strict'
// Build-only adapter. All state belongs to deterministic offline fixtures.
const {registerHooks}=require('node:module')
const core=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const {assert,local}=require('../b13/phase3/source.cjs')
const hook=registerHooks({
 resolve(n,c,next){return next(n==='./layout'?n+'.ts':n,c)},
 load(u,c,next){return next(u,u.endsWith('.ts')?{...c,format:'module-typescript'}:c)}
})
const {stageIntroCallout,propBadgeInfo,slamBannerCurve}=require(local('assets/scripts/view/coord.ts'))
hook.deregister()
const {Game,PROP_LIMIT,PROP_AD_LIMIT,RUSH_WAVE_THRESHOLD}=core
const summary={rush:[],boss:[],peaks:0,vip:0,repeat:0,stops:[],props:PROP_LIMIT,quota:PROP_AD_LIMIT}
const intro=(l,mode)=>mode==='challenge'?stageIntroCallout(l.id,l.chapter,l.type):null
function capture(r,l,g,face){
 const study=r.studies=[]
 if(r.lesson){
  // Repeat the identical seed without locking the first teaching step.
  const again=new Game(l,r.seed,r.mode),belt=[]
  for(let ms=10;ms<=4000;ms+=10){
   again.update(.01)
   for(const p of again.belt.slice(belt.length))belt.push({id:p.id,birth:ms,lane:p.belt,kind:p.kind,face:face(p),urgent:p.urgentTotal})
  }
  study.push({kind:'repeat',name:'已教过 · 不时停',belt});summary.repeat++
 }
 r.step=g.vipComboStep
 assert.equal(r.step,r.mode==='challenge'&&r.type==='rush'?6:10)
 r.gains=r.stock.map((items,i)=>{
  if(!items.length)return 0
  const test=new Game(l,r.seed,r.mode),res=test.useProp('clear',i)
  assert(res.ok);return res.packGain
 })
 if(!r.intro)return
 summary[l.type].push(l.id)
 const vipGame=new Game(l,r.seed,r.mode)
 for(let n=1;n<=r.step;n++){
  vipGame.grantPlaceScore(false)
  assert.equal(!!vipGame.pendingVip,n===r.step)
 }
 vipGame.spawn()
 assert.equal(vipGame.belt[0].kind,'vip')
 for(let n=0;n<r.step;n++)vipGame.grantPlaceScore(false)
 assert(!vipGame.pendingVip)
 study.push({kind:'vip',name:r.step+' 连击 · 万能件入带',when:600+Math.round(g.spawnInterval*1000)})
 summary.vip++
 const peaks=l.waves.filter(w=>w.rate>=RUSH_WAVE_THRESHOLD)
 assert.equal(peaks.length,l.type==='boss'?3:2)
 for(const [i,w]of peaks.entries()){
  const sec=+(w.at*l.duration).toFixed(3)
  const timing=new Game(l,r.seed,r.mode)
  timing.time=sec+.001
  assert(timing.rushActive);assert.equal(timing.waveRate,w.rate)
  const stalls=l.events.filter(e=>e.kind==='stall').map(e=>e.at*l.duration)
  const offsets=[0];let p=0
  for(let j=0;j<400;j++){
   timing.time=sec-.6+(j+.5)/100
   if(!stalls.some(t=>timing.time>=t&&timing.time<t+3))p+=.01/timing.beltTime
   if(j%10===9)offsets.push(+p.toFixed(7))
  }
  const pauses=stalls.map(t=>Math.round((t-sec)*1000)+600).filter(t=>t<4000&&t+3000>0)
  if(pauses.length)summary.stops.push(l.id)
  const cue=l.events.find(e=>e.kind==='urge'&&e.at===w.at)
  study.push({kind:'peak',name:sec+' 秒 · 爆单 '+(i+1)+'/'+peaks.length,sec,number:i+1,total:peaks.length,rate:w.rate,
   curve:offsets,pauses,urge:cue?r.labels[cue.zone??0]:null})
  summary.peaks++
 }
}
function finish(){
 const g=new Game(core.LEVELS[98],1312,'challenge')
 assert.deepEqual(g.zones.map(z=>z.items.length),[5,5,0,0,0,0])
 assert(g.useProp('breath').ok);assert.equal(g.stallLeft,10);assert.equal(g.flowLeftTime,6)
 assert(g.useProp('helper').ok);assert.equal(g.helperLeft,5)
 assert.deepEqual(PROP_LIMIT,{breath:2,clear:1,helper:2});assert.equal(PROP_AD_LIMIT,2)
 assert.equal(summary.peaks,52);assert.equal(summary.vip,21);assert.equal(summary.repeat,9)
 return summary
}
module.exports={capture,intro,finish,code:'globalThis.StageRules={'+[propBadgeInfo,slamBannerCurve].map(f=>f.name+':'+f.toString()).join(',')+'};\n'}
