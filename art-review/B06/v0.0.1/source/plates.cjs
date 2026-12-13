'use strict'
// Only this build step reads the level definitions. Each sample uses a local
// test fixture. No scene, progress, user data or platform interface is loaded.
const assert=require('node:assert/strict'),sharp=require('sharp')
const {src,out,c,json,labels}=require('./base.cjs')
const bench=require('../../../B03/v0.0.1/source/bench.cjs')
const afternoon=require('../afternoon/scene.cjs')
const {rows,timing}=require('./story.js')
const {Game,getLevel}=require('../../../B04/v0.0.1/pressure/source/core.cjs')
const {getSortTheme}=require('../../../../assets/scripts/core/categories.ts')
function receipt(id,graced,wrong){
 const r=rows[id],g=new Game(getLevel(r.level),204)
 let uid=200
 const sample=(z,kind='normal')=>({id:uid++,kind,zone:z,progress:r.progress,belt:0,dragging:false,graced:false,revealed:true,scanningLeft:0})
 for(const [i,z] of g.zones.entries()){
  z.items.length=0
  for(let n=0;n<r.stock[i];n++)z.items.push(sample(i))
 }
 g.combo=3
 const b=sample(r.z,id==='dense'?'urgent':id==='reveal'?'obscured':'normal')
 g.belt.push(b)
 if(wrong){
  const pick=g.place(b.id,(r.z+1)%r.stock.length)
  assert(!pick.accepted&&pick.comboBroken&&g.combo===0)
  assert.equal(b.progress,r.progress)
  assert.equal(b.graced,false)
 }
 if(graced)g.releaseToBelt(b.id)
 const place=g.place(b.id,r.z)
 assert(place.accepted&&place.packed===(id==='four'))
 return {score:g.score,gain:place.gain,packed:g.packs,combo:g.combo,progress:b.progress,fast:place.fast}
}
function audit(){
 const promo=getSortTheme('promo').zones.map(a=>a.name)
 assert.deepEqual(promo.slice(0,5),labels)
 const stages=[]
 for(let id=21;id<=40;id++){
  const l=getLevel(id)
  assert(l.sortTheme==='promo'&&l.belts===1)
  assert(l.zones===(id<36?4:5)&&l.slotsPerZone===(id<26?4:5))
  stages.push({level:id,cols:l.zones,rows:l.slotsPerZone,belts:l.belts,scale:!!l.packageMix.overweight,
   urgent:!!l.packageMix.urgent,seconds:l.duration,goal:l.targetScore,travel:new Game(l,204).beltTime})
 }
 const receipts={}
 for(const [id,r]of Object.entries(rows)){
  assert.equal(labels[r.z],r.name)
  receipts[id]={direct:receipt(id,false,false),back:receipt(id,true,false),
   wrongOnly:receipt(id,false,true),retry:receipt(id,true,true)}
 }
 return {labels,stages,receipts}
}
async function build(){
 const data=audit(),pages={},built=new Map()
 await c.load();await afternoon.load()
 for(const [name,r] of Object.entries(rows)){
  const lv=data.stages[r.level-21]
  if(!built.has(lv.level)){
   const set=[]
   for(const dim of c.spec){
    const o=c.config(dim,r.level),{W,H,s,tray,deskH}=o,l=o.lanes[0]
    Object.assign(o.rack,{cols:lv.cols,rows:lv.rows,labels:labels.slice(0,lv.cols),counts:[]})
    Object.assign(o.hud,{score:1260,combo:3,packed:2,seconds:lv.seconds-14,goal:lv.goal})
    l.boxW=W*(name==='dense'?.116:140/1080);l.foot=l.cy+l.boxW*.4455
    l.order=[];l.positions=[];l.seconds=lv.travel
    const h=Math.min(52*s,deskH-7)
    o.scale=lv.scale?[W/18,tray-5-h,W*450/1080,h]:null
    o.actor={x:W*(lv.scale?.823:.145),bottom:tray-6*s,w:(lv.scale?85:104)*s,h:deskH+2*s}
    const plate=c.canvas(W*3,H*3,g=>{
     g.scale(3,3)
     afternoon.draw(g,o)
     bench.track(g,o,l);bench.desk(g,o)
     if(!lv.scale){
      c.stand(g,'tape',W*.766,tray-7*s,61*s,Math.min(55*s,deskH-12))
      c.stand(g,'stamp',W*.899,tray-6*s,39*s,Math.min(59*s,deskH-11))
     }
     o.layout=c.shelf.rack(g,{...o.rack,labels:Array(lv.cols).fill(''),warn:false})
     o.dock=bench.dock(g,o)
    })
    o.plate='p'+lv.level+'_'+o.id
    out('plates/'+o.plate+'.webp',await sharp(plate.toBuffer('image/png')).resize(W*2).webp({quality:96,smartSubsample:true}).toBuffer())
    set.push(o)
   }
   built.set(lv.level,set)
  }
  pages[name]=built.get(lv.level).map(p=>{
   const o=structuredClone(p),l=o.lanes[0],w=l.boxW
   o.hero={x:o.W*(1010-r.progress*940)/1080,y:l.cy,w,h:w*.891}
   o.rack.counts=r.stock;o.rewards=data.receipts[name]
   o.duration=timing(name).duration
   return o
  })
 }
 json('source/layouts.json',pages);json('checks/levels.json',data)
 console.log('plates',built.size*c.spec.length,'shots',Object.keys(pages).length)
}
module.exports={audit}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
