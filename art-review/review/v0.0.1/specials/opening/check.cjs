'use strict'
const {data,view,frame,windows,assert,save,createCanvas}=require('./render.cjs')
const {hash}=require('../b13/phase3/source.cjs')
const sum={introSamples:0,routes:0,pairedFrames:0,tipSamples:0,motionSamples:0,oldOverlaps:0,oldMisplacedTimers:0,teaching:0,tipReleases:0,alarms:0,urgent:0,errors:[]}
const touch=([x,y,w,h],[a,b,c,d])=>x<a+c&&a<x+w&&y<b+d&&b<y+h
const types=new Set(),levels=[]
const g=createCanvas(1,1).getContext('2d')
const noop=()=>{},calls=new Set(['drawImage','fill','stroke','fillText','strokeText','fillRect','beginPath','arc','roundRect','rect','clip','clearRect','lineTo','moveTo','quadraticCurveTo','closePath','setLineDash'])
const probe=new Proxy(g,{get(o,k){if(calls.has(k))return noop;const v=o[k];return typeof v==='function'?v.bind(o):v},set(o,k,v){o[k]=v;return true}})
const xy=p=>[p.x,p.y,p.w,p.h+5]
async function main(){
 for(const [i,win]of windows.entries()){
  for(const r of Object.values(data.cases)){
   const v=await view(r.key,i),{o}=v.e,id=r.key+' '+win
   const fail=(ms,message)=>{if(sum.errors.length<25)sum.errors.push([id,ms,message]);types.add(message)}
   const times=new Set([0,95,150,177,252,1699,1700,2199,2200,4000,...r.belt.map(p=>p.birth)])
   if(r.lesson){
    const t=r.lesson.ms;times.add(t-1);times.add(t);times.add(t+95)
    assert(!Opening.pose(r,v.e,t-1))
    assert(Opening.pose(r,v.e,t))
    sum.teaching++
   }
   if(r.tip){
    for(const opt of [{alarm:true},{modal:true},{held:true}])assert(!Opening.pose(r,v.e,460,opt))
    assert.equal(Opening.pose(r,v.e,1700).alpha,1)
    assert.equal(Opening.pose(r,v.e,1950).alpha,.5)
    assert(!Opening.pose(r,v.e,2200));sum.tipReleases++
   }
   for(let t=0;t<=4000;t+=40)times.add(t)
   let hadOverlap=false,badBadge=false,urgent=false
   function validate(ms,a,old){
    const boxes=a.boxes
    for(const [j,p]of boxes.entries()){
     for(const b of boxes.slice(0,j))if(touch(p.rect,b.rect)){
      if(old)hadOverlap=true
      else fail(ms,'压件')
     }
     if(!p.badge)continue
     const [x,y,w,h]=p.badge
     if(!old){urgent=true;sum.urgent++}
     const shifted=!o.twin&&Math.abs(x+w/2-p.rect[0]-p.rect[2]/2)>1
     if(shifted||boxes.some(q=>q!==p&&(touch(q.rect,p.badge)||q.badge&&touch(q.badge,p.badge)))){
      if(old)badBadge=true
      else fail(ms,'秒牌位置')
     }
     if(!old&&(x<0||x+w>o.W||y<o.work||y+h>o.sy))fail(ms,'秒牌越界')
    }
    if(old)return
    sum.motionSamples++
    if(a.banner){
     sum.introSamples++
     const {x,y,w,h}=a.banner
     const bounds=[x,y-h*.27,w,h*1.27+7]
     if(a.note||[...o.layout.heads,...a.stock,...boxes.map(b=>b.rect)].some(t=>touch(t,bounds)))fail(ms,'开场牌遮挡')
     if(x<0||x+w>o.W||bounds[1]+bounds[3]>o.shelfEnd)fail(ms,'开场牌越界')
    }
    if(a.note){
     sum.tipSamples++
     const bounds=xy(a.note)
     const obstacles=[...o.layout.heads,...a.stock,...boxes.map(b=>b.rect),...boxes.map(b=>b.badge).filter(Boolean),a.target,o.scale,o.bin].filter(Boolean)
     if(obstacles.some(t=>touch(t,bounds)))fail(ms,'遮挡')
     if(a.note.y<o.sy||a.note.y+a.note.h+5>o.shelfEnd)fail(ms,'提示越界')
    }
   }
   for(const ms of times){
    validate(ms,Opening.render(probe,v,ms,{probe:true,oldPitch:true}),true)
    validate(ms,Opening.render(probe,v,ms,{probe:true}),false)
   }
   if(hadOverlap)sum.oldOverlaps++
   if(badBadge)sum.oldMisplacedTimers++
   if(urgent)sum.alarms++
   const at=r.lesson?4000:r.tip?1500:3350
   const a=frame(v,at),b=frame(v,at,true)
   const state=c=>{const {t,paused,boxes,stock,meter}=c.state;return {t,paused,boxes,stock,meter}}
   assert.deepEqual(state(a),state(b),id)
   assert.equal(a.state.boxes.length,r.belt.filter(p=>p.birth<=a.state.t).length)
   assert.deepEqual([a.width,a.height],win.split('x').map(Number))
   assert.equal(a.state.meter.pause[2],48)
   const minimal=frame(v,at,false,1,true)
   if(a.state.note){
    const n=a.state.note,aa=Buffer.from(a.data()),bb=Buffer.from(minimal.data())
    let changed=0
    const permitted=[xy(n)]
    if(r.lesson)permitted.push(a.state.boxes.find(p=>p.id===r.lesson.id).rect,a.state.target)
    const regions=permitted.filter(Boolean).map(([x,y,w,h],j)=>{
     const d=j?6:1
     return [Math.floor(x)-d,Math.floor(y)-d,Math.ceil(x+w)+d,Math.ceil(y+h)+d]
    })
    for(let y=0;y<o.H;y++){
     const offset=y*o.W*4,end=offset+o.W*4
     if(aa.subarray(offset,end).equals(bb.subarray(offset,end)))continue
     for(let x=0;x<o.W;x++){
      const idx=offset+4*x
      if(aa.readUInt32LE(idx)===bb.readUInt32LE(idx))continue
      const region=regions.findIndex(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)
      if(region<0)fail(at,'提示影响其他区域')
      if(region===0)changed++
     }
    }
    assert(changed>0,id)
   }else assert.equal(hash(a.data()),hash(minimal.data()))
   levels.push({key:r.key,win,at,boxes:a.state.boxes.length,paused:a.state.paused,oldOverlap:hadOverlap,oldTimer:badBadge})
   a.width=b.width=minimal.width=1
   sum.pairedFrames++;sum.routes++
   if(sum.routes%24===0)global.gc?.()
  }
  console.log(win,sum.routes,sum.errors.length)
 }
 assert.equal(sum.routes,428);assert.equal(sum.teaching,36);assert.equal(sum.tipReleases,264)
 console.log(sum,types)
 assert.deepEqual(sum.errors,[])
 save('checks.json',JSON.stringify({summary:sum,levels},null,2)+'\n')
}
main().catch(e=>{console.error(String(e.stack).slice(-1500));process.exitCode=1})
