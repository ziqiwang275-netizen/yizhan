// All clocks are milliseconds. Review-only controller shared by film, touch page and proofs.
;(function(root){
 'use strict'
 const {period,drop,restore,focus,envelope,level,waits}=root.ShopFocus
 const clips={
  home:{title:'店门口',length:period,steps:[[0,'静帧'],[1500,'叶影'],[6780,'扶箱'],[9200,'车窗']]},
  play:{title:'分拣台',length:period,steps:[[0,'静帧'],[2280,'动耳'],[3600,'过窗'],[8030,'眨眼']]},
  dispatch:{title:'连续发货',length:root.B11Sort.scenes.dispatch.duration,
   steps:[[0,'起风'],[360,'拿起'],[1500,'落章'],[3710,'二连包']]}
 }
 // This clip starts partway through the passing leaf. The gesture wins at
 // 360 ms, then re-grabs and the last lid keep the window quiet through 4030.
 function frame(scene,t,low=false,amount=1,alarm=false){
  const delivery=scene==='dispatch'
  if(delivery)amount*=envelope(t,360,3410+waits.pack)
  return {ms:low?0:((delivery?3040:0)+t)%period,amount:level(amount,low,alarm)}
 }
 // Finish a blink or a box correction already in progress before resting.
 function resting(scene,ms){
  const motion=scene==='home'?[[1810,2045],[3040,3710],[5460,5695],[6010,8200],[8770,9005]]:
    [[1010,1196],[2160,2740],[4640,4826],[7960,8146]]
  return !motion.some(([a,b])=>ms>a&&ms<b)
 }
 async function open(data,win,scene,load){
  const o=data.standard.layouts.find(o=>o.id===win)
  const home=scene==='home'?await root.B11Home(data.home,win,load):null
  const desk=home?null:await root.B11Sort.open(data.standard,win,load)
  const trial=scene==='play'?root.B11Sort.practice(o,false):null
  function draw(g,t,low=false,{amount=1,depths,alarm=false,clock=0}={}){
   const air=frame(scene,t,low,amount,alarm)
   if(home){
    home.draw(g,clock,low,depths,air)
    return {air,phase:home.status().phase}
   }
   const m=trial||root.B11Sort.sample(o,'dispatch',t,low)
   const {stats}=desk.render(g,'dispatch',trial?clock:t,low,{...m,air})
   return {air,stats}
  }
  return {o,home,desk,trial,draw}
 }
 root.Station={clips,open,focus,frame,resting,period,drop,restore}
})(globalThis)
