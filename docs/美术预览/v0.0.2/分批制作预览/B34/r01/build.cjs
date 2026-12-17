'use strict'
// 在仓库根目录执行。只向本校样目录导出数据与图层。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const r=require('../../B32/r01/render.cjs')
require('../../B33/r01/data.js')
const {Game}=require(path.resolve('assets/scripts/core/game.ts'))
const {getLevel}=require(path.resolve('assets/scripts/core/levels.ts'))
const {packPose}=require(path.resolve('assets/scripts/view/clayMotion.ts'))
const tracks=require(path.resolve('art-review/B04/v0.0.1/pressure/source/tracks.json'))
const write=(file,x)=>fs.writeFileSync(path.join(__dirname,file),x)
const files={},geometry={},cases={}
function fixture(id,level,title,critical,counts,initial=0){
 const g=new Game(getLevel(level),19,'challenge')
 g.score=initial;g.time=g.level.duration*.25;g.belt=[];g.spawnTimer=-30
 if(critical)g.overflow=g.overflowLimit-1
 if(counts)g.zones.forEach((z,i)=>z.items=Array.from({length:counts[i]},(_,j)=>({kind:'normal',zone:i,id:500+i*8+j})))
 const items=()=>g.zones.map(z=>z.items.length)
 const a=cases[id]={id,level,title,critical,initial,counts:items(),events:[],duration:1450,
   names:g.sortTheme.zones.map(z=>z.name),target:g.level.targetScore,theme:g.sortTheme.id,base:level+(critical?'c':'n')}
 let n=0
 function place(t,zone,kind='normal',cancel=false){
  const id=++n,p={id,zone,kind,progress:.25,dragging:true,revealed:true,graced:false,belt:0}
  g.belt.push(p);g.time=g.level.duration*.25+t/1000
  if(cancel){g.releaseToBelt(id);assert.equal(g.placed,0);g.setDragging(id,true)}
  const before=g.score,old=g.packs
  assert(g.place(id,zone).accepted)
  const pack=g.packs>old?g.packEvents.at(-1):null
  a.events.push({t,zone,kind,pack,points:g.score-before,combo:g.combo})
 }
 return {a,g,place}
}
for(const [key,title] of [['plain','普通发货'],['vip','VIP 发货'],['alert','危急发货']]){
 const {place}=fixture(key,56,title,key==='alert',[2,4,5,2,4,3],1620)
 place(400,2,key==='vip'?'vip':'normal')
}
const rush=fixture('rush',56,'第 56 关 · 三连包',true,[5,5,5,2,3,2],48630).a
rush.events=tracks.rush.events.filter(e=>e.pack).map(e=>({...e,t:e.t-1210+400,kind:e.pack.vipBonus?'vip':'normal'}))
rush.combo=11
assert.deepEqual(rush.events.map(e=>e.points),[2480,2440,3240])
rush.aim={zone:0,start:715,end:1130}
const peak=fixture('peak',99,'第 99 关 · 连续补件',false)
assert.deepEqual(peak.a.counts,[5,5,0,0,0,0])
for(let i=0;i<16;i++)peak.place(400+100*i,i%2,'normal',!i)
assert(peak.g.rushActive&&peak.g.placed===16&&peak.g.packs===4&&peak.g.belt.length===0)
assert.deepEqual(peak.g.zones.map(z=>z.items.length),[1,1,0,0,0,0])
for(let i=0;i<5;i++)peak.place(2620+i*135,0)
assert.equal(peak.g.packs,5);peak.a.duration=4180
cases.pair={...peak.a,id:'pair',title:'第 99 关 · 两列发货',events:peak.a.events.slice(0,2),duration:1450}
const mixed=fixture('edge',56,'合签边界 · 危急混组',true,[5,5,5,2,3,2])
mixed.place(400,0);mixed.g.overflow=0;mixed.place(650,1,'vip');mixed.place(651,2)
mixed.a.recovered=650;mixed.a.duration=1640
const poses=Array.from({length:481},(_,i)=>packPose(i/1000))
async function build(){
 await r.prepare()
 for(const win of r.windows){
  const id=win.id,geo=geometry[id]=B33.sizes[id].board
  for(const key of ['plain','rush','peak']){
   const test=cases[key],a=structuredClone(r.scenes.find(q=>q.key==='dense'))
   Object.assign(a,{level:test.level,theme:test.theme,target:test.target,score:0,combo:0,lanes:[[],[]],
    critical:test.critical,over:test.critical?2:0,clock:test.critical?'11s':test.level===99?'113s':'35s'})
   a.cols.forEach((c,i)=>Object.assign(c,{items:[],name:test.names[i],used:0,free:6,locked:false,active:false,wrap:false}))
   const file=id+'-'+test.base+'.webp'
   write('art/'+file,r.scene(a,win,true).c.toBuffer('image/webp',96))
   files[id+test.base]='art/'+file
  }
 }
 for(const theme of ['fresh','mega'])for(let zone=0;zone<6;zone++){
  const c=r.album(120,120,2);c.getContext('2d').clearRect(0,0,120,120)
  r.parcel(theme,{zone,variant:0,kind:'normal'},60,60,100,true)
  const n=theme+zone;write('art/'+n+'.png',c.toBuffer('image/png'));files[n]='art/'+n+'.png'
 }
 const root='../../../../../../art-review/'
 for(const k of ['body','flap','tape','label'])files['seal_'+k]=root+'B04/v0.0.1/seal/parts/'+k+'.png'
 for(const k of ['handle','block','ink','shadow'])files['seal_'+k]=root+'B03/v0.0.1/actor/stamp_'+(k==='ink'?'imprint':k)+'.png'
 files.crown=root+'B05/v0.0.1/crown/parts/crown.png'
 write('data.js','globalThis.B34='+JSON.stringify({geometry,files,cases,poses},(k,v)=>typeof v==='number'?+v.toFixed(5):v)+';\n')
 console.log(Object.values(cases).map(a=>[a.id,a.events.filter(e=>e.pack).map(e=>e.points+' / '+e.pack.multipliers.alert)]))
}
build()
