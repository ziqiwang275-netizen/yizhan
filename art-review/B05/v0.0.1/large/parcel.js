'use strict'
// Centre anchor. The owner selects the real footprint and timing for each state.
;(function(root){
 const files={
   bigShell:'parts/shell.png',bigClasp:'parts/clasp.png',
   bigFace0:'parts/face_0.png',bigFace1:'parts/face_1.png',bigFace2:'parts/face_2.png'
 }
 function draw(g,im,{x,y,w,h=.891*w,zone=0,angle=0,shrunk=false,reduced=false}){
   // No autonomous wobble or motion, including in reduced mode. Only the middle
   // panel extends. The tape, strap bends, label and buckle keep their proportions.
   const H=h*360/w
   const body=im.bigShell
   g.save()
   g.translate(x,y);g.rotate(angle);g.scale(w/360,w/360);g.translate(-180,-H/2)
   if(Math.abs(H-321)<.3)g.drawImage(body,0,0,360,H)
   else {
     // Overlap solid paper, away from the corner silhouettes, to avoid seams
     // between independently sampled regions even at 1x on a 36-px-wide box.
     const span=H-215,tiles=Math.max(1,Math.round(span/94)),step=span/tiles
     for(let i=0;i<tiles;i++){
       g.drawImage(body,0,146,360,76,0,122+i*step,360,step+12)
     }
     g.drawImage(body,0,0,360,134,0,0,360,134)
     g.drawImage(body,0,228,360,93,0,H-93,360,93)
   }
   g.drawImage(im['bigFace'+zone],57,H/2-61.5,246,201)
   if(shrunk)g.drawImage(im.bigClasp,34,8,292,96)
   g.restore()
   return 0
 }
 const api={files,draw}
 root.LargeFX=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
