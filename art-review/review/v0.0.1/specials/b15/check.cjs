'use strict'
const {load,save,createCanvas}=require('./render.cjs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const M=SortMotion,P=SortPaint
const stats={scenes:M.scenes.length,windows:OpeningData.windows,atHz:{20:0,30:0,60:0},pairs:0,clocks:0,receipts:0,renders:0,peakParticles:0,errors:[]}
const state=f=>[f.score,f.combo,f.overflow,f.packed,f.chain,f.stock,f.lock?.z,f.stopped,f.hand?.zone,f.boxes.map(b=>[b.id,b.left,b.p])]
function inspect(v,t,low){
 const f=M.frame(v,t,low),a=P.measure(v,f),{W,H,layout:L}=v.o
 const test=(yes,name)=>{if(!yes&&stats.errors.length<15)stats.errors.push([v.id,W,H,t,low,name])}
 for(const r of a.clocks){
  stats.clocks++
  test(!a.faces.some(b=>P.overlaps(b,r)),'clock vs parcel')
  test(!a.clocks.some(b=>b!==r&&P.overlaps(b,r)),'clock vs clock')
  test(!L.heads.some(b=>P.overlaps(b,r)),'clock vs header')
  test(!f.hand||!P.overlaps(a.avoid[0],r),'clock vs finger')
  test(r[0]>=0&&r[0]+r[2]<=W&&r[1]>=v.o.work&&r[1]+r[3]<=v.o.shelfEnd,'clock bounds')
 }
 const loose=f.boxes.filter(b=>b!==f.hand?.b&&b!==f.back?.b)
 for(const b of f.boxes)if(b.clock){
  const [x,y]=M.mid(b.clock)
  test(Math.hypot(b.pos.x-x,b.pos.y-y)<68,'detached dial')
 }
 for(const b of loose)test(!loose.some(c=>c!==b&&P.overlaps(P.bounds(c.pos),P.bounds(b.pos))),'pitch')
 if(f.hand)test(!L.heads.some(b=>P.overlaps(b,P.bounds(f.hand.b.pos))),'held vs header')
 if(v.id===99){
  test(f.stopped===(t>=600&&t<3600),'stall')
  test(f.score===(t>=12600?200:0),'group')
  test(f.boost===(t>=3600),'speed')
 }
 if(v.id===73)test(!f.packed&&!f.score,'lock skips')
 if(v.id===56&&t>=1410&&t<2170)test(f.score===56790&&f.packed===16&&f.chain===3,'triple')
 if(v.id===4)test(!!f.lock===(t>=2150&&t<2150+v.s.wrap),'wrap')
 if(v.id===1&&t>=780&&t<2160)test(Math.abs(f.boxes[0].p-.32)<.0001,'grace once')
 return f
}
async function run(){
 for(const [i,win] of OpeningData.windows.entries()){
  for(const s of M.scenes){
   const v=await load(s.id,i)
   const {W,H}=v.o
   const res=v.paths.map(p=>[p,v.files[p].width,v.files[p].height])
   const bytes=res.reduce((a,[,w,h])=>a+w*h*4,0)
   const maxSide=Math.max(...res.flatMap(([,w,h])=>[w,h]))
   assert(maxSide<=2048)
   ;(stats.textures??=[]).push({win,id:s.id,count:res.length,maxSide,decoded:bytes,canvas:W*H*16})
   const critical=[...s.marks,...s.marks.map(t=>t+40),s.end]
   const times=new Set([...critical,...Array.from({length:Math.floor(s.end/10)+1},(_,k)=>k*10)])
   for(const hz of [20,30,60]){
    const hzTimes=Array.from({length:1+Math.floor(s.end*hz/1000)},(_,k)=>Math.round(k*1000/hz))
    for(const t of hzTimes)times.add(t)
    stats.atHz[hz]+=hzTimes.length
    if(s.id===56){
     for(const [start,end]of [[1210,1290],[1510,1550],[1550,1830]]){
      assert(hzTimes.map(t=>1210+P.stampTime(t-1210,1000/hz)).some(t=>t>=start&&t<end),'missed contact interval')
     }
    }
   }
   for(const t of times){
    const a=inspect(v,t,false),b=inspect(v,t,true)
    assert.deepEqual(state(a),state(b),s.id+' at '+t);stats.pairs++
   }
   const canvas=createCanvas(v.o.W,v.o.H),g=canvas.getContext('2d')
   const hashes=new Map()
   for(const t of critical.concat([...critical].reverse()))for(const low of [false,true]){
    const f=M.frame(v,t,low)
    g.clearRect(0,0,v.o.W,v.o.H)
    const report=P.draw(g,v,f)
    stats.renders++;stats.peakParticles=Math.max(stats.peakParticles,report.particles)
    assert(report.leads<=1&&report.particles<=(low?0:f.overflow>=v.r.limit-1?6:10))
    if(report.ticket){stats.receipts++;assert(!report.avoid.some(a=>P.overlaps(a,report.ticket.rect)))}
    if(s.id===56&&t===1510){
     assert.equal(report.ticket.sum,8160)
     assert.equal(f.lock.z,3);assert.equal(f.hand.b.kind,'urgent');assert.equal(f.crew,3)
     assert.equal(f.overflow,v.r.limit-1)
    }
    const k=t+'-'+low,hash=crypto.createHash('sha256').update(canvas.data()).digest('hex')
    if(hashes.has(k))assert.equal(hash,hashes.get(k),s.id+' '+k)
    hashes.set(k,hash)
   }
   canvas.width=1;global.gc?.()
  }
  console.log(win,stats.pairs,stats.errors.slice(0,2))
 }
 console.log({...stats,textures:stats.textures.length});assert.deepEqual(stats.errors,[])
 save('checks.json',JSON.stringify(stats,null,2)+'\n')
}
run().catch(e=>{console.error(e);process.exitCode=1})
