// 校样时间单位为毫秒。触点、显示姿态和已提交结果分开保存。
'use strict'
globalThis.Motion=(()=>{
const {sizes,kinds,rules,gains,fast}=B33
const mix=(a,b,t)=>a+(b-a)*t, unit=t=>Math.min(1,Math.max(t,0)),ease=t=>unit(t)**2*(3-2*unit(t))
const point=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const inside=(p,r)=>p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h
const cases={
 right:['上带拉面 → 热食','board',5],left:['下带草莓 → 生鲜','board',0],
 wrong:['错列 · 草莓放到饮品','board',1],again:['错列 · 半路重新抓取','board',3],
 gap:['列缝 · 主动取消','board','gap'],device:['磅秤 · 普通件拒收','board','scale'],
 lock:['锁列 · 提示加固','lock',1],busy:['超重件 · 秤忙','busy','scale'],
 bin:['异常箱 · 非退货件','board','bin'],lesson:['教学 · 放偏再试','lesson',2],
 repeat:['同列补件 · 两次上架','board',0],hold:['静按 · 轻压后抬起','board',0],
 prop:['道具 · 喘息按下','board'],press:['主键 · 轻点','home'],slide:['主键 · 滑出后移回','home'],
 selected:['模式卡 · 已选中','home'],disabled:['主键 · 禁用','home'],pending:['主键 · 处理中','home']
}
function create(id,key,low=false){
 const [,bg]=cases[key],g=sizes[id][bg==='home'?'board':bg]
 const button=key==='prop'?{x:16,y:g.ty,w:(g.w-50)/3,h:g.h-g.ty-g.bottom-6}:bg==='home'?g.button:null
 const names=button?[]:bg==='lesson'?['west']:key==='lock'?['milk']:key==='busy'?['heavy']:key==='repeat'?['fish','berry']:['soup','berry']
 const items=names.map((name,i)=>{
  const x=g.w*(i?.704:.296),lane=bg==='lesson'?0:i
  return {name,i,lane,x,y:g.lanes[lane],state:'belt',zone:kinds[name][1],progress:(1010-1080*x/g.w)/940}
 })
 return {id,key,g,bg,buttonRect:button,items,low,score:120,combo:3,count:0,now:0,owner:null,active:null,msg:'',until:0,button:{start:-999,end:-999,depth:0}}
}
function zoneAt(s,p){
 const g=s.g
 if(p.y>=g.y&&p.y<=g.end){
  const i=g.cols.findIndex(c=>p.x>=c.x&&p.x<=c.x+c.w)
  if(i>=0)return s.bg==='lock'&&i===1?'locked':i
 }
 if(s.bg!=='lesson'&&p.y>=g.end+7&&p.y<=g.ty-7){
  if(p.x>=10&&p.x<=g.w/2-4)return s.bg==='busy'?'busy':'scale'
  if(p.x>=g.w/2+4&&p.x<=g.w-10)return 'bin'
 }
 return 'gap'
}
function rule(s,item,to){
 if(s.bg==='lesson'&&to!==item.zone)to='retry'
 return rules[item.name].find(r=>r.to===to)
}
function slot(s,zi,n){
 const g=s.g,c=g.cols[zi],h=g.row-5
 return {x:c.x+c.w/2,y:g.bt-n*g.row-3.25-h/2,w:Math.min(c.w-6,h/.89)}
}
function depth(s){
 const b=s.button,t=s.now
 if(s.low)return s.owner===null?0:1
 if(s.owner!==null)return .23+.77*ease((t-b.start)/70)
 return b.depth*(1-ease((t-b.end)/110))
}
function pose(s,a,old=false){
 const {g,now,low}=s,t=now-a.start,w=g.box
 const home={x:a.x,y:a.y,w,rot:0,sy:1}
 if(a.state==='belt')return home
 if(a.state==='held'){
  const p=a.at,move=distance(p,a.down)
  const lift=old?ease(move/(132*g.scale)):Math.max(ease(move/30),ease((t-60)/100))
  const offset=old?g.oldLift:42+w*.09
  const center={x:p.x+a.origin.x-a.down.x,y:p.y+a.origin.y-a.down.y}
  const aim={x:Math.min(g.w-w*.54,Math.max(w*.54,p.x)),y:Math.max(g.nav+g.hud+w*.49,p.y-offset)}
  if(!old&&aim.y>g.y-w*.48&&aim.y<g.top+w*.95){
   // 列牌上方优先保留类别文字，不改变落点。
   aim.y=mix(g.y-w*.48,aim.y,ease((aim.y-g.y-8)/(g.top+w*.95-g.y-8)))
  }
  const pos=point(center,aim,lift)
  if(!old&&a.regrab&&move<1&&t===0)return {...a.origin}
  const squash=low||old?0:.064*Math.sin(Math.PI*unit(t/105))*(1-lift)
  return {...pos,w:mix(a.origin.w||w,w*(low?1:1.07),lift),sy:1-squash,rot:low||old?0:.065*Math.tanh((p.x-a.down.x)/58)*lift}
 }
 const from=old?a.oldFrom:a.from
 if(a.state==='return'){
  const u=unit(t/(old?120:a.duration))
  if(low&&!old)return home
  const f=old?1-(1-u)**3:ease(u),pos=point(from,home,f)
  return {...pos,y:pos.y-(old?0:Math.sin(u*Math.PI)*12),w:mix(from.w,w,f),sy:1,rot:old?0:Math.sin(u*Math.PI)*.06}
 }
 const dest=a.dest
 const travel=old?Math.min(112,52+distance(from,dest)/g.scale/8.4):low?0:102
 const f=travel?1-(1-unit(t/travel))**3:1
 const pos=point(from,dest,f),size=mix(from.w,dest.w,f)
 const settle=(t-travel)/178
 const squash=low||old||settle<0||settle>=1?0:.13*Math.sin(2.5*Math.PI*settle)*(1-settle)**2
 return {...pos,y:pos.y+size*.445*squash,w:size,sy:1-squash,rot:0}
}
function advance(s,time){
 s.now=time
 if(time>=s.until)s.msg=''
 for(const a of s.items)if(a.state==='return'&&time-a.start>=a.duration)a.state='belt'
}
function tell(s,msg,ms=1100){s.msg=msg;s.until=s.now+ms}
function down(s,p,id){
 if(s.owner!==null)return false
 if(s.buttonRect){
  if(!inside(p,s.buttonRect)||['disabled','pending'].includes(s.key))return false
  s.button={start:s.now,end:-999,depth:0};s.owner=id;s.finger=p;s.msg='';return true
 }
 const limit=94*s.g.scale
 const hit=s.items.filter(a=>['belt','return'].includes(a.state)).map(a=>({a,pos:pose(s,a)}))
  .map(o=>({...o,d:distance(o.pos,p)})).filter(o=>o.d<=Math.max(limit,o.pos.w*.5)).sort((a,b)=>a.d-b.d)[0]
 if(!hit)return false
 const a=hit.a
 a.regrab=a.state==='return'
 s.active=a;s.owner=id;s.msg=''
 Object.assign(a,{state:'held',start:s.now,origin:hit.pos,down:p,at:p})
 return true
}
function move(s,p,id){
 if(s.owner!==id)return
 if(s.buttonRect){
  s.finger=p;if(!inside(p,s.buttonRect))release(s,p,id,true)
 }else s.active.at=p
}
function release(s,p,id,cancel=false){
 if(s.owner!==id)return
 if(s.buttonRect){
  const ok=!cancel&&inside(p,s.buttonRect)
  s.button.depth=ok?Math.max(.72,depth(s)):depth(s);s.button.end=s.now
  s.owner=null;s.finger=null;if(ok)s.count++
  tell(s,ok?(s.key==='prop'?'喘息':'继续第 56 关')+' · 模拟执行 '+s.count+' 次':'已取消 · 未执行')
  return
 }
 const a=s.active
 if(!cancel)a.at=p
 const to=cancel?'gap':zoneAt(s,p),r=rule(s,a,to)
 const from=pose(s,a),oldFrom=pose(s,a,true)
 Object.assign(a,{from,oldFrom,start:s.now})
 s.owner=s.active=null
 if(r.ok){
  const n=s.items.filter(b=>b.state==='placed'&&b.zone===a.zone).length
  a.dest=slot(s,a.zone,n);a.state='placed';s.count++
  const speed=a.progress>0&&a.progress<=fast,delta=gains[s.combo+'-'+Number(speed)]
  s.score+=delta;s.combo++;a.gain=delta
  tell(s,(speed?'极速上架':'已上架')+'  +'+delta)
 }else{
  if(r.broken)s.combo=0
  if(r.grace&&!a.graced){
   a.progress=Math.max(0,a.progress-r.grace);a.graced=true
   a.x=(1010-a.progress*940)*s.g.w/1080
  }
  a.state='return';a.reason=r.reason
  a.duration=r.reason==='wrong_zone'?190:r.reason==='再试一次'?145:r.reason==='已取消'?140:160
  const label=s.g.names[a.zone]
  tell(s,({wrong_zone:'放错了 · 应放'+label,locked:'点击货架加固',needs_weigh:'请先称重','再试一次':'再试一次 · 拖到西区'})[r.reason]||r.reason)
 }
}
// 用相同事件驱动逐帧回看与试按，回放定位到指定毫秒时从初始状态重算。
function replay(id,key,t,low=false){
 const s=create(id,key,low),g=s.g,at=(time,fn)=>{if(time<=t){advance(s,time);fn()}}
 if(s.buttonRect){
  const b=s.buttonRect,p={x:b.x+b.w*.5,y:b.y+b.h/2}
  if(['press','slide','prop'].includes(key)){
   at(100,()=>down(s,p,1))
   if(key==='slide'){at(193,()=>move(s,{x:2,y:p.y},1));at(280,()=>move(s,p,1))}
   at(key==='slide'?360:key==='prop'?260:143,()=>release(s,p,1))
   if(t>=100&&t<(key==='slide'?360:key==='prop'?260:143))s.finger=key==='slide'&&t>=193&&t<280?{x:2,y:p.y}:p
  }
 }else{
  const a=s.items[key==='right'||s.items.length===1?0:1],to=cases[key][2]
  function path(item,start,drop,where,catching=false){
   if(t<start)return
   advance(s,start)
   const p=pose(s,item)
   if(!down(s,p,1))return
   const dest=typeof where==='number'?{x:g.cols[where].x+g.cols[where].w/2,y:g.bt-g.row*1.64}:
     where==='gap'?{x:g.w/2,y:g.bt-70}:{x:g.w*(where==='bin'?.75:.25),y:(g.end+g.ty)/2}
   const u=ease((Math.min(t,drop)-start-(catching?0:90))/(drop-start-(catching?0:90)-85))
   const q=point(p,dest,u);q.x+=Math.sin(u*Math.PI)*(item.i?18:-18)
   advance(s,Math.min(t,drop));move(s,q,1)
   if(t>=drop)release(s,dest,1)
  }
  path(a,80,key==='hold'?910:620,to)
  if(key==='again')path(a,705,1150,0,true)
  if(key==='repeat')path(s.items[0],677,1150,0)
 }
 advance(s,t)
 return s
}
return {cases,create,replay,pose,down,move,release,advance,slot,zoneAt,rule,depth,unit,point}
})()
