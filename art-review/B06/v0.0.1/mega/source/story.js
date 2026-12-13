'use strict'
;(function(root){
 // Coordinates here refer to the selected frame at the moment of pickup.
 const rows={
  arrival:{level:81,item:7,lane:1,progress:.32,stock:[2,2,3,1,3,2],queue:[[.154,12],[.315,20],[.49,17]],other:[6,19,1,23],name:'云仓来件',title:'奶茶送哪一列',tip:'拖动下带白角内的奶茶。看柜头的类别，试试你在鲜活驿站记住的归类是否还适用。'},
  finale:{level:99,item:10,lane:0,progress:.32,stock:[3,4,5,2,3,3],queue:[[.154,13],[.315,16],[.49,22]],other:[14,18,2,21],name:'六列发货',title:'手柄到了末关',tip:'从上带取手柄，按云仓的分类补满最后一格。注意头顶取货臂、警报和包装的前后层次。'},
  brisk:{level:0,item:4,lane:0,progress:.32,stock:[2,1,2],queue:[[.145,0],[.31,11],[.48,7]],name:'轻快解压',title:'三列慢慢收',tip:'这里只有美妆、美食和数码。把单带上的汉堡放进柜格，比较单件汉堡和柜头的整盘图案。'}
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
 root.MegaStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
