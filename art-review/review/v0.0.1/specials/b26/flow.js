'use strict'
;((root)=>{
 const U=UI17,R=Routes17,{ids,routes}=Training18
 const steps=routes.map(([n,title])=>({n,id:'L'+n,title}))
 const result={id:'slip',title:'练习回执',note:'只列出本轮已经完成的练习。分数和奖励沿用各自的独立样本。'}
 function preset(id='home'){
  const u=R.preset(id)
  if(['home','levels'].includes(id))Object.assign(u,{chapter:1,levelProfile:'new'})
  u.visits=[]
  return u
 }
 async function load(id,i,read,make,u=preset(id),keep){
  const slip=id==='slip'
  const v=await R.load(slip?'home':id,i,read,make,u,keep)
  const ui=v.ui20
  // Keep B20's transition clock and B18's session owner. Only swap rendered
  // layers in this instance. B23 normally freezes the clock for side-by-side viewing.
  if(['home','game','results'].includes(v.kind)){
   const pair=Studio23.prepare({...v,ui20:null})
   Object.assign(v,pair.next,{ui20:ui})
   if(v.art){
    v.art.o={...v.o,actor:v.art.e.o.actor}
    if(v.art.im.scanZone0&&v.art.im.region0&&v.practice?.n===14)v.art.im.scanZone0=v.art.im.region0
    v.game.materials={...pair.prev.game.materials,...v.parts}
   }
  }
  if(slip){
   v.rig=await Actor24.load(read)
   Object.assign(v,{kind:'slip',id,page:result})
   ui.start('receipt')
  }
  if(v.practice){
   Motion25.activate(v)
   const next=steps[ids.indexOf(id)+1]
   v.nextLabel=next?'第 '+next.n+' 关 · '+next.title:'查看练习回执'
  }
  if(keep){
   for(const key of ['clock','time','paused','trial','expanded','resumed','message','hint','warn','until'])v[key]=keep[key]
   ui.cancel()
  }
  return v
 }
 function slip(g,v){
  const {s,W,H,inset,bottom}=v.o,{visits}=v.u
  const {round,text,green,ink,muted,light,drawKey}=U
  const top=inset+43,high=H-bottom-top,scale=Math.min(s,high/524)
  const y=top+(high-scale*524)/2
  v.home.draw(g,0,true,new Map())
  round(g,0,0,W,H,0,'#143930a8')
  g.save()
  g.translate((W-scale*360)/2,y);g.scale(scale,scale)
  const dy=6*v.ui20.remaining('receipt')
  g.translate(0,dy)
  round(g,11,5,338,446,23,'#61381577')
  Clay.tile(g,v.parts,'paper',10,0,340,445)
  text(g,'分拣练习回执',34,40,23,194,ink,'left',.55)
  text(g,'完成 '+visits.length+' / '+steps.length+' 站',34,77,18,180,green,'left')
  AchaiResult.draw(g,v.rig.im,'win',Actor24.resultTime('win',v.clock,v.low),219,8,112,v.low)
  round(g,26,108,308,33,11,green)
  for(const [title,x]of [['关卡',58],['练习内容',145],['发货',234],['放偏',297]])text(g,title,x,124,15,83,light)
  for(const [i,{id,title,n}] of steps.entries()){
   const item=visits.find(a=>a.id===id),y=156+i*26
   if(i%2===0)round(g,26,y-12,308,25,7,'#efdfbc84')
   for(const [str,x,w]of [[n,58,47],[title,145,104],[item?item.packs+' 包':'—',234,55],[item?item.misses+' 次':'—',297,53]]){
    text(g,str,x,y,14,w,!item?'#806c55':x===234?green:ink)
   }
  }
  text(g,'只记录本轮练习，取消拖动不计放偏',180,420,13,300,muted)
  g.restore()
  const rect=(x,w)=>[(W-scale*360)/2+x*scale,y+460*scale,w*scale,55*scale]
  drawKey(g,v,'home',rect(12,142),'回到首页','mint',17)
  drawKey(g,v,'restartTour',rect(165,183),'再练一轮','coral',19)
 }
 function paint(g,v){
  if(v.kind==='slip'){
   v.targets=[]
   g.save();slip(U.unified(g,v),v);g.restore()
   return
  }
  if(v.home){
   v.time=v.clock%10800
   v.review.pose=Actor24.lobby('idle',v.time,v.low)
  }
  if(v.kind==='results'){
   const a=v.base.a
   a.live={...a.live,low:v.low,actorTime:Actor24.resultTime(v.data.pose,v.clock,v.low)}
  }
  return U.paint(g,v)
 }
 function record(v){
  const {practice:c,u}=v
  if(!c||c.s.phase!=='done'||c.recorded)return
  c.recorded=true
  const start=c.n===56?SortMotion.frame(v.art,1160,true).packed:0
  const item={id:v.id,packs:c.frame.packed-start,misses:c.s.misses}
  u.visits=u.visits.filter(a=>a.id!==v.id).concat(item)
 }
 function perform(v,k){
  if(v.pending)return
  const t=v.targets.find(t=>t.id===k),{u,practice:c}=v
  if(v.kind==='slip'){
   if(!t)return
   if(k==='restartTour'){u.visits=[];return 'L1'}
   if(k==='home'){u.chapter=1;u.levelProfile='new';return 'home'}
   return
  }
  if(c&&k==='nextDrill'&&t&&c.s.phase==='done'){
   record(v)
   return ids[ids.indexOf(v.id)+1]||'slip'
  }
  if(v.kind==='home'&&k==='start'&&u.mode==='challenge'){
   u.chapter=1;u.levelProfile='new';u.visits=[]
  }
  if(v.id==='props'&&k==='returnDrill'&&u.rehearsal)return u.rehearsal.id
  const route=U.perform(v,k)
  if(route==='home')delete u.rehearsal
  return route
 }
 function advance(v,dt){
  if(v.kind==='game'&&!v.practice&&!v.paused&&!v.trial&&!v.scene.motion){
   v.time=Math.min(v.scene.end,v.time+dt)
  }
  const route=U.advance(v,dt)
  if(v.practice?.s.phase==='done'&&!v.practice.recorded){
   v.practice.frame=v.practice.setup().f
   record(v)
  }
  return route
 }
 function awake(v){
  const a=v.trial
  return v.ui20.active||v.pending||v.until||!v.low&&(
   v.kind==='home'||(v.kind==='results'||v.kind==='slip')&&v.clock<2100)||
   !v.paused&&(v.practice?.moving()||a&&!a.modal&&(a.stall||a.pack&&a.clock-a.pack.time<1300)||
    v.kind==='game'&&!v.practice&&!a&&!v.scene.motion&&v.time<v.scene.end)
 }
 root.Tour26={load,paint,perform,advance,awake,preset,steps}
})(globalThis)
