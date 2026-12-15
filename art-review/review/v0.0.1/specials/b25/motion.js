'use strict'
// Presentation only. The lesson, hit test, score and pack order still belong to B18.
;((root)=>{
 const {clamp}=SortMotion
 const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t))
 const beat=(t,a,b,c)=>ease((t-a)/(b-a))-ease((t-b)/(c-b))
 function activate(v){
  const c=v.practice,{s}=c
  if(c.n===56&&s.index&&s.first25==null)s.first25=s.born
  s.misses??=0
  const setup=c.setup.bind(c),end=c.end.bind(c),move=c.move.bind(c),begin=c.begin.bind(c)
  // A short stationary squeeze gives way to the existing lift immediately on travel.
  v.grip25=(p,s)=>{
   const h=s.hand
   if(v.low||!h)return p
   const d=Math.hypot(h.x-h.x0,h.y-h.y0)
   const age=s.now-h.born,still=1-ease(d/9)
   if(!still||age>=160)return p
   const press=beat(age,0,55,125)*still
   const take=still*(1-ease((age-55)/105))
   const base=h.caught
   const w=p.w+(base.w-p.w)*take,hgt=p.h+(base.h-p.h)*take
   p.w=w*(1+.038*press);p.h=hgt*(1-.062*press)
   p.y+=(base.y-p.y)*take+(hgt-p.h)/2
   return p
  }
  c.begin=p=>{
   const ok=begin(p)
   if(ok){s.hover25=s.now;s.focus25=s.now}
   return ok
  }
  c.move=p=>{
   const old=s.hand?.zone
   move(p)
   if(s.hand&&old!==s.hand.zone)s.hover25=s.now
  }
  c.end=()=>{
   const held=s.hand,first=c.n===56&&!s.index
   end()
   if(!held)return
   if(s.back){
    if(s.error!=='cancel')s.misses++
    return
   }
   if(first)s.first25=s.now
   s.focus25=s.now
  }
  c.setup=()=>{
   const state=setup(),{f}=state
   if(c.n===56&&s.first25!=null){
    // The recorded cue jumps ahead on the second and third drop. Age all seals
    // against visible time, even when the player waits between recorded cues.
    const first=B15Samples[56].track.events.find(e=>e.pack).t
    for(const p of f.packs){
     const event=B15Samples[56].track.events.find(e=>e.pack&&e.zone===p.z)
     p.at=f.t-(s.now-s.first25-(event.t-first))
    }
    if(f.land&&s.phase==='done')f.land.at-=Math.max(0,s.now-s.born-(f.t-s.at))
   }
   const actor=v.art.o.actor
   if(actor){
    const t=s.now,age=f.packs.length?f.t-f.packs[0].at:-1
    const aim=s.hand?s.hand.x/v.o.W*2-1:0
    const pose=age>=0?Actor24.counter('send',age,v.low):
     ShiftFX.sample({t,look:aim,dragging:!!s.hand,reduced:v.low})
    if(s.hand&&!v.low){
     const follow=ease((t-s.focus25-60)/150)
     pose.turn=aim*follow*14;pose.roll=.045*follow*aim;pose.gazeY=-7
    }
    if(f.land&&f.land.z>=0&&!v.low)pose.twitch+=beat(f.t-f.land.at,40,145,365)
    actor.pose24=pose
   }
   return state
  }
  c.feedback=g=>{
   const {frame:f,stats}=c,{o}=v,k=o.s
   const first=f.packs[0],age=first?f.t-first.at:-1
   const alarm=f.overflow>=v.art.r.limit-1
   const ms=v.low?32:300
   const contact=age>=0&&(v.low?age:SortPaint.stampTime(age,s.delta||0))>=ms
   const rect=stats.ticket?.rect
   const hand=s.hand
   stats.alert=alarm;stats.contact=!!(first&&contact&&age<(v.low?140:420))
   // Only the existing ticket receives a glint. No new particle layer above the hand.
   if(rect&&contact&&!v.low&&age<420){
    const [x,y,w,h]=rect,q=1-clamp((age-300)/120)
    g.save();g.globalAlpha=q
    UI17.edge(g,x+1,y+1,w-2,h-2,8,alarm?'#ffab42':'#ffd455',2.2*k)
    g.restore()
   }
   if(hand&&hand.zone!==-1&&!v.low){
    const hit=hand.zone,slots=o.layout.cells[hit]
    const cell=hit===-2?o.bin:hit===-3?o.scale:slots?.[Math.min(slots.length-1,f.stock[hit].length)]
    if(cell&&!stats.avoid.some(r=>SortPaint.overlaps(cell,r))){
     const [x,y,w,h]=cell,q=ease((s.now-s.hover25)/76)
     g.save();g.globalAlpha=q*.84
     UI17.edge(g,x+3,y+3,w-6,h-6,6,'#fff6d7',1.8*k);g.restore()
    }
   }
   if(s.back&&s.back.z>=0&&s.error!=='locked'&&!v.low){
    const cells=o.layout.cells[s.back.z]
    const q=1-clamp((s.now-s.back.born)/s.back.duration)
    const cell=cells.find(r=>!stats.avoid.some(a=>SortPaint.overlaps(r,a)))
    if(cell){
     const [x,y,w,h]=cell
     g.save();g.globalAlpha=q
     UI17.edge(g,x+2,y+2,w-4,h-4,7,'#a83c27',2.4);g.restore()
    }
   }
  }
  // The final cue includes 340 ms of settle. Complete the remaining 150 ms of
  // the last receipt on the same clock before sleeping.
  const moving=c.moving.bind(c)
  c.moving=()=>moving()||c.n===56&&s.phase==='done'&&s.now-s.born<510
 }
 root.Motion25={activate}
})(globalThis)
