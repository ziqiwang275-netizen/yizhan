'use strict'
;(function(root){
 // Coordinates here refer to the selected frame at the moment of pickup.
 const rows={
  four:{z:0,level:21,name:'美妆',progress:.26,stock:[3,1,2,1],queue:[[.22,1],[.382,3],[.544,2]],title:'美妆满列发货',tip:'把口红和粉盒送到同图挂牌下。看最后一格收件、封箱和发货签。'},
  dense:{z:1,level:33,name:'食品',progress:.27,stock:[3,2,1,2],queue:[[.198,3],[.36,0],[.525,2]],title:'食品急件',tip:'找带闪电的汉堡纸袋。观察小屏倒计时和纸袋轮廓，拖到食品列。'},
  five:{z:4,level:36,name:'礼盒',progress:.61,stock:[2,1,3,1,2],queue:[[.222,3],[.737,0],[.906,2]],title:'第五列收礼盒',tip:'找到紫色蝴蝶结，拖到礼盒列。普通礼盒只认自己的列，皇冠件有金星标识。'},
  reveal:{z:2,level:36,name:'数码',progress:.34,stock:[2,1,1,3,1],queue:[[.273,1],[.455,4]],title:'揭开面单再分拣',tip:'先点传送带上的问号。看到商品后按同样图形分拣，留意扫码贴和货架字样。'},
  clothes:{z:3,level:36,name:'服饰',progress:.54,stock:[2,3,1,2,1],queue:[[.286,4],[.786,1],[.943,0]],title:'看袖口认服饰',tip:'把薄荷绿短袖拖到服饰列。可切换灰阶，看袖口和衣领能否帮你分辨。'}
 }
 const family=id=>id
 const timing=id=>{const start=id==='reveal'?1600:850;return {start,land:start+900,duration:start+2350}}
 function marks(id){
  const {start,land}=timing(id)
  if(id==='reveal')return [[600,'扫码'],[1199,'揭开前'],[1352,'显形'],[2030,'拖起'],[2590,'入柜']]
  return [[315,'来件'],[start,'拿取'],[start+580,'对位'],[land,'落位'],[land+300,id==='four'?'盖章':'计分']]
 }
 const hit=([x,y,w,h],a,b)=>a>=x&&b>=y&&a<x+w&&b<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(a=>hit(a,x,y))
 function boxAt(o,id,t,graced){
  const {start}=timing(id),lane=o.lanes[0],span=o.W*940/1080
  const x=o.hero.x+span*(Math.max(0,start-t)/1000/lane.seconds+(graced?.2:0))
  return {...o.hero,x}
 }
 const api={rows,family,timing,marks,hit,target,boxAt,files:{}}
 root.PromoStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
