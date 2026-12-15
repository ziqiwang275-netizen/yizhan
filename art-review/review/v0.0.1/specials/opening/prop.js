'use strict'
// Transient art fixtures only. No profiles, purchases, ads or network calls.
;((root)=>{
 const {box,label,plaque}=StageArt
 const inRect=([x,y,w,h],a,b)=>a>=x&&a<x+w&&b>=y&&b<y+h
 const names={breath:'喘息',clear:'清仓',helper:'帮手'}
 const clamp=x=>Math.max(0,Math.min(x,1))
 function make(v,preset='stock'){
  return {stock:preset==='stock'?1:preset==='many'?125:0,free:['stock','free','many'].includes(preset),
   left:Object.fromEntries(v.e.dock.map(d=>[d.id,preset==='spent'?0:d.amount])),
   ads:2,cleared:[],score:0,coins:50,clock:0,move:0,stall:0,flow:0,helper:0,press:null,down:-1e5,release:-1e5,
   last:-1e5,modal:null,pick:false,notice:'',pack:null,empty:preset==='empty'}
 }
 const info=(a,k)=>StageRules.propBadgeInfo(k,a.left[k],a.stock,a.free)
 const available=(a,v,i)=>!a.empty&&v.r.stock[i]?.length>0&&!a.cleared.includes(i)
 function controls(v,a){
  const {W,H,layout}=v.e.o,x=W/2-144,y=H/2-80
  if(a.modal){
   const buttons=[['cancel',[x+10,y+96,73,50]],['ad',[x+178,y+96,100,50]]]
   if(a.modal==='breath')buttons.push(['praise',[x+91,y+96,79,50]])
   return buttons
  }
  if(a.pick)return layout.targets.map((rect,i)=>['zone'+i,rect])
  return v.e.dock.map(d=>[d.id,d.rect])
 }
 function hit(v,a,x,y){
  return controls(v,a).find(b=>inRect(b[1],x,y))?.[0]||(a.pick?'outside':null)
 }
 function activate(v,a,k){
  const note=s=>{a.notice=s;a.last=a.clock}
  if(a.pick){
   a.pick=false
   const i=Number(k.slice(4))
   if(!k.startsWith('zone')||!available(a,v,i))return note('未发货 · 未消耗')
   a.ads--;a.left.clear--;a.cleared.push(i);a.score+=v.r.gains[i]
   a.pack={zone:i,time:a.clock}
   return note(v.r.labels[i]+'发货 +'+v.r.gains[i])
  }
  let method
  if(a.modal){
   if(k==='cancel'){a.modal=null;return note('已取消 · 未消耗')}
   if(k!=='ad'&&k!=='praise')return
   method=k;k=a.modal;a.modal=null
   if(method==='ad'&&!a.ads)return note('模拟额度已用完')
   if(method==='praise'&&a.coins<50)return note('好评不足')
   if(k==='clear'){a.pick=true;return note('选一列 · 点空处取消')}
   if(method==='ad')a.ads--
   else a.coins-=50
  }else{
   if(!names[k])return
   method=info(a,k).mode
   if(method==='empty')return note('本局'+names[k]+'已用完')
   if(k==='clear'&&!v.r.stock.some((_,i)=>available(a,v,i)))return note('没有可发货的货架')
   if(method==='ad'){a.modal=k;return}
   if(method==='direct_stock')a.stock--
   if(method==='direct_free')a.free=false
  }
  a.left[k]--
  if(k==='breath'){
   a.stall=Math.max(10000,a.stall);a.flow=Math.max(6000,a.flow)
   note((method==='direct_stock'?'库存':method==='direct_free'?'免费':'模拟')+'喘息 · 停带 10 秒')
  }else{
   a.helper+=5;note('帮手就位 · '+a.helper+' 件')
  }
 }
 function tick(a,dt){
  a.clock+=dt
  if(!a.modal){
   a.elapsed=(a.elapsed||0)+dt
   a.move+=Math.max(0,dt-a.stall)
   a.stall=Math.max(0,a.stall-dt);a.flow=Math.max(0,a.flow-dt)
  }
 }
 function noticeRect(v){
  const {layout:L,sy,shelfEnd}=v.e.o
  const first=v.r.stock.findIndex(col=>!col.length)
  const left=L.cells[first][0][0],last=L.cells.at(-1)[0],right=last[0]+last[2]
  const w=Math.min(202,right-left-8)
  return [(left+right-w)/2,sy+(shelfEnd-sy)*.57-19,w,38]
 }
 function gesture(v,a){
  return B11Contact.create({
   targets:()=>controls(v,a).map(([id,rect])=>({id,rect,label:id})).concat(a.pick?[{id:'outside',rect:[0,0,v.e.o.W,v.e.o.H]}]:[]),
   confirm:id=>activate(v,a,id)
  })
 }
 function badge(g,v,a,d,low){
  const b=info(a,d.id),[x,y,w,h]=d.rect
  const cy=y+h*.188,rad=Math.min(15,Math.max(12,h*.20)),cx=x+w-rad
  const age=a.clock-a.release
  const depth=a.depths?.get(d.id)??0
  const tap=a.depths?depth>0:a.press===d.id||a.pressed===d.id&&age<160
  if(b.mode==='empty')box(g,x,y,w,h,13,['#55606b75'])
  if(tap){
   g.lineWidth=3;g.strokeStyle='#fff9be';g.beginPath();g.roundRect(x+1,y+1,w-2,h-2,12);g.stroke()
   if(a.press===d.id||depth>.25)box(g,x,y,w,h,13,['#57321526'])
  }
  const scale=low||!tap?1:a.depths?1-.08*depth:a.press===d.id?.9:1+.1*Math.sin(Math.PI*age/160)
  g.save();g.translate(cx,cy);g.scale(scale,scale)
  const width=Math.max(rad*2,Math.min(42,b.text.length*7.2+8))
  const tones={direct_free:['#238665','#0b5e4a'],direct_stock:['#18748c','#114966'],ad:['#bd5249','#8d302e'],empty:['#626874','#424656']}
  const left=rad-width
  box(g,left,-rad+2,width,rad*2,rad,['#784525'])
  box(g,left,-rad,width,rad*2,rad,['#fff8d5','#efbf7d'])
  box(g,left+1.5,1.5-rad,width-3,2*rad-3,rad-1.5,tones[b.mode])
  const mid=rad-width/2
  if(b.mode==='ad'){
   box(g,mid-7,-5.8,14,11.6,3,['#fff5d8'])
   g.beginPath();g.moveTo(mid-1.8,-3.5);g.lineTo(mid+3.4,0);g.lineTo(mid-1.8,3.5);g.closePath()
   g.fillStyle='#913a2d';g.fill()
  }else label(g,b.text,mid,0,Math.min(rad+2,15),'#fffbea',width-4)
  g.restore()
  return b.mode
 }
 function paint(g,v,a,low){
  const {W,H,layout:L}=v.e.o
  g.save()
  const modes=v.e.dock.map(d=>badge(g,v,a,d,low))
  if(a.pack){
   const z=a.pack.zone,ms=a.clock-a.pack.time
   const prefix=v.r.topic==='region'?'region':v.r.topic+'_parcel'
   PackFX.draw(g,v.im,{ms,cells:L.cells[z],boxes:v.r.stock[z].map(n=>v.im[prefix+n]),reduced:low,boxW:L.boxW,budget:12})
  }
  if(a.pick){
   for(const [i,col]of L.cells.entries())if(available(a,v,i)){
    const [x,y,w,h]=col[0],top=col.at(-1)[1]
    g.lineWidth=3;g.strokeStyle='#fff397';g.beginPath();g.roundRect(x-1,top,w+2,y+h-top,6);g.stroke()
    label(g,'发货',x+w/2,top+13,14,'#fffcd5',w-2,'#673913')
   }
  }
  if(a.modal){
   const x=W/2-144,y=H/2-80
   box(g,0,0,W,H,0,['#102b2c91'])
   plaque(g,x,y,288,160,['#fffbe4','#ffe1a5'])
   label(g,names[a.modal]+' · 获取方式',W/2,y+29,20,'#53301d',260)
   label(g,a.modal==='clear'?'选中有货的列后才扣额度':a.modal==='helper'?'一次增加 5 件自动处理额度':'停带 10 秒 · 双倍得分 6 秒',W/2,y+58,15,'#513120',260)
   label(g,'仅作演示 · 模拟广告剩余 '+a.ads+' 次',W/2,y+80,13,'#765037',260)
   for(const [k,[l,t,w,h]]of controls(v,a)){
    const dark=k==='cancel'
    const depth=a.depths?.get(k)||0,top=t+(low?0:1.7*depth)
    box(g,l,t+3,w,h,10,[dark?'#a66a37':'#153f38'])
    box(g,l,top,w,h,10,dark?['#ffefcb','#e8b573']:['#1b7765','#12564c'])
    if(depth){g.strokeStyle=dark?'#733d18':'#ffeb9d';g.lineWidth=2;g.beginPath();g.roundRect(l+2,top+2,w-4,h-4,8);g.stroke()}
    label(g,k==='cancel'?'取消':k==='ad'?'模拟广告':'50 好评',l+w/2,top+h/2,16,dark?'#593620':'#fffbe5',w-6)
   }
  }
  g.restore()
  return modes
 }
 root.PropArt={make,info,controls,hit,activate,tick,paint,available,noticeRect,gesture}
})(globalThis)
