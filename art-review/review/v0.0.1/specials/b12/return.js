// Touch the last painted parcel on the way back. Its belt position still
// determines the art fixture's score, even if the finger catches it mid-air.
;(function(root){
 'use strict'
 const mix=(a,b,k)=>a+(b-a)*k
 function paint(back,box,now,low){
  const k=root.ShopFocus.ease((now-back.born)/back.duration)
  if(k>=1)return null
  if(low)return {...box,alpha:k}
  const p={}
  for(const key of ['x','y','w','h','angle'])p[key]=mix(back.pos[key],box[key]||0,k)
  return p
 }
 function carry(pose,hand,now,low){
  if(!hand.caught)return pose
  // Keep the parcel under the same finger without carrying over its red X.
  const distance=Math.hypot(hand.x-hand.x0,hand.y-hand.y0)
  const k=low?1:Math.max(root.ShopFocus.ease((now-hand.born)/100),Math.min(1,distance/12))
  for(const key of ['x','y','w','h','angle'])pose[key]=mix(hand.caught[key]||0,pose[key],k)
  return pose
 }
 root.ShopReturn={paint,carry}
})(globalThis)
