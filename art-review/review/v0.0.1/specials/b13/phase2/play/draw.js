'use strict'
// All file coordinates are in texture pixels. The destination origin is the
// upper left of the original 2x plate. Draw directly into the caller's scene.
;(function(root){
 function draw(g,entry,images,restoreHeaders=false){
  g.save()
  g.imageSmoothingEnabled=true
  g.imageSmoothingQuality='high'
  for(const p of entry.parts){
   if(restoreHeaders&&p.role!=='signs')continue
   const img=images[p.file]
   if(!img)throw Error('Missing '+p.file)
   const [x,y,w,h]=p.dst
   if(p.clip){
    g.save()
    g.beginPath();g.rect(...p.clip.map(v=>v/2));g.clip()
   }
   g.drawImage(img,...p.src,x/2,y/2,w/2,h/2)
   if(p.clip)g.restore()
  }
  g.restore()
 }
 if(typeof module==='object'&&module.exports)module.exports={draw}
 else root.PlayPlate={draw}
})(globalThis)
