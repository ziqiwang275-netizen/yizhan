'use strict'
// Only this build step reads the level definitions. Each sample uses a local
// test fixture. No scene, progress, user data or platform interface is loaded.
const assert=require('node:assert/strict'),sharp=require('sharp')
const {out,c,json,labels,items,bench}=require('./base.cjs')
const street=require('./window.cjs')
const {rows,timing}=require('./story.js')
const {Game,getLevel,relaxLevel}=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const {getSortTheme}=require('../../../../../assets/scripts/core/categories.ts')
const levelFor=n=>n===0?relaxLevel('brisk'):getLevel(n)
const simulator=l=>new Game(l,204,l.id===0?'relax':'challenge')
function receipt(id,zone,graced,wrong){
 const r=rows[id],g=simulator(levelFor(r.level))
 let uid=200
 const sample=(z,kind='normal')=>({id:uid++,kind,zone:z,progress:r.progress,belt:r.lane,dragging:false,graced:false,revealed:true,scanningLeft:0})
 for(const [i,z] of g.zones.entries()){
  z.items.length=0
  for(let n=0;n<r.stock[i];n++)z.items.push(sample(i))
 }
 g.combo=3
 const b=sample(zone)
 g.belt.push(b)
 if(wrong){
  const pick=g.place(b.id,(zone+1)%r.stock.length)
  assert(!pick.accepted&&pick.comboBroken&&g.combo===0)
  assert.equal(b.progress,r.progress)
  assert.equal(b.graced,false)
 }
 if(graced)g.releaseToBelt(b.id)
 const place=g.place(b.id,zone)
 assert(place.accepted&&place.packed===(r.stock[zone]+1===g.level.slotsPerZone))
 return {score:g.score,gain:place.gain,packed:g.packs,combo:g.combo,progress:b.progress,fast:place.fast}
}
function audit(){
 const zones=getSortTheme('mega').zones
 assert.deepEqual(zones.map(a=>a.name),labels)
 assert.deepEqual(zones.flatMap(a=>a.items.map(i=>i.name)),items.map(i=>i.name))
 const stages=[]
 for(const id of [...Array.from({length:19},(_,i)=>i+81),0]){
  const l=levelFor(id),belts=l.belts??1
  assert(l.sortTheme==='mega')
  assert.deepEqual([l.zones,l.slotsPerZone,belts],id?[6,6,2]:[3,4,1])
  stages.push({level:id,cols:l.zones,rows:l.slotsPerZone,belts,tier:l.label,scale:!!l.packageMix.overweight,
   bin:!!l.packageMix.return,seconds:l.duration,goal:l.targetScore,travel:simulator(l).beltTime})
 }
 const receipts={}
 for(const [id,r]of Object.entries(rows))receipts[id]=r.stock.map((_,i)=>({
   direct:receipt(id,i,false,false),back:receipt(id,i,true,false),
   wrongOnly:receipt(id,i,false,true),retry:receipt(id,i,true,true)}))
 return {labels,stages,receipts}
}
async function build(){
 const data=audit(),pages={},plates=new Set()
 await street.load()
 for(const [name,r]of Object.entries(rows)){
  const lv=data.stages.find(l=>l.level===r.level),relax=r.level===0
  const set=pages[name]=[]
  assert(lv.bin===!relax&&lv.scale===!relax)
  for(const dim of c.spec){
   const o=c.config(dim,relax?2:56)
   if(relax){
    const change=o.trayH-20*o.s
    o.tray+=change;o.trayH-=change;o.deskH+=change
   }
   const {W,H,s,tray,deskH}=o
   o.level=o.hud.level=lv.level
   Object.assign(o.rack,{cols:lv.cols,rows:lv.rows,labels:labels.slice(0,lv.cols),counts:r.stock})
   Object.assign(o.hud,{score:1260,combo:3,packed:2,seconds:lv.seconds-14,goal:lv.goal,overflow:0})
   if(relax)Object.assign(o.hud,{mode:'relax',tier:lv.tier,seconds:0})
   if(name==='finale')Object.assign(o.hud,{seconds:10,overflow:2,clockAge:125,warningAge:220})
   for(const l of o.lanes){
    l.boxW=W*(relax?140:120)/1080;l.foot=l.cy+l.boxW*.4455
    l.order=[];l.positions=[];l.seconds=lv.travel
   }
   const h=Math.min(52*s,deskH-7)
   o.scale=relax?null:[W/18,tray-5-h,W*450/1080,h]
   o.bin=relax?null:[W*570/1080,tray-5-h,W*450/1080,h]
   o.plate=(relax?'brisk_':'mega_')+o.id
   const plate=c.canvas(W*3,H*3,g=>{
    g.scale(3,3);street.draw(g,o)
    for(const lane of o.lanes)bench.track(g,o,lane)
    bench.desk(g,o)
    o.layout=c.shelf.rack(g,{...o.rack,labels:Array(lv.cols).fill(''),counts:[],warn:false})
    o.dock=relax?bench.station(g,o,'relax'):bench.dock(g,o)
   })
   if(!plates.has(o.plate))out('plates/'+o.plate+'.webp',await sharp(plate.toBuffer('image/png')).resize(W*2).webp({quality:96,smartSubsample:true}).toBuffer())
   plates.add(o.plate)
   const l=o.lanes[r.lane],w=l.boxW
   o.hero={x:W*(1010-r.progress*940)/1080,y:l.cy,w,h:w*.891}
   o.rewards=data.receipts[name];o.duration=timing(name).duration
   set.push(o)
  }
 }
 json('source/layouts.json',pages);json('checks/levels.json',data)
 console.log('plates',plates.size,'layouts',Object.values(pages).flat().length)
}
module.exports={audit}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
