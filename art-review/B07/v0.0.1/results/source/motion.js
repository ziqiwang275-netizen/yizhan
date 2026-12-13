'use strict'
// FLOW-14. All timings are local to a single visible bill.
;(function(root){
 const unit=t=>Math.min(1,Math.max(0,t)),ease=t=>.5-.5*Math.cos(unit(t)*Math.PI)
 const pop=t=>t<0?0:t<84?1.34-.46*ease(t/84):t<170?.88+.12*ease((t-84)/86):1
 function sample(d,live={}){
  const low=Boolean(live.low),skip=low||live.skip||live.revisit
  const t=skip?1550:Math.max(0,live.t??1550)
  const n=d.mode==='challenge'?d.s.stars:0
  const star=Array.from({length:3},(_,i)=>i<n?pop(t-215-i*90):0)
  const closing=low?0:1-ease((live.closeMs??180)/180)
  const reward=skip?0:Math.sin(Math.PI*unit((t-620)/260))
  const bonus=low?0:Math.sin(Math.PI*unit((live.creditAge??400)/320))
  return {t,open:ease(t/200),grade:Math.max(.02,pop(t-80)),star,reward,bonus,closing,
    turn:!low&&(live.flipMs??240)<110,flip:low?1:Math.abs(Math.cos(Math.PI*unit((live.flipMs??240)/220))),
    still:skip||t>=1450}
 }
 const api={sample,unit,ease,pop}
 root.SlipMotion=api
 if(typeof module==='object')module.exports=api
})(globalThis)
