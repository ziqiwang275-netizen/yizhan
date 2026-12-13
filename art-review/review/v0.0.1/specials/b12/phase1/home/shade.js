// Local light on the left awning and the glass of the parked van. Coordinates
// come from the original 2× parts. No extra texture, canvas or background copy.
;(function(){
 'use strict'
 const clamp=v=>Math.max(0,Math.min(1,v))
 const ease=v=>.5-.5*Math.cos(Math.PI*clamp(v))
 function wave(t,start,peak,end){
  return t<peak?ease((t-start)/(peak-start)):ease((end-t)/(end-peak))
 }
 function sample({ms,amount}){
  const t=((ms%10800)+10800)%10800,k=clamp(amount)
  // A second gust lifts the branch a little on the way down. Keep still
  // through the ear flick and the whole look-down / parcel adjustment.
  const gust=wave(t,230,1500,2830)+.26*wave(t,1940,2610,3010)+.43*wave(t,3780,4520,5370)
  return {
   lift:gust*k,
   light:wave(t,8310,9200,10450)*k,
   across:ease((t-8310)/2140)
  }
 }
 function awning(g,s,y,lift){
  g.save()
  g.translate(0,y);g.scale(s,s)
  // The downturned lip is below the projected pattern. The mottled shadow
  // follows the same branch, with a longer lever on the right-hand leaf.
  g.globalAlpha*=lift
  for(const [x,y,w,h,angle] of [[5,24,17,9,.58],[21,28,15,8,-.71],[33,35,12,7,.76],[46,32,12,7,-.84]]){
   g.save()
   g.translate(x+4*lift,y-lift*(2+x*.11));g.rotate(angle-lift*.12);g.scale(w,h)
   const v=g.createRadialGradient(0,0,0,0,0,1)
   v.addColorStop(0,'rgba(76,66,37,.20)');v.addColorStop(.52,'rgba(76,66,37,.155)')
   v.addColorStop(1,'rgba(76,66,37,0)')
   g.fillStyle=v;g.fillRect(-1,-1,2,2)
   g.restore()
  }
  g.restore()
 }
 function glass(g,[left,top,size],light,across){
  g.save()
  g.translate(left,top);g.scale(size,size)
  // The thin rubber seal and the headlamps stay perfectly still.
  g.beginPath()
  g.moveTo(.597,.208);g.quadraticCurveTo(.59,.19,.615,.189);g.lineTo(.768,.189)
  g.quadraticCurveTo(.806,.202,.86,.39);g.lineTo(.671,.4);g.closePath();g.clip()
  const p=.46+.48*across,band=g.createLinearGradient(p,.224,p+.112,.17)
  band.addColorStop(0,'rgba(255,247,213,0)');band.addColorStop(.42,'rgba(255,250,222,.46)')
  band.addColorStop(1,'rgba(255,247,213,0)')
  g.globalAlpha*=light;g.fillStyle=band;g.fillRect(.55,.17,.35,.25)
  g.restore()
 }
 function paint(g,anchor,s,air,leaf){
  const {lift,light,across}=sample(air)
  if(lift){
   // Pivot below the left crop so the cut twig cannot peel off the edge.
   const y=74*s
   g.save();g.translate(0,y);g.rotate(-lift*3.35*Math.PI/180);g.translate(0,-y)
   leaf();g.restore()
   awning(g,s,anchor.roof,lift)
  }else leaf()
  if(light)glass(g,anchor.glass,light,across)
 }
 globalThis.B12Shade={sample,paint}
})()
