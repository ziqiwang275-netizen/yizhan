'use strict'
// 普通与减动读同一份时序。帧间只插值带位移，事件、得分和状态一律按已发生的时点取值。
globalThis.Time39=(()=>{
 const {samples}=B39
 function read(key,time){
  const a=samples[key],t=Math.max(0,Math.min(time,a.duration)),rows=a.frames
  let lo=0,hi=rows.length
  while(lo+1<hi){const m=(lo+hi)>>1;if(rows[m][0]<=t)lo=m;else hi=m}
  const u=rows[lo],v=rows[lo+1]||u,part=(t-u[0])/(v[0]-u[0]||1)
  const move=i=>(v[i]<0?u[i]:u[i]+(v[i]-u[i])*part)/100000
  const sec=a.start+t/1000,stop=Math.ceil(u[3]/1000),flow=Math.ceil(u[4]/1000),wave=u[6]
  const boost=!stop&&!!u[5],danger=u[8]>=2,hit=a.packs.find(p=>p.ms<=t&&t<p.ms+780)
  const status=stop?'停带':danger?'警报':boost?'加速':a.mode==='relax'?a.name:'分拣'
  const clock=a.mode==='daily'?[Math.floor(sec/60),Math.floor(sec%60)].map(n=>String(n).padStart(2,'0')).join(':'):a.mode==='relax'?'':Math.ceil(a.limit-sec-1e-7)+'s'
  const van=a.trigger==='stall'&&t>=600&&t<3600
  return {key,t,step:a.states[u[1]],status,score:u[2],clock,boost,danger,stop,flow,over:u[8],urge:Math.ceil(Math.max(0,u[7])/1000),wave,hit,van,
   travel:move(9),items:a.items.map((q,i)=>({...q,pos:move(10+2*i),ttl:Math.ceil(u[11+2*i]/1000)}))}
 }
 return {read}
})()
