'use strict'
globalThis.Act=(()=>{
 const clamp=x=>Math.min(1,Math.max(0,x)),ramp=(t,a,b)=>.5-.5*Math.cos(Math.PI*clamp((t-a)/(b-a)))
 const beat=(t,a,b,c,d)=>ramp(t,a,b)-ramp(t,c,d)
 // 所有时间均为毫秒。角色只消费发货事件，绝不生成结算、得分或声音。
 const clips={
  idle:['首页 · 等客',10800,1895,[[0,'待机'],[1895,'眨眼'],[3180,'动耳'],[6780,'抱紧'],[7660,'收尾']]],
  hug:['首页 · 接箱',2150,890,[[180,'看箱'],[495,'收爪'],[890,'抬角'],[1350,'落稳'],[1520,'摆尾']]],
  look:['局内 · 看来件',2100,540,[[90,'转眼'],[240,'转头'],[540,'跟随'],[940,'拖动'],[1670,'回正']]],
  send:['局内 · 单笔发货',1420,600,[[400,'发货'],[543,'蓄力'],[600,'压爪'],[740,'抬头'],[1110,'落稳']]],
  chain:['局内 · 三笔合签',1650,885,[[400,'首笔'],[500,'第二笔'],[600,'第三笔与落章'],[885,'摆尾'],[1260,'收尾']]],
  alarm:['局内 · 危急发货',2050,600,[[250,'警报'],[600,'压爪'],[1280,'解除'],[1380,'松肩'],[1480,'恢复']]],
  cut:['局内 · 中断再接',2320,910,[[600,'压爪'],[695,'警报打断'],[910,'教学让位'],[1230,'回位'],[1640,'再次压爪'],[2050,'落稳']]],
  dual:['局内 · 双设备',1600,600,[[0,'让位'],[600,'合签'],[740,'再抓'],[1200,'退场']]],
  win:['通关 · 举回执',2100,555,[[170,'看单'],[555,'亮单'],[910,'睁眼'],[1780,'定格']]],
  loss:['失利 · 扶箱正帽',2320,960,[[0,'箱歪'],[480,'扶稳'],[960,'触帽'],[1130,'正帽'],[1530,'收爪']]],
  rest:['收工 · 伸懒腰',2300,910,[[180,'吸气'],[680,'伸展'],[1090,'停顿'],[1730,'放下']]]
 }
 const kind=k=>['idle','hug'].includes(k)?'home':['win','loss','rest'].includes(k)?'result':'desk'
 const events={send:[400],chain:[400,500,600],alarm:[400],dual:[400,500,600],cut:[400,1440]}
 function sample(k,t,low=false){
  const type=kind(k),time=Math.max(0,Math.min(t,clips[k][1]))
  if(type==='home'){
   const pose=Actor24.lobby(k,time,low)
   if(k==='hug'&&!low){
    pose.grip=beat(time,273,495,1380,1640)
    pose.tilt=beat(time,495,845,1040,1340)
    pose.headDip=beat(time,154,510,1100,1560)-.16*beat(time,1540,1680,1690,1900)
    pose.tail=.89*beat(time,1340,1510,1540,1760)-.3*beat(time,1760,1840,1870,2070)
   }
   return {type,k,time,bg:'home',pose,visible:true}
  }
  if(type==='result'){
   // 复用已约束的爪与单角、帽檐轨迹，低动效保留可辨认的停姿。
   const u=low?{win:760,loss:1500,rest:745}[k]:Actor24.resultTime(k,time,false)
   const pose=AchaiResult.sample(k,u)
   if(!low){
    pose.wag+=k==='win'?.22*beat(time,900,1090,1100,1330):k==='rest'?.12*beat(time,1410,1560,1630,1830):0
    pose.ear+=.21*beat(time,1510,1650,1690,1870)
    if(k==='rest')pose.blink=Math.max(pose.blink,beat(time,1625,1710,1790,1910))
    if(k==='loss')pose.gazeY+=6*beat(time,1550,1670,1770,2090)
   }
   return {type,k,time,bg:k,pose,visible:true}
  }
  const interrupted=k==='cut'&&time>=660&&time<1230
  const lesson=k==='cut'&&time>=870&&time<1230
  const alert=k==='alarm'&&time>=80&&time<1280||interrupted&&!lesson
  const bg=k==='dual'?'double':lesson?'lesson':alert?'alert':'work'
  const visible=!lesson&&k!=='dual'
  let lead=-1,count=0
  for(const e of events[k]||[]){
   if(time<e)break
   if(lead<0||e-lead>250){lead=e;count=0}
   count++
  }
  if(k==='cut'&&time>=740&&lead===400){lead=-1;count=0}
  const age=lead<0?-1:time-lead
  let tense=k==='alarm'?beat(time,80,230,1280,1480):interrupted?ramp(time,660,740):0
  if(low)tense=+alert
  const drag=k==='look'?beat(time,680,825,1190,1370):0
  const room=low||!visible?0:1-.76*drag,free=room*(1-tense)
  const focus=k==='look'?beat(time,18,102,1340,1530):0
  const direction=(.98-1.91*ramp(time,310,1220))*focus
  const turn=direction*beat(time,92,288,1400,1580)*free
  const tap=beat(age,149,200,235,340)*(low?.46:room)
  const cheer=beat(age,216,342,369,584)*free
  const after=count>1?beat(age,300,470,491,718)-.36*beat(age,718,782,800,939):0
  const grip=beat(age,46,131,140,200)*free
  const pose={
   gaze:low?-tense:direction*(1-tense)-tense,gazeY:-12*focus*room,
   turn:22*turn,roll:.098*turn,tense,tap,grip,dip:grip,joy:cheer,
   blink:Math.max(beat(age,208,277,364,483),beat(time,1760,1830,1870,1950))*free,
   breath:(1-Math.cos(time*Math.PI/1800))*4*free,
   wag:(beat(age,216,311,326,448)-.24*beat(age,448,514,532,666)+after)*free,
   ear:(beat(age,135,258,304,447)+.72*after)*free,
   twitch:room*(focus*beat(time,180,286,302,493)-.54*tense)
  }
  return {type,k,time,bg,alert,visible,pose,age,count,drag}
 }
 return {clips,events,kind,sample}
})()
