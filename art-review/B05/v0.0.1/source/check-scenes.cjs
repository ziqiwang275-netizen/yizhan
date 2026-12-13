'use strict'
// Offline replay only. Observe the actual canvas calls as well as returned state.
const assert=require('node:assert/strict')
const {isDeepStrictEqual}=require('node:util')
const {load,frame,layouts,tracks,createCanvas,fx,im,out}=require('./render.cjs')
const {build}=require('../rules/record.cjs')
const {level,clips}=tracks
const extras={
 teach:[0,640,650,2640],manual:[3287,3288,3454,3455],partial:[3097],
 flow:[2750],auto:[4530],late:[4780],blocked:[0,1770,2390,2400,2590,2760]
}
function timeline(q){
 const when=k=>q.events.find(e=>e.kind===k)?.t
 const land=when('land'),unlock=when('unlock'),wrap=when('wrap')
 const lead=['late','flow'].includes(q.id)?100:200
 return [...new Set([land-10,land,wrap??unlock-level.wrapMs,unlock-lead,unlock-10,unlock,unlock+340,
   q.duration,...extras[q.id]])].sort((a,b)=>a-b)
}
function canvas(o){
 const c=createCanvas(o.W,o.H),g=c.getContext('2d')
 const draw=g.drawImage.bind(g),fill=g.fillText.bind(g)
 const names=new Map(Object.entries(im).map(([k,v])=>[v,k]))
 const sprites=[],labels=[]
 g.drawImage=(img,...args)=>{sprites.push(names.get(img));draw(img,...args)}
 g.fillText=(s,...args)=>{labels.push(s);fill(s,...args)}
 return {c,g,sprites,labels}
}
function pickChecks(o,q){
 const s=q.frames[0],list=s.boxes.map(b=>({id:b.id,x:o.W*(1010-940*b.p)/1080})).sort((a,b)=>a.x-b.x)
 const y=o.lanes[0].cy,r=o.W*94/1080
 let count=0
 const test=(x,Y,id)=>{assert.equal(fx.pick(o,s,x,Y)?.id,id);count++}
 for(const [i,item] of list.entries()){
   const {x,id}=item
   test(x,y,id);test(x,y+r-1,id);test(x,y+r+1,undefined)
   if(i===0)continue
   const prev=list[i-1],mid=(prev.x+x)/2
   // Both hit disks include the two test points. The nearer parcel must win.
   assert(mid-prev.x+1<r)
   test(mid-1,y,prev.id);test(mid+1,y,id)
 }
 return count
}
function checkHUD(labels,s){
 const at=labels.indexOf('目标 '+level.goal)
 assert(at>0&&labels.slice(0,at).join('')===String(s.score),'rendered score or goal')
 assert(labels.includes(s.combo?s.combo+' 连击':'连击'))
 assert(labels.includes('已打包 '+s.packed))
 assert(labels.includes('第 '+level.id+' 关'))
 const timer=labels.indexOf('s')
 assert(timer>1&&labels.slice(timer-2,timer).join('')===String(Math.ceil(s.seconds)),'clock')
 assert.equal(labels.some(t=>t.includes('狂热 ×2')),s.flowLeft>0)
}
function crop(g,[x,y,w,h]){
 return g.getImageData(Math.round(x),Math.round(y),Math.round(w),Math.round(h)).data
}
function skyPixels(data){
 let n=0
 for(let i=0;i<data.length;i+=4)if(data[i+2]>data[i]+40&&data[i+2]>170)n++
 return n
}
function change(a,b){
 let n=0
 for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>50)n++
 return n
}
function replay(o,q,reduced,screen,report){
 const {c,g,sprites,labels}=screen,{id,zone:z}=q
 const event=k=>q.events.find(e=>e.kind===k)
 const land=event('land'),pack=event('pack'),unlock=event('unlock'),wrap=event('wrap')
 const [x,y,w,h]=o.layout.cells[z][land.row],b=o.layout.boxW
 const parcel=[x+(w-b)/2,y+h-1-b*.891,b,b*.891]
 const [u,v,d,m]=o.layout.heads[z],badge=[u,v,d*.28,m]
 const t0=wrap?.t??unlock.t-level.wrapMs
 const start=unlock.t-(id==='flow'?level.wrapMs/2:level.wrapMs)
 const timeline=report.clips[id].timesMs
 let before,ink
 for(const t of timeline){
   try{
     sprites.length=0;labels.length=0
     const {s,stats}=frame(o,id,t,reduced,1,c)
     const age=t-unlock.t,locked=t>=land.t&&age<0,done=age>=0
     assert.equal(s.t,Math.floor(t/level.step)*level.step)
     assert.equal(s.score,(t>=land.t?land.points:0)+(done&&pack?pack.points:0))
     assert.equal(s.packed,Number(!!pack&&done))
     assert.equal(s.locked,locked)
     assert.equal(s.wrapping,locked&&t>=t0&&!!wrap)
     assert.equal(s.counts[z],pack&&done?0:land.row+Number(t>=land.t))
     assert.equal(s.overflow,0)
     if(id==='partial'&&done)assert(s.zones[z].at(-1).wrapped)
     checkHUD(labels,s)
     if(s.tutorial){
       assert.equal(s.seconds,q.frames[0].seconds)
       assert(labels.includes('时停'))
       if(locked)assert.equal(s.autoLeft,level.rescueMs)
     }
     if(id==='blocked'&&t>=2400&&t<2650)assert(labels.includes('先加固，再放件'))
     if(t===unlock.t)assert(labels.includes(unlock.source==='auto'?'自动加固完成':pack?'已加固，发货！':'已加固，继续放件'))
     const held=t>=650&&t<1450?q.pkg:id==='blocked'&&t>=1770&&t<2590?event('reject').id:null
     assert.equal(stats.held,held)
     assert.equal(stats.guide,s.tutorial)
     const progress=Math.min(1,Math.max(0,(s.t-start)/(unlock.t-start)))
     assert(Math.abs(stats.progress-progress)<1e-6,'wrap fraction')
     assert.equal(sprites.includes('lock'),locked)
     assert.equal(sprites.includes('check_cream'),done&&age<580)
     if(locked)assert.equal(sprites.includes('fragSleeve'),progress>0)
     const stamp=!!pack&&!reduced&&age>=238&&age<405
     assert.equal(stats.stamp,stamp)
     for(const k of ['seal_handle','seal_block'])assert.equal(sprites.includes(k),stamp)
     if(pack&&age===0&&!reduced)assert(sprites.includes('wrapped'+z))
     if(!pack||!done)assert(!sprites.includes('seal_ink'))
     // All sampled pack bursts lie in the first 105 ms of the full 8-piece burst.
     // The partial shelf keeps its parcel and shows just two glints at 47 ms.
     const expected=reduced?0:pack?(age>=300&&age<=405?8:0):(age===47?2:0)
     assert.equal(stats.particles,expected)
     report.frames++
     report.stampFrames+=Number(stamp)
     if(reduced)report.reducedFrames++
     report.maxParticles=Math.max(report.maxParticles,stats.particles)
     const [a,j,r,k]=stats.pause
     assert(a>=0&&a+r<=o.W&&j+k<=o.H&&r>=44&&k>=44)
     for(const [,top,,height]of [o.wx,o.dy])assert(j>=top+height,'platform capsule')
     if(t===land.t)ink=skyPixels(crop(g,parcel))
     if(age===-10){
       before=crop(g,badge)
       const gain=(skyPixels(crop(g,parcel))-ink)/(Math.round(b)*Math.round(b*.891))
       assert(gain>.12,'blue sleeve coverage '+gain)
       report.minFilmGain=Math.min(report.minFilmGain,gain)
     }
     if(age===0){
       const delta=change(before,crop(g,badge))
       assert(delta>110,'unchanged lock/check pixels')
       report.minBadgePixelsChanged=Math.min(report.minBadgePixelsChanged,delta)
       report.unlockPairs++
     }
     assert.equal(g.getTransform().a,1);assert.equal(g.globalAlpha,1)
   }catch(e){throw Error([o.id,id,reduced?'low':'full',t,e.stack].join(' / '))}
 }
}
async function main(){
 const truth=build()
 assert(isDeepStrictEqual(truth,tracks),'game.json no longer agrees with the current game core')
 await load()
 const report={source:'rules/record.cjs + source/render.cjs',coreMatch:true,
   layouts:layouts.map(o=>o.id),frames:0,reducedFrames:0,stampFrames:0,maxParticles:0,pickTests:0,
   unlockPairs:0,minFilmGain:1,minBadgePixelsChanged:Infinity,clips:{}}
 for(const q of Object.values(clips)){
   const finish=q.events.find(e=>e.kind==='unlock'),pack=q.events.find(e=>e.kind==='pack')
   const expected={teach:146,manual:146,partial:13,flow:583,auto:146,late:146,blocked:146}
   assert.equal(finish.source,['auto','late'].includes(q.id)?'auto':'manual')
   assert.equal(q.frames.at(-1).score,expected[q.id])
   assert.equal(!!pack,q.id!=='partial')
   if(pack)assert.equal(pack.t,finish.t)
   report.clips[q.id]={timesMs:timeline(q),unlockMs:finish.t,by:finish.source,finalScore:expected[q.id],packed:!!pack}
 }
 const count=Object.values(report.clips).reduce((n,q)=>n+q.timesMs.length,0)*layouts.length*2
 assert(count<600)
 assert.equal(layouts.length,4);assert.equal(Object.keys(clips).length,7)
 for(const o of layouts){
   const screen=canvas(o)
   for(const q of Object.values(clips)){
     report.pickTests+=pickChecks(o,q)
     for(const reduced of [false,true])replay(o,q,reduced,screen,report)
   }
 }
 assert.equal(report.frames,count)
 assert.equal(report.unlockPairs,56)
 report.minFilmGain=Number(report.minFilmGain.toFixed(4))
 out('scene-checks.json',JSON.stringify(report,null,2)+'\n')
 const {clips:_,...summary}=report
 console.log(summary)
}
main().catch(e=>{console.error(e);process.exitCode=1})
