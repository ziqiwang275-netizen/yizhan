// Synchronized B12 review only. Offsets align pickups without stretching a recording.
;(function(root){
 'use strict'
 const names=['社区驿站','电商大促','同城鲜活','夜市潮玩','超级云仓']
 const normal=['play','five','twin','open','arrival']
 const modes={
  idle:{name:'日常营业',ids:normal,duration:10800,steps:[[0,'原景'],[1520,'灯串'],[1780,'胶带'],[2680,'篷边和夹爪'],[3600,'落叶'],[8060,'余风']],
   labels:['落叶过窗','胶带回卷','薄荷篷起伏','常亮灯轻摆','夹爪送筐']},
  lift:{name:'同步拿起',ids:['dispatch',...normal.slice(1)],duration:4800,
   steps:[[360,'拿起'],[450,'半程'],[540,'静止'],[1200,'首件落位'],[1500,'首章'],[3710,'二连包']],
   labels:['第 2 关 · 连续发货','第 36 关 · 礼盒','第 56 关 · 便当','第 61 关 · 盲盒','第 81 关 · 奶茶']},
  busy:{name:'特殊件与发货',ids:['dispatch','dense','single','scan','heavy_express'],duration:3600,
   steps:[[320,'扫码'],[920,'揭面'],[1500,'首章'],[1750,'上秤'],[2550,'称重完成']],
   labels:['分拣台 · 连包','食品急件 · 秒牌','龙虾 · 满列','问号 · 揭面','超重件 · 称重']},
  alarm:{name:'临界警报',ids:['play','dense','dual_turbo','rush','finale'],duration:3600,
   steps:[[0,'临界'],[860,'云仓拿起'],[1260,'夜市拿起'],[2060,'云仓回执'],[2460,'夜市回执']],
   labels:['第 2 关 · 模拟警报','第 33 关 · 模拟警报','每日 · 原警报','第 80 关 · 原警报','第 99 关 · 原警报']}
 }
 function render(g,v,mode,ms,low=false,still=false){
  const alarm=mode==='alarm',off=low||still
  if(v.theme==='community'){
   const r=v.draw(g,ms,low,{amount:off?0:1,alarm})
   if(alarm){
    // The reference B11 level has baked-in empty slots. Show the B04 meter
    // at 2/3 as an explicitly labelled study on this comparison page only.
    const hud=v.o.hud
    const meter=v.api.MeterFX.draw(g,v.desk.im,{...hud,overflow:hud.limit-1,reduced:low})
    return {level:r.air.amount,danger:meter.danger,score:r.stats.points}
   }
   return {level:r.air.amount,danger:false,score:r.stats.points}
  }
  const pass=mode!=='idle'
  const t=mode==='lift'?ms+v.q.start-360:ms
  const r=v.draw(g,t,{low,level:off?0:1,risk:alarm||v.alarm,pass,
   actionTime:pass?Math.min(t,v.q.duration):undefined})
  return {level:r.amount,danger:r.state.danger??r.risk,score:r.state.score}
 }
 const folder=id=>['play','dispatch'].includes(id)?1:['five','twin','dense','single','dual_turbo'].includes(id)?2:3
 const link=id=>'../phase'+folder(id)+'/index.html#'+id
 const focus=(v,i)=>{
  const {o}=v,{s,hud}=o
  const [x,y,w]=[[76*s,4*s,160*s],[130*s,hud.y-51*s,128*s],[232*s,0,111*s],
   [33*s,7*s,98*s],[140*s,hud.y-50*s,126*s]][i]
  return [x,y,w,w*.35]
 }
 root.Comparison={modes,names,normal,render,focus,link,folder}
})(globalThis)
