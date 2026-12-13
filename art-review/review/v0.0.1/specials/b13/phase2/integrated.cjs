'use strict'
// Cross-test the new textures with the new plate compositor in the same draw pass.
const {fs,path,assert,embedded,reference,poses}=require('./daily/trace.cjs')
const {load,manifest}=require('./daily/load.cjs')
const {load:backdrop,compare}=require('./workshop/check.cjs')
const {entries}=require('./workshop/manifest.json')
const {bind}=require('./workshop/draw.js')
const {createCanvas}=require('@napi-rs/canvas')
const {label}=require('../../../../../B01/v0.0.1/foundation/source/kit.cjs')
const loc=f=>path.join(__dirname,f)
async function open(entry,all=false){
 const marker={},layers=await backdrop(entry),d=await load(entry.id,entry.window,marker,all)
 return {render:bind(d,entry,layers,marker),o:d.o}
}
function renderAt(o,scale){
 const c=createCanvas(o.W*scale,o.H*scale)
 const g=c.getContext('2d');g.scale(scale,scale)
 return {c,g}
}
function proof(o,before,after,t){
 const {W,H,id,sample}=o
 const c=createCanvas(2*W+48,H+96),g=c.getContext('2d')
 g.fillStyle='#13352e';g.fillRect(0,0,c.width,c.height)
 label(g,sample.title,16,26,21,'heading','#fffae9','left')
 label(g,id.replace('x',' × ')+'    /    '+t+' ms',c.width-16,26,17,'body','#afe6cd','right')
 for(const [i,screen]of [before,after].entries()){
  const x=16+(W+16)*i
  label(g,i?'优化后    /    按题加载与分层绘制':'优化前    /    同一时刻',x,60,16,'heading',i?'#a3ebce':'#ffcd87','left')
  g.drawImage(screen,x,80)
 }
 fs.mkdirSync(loc('proof'),{recursive:true})
 fs.writeFileSync(loc('proof/'+sample.id+'_'+id+'.png'),c.toBuffer('image/png'))
}
async function run(){
 const {im}=await reference(embedded()),checks=[]
 for(const e of entries){
  const [core,full]=await Promise.all([open(e,false),open(e,true)]),{o}=core
  const plan=manifest.scenes.find(r=>r.id===e.id&&r.window===e.window)
  const a=renderAt(o,1),b=renderAt(o,1)
  const row={id:e.id,window:e.window,samples:0,core:0,low:0,paused:0,measures:[]}
  const keyframe=({heavy_express:2130,scan_mystery:615,night_rush:1630,return_storm:1470,dual_turbo:1950})[e.key]
  for(const [i,[t,low,state]] of [...poses(o,true),[keyframe,false,{}]].entries()){
   const slim=i<plan.coreFrames
   const prev=globalThis.ModesFX.render(a.g,im,o,e.key,t,low,state)
   const current=(slim?core:full).render(b.g,t,low,state)
   assert.deepEqual(current,prev,e.source+' '+t)
   row.samples++;row.core+=Number(slim);row.low+=Number(low);row.paused+=Number(current.stage==='pause')
   if(i===plan.frames)proof(o,a.c,b.c,t)
   if(i===0||i===plan.frames||(!low&&[0,650,1450,1700,1750,2350,2750,3400].includes(t))||(low&&t===1650)||(state.stage==='pause'&&state.press==='restart'&&state.push===1)){
    const diff=compare(a.c,b.c)
    row.measures.push({ms:t,low,stage:current.stage,...diff})
    assert(diff.mae<5&&diff.over24<.035&&diff.alpha===0,JSON.stringify({key:e.source,t,diff}))
   }
  }
  assert.equal(row.core,140);assert(row.paused&&row.low&&row.samples===plan.frames+1)
  assert(fs.existsSync(loc('proof/'+e.key+'_'+o.id+'.png')))
  checks.push(row)
 }
 const measures=checks.flatMap(r=>r.measures),total=k=>checks.reduce((n,t)=>n+t[k],0)
 const report={scenes:checks.length,frames:total('samples'),core:total('core'),low:total('low'),pause:total('paused'),
  comparisons:measures.length,worstMAE:Math.max(...measures.map(m=>m.mae)),worstOver24:Math.max(...measures.map(m=>m.over24)),checks}
 fs.writeFileSync(loc('integrated.json'),JSON.stringify(report,null,2)+'\n')
 console.log({...report,checks:undefined})
}
module.exports={open}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
