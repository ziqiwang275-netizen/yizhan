'use strict'
const {assert,windows,createCanvas,fs,local,hash,save,json,csv,rows,proof}=require('./common.cjs')
const {load,entry,m,scenes,frame,draw,candidate,source,diff,files}=require('./render.cjs')
function budget(list){
 const total=k=>list.reduce((a,f)=>a+m.textures[f][k],0)
 return {bytes:total('bytes'),rgba8:total('rgba8')}
}
async function main(){
 await load()
 const refs=rows('references').filter(r=>r[0]==='B04')
 const routes={},assets={},results=[],resolution=[['底图','用途','场景','窗口','底景部件','原字节','分层字节','原RGBA8','分层RGBA8','原SHA256']]
 const costs=[['轨道','窗口','分件数','字节','解码RGBA8','双倍画布RGBA8','一倍MAE','双倍MAE','低动效一倍MAE','低动效双倍MAE']]
 const probe=createCanvas(1,1).getContext('2d')
 for(const e of m.entries){
  const f=source(e),ref=refs.find(r=>r[1]===f),src=fs.readFileSync(local(f))
  assert.equal(+ref[7],src.length)
  assert.equal(ref[2].startsWith('保留参考'),e.group!=='six')
  const base=[...new Set(e.parts.map(p=>p.file))],b=budget(base)
  if(e.group!=='six')assert(b.rgba8<=+ref[8],f+' exceeds source decoded budget')
  resolution.push([f,e.group==='six'?'B13 已拆，仅回归':'本轮拆层',e.group,e.window,base.length,src.length,b.bytes,+ref[8],b.rgba8,hash(src)])
 }
 assert.equal(resolution.length,17)
 for(const [id,s]of Object.entries(scenes))for(const [i,win]of windows.entries()){
  const e=entry(id,i),seen=new Set(),trace=new Proxy(files,{get(o,k){assert(o[k],String(k));seen.add(k);return o[k]}})
  const times=new Set([s.ms,s.duration,...s.steps.map(r=>r[0])])
  for(let t=0;t<s.duration;t+=16)times.add(t)
  let tickets=0,particles=0
  for(const low of [false,true])for(const ms of times){
   const a=draw.render(candidate,m,trace,e,id,ms,low,probe)
   tickets=Math.max(tickets,a.tickets);particles=Math.max(particles,a.particles)
   assert(a.tickets<=2&&a.particles<=(s.group==='first'?30:36))
   if(low)assert.equal(a.particles,0)
  }
  const checks=[]
  for(const low of [false,true])for(const scale of [1,2]){
   const a=frame(id,i,scale,{low}),b=frame(id,i,scale,{low,old:true})
   assert.deepEqual(a.stats,b.stats)
   const delta=diff(a,b)
   assert(delta.mae<3&&!delta.alpha,JSON.stringify({id,win,delta}))
   checks.push({low,scale,...delta})
  }
  const list=[...seen].sort(),cost=budget(list)
  for(const f of list)assets[f]=m.textures[f]
  const name=id+'_'+i
  routes[name]={id,win,files:list,...cost,canvas:e.W*e.H*16}
  costs.push([id,win,list.length,cost.bytes,cost.rgba8,e.W*e.H*16,...checks.map(v=>v.mae)])
  results.push({name,times:times.size*2,tickets,particles,checks})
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
 csv('resolution',resolution);csv('budgets',costs)
 const summary={routes:results.length,frames:results.reduce((a,b)=>a+b.times,0),checks:results.flatMap(t=>t.checks).length,
  maxMAE:Math.max(...results.flatMap(t=>t.checks.map(d=>d.mae))),textures:ids.length,...budget(ids),
  peak:Math.max(...Object.values(routes).map(a=>a.rgba8))}
 json('verification',{summary,results});console.log(summary)
 for(const id of ['dispatch','flow','wave','rush']){
  const show=createCanvas(1620,1000),g=show.getContext('2d')
  g.fillStyle='#10352f';g.fillRect(0,0,1620,1000)
  let x=16
  for(const [i,win]of windows.entries()){
   const c=frame(id,i)
   g.fillStyle='#ace9ce';g.font='bold 20px sans-serif';g.fillText(win.replace('x',' × '),x,32)
   g.drawImage(c,x,50);x+=c.width+20
  }
  proof(id,show)
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
