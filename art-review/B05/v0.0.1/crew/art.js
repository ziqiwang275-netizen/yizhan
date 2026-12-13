// B05 · SPEC-17 / 18. Canvas 2D only. All coordinates are logical pixels.
;(function (root) {
 'use strict'
 const files={
   crewHull:'mobile/hull.png',crewRight:'mobile/right.png',crewLeft:'mobile/left.png',
   crewRim:'mobile/rim.png',crewBlade:'mobile/blade.png',crewPin:'mobile/pin.png',
   crewApron:'mobile/apron.png',crewPass:'mobile/pass.png'
 }
 function drone(g,im,{x,y,w,ms=0,grip=0,reduced=false}) {
   const hold=Math.max(0,Math.min(1,grip))
   const phase=reduced?0:Math.max(0,ms)*2*Math.PI/440
   g.save();g.translate(x,y);g.scale(w/600,w/600)
   // The sockets follow the body. Retracting a jaw pulls its tip inward around
   // a physical hinge. Box top is at +198 (0.33w), clear of the smile screen.
   for(const s of [-1,1]){
     g.save();g.translate(s*(86+36*(1-hold)),106)
     g.rotate(-s*.16*(1-hold))
     g.drawImage(s===1?im.crewRight:im.crewLeft,-90,-22,180,160)
     g.restore()
   }
   g.drawImage(im.crewHull,-232,-92,464,248)
   for(const s of [-1,1]){
     g.save();g.translate(s*172,-109)
     g.drawImage(im.crewRim,-128,-46,256,120)
     g.save()
     // Spin in the local plane BEFORE projecting it into an ellipse.
     g.scale(1,.316);g.rotate(s*(phase-.22))
     g.drawImage(im.crewBlade,-122,-44,244,88)
     g.restore()
     g.drawImage(im.crewPin,-36,-35,72,56)
     g.restore()
   }
   g.restore()
 }
 function tag(g,im,{x,y,w,ms=-1,reduced=false}) {
   // The suspended name plate settles once. No idle loop or number badge.
   const t=ms<0||ms>=260||reduced?0:ms/260
   const swing=Math.sin(t*2.5*Math.PI)*(1-t)*(1-t)
   g.save();g.translate(x,y);g.scale(w/384,w/384)
   g.drawImage(im.crewApron,-192,-192,384,384)
   g.translate(0,-53)
   g.rotate(-.305*swing)
   g.drawImage(im.crewPass,-142,-22,284,196)
   g.restore()
 }
 const api={files,drone,tag}
 if(typeof module==='object'&&module.exports)module.exports=api
 else root.CrewFX=api
})(globalThis)
