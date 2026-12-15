'use strict'
const {load,render,json}=require('./source.cjs'),assert=require('node:assert/strict')
const {preset,M,Q}=Routes17
const report={openings:0,chapters:0,details:0,pages:0,changed:[],uncovered:[]}
async function prove(id,i,u){
 const v=await load(id,i,u)
 v.trace=(g,s)=>{for(const c of s)if(!B17Face.chars.includes(c))report.uncovered.push(c)}
 render(v,false,1).width=1
 if(v.kind==='game'){
  assert(v.targets.some(t=>t.id==='pause'))
  v.paused=true;render(v,false,1).width=1
  assert.deepEqual(v.targets.map(a=>a.id),['resume',v.art.r.mode==='relax'?'switch':'retry','back'])
 }
 if(v.kind==='catalog'&&u.detail)assert.deepEqual(v.targets.map(a=>a.id),['close'])
 global.gc?.()
 return v
}
;(async()=>{
 const u=preset('levels')
 for(const d of Object.values(Q.data.results)){
  const lv=OpeningData.cases['L'+d.level]
  if(d.mode==='challenge'&&lv.goal!==d.goal)report.changed.push({id:d.level,previous:d.goal,goal:lv.goal})
 }
 for(let i=0;i<4;i++){
  for(const [key,r]of Object.entries(OpeningData.cases)){
   const page=r.mode==='daily'?'tournament':r.mode==='relax'?'relax':'selected'
   await prove(page,i,{...u,level:r.level,daily:key,tier:key});report.openings++
  }
  for(let ch=1;ch<=10;ch++){
   const v=await prove('levels',i,{...u,chapter:ch})
   assert.equal(v.targets.filter(t=>t.id.startsWith('lv')).length,ch===10?9:10);report.chapters++
  }
  for(const filter of ['all','normal','special','weird']){
   const size=M.catalog.entries.filter(a=>filter==='all'||a.category===filter).length
   for(let page=0;page<Math.ceil(size/12);page++){
    await prove('book',i,{...u,filter,page});report.pages++
   }
  }
  for(const e of M.catalog.entries)for(const profile of ['all','none']){
   await prove('book',i,{...u,profile,page:Math.floor((e.no-1)/12),selected:e.id,detail:true})
   report.details++
  }
  console.log(i,'OK')
 }
 assert.deepEqual(report.uncovered,[])
 console.log(report);json('routes',report)
})().catch(e=>{console.error(e,report);process.exitCode=1})
