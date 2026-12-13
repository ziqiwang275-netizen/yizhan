'use strict'
const {fs,path,file,local,rel,assert,sharp,rgba,cut,verifyEdge,hash,unique,rows,windows,createCanvas,loadImage,json,read,proof,art}=require('./common.cjs')
const {ui,route,manifest,init,reference,inspect,open,gallery}=require('./samples.cjs')
const {diff}=require('./probe.cjs'),candidate=require('./candidate.js')
globalThis.B07Draw=require('./draw.js');globalThis.DialogFX=ui.dialogs.fx
require('./gallery.js')
const q=globalThis.B07Gallery,report=read('delivery'),parents=read('../final/selection').base
const {label}=art('B01','foundation/source/kit.cjs')
const metrics={images:0,atlasMatches:0,groups:{},recomposed:0,alphaDifferences:0,targets:0,perWindow:{},comparisons:[],events:0}
const gap=([x,y,w,h],[u,v,r,t])=>Math.max(x-u-r,u-x-w,y-v-t,v-y-h)
function geometry(e,targets){
 const {inset,bottom,wx,dy}=e.safe
 const m=metrics.groups[e.group]??={minW:Infinity,minH:Infinity,minGap:Infinity,targets:0}
 for(const [i,t] of targets.entries()){
  const [x,y,w,h]=t.rect,limit=e.group==='results'?44:48
  assert(x>=0&&x+w<=e.W+.001&&y>=inset&&y+h<=e.H-bottom+.001&&w>=limit&&h>=limit,JSON.stringify([e.source,t]))
  assert([wx,dy].every(r=>gap(t.rect,r)>0))
  m.minW=Math.min(m.minW,w);m.minH=Math.min(m.minH,h)
  for(const prior of targets.slice(0,i))m.minGap=Math.min(m.minGap,gap(prior.rect,t.rect))
  assert(m.minGap>=7.999)
  metrics.targets++;m.targets++
 }
}
async function files(){
 const ids=Object.keys(report.assets)
 assert.equal(new Set(ids.map(f=>report.assets[f].sha256)).size,ids.length)
 assert.deepEqual(q.entries,manifest.entries)
 assert.deepEqual(q.inputs,report.inputs);assert.deepEqual(q.renderSets,report.renderSets)
 const onDisk=fs.readdirSync(file('textures'),{recursive:true}).filter(f=>f.endsWith('.webp')).map(n=>rel(file('textures/'+n)))
 assert.deepEqual(onDisk.sort(),ids.filter(f=>report.assets[f].origin==='B07').sort())
 for(const f of ids){
  const t=report.assets[f],buf=fs.readFileSync(local(f))
  assert(!f.includes('/plates/')&&!f.includes('/proof'))
  assert.equal(hash(buf),t.sha256,f)
  const {width,height}=await sharp(buf).metadata()
  assert.deepEqual([width,height,buf.length,width*height*4],[t.width,t.height,t.bytes,t.rgba8])
  assert(Math.max(width,height)<=2048,f)
  if(manifest.textures[f]){
   verifyEdge(await rgba(buf),{x:2,y:2,w:width-4,h:height-4,id:f},2,true)
  }
  if(!t.origin.startsWith('B07'))assert(parents.some(r=>r.file===f&&r.sha256===t.sha256),f)
  metrics.images++
 }
 const sources=unique(q.entries.map(e=>e.source))
 assert.deepEqual(sources.sort(),rows('references').filter(r=>r[0]==='B07').map(r=>r[1]).sort())
 for(const e of q.entries){
  assert.equal(hash(fs.readFileSync(local(e.source))),e.sha256)
  const all=unique(e.parts.map(p=>p.file))
  for(const name of ['bytes','rgba8'])assert.equal(e[name],all.reduce((s,id)=>s+report.assets[id][name],0))
  assert(e.bytes<e.beforeBytes&&e.rgba8<e.beforeRGBA8)
  for(const p of e.parts){
   const {width,height}=manifest.textures[p.file]
   assert.deepEqual(p.src,[2,2,width-4,height-4])
   const [x,y,w,h]=p.dst
   assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=e.W&&y+h<=e.H)
  }
 }
 for(const [key,{file:f,resident:r}] of Object.entries(q.inputs))if(r){
  const [x,y,w,h]=r.src,raw=cut(await rgba(local(r.file)),{x,y,w,h})
  assert(raw.equals((await rgba(local(f))).data),key)
  metrics.atlasMatches++
 }
 const own=parents.filter(t=>t.kind==='B07')
 assert(own.every(t=>ids.includes(t.file)));metrics.originalB07=own.length
}
const compareArea=(a,b,rect,s=1)=>{
 const [x,y,w,h]=rect.map(n=>Math.floor(n*s))
 const get=c=>Buffer.from(c.getContext('2d').getImageData(x,y,w,h).data)
 return get(a).equals(get(b))
}
function changes(i,frames){
 const find=(k)=>frames.get('dialogs/'+k)
 for(const pair of [['burst','saved'],['dailyBurst','dailySaved']]){
  const [before,after]=pair.map(find),d=q.chart[pair[1]+'_'+windows[i]].d
  assert.deepEqual(before.e.board.counts,after.e.board.counts)
  assert.equal(after.e.board.queue,'empty');assert.equal(d.stallLeft,6)
  const {o}=q.chart[pair[1]+'_'+windows[i]],{cy,boxW}=o.lanes[0]
  // The clerk's cap overlaps the bottom rail and moves out of alarm on revival.
  // Check the whole cabinet without the actor, then every occupied AND empty cell with the actor.
  assert(compareArea(before.paint({actor:true}),after.paint({actor:true}),[0,o.sy,o.W,o.shelfEnd-o.sy]))
  for(const rect of [...o.layout.heads,...o.layout.cells.flat()])assert(compareArea(before.c,after.c,rect))
  assert(!compareArea(before.c,after.c,[0,cy-boxW/2,o.W,boxW]))
  const empty=after.paint({queue:true})
  assert(Buffer.from(empty.data()).equals(Buffer.from(after.c.data())))
  metrics.events++
 }
 const first=find('challenge')
 for(const key of ['clearUsed0','clearUsed2','clearUsed3','helperUsed','breathUsed']){
  const item=find(key),{o,d}=q.chart[key+'_'+windows[i]],r=d.receipt
  for(const [j,rows]of o.layout.cells.entries()){
   const changed=r.prop==='clear'&&j===r.zone
   assert.equal(item.e.board.counts[j],changed?0:first.e.board.counts[j])
   for(const [n,rect]of rows.entries())assert.equal(!compareArea(first.c,item.c,rect),changed&&n<first.e.board.counts[j],key)
  }
  const {cy,boxW}=o.lanes[0]
  assert(compareArea(first.c,item.c,[0,cy-boxW*.5,o.W,boxW]))
  for(const v of d.dock){
   const orig=first.e.board.dock.find(t=>t.id===v.id)
   assert.equal(v.amount,orig.amount-Number(r.prop===v.id))
   assert.equal(!compareArea(first.c,item.c,v.rect),v.id===r.prop,key+'/'+v.id)
  }
  metrics.events++
 }
}
function sheet(i,views){
 const [w,h]=windows[i].split('x').map(Number),W=3*w+80,H=h+184
 const c=createCanvas(W,H),g=c.getContext('2d')
 g.fillStyle='#10352f';g.fillRect(0,0,W,H)
 const text=(str,x,y,size=18,color='#edfff6',align='left')=>label(g,str,x,y,size,'heading',color,align)
 text('驿站不慌   /   选关到结算',24,37,28)
 text('B07    ·    '+w+' × '+h+'    ·    1×',W-24,37,19,'#ace9ce','right')
 const picks=[
  [2,32,45],[9,18,50],[6,27,51],[4,39,56]
 ][i]
 for(const [j,n] of picks.entries()){
  const x=24+j*(w+16),a=gallery[n]
  text(['选关','弹窗','结算'][j],x,87,19,'#ffda8b')
  text(a.name,x+60,87,17,'#edfff6','left')
  g.drawImage(views[n],x,111,w,h)
 }
 text('原坐标关卡卡片   /   独立工位与货件   /   纸单、奖励和阿柴分层',24,H-36,17,'#ace9ce')
 text('离线美术校样',W-24,H-36,17,'#ace9ce','right')
 proof(windows[i],c)
}
async function windowCheck(i){
 const loaded={},views=[],frames=new Map(),seen=new Set()
 await open(i)
 const keys=unique(gallery.flatMap((a,n)=>candidate.files(q,n,i)))
 for(const f of keys)loaded[f]=await loadImage(local(f))
 for(const [n,a] of gallery.entries()){
  const id=n+'_'+i,{e}=route(a,i),d=report.demand[id]
  assert.deepEqual(candidate.files(q,n,i).sort(),[...d.files].sort())
  const view=candidate.bind(q,n,i,loaded,createCanvas)
  assert.equal(e.source,view.e.source)
  seen.add(e.source)
  const paint=(hide={},mode='base')=>{
   const c=createCanvas(e.W,e.H)
   view.render(c.getContext('2d'),{mode,hide})
   return c
  }
  for(const scale of [1,2]){
   const c=createCanvas(e.W*scale,e.H*scale),g=c.getContext('2d')
   g.scale(scale,scale)
   const {info,passes}=view.render(g)
   const {c:old,...ref}=reference(a,i,scale)
   assert.deepEqual(info,ref,id)
   assert.deepEqual(info.targets,d.targets)
   assert.equal(passes,info.stage==='pick'?1+info.b.counts.filter(Boolean).length:1)
   const v=diff(c,old)
   assert.equal(v.alpha,0,id)
   assert(v.mae<=3,JSON.stringify({id,scale,v}))
   metrics.comparisons.push({id,scale,...v});metrics.recomposed++
   if(scale===1){
    geometry(e,info.targets);views[n]=c
    if(e.group==='dialogs'&&!frames.has('dialogs/'+e.key))frames.set('dialogs/'+e.key,{c:paint(),e,paint})
   }
  }
 }
 for(const [pose,idle] of [[60,0],[61,2],[62,9],[63,18],[64,18],[65,26],[66,45],[67,45],[68,45]]){
  const a=report.demand[pose+'_'+i],b=report.demand[idle+'_'+i]
  // Before the sheet has unfolded, the reward target is present but cannot be claimed.
  const expected=pose===66?b.targets.map(t=>t.act==='double'?{...t,enabled:false}:t):b.targets
  if(pose===66)assert(b.targets.some(t=>t.act==='double'&&t.enabled))
  assert.deepEqual(a.targets,expected)
  assert(!Buffer.from(views[pose].data()).equals(Buffer.from(views[idle].data())))
  metrics.feedback=(metrics.feedback||0)+1
 }
 changes(i,frames)
 sheet(i,views)
 assert.equal(seen.size,25)
 metrics.perWindow[windows[i]]={presets:views.length,sources:seen.size}
 console.log(windows[i],metrics.recomposed,metrics.targets)
}
async function main(){
 await files()
 await init()
 for(const i of windows.keys())await windowCheck(i)
 const evidence=read('comparison')
 assert.deepEqual(evidence.map(t=>t.id).sort(),q.entries.map(e=>[e.group,e.key,e.window].join('/')).sort())
 assert(evidence.every(t=>!t.alpha&&t.mae<=3))
 metrics.dynamicIdentical=evidence.filter(v=>v.live?.changed===0).length
 assert.equal(metrics.dynamicIdentical,64)
 assert.equal(metrics.targets,report.summary.targets)
 metrics.worstMean=Math.max(...metrics.comparisons.map(v=>v.mae))
 metrics.worstChannel=Math.max(...metrics.comparisons.map(v=>v.max))
 json('checks',metrics)
 const {comparisons,...out}=metrics
 console.log(out)
}
main().catch(e=>{console.error(e);process.exitCode=1})
