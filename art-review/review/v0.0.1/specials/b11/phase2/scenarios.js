;(function(root){
 'use strict'
 const f=root.SortFX
 const scenes={
  dispatch:{...f.scenes.dispatch,title:'首次发货与二连包',steps:[[360,'拿起'],[1200,'触底'],[1350,'合盖'],[1420,'拉带'],[1500,'压章'],[2180,'再放'],[3710,'二连包']]},
  relay:{title:'同列快速补位',duration:2220,steps:[[760,'打包'],[925,'新件进入'],[980,'补位'],[1050,'受力'],[1160,'再放'],[1230,'压实'],[1440,'归稳']]},
  many:{...f.scenes.many,title:'三列合签',steps:[[840,'东区'],[940,'西区'],[1040,'南区'],[1140,'主章'],[1300,'退场']]},
  rush:{title:'六列双带高峰',steps:[],duration:3200},
  retry:{title:'错放与回带重抓',duration:2300,steps:[[580,'对准'],[700,'放错'],[766,'回带'],[790,'重抓'],[1220,'改投'],[1520,'压章']]},
  cancel:{...f.scenes.cancel,title:'中断与回位'}
 }
 function sample(o,key,t,low){
  if(key!=='relay'&&key!=='retry')return f.snapshot(o,key,t,low)
  const m=f.controls(o,'manual')
  // Fixed preview inputs. Leave all placement, combo, speed and pack amounts to B04.
  if(key==='relay')m.boxes.forEach(b=>{b.col=0})
  function route(i,start,end,zone,again=false){
   if(t<start)return
   const s=Math.min(t,end)
   const b=m.boxes[i],e=f.returning(m,b,start)
   const from=again?f.returnPose(m,b,e,start,low):f.belt(m,b,start)
   const d=f.grab(m,i,start,from.x,from.y)
   const [x,y,w,h]=o.layout.cells[zone][m.counts[zone]]
   const k=Math.max(0,Math.min(1,(s-start)/(end-start))),u=k*k*(3-2*k)
   const tx=x+.5*w,ty=y+h*(m.counts[zone]===2?.88:.73)
   f.move(m,s,from.x+(tx-from.x)*u,from.y+(ty-from.y)*u)
   d.angle=.066*Math.sign(tx-from.x)*Math.sin(Math.PI*u)
   if(d.target>=0)d.entered=start+(end-start)*.36
   if(t>=end)f.release(m,end,false,low)
  }
  if(key==='relay'){
   route(2,220,760,0);route(0,800,980,0);route(1,1000,1160,0)
  }else{
   route(2,180,700,1);route(2,790,1220,0,true)
  }
  return m
 }
 function practice(o,same){
  const m=f.controls(o,'manual')
  for(const b of m.boxes){
   if(same)b.col=0
   b.start=[.84,.445,.05][b.i]
  }
  return m
 }
 function release(m,t,cancel,low){
  if(!m.drag)return
  const b=m.drag.b,result=f.release(m,t,cancel,low)
  if(result.points)m.boxes[b.i]={i:b.i,col:b.col,born:t+65,start:[.84,.445,.05][b.i]}
  // Preserve indices of active columns and the latest HUD state, discard expired drawings.
  if(m.events.length>32)m.events=m.events.filter((e,i,a)=>i===a.length-1||t-e.t<=1800)
  return result
 }
 async function open({layouts,imgs},win,load){
  const o=layouts.find(o=>o.id===win),im={}
  await Promise.all(Object.entries(imgs).filter(([id])=>!layouts.some(s=>s.id===id)||id===win)
   .map(async([id,url])=>{im[id]=await load(url)}))
  return {o,im,render(g,key,t,low,trial=null){
   const m=trial||sample(o,key,t,low)
   return {m,stats:f.render(g,im,m,t,low)}
  }}
 }
 root.B11Sort={scenes,sample,practice,release,open}
})(globalThis)
