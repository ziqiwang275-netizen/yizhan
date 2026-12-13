'use strict'
const assert=require('node:assert/strict')

// Each rect is the original, unpadded source area in export pixels.
// Validate the whole page first. A malformed rect must not affect another sprite.
function extrude(canvas,rects,pad=2){
 const {width,height}=canvas
 assert(Number.isInteger(pad)&&pad>=1)
 for(const [i,r]of rects.entries()){
  assert(r.length===4&&r.every(Number.isInteger),'integer atlas rect '+i)
  const [x,y,w,h]=r
  assert(w>0&&h>0&&x>=pad&&y>=pad&&x+w+pad<=width&&y+h+pad<=height,'atlas bounds '+i)
  for(let j=0;j<i;j++){
   const [a,b,c,d]=rects[j]
   assert(x+w+2*pad<=a||a+c+2*pad<=x||y+h+2*pad<=b||b+d+2*pad<=y,'atlas gutters '+i+' / '+j)
  }
 }
 const g=canvas.getContext('2d')
 // Copy exact pixel strips. putImageData ignores the current transform and
 // overwrites alpha even where the original edge is transparent. Horizontal
 // strips include the new side columns, so all four corner texels extend too.
 for(const [x,y,w,h]of rects){
  const left=g.getImageData(x,y,1,h),right=g.getImageData(x+w-1,y,1,h)
  for(let i=0;i<pad;i++){
   g.putImageData(left,x-1-i,y)
   g.putImageData(right,x+w+i,y)
  }
  const top=g.getImageData(x-pad,y,w+2*pad,1),bottom=g.getImageData(x-pad,y+h-1,w+2*pad,1)
  for(let i=0;i<pad;i++){
   g.putImageData(top,x-pad,y-1-i)
   g.putImageData(bottom,x-pad,y+h+i)
  }
 }
 return canvas
}
module.exports={extrude}
