'use strict'
const {assert,windows,createCanvas,fs,local,hash,save,json,csv,refs}=require('./common.cjs')
const {load,entry,m,scenes,frame,draw,candidate,diff,files}=require('./render.cjs')
function budget(list){
 const total=k=>list.reduce((a,f)=>a+m.textures[f][k],0)
 return {bytes:total('bytes'),rgba8:total('rgba8')}
}
async function main(){
 await load(true)
 if(!global.gc)require('node:v8').setFlagsFromString('--expose_gc')
 const collect=global.gc||require('node:vm').runInNewContext('gc')
 const routes={},assets={},results=[],resolution=[['底图','复用场景','窗口','分件数','原字节','分件字节','原RGBA8','分件RGBA8','原SHA256','计数']]
 const costs=[['轨道','窗口','分件数','字节','解码RGBA8','双倍画布RGBA8','图集切片与动效画布RGBA8','一倍MAE','双倍MAE','低动效一倍MAE','低动效双倍MAE']]
 // Trace property reads and draw passes without rasterizing the same large textures at each tick.
 const noop=()=>{}
 const probe=new Proxy(createCanvas(1,1).getContext('2d'),{
  get(o,k){if(['drawImage','stroke','fill','fillText','strokeText','fillRect','strokeRect'].includes(k))return noop
   return typeof o[k]==='function'?o[k].bind(o):o[k]},
  set(o,k,v){o[k]=v;return true}
 })
 for(const ref of refs){
  const f=ref[1],src=fs.readFileSync(local(f)),desk=f.includes('/desk')
  const uses=m.entries.filter(e=>(desk?e.desk:e.source)===f)
  const base=[...new Set(uses.flatMap(e=>e.parts.filter(p=>!!p.desk===desk).map(p=>p.file)))],b=budget(base)
  assert.equal(+ref[7],src.length)
  assert(base.length>1&&b.rgba8<=+ref[8],f+' decoded budget '+b.rgba8+' / '+ref[8])
  resolution.push([f,uses.map(e=>e.group+'-'+e.family).join(' | '),uses[0].window,base.length,src.length,b.bytes,+ref[8],b.rgba8,hash(src),ref[2].startsWith('保留参考')?'本轮拆层':'B13 已处理，仅回归'])
 }
 csv('resolution',resolution)
 for(const [id,s]of Object.entries(scenes)){
  const times=new Set([s.ms,s.duration,...s.steps.map(r=>r[0])])
  for(let t=0;t<s.duration;t+=16)times.add(t)
  for(const [i,win]of windows.entries()){
   collect()
   const e=entry(id,i),seen=new Set(),ink=new Set()
   const trace=new Proxy(files,{get(o,k){assert(o[k],String(k));seen.add(k);return o[k]}})
   let particles=0
   for(const low of [false,true])for(const ms of times){
    const a=draw.render(candidate,m,trace,e,s,ms,low,probe,{ink})
    const count=a.particles??a.stats?.particles??0
    particles=Math.max(particles,count)
    assert(count<=12&&(!low||!count),id+' particles '+count+' '+ms)
   }
   const wind=ink.has('wind')?[...new Set(Object.values(e.wind.refs))]:[]
   const core=[...seen].filter(f=>!wind.includes(f))
   const cards={}
   const checks=[]
   const stages=s.group==='modes'?['play','entry','pause','end']:['play']
   for(const stage of stages.slice(1)){
    const need=new Set()
    const overlay=new Proxy(files,{get(o,k){assert(o[k],String(k));seen.add(k);need.add(k);return o[k]}})
    for(const low of [false,true])for(const ms of (stage==='pause'?times:[stage==='entry'?0:s.duration])){
     draw.render(candidate,m,overlay,e,s,ms,low,probe,{ink,stage})
    }
    cards[stage]=[...need].sort()
   }
   for(const [item]of (s.items||[]).entries())for(const ms of [s.first,s.land+300]){
    draw.render(candidate,m,trace,e,s,ms,false,probe,{ink,item})
   }
   for(const stage of stages)
   for(const low of [false,true])for(const scale of [1,2]){
    const a=frame(id,i,scale,{low,stage,wind:false}),b=frame(id,i,scale,{low,stage,old:true})
    assert.deepEqual(a.stats,b.stats)
    const delta=diff(a,b)
    assert(delta.mae<3&&!delta.alpha,JSON.stringify({id,win,delta}))
    a.width=1;b.width=1
    checks.push({low,scale,stage,...delta})
   }
   if(s.group!=='modes')for(const f of seen)if(!core.includes(f)&&!wind.includes(f))core.push(f)
   const list=[...seen].sort(),cost=budget(list)
   for(const f of list)assets[f]=m.textures[f]
   const name=id+'_'+i
   const atlas=m.data[e.group].atlas
   const scratch=(atlas?Object.entries(atlas.sprites).filter(([k])=>/^(symbol|plaque|parcel)/.test(k)).reduce((b,[,[,,w,h]])=>b+w*h*4,0):e.o.sample.kind==='large'?264*220*4:0)
   const windBuffer=wind.length?e.wind.anchor.box[2]*e.wind.anchor.box[3]*36*(e.theme==='mega'?2:1):0
   routes[name]={id,win,files:list,core:core.sort(),wind,cards,...cost,scratch:scratch+windBuffer,windBuffer,passes:[...ink],canvas:e.W*e.H*16}
   costs.push([id,win,list.length,cost.bytes,cost.rgba8,e.W*e.H*16,scratch+windBuffer,...checks.slice(0,4).map(v=>v.mae)])
   results.push({name,times:times.size*2,particles,checks})
  }
  console.log(id)
 }
 const ids=Object.keys(assets)
 assert.equal(new Set(ids.map(f=>assets[f].sha256)).size,ids.length)
 for(const f of ids){
  assert(!f.includes('/plates/')&&!f.includes('/proof/'))
  assert.equal(hash(fs.readFileSync(local(f))),assets[f].sha256)
 }
 const gallery={...m,textures:assets,keys:Object.fromEntries(Object.entries(m.keys).map(([k,v])=>[k,Object.fromEntries(Object.entries(v).filter(([,f])=>assets[f]))])),scenes,routes}
 save('gallery.js','globalThis.DispatchGallery='+JSON.stringify(gallery)+';\n')
 json('delivery',{assets,routes})
 csv('textures',[['路径','来源','宽','高','字节','RGBA8','SHA256'],...ids.map(f=>{const a=assets[f];return [f,a.origin,a.width,a.height,a.bytes,a.rgba8,a.sha256]})])
 csv('budgets',costs)
 const summary={routes:results.length,frames:results.reduce((a,b)=>a+b.times,0),checks:results.flatMap(t=>t.checks).length,
  maxMAE:Math.max(...results.flatMap(t=>t.checks.map(d=>d.mae))),textures:ids.length,...budget(ids),
  peak:Math.max(...Object.values(routes).map(a=>a.rgba8)),peakAll:Math.max(...Object.values(routes).map(a=>a.rgba8+a.scratch+a.canvas))}
 json('verification',{summary,results});console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
