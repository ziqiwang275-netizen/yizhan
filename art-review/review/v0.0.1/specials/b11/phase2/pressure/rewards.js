// Injected into the B04 pressure painter's private scope by bundle.cjs.
// A gap between two columns is never a drop target. The held parcel can still
// obscure a receipt in that gap, so use its actual screen footprint as well.
function rewards(g,im,o,s,low,drag,stats){
 const {cells,boxW}=o.layout
 const hand=grip(null,null,o,s,low,drag)
 const occupied=[hand?.rect,hand?.clock].filter(Boolean)
 const conflicts=([x,y,w,h])=>occupied.some(([l,t,a,b])=>x<l+a+2&&x+w>l-2&&y<t+b+2&&y+h>t-2)
 stats.paper=[];stats.released=[];stats.hand=hand
 const blocked=z=>z===drag?.zone||(!drag&&z===s.motion?.zone)
 for(const group of groupPacks(s.events)){
  const ms=s.t-group.t,all=group.members
  if(ms>=620+250)continue
  const lead=all[0],latest=all.at(-1),vip=all.some(e=>e.pack.vipBonus>0)
  const stale=a=>s.counts[a.zone]>0||replaced(s.events,a)
  for(const a of all){
   const age=s.t-a.t,main=a===lead
   if(age>=(low?140:620)||stale(a)||blocked(a.zone))continue
   const cellsHere=cells[a.zone],foot=cellsHere[0],base=cellsHere[2]
   if(conflicts([base[0],base[1],base[2],foot[1]+foot[3]-base[1]]))continue
   const boxes=Array(a.pack.count).fill(src(o,im,a.zone))
   if(a.pack.vipBonus)boxes[boxes.length-1]=im.vip
   const strong=main?vip:!!a.pack.vipBonus,chain=main?latest.pack.chain:a.pack.chain
   stats.particles+=root.PackFX.draw(g,im,{cells:cellsHere,boxW,boxes,ms:age,strong,chain,lead:main,reduced:low,budget:max(0,(s.alarm?6:36)-stats.particles)})
   stats.released.push(a.zone)
   if(main&&!low&&age>=275&&age<350)stats.main++
  }
  if(ms>=620||stats.tickets>=2||all.some(stale))continue
  const points=all.reduce((sum,e)=>sum+e.points,0)
  // Anchor to the first two freed columns. If the next hand path needs that
  // space, try the second pair, then leave the score to the fixed HUD.
  const free=new Set(all.filter(e=>!blocked(e.zone)&&(low||s.t-e.t>=110)).map(e=>e.zone))
  const candidates=[]
  for(const z of free){
   if(!free.has(z+1))continue
   const [x,y,,h]=cells[z].at(-1),[rx,,rw]=cells[z+1].at(-1)
   const edge=z===lead.zone?-3:1
   candidates.push([x+edge,y+2,rx+rw-x-2*edge,min(h*2.8,88)])
  }
  // Before a second column is free, reduced motion can show the confirmed
  // first value in its own cell without using a still-occupied neighbor.
  if(low&&all.length===1&&free.has(lead.zone)&&ms>=32)candidates.push(cells[lead.zone].at(-1))
  const rect=candidates.find(r=>!conflicts(r))
  if(!rect)continue
  const [x,y,w,h]=rect
  if(root.TicketFX.draw(g,im,{ms,x,y,w,h,packed:true,points,chain:latest.pack.chain,multiplier:latest.pack.multipliers.chain,vip,grouped:all.length>1,urgent:all.every(e=>e.pack.multipliers.alert===2),reduced:low})){
   stats.tickets++;stats.ticketSum+=points
   stats.paper.push({rect,points,chain:latest.pack.chain,vip})
  }
 }
 for(const e of s.events.filter(e=>e.kind==='land'&&s.t-e.t<490)){
  if(stats.tickets>=2||blocked(e.zone))continue
  const rect=cells[e.zone][min(o.rack.rows-1,e.row+1)]
  if(e.row===o.rack.rows-1||s.counts[e.zone]!==e.row+1||replaced(s.events,e)||conflicts(rect))continue
  const [x,y,w,h]=rect
  if(root.TicketFX.draw(g,im,{ms:s.t-e.t,x,y,w,h,points:e.points,reduced:low}))stats.tickets++
 }
}
