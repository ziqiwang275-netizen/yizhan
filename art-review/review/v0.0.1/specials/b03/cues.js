'use strict'
;(function(root){
function guidePath(g,o,cells){
 const {W,s,lanes}=o,l=lanes[0]
 const x=l.positions[1]*W,y=l.cy
 const [a,b,w,h]=cells[0][2],tx=a+w*.52,ty=b+h*.57
 g.save();g.strokeStyle='#fff588';g.lineWidth=3;g.shadowColor='#fc8600';g.shadowBlur=4*s
 g.beginPath();g.roundRect(x-l.boxW*.555,y-l.boxW*.513,l.boxW*1.11,l.boxW*1.045,11*s);g.stroke()
 // Pass through the divider so that neither the moving label nor the column header is covered.
 g.strokeStyle='#fff6bf';g.lineCap='round';g.lineWidth=3*s;g.setLineDash([4*s,6*s])
 g.beginPath();g.moveTo(x-7*s,y+l.boxW*.47);g.bezierCurveTo(x-10*s,y+l.boxW*.91,W*.5,o.sy-22*s,W*.5,o.sy+20*s)
 g.bezierCurveTo(W*.5,ty,W*.44,ty,tx+10*s,ty);g.stroke()
 g.setLineDash([]);g.beginPath();g.moveTo(tx+18*s,ty-8*s);g.lineTo(tx+9*s,ty);g.lineTo(tx+18*s,ty+8*s);g.stroke();g.restore()
}
function feedback(ctx,o,low){
const reduced={matches:low},win={...o,...o.layout,...o.rack}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),smooth=t=>{const q=clamp(t,0,1);return q*q*(3-2*q)}
function heldPose(box,x,y,angle=0,settle=0) {
  const head=win.targets[0][1], [,top,width,h]=win.cells[0].at(-1)
  const full=box.lane.boxW*1.07
  // The 6-column shelf is narrower than a lifted parcel. Keep the printed
  // face inside the thread, without changing the actual hit-test position.
  const fit=win.level===56?Math.max(win.boxW,Math.min(width-6,(h-4)/.891)):full
  const w=full+(fit-full)*smooth((y-head+24)/24), pad=w*.57
  const lift=clamp(full*.75,35,45), free=y-lift
  const above=head-pad-1, below=top+pad+1
  // Stay clear at the centre of the first slot. Cross behind the sign near
  // the divider, then smoothly return to the normal fingertip offset.
  const span=(below-above)*.32
  const mid=top+(win.level===56?Math.min(h,lift+3):h*.5+span)
  const t=clamp((y-mid+span)/(span*2),0,1), blend=t*t*(3-2*t)
  const crossing=Math.min(free,above)*(1-blend)+Math.max(free,below)*blend
  const moving=Math.min(free,crossing)
  // If the player pauses on the join, clear the nameplate after the crossing.
  const lower=win.level===56?top+h*.5:top+Math.max(h*.5,w*.446+1)
  const rest=free<lower-12?Math.min(above,free):Math.max(free,lower)
  const cy=moving+(rest-moving)*settle
  return {cx:clamp(x,pad,win.W-pad),cy:clamp(cy,win.work+pad,win.tray-pad),w,angle}
}

function rim([l,t,w,h],opacity) {
  const size=Math.min(w,h), cx=l+w/2
  const line=clamp(size*.052,1.8,3.3), inset=line/2+.6
  const width=Math.min(w,h*1.6)-2*inset
  ctx.save()
  ctx.globalAlpha*=opacity
  ctx.lineCap='round'
  ctx.setLineDash([clamp(size*.11,4,11),clamp(size*.09,4,9)])
  ctx.beginPath()
  ctx.roundRect(cx-width/2,t+inset,width,h-2*inset,size*.118)
  ctx.lineWidth=line+1.3
  ctx.strokeStyle='#995015'
  ctx.stroke()
  ctx.lineWidth=line
  ctx.strokeStyle='#fff69b'
  ctx.shadowBlur=size*.15
  ctx.shadowColor='#ffb023'
  ctx.stroke()
  ctx.stroke()
  ctx.restore()
}
const slot = col => win.cells[col][win.counts[col]]

function stamp(kind,col,age) {
  const cell=slot(col), [l,t,w,h]=cell
  const cx=l+w/2, cy=t+h/2
  ctx.save()
  ctx.globalAlpha=1-smooth((age-620)/110)
  if(kind==='teach') {
    rim(cell,1)
    const width=Math.min(98,h*1.6-16)
    ctx.fillStyle='#125b4b'
    ctx.beginPath()
    ctx.roundRect(cx-width/2,cy-14,width,28,13)
    ctx.fill()
    ctx.fillStyle='#f3fff8'
    ctx.font='bold 15px "Microsoft YaHei",sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillText('拖到'+win.labels[col],cx,cy,width-6)
  } else {
    const correct=kind==='correct'
    const d=Math.min(16,Math.min(w,h)*.375)
    const scale=reduced.matches?1:1+.1*Math.sin(Math.PI*clamp(age/140,0,1))
    ctx.translate(cx,cy)
    ctx.scale(scale,scale)
    ctx.lineCap='round'
    ctx.lineJoin='round'
    ctx.strokeStyle='#fff8dd'
    ctx.lineWidth=1.7
    ctx.beginPath()
    ctx.arc(0,0,d,0,Math.PI*2)
    ctx.fillStyle=correct?'#086446':'#a52924'
    ctx.fill()
    ctx.stroke()
    ctx.lineWidth=d*.23
    ctx.beginPath()
    if(correct) {
      ctx.moveTo(-d*.5,-d*.03)
      ctx.lineTo(-d*.13,d*.37)
      ctx.lineTo(d*.52,-d*.38)
    } else for(const side of [-1,1]) {
      ctx.moveTo(-d*.4,side*d*.4)
      ctx.lineTo(d*.4,-side*d*.4)
    }
    ctx.stroke()
  }
  ctx.restore()
}

return {heldPose,rim,stamp}}
root.B03Cues={guidePath,feedback}
})(globalThis)
