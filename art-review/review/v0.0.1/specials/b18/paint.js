'use strict'
;((root)=>{
 const {edge,text,round,drawKey,add,green,ink,light}=UI17
 const M=SortMotion,H=Handling19
 function rim(g,rect,color='#ffe580',dash=false){
  const [x,y,w,h]=rect
  g.save()
  edge(g,x+2,y+2,w-4,h-4,8,'#613820',4)
  if(dash)g.setLineDash([7,4])
  edge(g,x+2,y+2,w-4,h-4,8,color,2.6);g.restore()
 }
 function message(c){
  const {s,n,z,v}=c,r=v.art.r
  if(s.error)return {miss:'再试试 · 看亮圈',cancel:'已取消 · 回带',wrong:'放错了 · 看面单',locked:'正在加固 · 换一列'}[s.error]
  switch(s.phase){
   case 'intro':return '冲分关 · 等易碎件'
   case 'scan':return '点一下问号件'
   case 'scanning':return '正在扫码'
   case 'wrap':return '点击锁列 · 缠泡泡纸'
   case 'wrapping':return '正在加固'
   case 'weighing':return '称重中'
   case 'flight':return '正在上架'
   case 'land':return n===42?'退货已入箱':c.frame.packed?'满列发货':'上架成功'
   case 'rolling':return s.index===1?'三连包 · 发货中':'上架成功'
   case 'done':return n===56?'高峰分拣完成':n===42?'退货已入箱':c.frame.packed?'满列发货':'上架成功'
  }
  return n===56?['VIP 拖到生鲜','急件拖到热食','下带拖到烘焙'][s.index]:
   n===24?'超重件拖到左下磅秤':n===42?'退货件拖到右下异常箱':
   ({3:'大件',4:'易碎件',33:'急件',51:'下带'}[n]||'')+'拖到'+r.labels[z]
 }
 function dock(g,c){
  const {v,s,n}=c,{W,H,s:k}=v.o
  const [,y,,h]=v.art.e.dock[0].rect
  const line=c.line=message(c)
  const left=10*k,top=y-4,bh=h+8
  round(g,0,top-1,W,H-top+2,0,'#f5d59b')
  round(g,0,top-1,W,3,1,'#b17644')
  const complete=s.phase==='done'
  if(complete){
   drawKey(g,v,'repeat',[left,y,126*k,h],'再来一次','mint',16)
   drawKey(g,v,'nextDrill',[144*k,y,W-144*k-left,h],v.nextLabel||(n===56?'查看结算样本':n===51?'高峰三连包':'下一关'),'coral',18)
   return
  }
  const wide=W-left*2
  Clay.tile(g,v.parts,'cream',left,top+2,wide,bh-3)
  const cx=left+37*k,cy=y+h*.47
  const stage=n===56?Math.min(3,s.index+1)+' / 3':n===2||n===4||n===14?
   ((n===2?s.index:n===4?['wrap','wrapping','land'].includes(s.phase):!['scan','scanning'].includes(s.phase))?'2':'1')+' / 2':'第 '+n+' 关'
  round(g,left+8*k,cy-14*k,59*k,28*k,12*k,s.error?'#983921':green)
  text(g,stage,cx,cy,14*k,54*k,light)
  text(g,line,left+78*k,cy,17*k,211*k,s.error?'#932611':ink,'left',.28)
  const x=W-left-26*k
  g.save();g.translate(x,cy);g.scale(k,k)
  round(g,-15,-15,30,30,15,s.error?'#a73722':green)
  g.lineWidth=3;g.strokeStyle=light;g.lineCap=g.lineJoin='round'
  g.beginPath()
  if(s.error){g.moveTo(6,-5);g.lineTo(-5,-5);g.lineTo(-1,-9);g.moveTo(-5,-5);g.lineTo(-1,-1);g.moveTo(6,-5);g.quadraticCurveTo(11,7,-4,7)}
  else if(['land','rolling'].includes(s.phase)){g.moveTo(-7,0);g.lineTo(-2,5);g.lineTo(7,-5)}
  else{g.moveTo(0,7);g.lineTo(0,-7);g.moveTo(-6,-1);g.lineTo(0,-7);g.lineTo(6,-1)}
  g.stroke();g.restore()
 }
 function draw(g,c){
  const {s,n,v}=c,{o,art,low}=v,{W,layout:L}=o
  c.touch=c.goal=c.b=c.stats=null
  if(s.phase==='intro'){
   Opening.render(g,art,v.time,{low,hideTip:true})
   const p=StageArt.banner(art,v.time,{low})
   if(p)Clay.banner(g,v.game.materials,art,p)
   c.frame={score:0,packed:0,seconds:art.r.seconds-v.time/1000}
  }else{
   const {f,b,z}=c.setup()
   f.live=true
   Object.assign(c,{frame:f,b,z})
   const cells=L.cells[z]
   c.goal=n===24?o.scale:n===42?o.bin:L.targets[z]
   const landing=cells?.[Math.min(f.stock[z]?.length,cells.length-1)]
   if(s.phase==='drag'||s.phase==='scan'){
    b.pos=H.pos(v,s,b)
    if(s.hand)f.hand={...s.hand,b}
    if(s.back)f.back={...s.back,b}
    c.touch=H.rect(b.pos)
   }else if(s.phase==='wrap')c.touch=c.goal
   c.stats=SortPaint.draw(g,art,f,false,s.delta)
   c.feedback?.(g)
   if(s.phase==='flight')H.fly(g,v,s,art.im[M.key(art.r,n===51?1:z)],s.from,landing,(s.now-s.born)/145)
   if(s.phase==='drag'||s.phase==='wrap'){
    if(!s.back){
     const hovered=s.hand&&M.hit(c.goal,s.hand.x,s.hand.y)
     const [x,y,w,h]=c.goal
     const outline=cells&&n!==24?[cells[0][0]-2,y,cells[0][2]+4,h]:[x,y,w,h]
     rim(g,outline,hovered?'#9fffd2':'#ffdf7f',!hovered&&s.phase!=='wrap')
     if(!s.hand&&s.phase==='drag'&&cells&&n!==24)rim(g,landing,'#fff8b6')
    }
   }
   if(c.touch){
    if(s.hand&&low&&s.hand.x===s.hand.x0&&s.hand.y===s.hand.y0)rim(g,c.touch,'#8af1cc')
    if(!s.hand&&!s.back&&s.phase!=='wrap'){
     const [x,y,w,h]=SortPaint.bounds(b.pos)
     rim(g,[x-4,y-4,w+8,h+8],s.press?'#8af1cc':'#ffed98')
    }
    add(v,'practiceAction',c.touch,message(c))
   }
  }
  dock(g,c)
  const a=[W-53,o.hud.y+Math.round(Math.max(48,o.hud.h*.61)/2)-24,48,48]
  add(v,'pause',a,'暂停')
  if(v.depths.get('pause'))edge(g,...a,16,green,2)
  if(v.compact){
   add(v,'overview',[8,o.inset,64,44],'缩览')
   UI17.cue(g,v,[9,o.inset+4,62,33],'缩览')
  }
  if(v.paused)UI17.pause(g,v)
  return c.frame
 }
 root.TrainingPaint=draw
})(globalThis)
