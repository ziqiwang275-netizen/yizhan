'use strict'
;(function(root){
 // Coordinates here refer to the selected frame at the moment of pickup.
 const rows={
  single:{level:42,item:0,lane:0,progress:.32,stock:[4,2,1,3,2],queue:[[.154,7],[.315,14],[.49,17]],name:'单带五列',title:'同城鲜活 · 清晨到货',tip:'把白角标记的包裹拖到对应类别。生鲜列还差一件就能封箱。'},
  lower:{level:51,item:6,lane:1,progress:.32,stock:[2,2,3,1,2],queue:[[.154,2],[.315,16],[.49,10]],other:[14,9,3,5],name:'双带五列',title:'双带 · 下层来件',tip:'看下方传送带，按面单上的商品找类别。试着从上层包裹间穿过，检查拖起时的遮挡。'},
  twin:{level:56,item:23,lane:0,progress:.32,stock:[3,2,1,3,2,2],queue:[[.154,17],[.315,21],[.49,8]],other:[3,5,12,13],name:'双带六列',title:'双带 · 六列满铺',tip:'上层白角标出本次试件。下层并排放了玫瑰和向日葵，可切到灰阶对照花心与轮廓。'}
 }
 const timing=()=>({start:860,land:1760,duration:3200})
 const marks=()=>[[350,'来件'],[860,'拿取'],[1440,'对位'],[1760,'落位'],[2060,'回执']]
 const hit=([x,y,w,h],a,b)=>a>=x&&b>=y&&a<x+w&&b<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(a=>hit(a,x,y))
 function boxAt(o,id,t,graced){
  const {start}=timing(id),lane=o.lanes[rows[id].lane],span=o.W*940/1080
  const x=o.hero.x+span*(Math.max(0,start-t)/1000/lane.seconds+(graced?.2:0))
  return {...o.hero,x}
 }
 const api={rows,timing,marks,hit,target,boxAt,files:{}}
 root.FreshStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
