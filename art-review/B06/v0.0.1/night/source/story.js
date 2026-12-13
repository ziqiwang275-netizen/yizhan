'use strict'
;(function(root){
 // Coordinates here refer to the selected frame at the moment of pickup.
 const rows={
  open:{level:61,item:10,lane:1,progress:.32,stock:[2,1,2,3,1,2],queue:[[.154,22],[.315,3],[.486,-1]],other:[7,16,12,9],name:'普通盲盒',title:'盲盒上架',tip:'下带白角标出本次试件。掀盖盒上印着小熊，可以直接拖动。旁边的问号是待扫码件。'},
  scan:{level:70,item:10,lane:0,progress:.32,stock:[2,3,5,2,1,2],queue:[[.154,4],[.315,15],[.486,10]],other:[2,8,17,21],name:'扫码揭示',title:'问号里装着什么',tip:'轻点上带白角内的问号。贴纸揭开后，按看到的单品找类别。只有问号需要扫码。'},
  rush:{level:80,item:23,lane:1,progress:.32,stock:[4,2,3,4,3,3],queue:[[.154,11],[.315,0],[.486,21]],other:[5,18,19,17],name:'临界警报',title:'夜市收摊前',tip:'看下带的圆形唱片和带盒影碟。试试灰阶，观察灯串、倒计时与红色警报能否分清。'}
 }
 const timing=()=>({scan:320,reveal:920,start:1260,land:2160,duration:3600})
 const marks=id=>id==='scan'?[[320,'扫码'],[919,'揭开前'],[920,'显形'],[1650,'拖起'],[2410,'回执']]:
  [[480,'来件'],[1260,'拿取'],[1840,'对位'],[2160,'落位'],[2460,'回执']]
 const hit=([x,y,w,h],a,b)=>a>=x&&b>=y&&a<x+w&&b<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(a=>hit(a,x,y))
 function boxAt(o,id,t,graced){
  const {start}=timing(id),lane=o.lanes[rows[id].lane],span=o.W*940/1080
  const x=o.hero.x+span*(Math.max(0,start-t)/1000/lane.seconds+(graced?.2:0))
  return {...o.hero,x}
 }
 const api={rows,timing,marks,hit,target,boxAt,files:{}}
 root.NightStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
