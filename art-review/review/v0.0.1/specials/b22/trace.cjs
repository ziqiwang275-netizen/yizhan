'use strict'
// Count file inputs to the independent reviewer, separately from recommended exports.
const {createCanvas,render,assert}=require('../b20/source.cjs')
const {loadImage}=require('@napi-rs/canvas')
const {LEVELS}=require('../../../../B04/v0.0.1/pressure/source/core.cjs')
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp')
const root=path.resolve(__dirname,'../../../../..')
const save=(f,v)=>fs.writeFileSync(path.join(__dirname,f),JSON.stringify(v,null,1)+'\n')
const previews=path.join(__dirname,'../b21/screens')
const inputs={},pages=[],levels=[],scenes=[]
const pool=new Map()
let active
async function read(f){
 const abs=path.resolve(__dirname,'../b17',f),file=path.relative(root,abs).split(path.sep).join('/')
 assert(file.startsWith('art-review/'),file)
 active.add(file)
 if(!pool.has(file))pool.set(file,loadImage(abs))
 const img=await pool.get(file)
 inputs[file]??={w:img.width,h:img.height,bytes:fs.statSync(abs).size}
 return img
}
async function sample(id,i,key,u){
 active=new Set()
 const v=await Routes17.load(id,i,read,createCanvas,u)
 v.ui20.cancel()
 if(key&&v.art)assert.equal(v.art.r.key,key)
 const c=render(v,false,i===1&&!key?2:1)
 if(!key&&i===1){
  const modes={}
  if(v.kind==='home')for(const mode of ['challenge','daily','relax']){
   v.u.mode=mode
   const trial=render(v,false,1)
   modes[mode]=v.targets.map(t=>t.label);trial.width=1
  }
  pages.push({id,title:v.page.title,group:v.page.group,note:v.page.note,kind:v.kind,controls:v.targets.map(t=>t.id),modes})
  await sharp(c.toBuffer('image/png')).resize(540).webp({quality:91}).toFile(path.join(previews,id+'.webp'))
 }
 c.width=1
 scenes.push({id:key?'open-'+key:id,win:OpeningData.windows[i],files:[...active].sort()})
}
;(async()=>{
 fs.mkdirSync(previews,{recursive:true})
 for(const l of LEVELS){
  const r=OpeningData.cases['L'+l.id]
  const q=Routes17.Q.data.levels.chapters.flatMap(ch=>ch.levels).find(t=>t.id===l.id)
  assert.deepEqual([r.level,r.goal,r.seconds,r.cols,r.topic,r.type,q.targetScore],[l.id,l.targetScore,l.duration,l.zones,l.sortTheme,l.type,l.targetScore])
  levels.push({id:l.id,chapter:l.chapter,mode:r.type,topic:r.topic,title:r.title,cols:r.cols,lanes:r.lanes,seconds:r.seconds,goal:r.goal,labels:r.labels,practice:Training18.ids.includes(r.key)})
 }
 assert.equal(levels.length,99)
 for(let i=0;i<4;i++){
  for(const p of Routes17.pages)await sample(p.id,i)
  for(const r of Object.values(OpeningData.cases)){
   const id=r.mode==='challenge'?'selected':r.mode==='daily'?'tournament':'relax'
   const u=Routes17.preset(id)
   if(id==='selected')u.level=r.level
   else if(id==='tournament')u.daily=r.key
   else u.tier=r.key
   await sample(id,i,r.key,u)
  }
  pool.clear();global.gc?.();console.log(OpeningData.windows[i],scenes.length)
 }
 save('trace.json',{inputs,scenes})
 save('../b21/pages.json',pages);save('../b21/levels.json',levels)
})().catch(e=>{console.error(e);process.exitCode=1})
