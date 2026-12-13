'use strict'
// Shared by both animated previews. All hit tests still use the fingertip.
;(function(root){
 const {min,max}=Math
 function lift(o,touchY,free,half,topSlot,settle=1){
  const [,head]=o.layout.heads[0], [,top,,h]=o.layout.cells[0].at(-1)
  const ceiling=head-half-1, floor=top+half+1
  // Pass behind the lip while crossing it. At rest on the header the parcel
  // is above the name. For a final slot, centre the face inside its outline.
  const travel=topSlot?h*.5:h*.6
  const t=min(1,max(0,(touchY-top)/travel)),u=t*t*(3-2*t)
  // A finger parked on the seam must never leave the face hidden. Follow
  // continuously during travel, then settle to the nearer side on release of motion.
  const k=u+(Number(t>=.5)-u)*settle
  const above=min(free,ceiling),below=max(free,topSlot?top+h*.5:floor)
  const y=above+(below-above)*k
  return max(o.work+half,min(o.shelfEnd-half,y))
 }
 function foreground(g,plate,o,cy,half){
  const [,top,,h]=o.layout.heads[0]
  if(cy+half<=top||cy-half>=top+h)return
  g.save();g.beginPath()
  for(const [x,y,w,h] of o.layout.heads)g.roundRect(x,y,w,h,min(w*.17,h*.24))
  g.clip();g.drawImage(plate,0,0,o.W,o.H);g.restore()
 }
 // Warm recessed thread and matching contrast edge. Both follow one path,
 // with no off-cell glow and no red/green cue before the actual result.
 function rim(g,cell,alpha=1){
  const [x,y,w,h]=cell
  const d=min(2.6,h*.057),pad=d*.92,step=min(7.2,h*.126)
  g.save();g.globalAlpha*=alpha
  g.lineCap='round';g.lineJoin='round'
  g.beginPath();g.roundRect(x+pad,y+pad,w-pad*2,h-pad*2,min(8,h*.145))
  g.lineWidth=d+1.65;g.strokeStyle='#874315';g.stroke()
  g.lineWidth=d;g.setLineDash([step,step*.83]);g.strokeStyle='#fff5a0';g.stroke()
  g.restore()
 }
 const api={files:{},rim,lift,foreground}
 root.SlotFX=api
 if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)
