'use strict'
globalThis.Seal=(()=>{
 const {cases,poses}=B34
 // 只用截至画面时刻的事件。后续合入不重置重拍、淡出和飞箱。
 function state(key,ms,low=false,lesson=false,hz=60){
  const a=cases[key],counts=a.counts.slice(),groups=[],land=[]
  let score=a.initial,combo=a.combo||0,chain=0,packs=0
  const last=[]
  for(const e of a.events){
   if(e.t>ms)break
   score+=e.points;combo=e.combo;last[e.zone]=e
   if(!e.pack){counts[e.zone]++;land.push({...e,age:ms-e.t});continue}
   packs++;chain=e.pack.chain;counts[e.zone]=0
   let group=groups.at(-1)
   if(!group||e.t-group.t>250){
    group={t:e.t,age:ms-e.t,points:0,all:true,vip:false,events:[]}
    groups.push(group)
   }
   group.events.push(e);group.points+=e.points;group.chain=chain
   group.vip||=!!e.pack.vipBonus;group.all&&=e.pack.multipliers.alert===2
  }
  const aim=a.aim&&ms>=a.aim.start&&ms<a.aim.end?a.aim.zone:-1
  const protectedCols=[aim,lesson?4:-1]
  const boxes=[],particles=[],tickets=[],free=counts.map((n,z)=>!protectedCols.includes(z)&&n<=3)
  const placeTicket=(z,n)=>{
   const choices=free.map((v,i)=>i).sort((i,j)=>Math.abs(i-z)-Math.abs(j-z))
   for(const i of choices)if(i+n<=6&&free.slice(i,i+n).every(Boolean)){
    free.fill(false,i,i+n);return i
   }
   return -1
  }
  for(const b of groups){
   const strong=b.vip||b.chain>1,age=b.age
   for(const [i,e] of b.events.entries()){
    const t=ms-e.t
    if(t>=480||last[e.zone]!==e||protectedCols.includes(e.zone)||a.aim?.zone===e.zone&&ms>=a.aim.start)continue
    // 掉帧跨过 200 ms 时，首个可见帧固定在接触位。
    const sample=t>=200&&t<200+1000/hz?200:Math.floor(t)
    boxes.push({zone:e.zone,t:sample,lead:i===0,strong,pose:poses[sample]})
   }
   if(age<200)continue
   const col=b.events.find(e=>last[e.zone]===e&&!protectedCols.includes(e.zone))?.zone
   if(!low&&col!==undefined&&age<200+(strong?420:340)){
    const count=strong?14:8
    for(let i=0;i<count&&particles.length<36;i++){
     const p=(age-200)/((strong?330:280)+(i*47)%(strong?91:61))
     if(p<1)particles.push({zone:col,p,i,count})
    }
   }
   if(age<780&&tickets.length<2){
    const z=placeTicket(b.events[0].zone,2)
    if(z>=0)tickets.push({...b,z,span:2,age:age-200})
   }
  }
  for(const e of land.slice().reverse()){
   if(e.age<170&&!low&&last[e.zone]===e&&!protectedCols.includes(e.zone)){
    for(let i=0;i<3&&particles.length<36;i++)particles.push({zone:e.zone,p:e.age/170,i,count:3,row:counts[e.zone]})
   }
   if(tickets.length>=2||e.age>=480||protectedCols.includes(e.zone))continue
   if(tickets.some(t=>t.span===1&&t.zone===e.zone))continue
   // 已发货时舍去本列的旧小字，不挤占新签。
   if(last[e.zone]!==e)continue
   const z=placeTicket(e.zone,1)
   if(z>=0)tickets.push({...e,z,span:1})
  }
  return {a,ms,score,combo,counts,groups,chain,packs,aim,lesson,boxes,tickets,particles,low}
 }
 const rate=48000
 function cues(key){
  return state(key,cases[key].duration).groups.map(b=>{
   const t=b.t+200,now=state(key,t).groups.at(-1)
   return {t,vip:now.vip,chain:now.chain,alert:now.all}
  })
 }
 // 音头为短促木击，徽章尾音共用同一包络。按首次接触时已知的奖励配色。
 function pcm(cue){
  const data=new Float32Array(rate*.34)
  let seed=314
  for(let i=0;i<data.length;i++){
   const t=i/rate,phase=2*Math.PI*t
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const hit=.48*Math.sin(phase*(142+110*Math.exp(-t*55)))*Math.exp(-t*32)
    +.19*Math.sin(phase*492)*Math.exp(-t*68)+.23*(seed/2147483648-1)*Math.exp(-t*170)
   const note=cue.chain>=2?784:cue.alert?587.33:659.25
   const ring=(.14*Math.sin(phase*note)+.07*Math.sin(phase*note*1.5)+(cue.vip?.085*Math.sin(phase*note*2):0))*
    (1-Math.exp(-t*115))*Math.exp(-t*(cue.vip?13:18))
   data[i]=(hit+ring)*Math.min(1,(.34-t)*100)
  }
  return data
 }
 return {state,rate,cues,pcm}
})()
