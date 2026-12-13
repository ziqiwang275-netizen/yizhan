// Shared only by the three B12 art studies and their comparison page. All times in ms.
;(function(root){
 'use strict'
 const period=10800,drop=180,restore=760,urgentScale=.45
 const waits=Object.freeze({contact:160,cancel:180,wrong:660,land:360,pack:620,daily:750})
 const clamp=n=>Math.min(1,Math.max(0,n))
 const ease=n=>.5-.5*Math.cos(Math.PI*clamp(n))
 const quietFor=event=>waits[event.packed?'pack':event.points?'land':event.kind==='wrong'?'wrong':'cancel']
 const danger=h=>h.mode!=='relax'&&(h.overflow>=h.limit-1||h.mode==='challenge'&&Math.ceil(h.seconds)<=10)
 function envelope(now,first,through){
  return 1-ease((now-first)/drop)+ease((now-Math.max(through,first+drop))/restore)
 }
 function level(amount,low,alarm,urgent=false){
  return low||alarm?0:clamp(amount)*(urgent?urgentScale:1)
 }
 function focus(){
  let start=-Infinity,from=1,held=false,quiet=-Infinity
  function sample(now){
   const fall=from*(1-ease((now-start)/drop))
   return held?fall:fall+(1-fall)*ease((now-quiet)/restore)
  }
  function press(now){
   from=sample(now);held=true;start=now
  }
  function release(now,delay){
   if(!held)return
   // Picking up and cancelling another parcel must not cut short a stamp or warning.
   quiet=Math.max(quiet,now+delay,start+drop);held=false
  }
  return {sample,press,release,active:now=>held||now<quiet+restore}
 }
 root.ShopFocus=Object.freeze({focus,drop,restore,ease,period,waits,quietFor,level,envelope,danger,urgentScale})
})(globalThis)
