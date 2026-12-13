'use strict'
// Fixtures and receipts for the offline proofs. Only this builder reads game data.
const {assert,c,bench,out,json}=require('./base.cjs'),sharp=require('sharp')
const {Game,buildDailyLevel,relaxLevel,RELAX_TIERS,DAILY_THEMES,DAILY_WAVE_SECONDS,SCAN_DURATION,SCALE_DURATION,WRAP_DURATION,OVERFLOW_LIMIT,URGENT_RATIO}=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const {getSortTheme}=require('../../../../../assets/scripts/core/categories.ts')
const decor={
 region:{draw(g,o){bench.wall(g,o);bench.street(g,o)}},
 promo:require('../../afternoon/scene.cjs'),fresh:require('../../fresh/market/source/window.cjs'),
 mega:require('../../mega/source/window.cjs'),night:require('../../night/source/window.cjs')
}
// Each case is an illustrative mid-round snapshot. Item indices refer to B06 shelf order.
const samples={
 night_rush:   ['fragile',0,0,[1,3,2,1]],
 scan_mystery: ['obscured',2,0,[3,2,1,2]],
 heavy_express:['overweight',1,0,[2,2,1,3]],
 return_storm: ['return',1,0,[1,2,3,1]],
 dual_turbo:   ['normal',3,1,[2,1,3,4]],
 easy:         ['normal',0,0,[2,1]],
 mild:         ['large',1,0,[2,1,2]],
 brisk:        ['fragile',2,0,[1,2,1]]
}
function fixtures(){
 const seen={}
 for(let d=12;d<=16;d++){
  const a=buildDailyLevel('2026-12-'+d)
  seen[a.theme.id]=a
 }
 const all=DAILY_THEMES.map(r=>[r.id,seen[r.id]])
 for(const [i,{key}]of RELAX_TIERS.entries()){
  const next=RELAX_TIERS[(i+1)%RELAX_TIERS.length]
  all.push([key,{level:relaxLevel(key),seed:204,next:next.key,nextTitle:next.label}])
 }
 assert.deepEqual([DAILY_WAVE_SECONDS,SCAN_DURATION,SCALE_DURATION,WRAP_DURATION],[30,.6,.8,.4])
 return Object.fromEntries(all.map(([id,a])=>{
  const {level:lv,seed,dateKey,seedTag,next,nextTitle}=a,theme=lv.sortTheme
  const {id:level,label:title,zones:cols,slotsPerZone:rows,belts=1,packageMix:mix}=lv
  const [kind,z,lane,stock]=samples[id],mode=dateKey?'daily':'relax'
  const g=new Game(lv,seed,mode),labels=getSortTheme(theme).zones.slice(0,cols).map(q=>q.name+(theme==='region'?'区':''))
  assert(mix[kind]>0&&stock.length===cols&&lane<belts)
  const elapsed=dateKey?29:0
  g.time=elapsed
  const travel=g.beltTime,progress=.5
  let uid=142
  const box=(zone,kind='normal')=>({id:uid++,zone,kind,progress,belt:lane,dragging:false,graced:false,revealed:true,scanningLeft:0})
  for(const [i,q] of g.zones.entries()){
   q.items.length=0
   for(let n=0;n<stock[i];n++)q.items.push(box(i))
  }
  g.combo=3
  const b=box(z,kind)
  g.belt.push(b)
  if(kind==='overweight'){
   assert(g.weigh(b.id).ok)
   g.advanceScale(SCALE_DURATION)
  }else if(kind==='return')assert(g.disposeReturn(b.id).accepted)
  else assert(g.place(b.id,z).accepted)
  const bonus={points:g.score,combo:g.combo,packed:g.packs}
  assert(g.placed===1&&bonus.points>0)
  return [id,{id,title,mode,next,nextTitle,level,dateKey,seedTag,seed,theme,labels,cols,rows,belts,mix,kind,z,lane,stock,elapsed,
   travel,urgentRatio:URGENT_RATIO,limit:OVERFLOW_LIMIT,bonus,scale:!!mix.overweight,bin:!!mix.return}]
 }))
}
async function build(only){
 const data=fixtures(),pages={}
 await c.load()
 for(const env of Object.values(decor))await env.load?.()
 for(const [id,d]of Object.entries(data)){
  const set=pages[id]=[],relax=d.mode==='relax'
  for(const dim of c.spec){
   const o=c.config(dim,d.belts===2?56:d.cols===2?1:2)
   if(relax){
    const change=o.trayH-20*o.s
    o.tray+=change;o.trayH-=change;o.deskH+=change
   }
   const {W,H,s,tray,deskH}=o
   o.level=o.hud.level=d.level
   Object.assign(o.rack,{cols:d.cols,rows:d.rows,labels:d.labels,counts:d.stock})
   Object.assign(o.hud,{mode:d.mode,tier:d.title,combo:3,score:relax?630:1260,packed:relax?1:2,
    limit:d.limit,goal:0,seconds:d.elapsed,overflow:id==='dual_turbo'?2:0})
   for(const l of o.lanes){
    l.boxW=W*(o.twin?120:140)/1080;l.foot=l.cy+l.boxW*.4455
    l.order=[];l.positions=[];l.seconds=d.travel
   }
   const h=Math.min(52*s,deskH-7)
   o.scale=d.scale?[W/18,tray-5-h,W*450/1080,h]:null
   o.bin=d.bin?[W*570/1080,tray-5-h,W*450/1080,h]:null
   o.plate=id+'_'+o.id;o.sample=d;o.duration=3400
   const plate=c.canvas(W*3,H*3,g=>{
    g.scale(3,3)
    const evening=require('./evening.cjs')
    if(id==='night_rush')evening.draw(g,o)
    else if(id==='dual_turbo')evening.market(g,o)
    else decor[d.theme].draw(g,o)
    for(const lane of o.lanes)bench.track(g,o,lane)
    bench.desk(g,o)
    o.layout=c.shelf.rack(g,{...o.rack,labels:d.theme==='region'?d.labels:Array(d.cols).fill(''),counts:[],warn:false})
    if(d.scale)c.stand(g,'small_left',W*.829,tray-8*s,79*s,deskH-8)
    else if(d.bin)c.stand(g,'avatar',W*.157,tray-8*s,67*s,deskH-8)
    else bench.station(g,o,relax?'relax':'none')
    o.dock=relax?[]:bench.dock(g,o)
   })
   if(!only||id===only)out('plates/'+o.plate+'.webp',await sharp(plate.toBuffer('image/png')).resize(W*2).webp({quality:94,smartSubsample:true}).toBuffer())
   set.push(o)
  }
 }
 json('source/layouts.json',pages);json('checks/levels.json',data)
 console.log(Object.keys(data).length,'modes ×',c.spec.length,'screens')
}
module.exports={fixtures}
if(require.main===module)build(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})

