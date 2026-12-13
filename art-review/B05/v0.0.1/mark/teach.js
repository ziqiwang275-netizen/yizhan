// Non-interactive artwork. The caller owns the clock, freeze state and hit areas.
;(function (root) {
'use strict'
const files = {
  markHand: '../../../B03/v0.0.1/props/hand.png',
  markFrame: '../../../B01/v0.0.1/foundation/png/frame.png',
  markPaper: '../../../B01/v0.0.1/foundation/png/paper.png',
  markCheck: '../../../B01/v0.0.1/foundation/icons/png/check.png'
}
const clamp = t => Math.min(1, Math.max(0, t))
const ease = t => (t = clamp(t), t*t*(3-2*t))
const cocoa = '#3b271b'

// The review viewer may pack smaller copies. Keep B01's original relative cuts.
function slice(g, img, x, y, w, h, edge, frame) {
  const W = img.width, H = img.height
  const [qx, qt, qb] = frame ? [86/606, 83/420, 103/420] : [66/540, 62/390, 76/390]
  const u = [0, Math.round(W*qx), Math.round(W*(1-qx)), W]
  const v = [0, Math.round(H*qt), Math.round(H*(1-qb)), H]
  const transform = g.getTransform()
  const snap = (n, scale, shift) => (Math.round(n*scale+shift)-shift)/scale
  const a = [x, x+edge, x+w-edge, x+w].map(n => snap(n, transform.a, transform.e))
  const b = [y, y+edge*qt/qx*H/W, y+h-edge*qb/qx*H/W, y+h].map(n => snap(n, transform.d, transform.f))
  for(let j=0; j<3; j++) for(let i=0; i<3; i++) {
    g.drawImage(img,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],a[i],b[j],a[i+1]-a[i],b[j+1]-b[j])
  }
}
function rounded(g,x,y,w,h,r,paint) {
  g.fillStyle=paint
  g.beginPath()
  g.roundRect(x,y,w,h,r)
  g.fill()
}
function ink(g,str,x,y,px,color,limit) {
  g.fillStyle=color
  g.textAlign='center'
  g.textBaseline='alphabetic'
  g.font='bold '+px+'px "PingFang SC","Microsoft YaHei",sans-serif'
  const m=g.measureText(str)
  const offset = Number.isFinite(m.actualBoundingBoxAscent) ?
    (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5 : px*.35
  g.fillText(str,x,y+offset,limit)
}
function spool(g,im,x,y,n,state) {
  const active=state==='now', done=state==='done'
  rounded(g,x-12.5,y-12,25,26,12.5,active?'#a6612c':done?'#3c8163':'#c0a27d')
  const face=g.createLinearGradient(x-4,y-12,x+4,y+11)
  face.addColorStop(0, active?'#fff4aa':done?'#e5fff1':'#e8d7bf')
  face.addColorStop(.48, active?'#ffda69':done?'#99e9b6':'#fbf0da')
  face.addColorStop(1,active?'#ffb53d':done?'#75c796':'#fff6e4')
  rounded(g,x-12.25,y-12.6,24.5,24.5,12.25,face)
  if(done) g.drawImage(im.markCheck,x-10,y-10,20,20)
  else ink(g,String(n),x,y-.55,16,active?cocoa:'#705740',15)
}

// Keep the same nine-slice cuts, card fittings and fingertip pivot as guide/teach.js.
// The guide is distributed independently so loading this file does not need level 4.
function card(g,im,o,step,zone,cell,retry) {
  const s=o.s, h=Math.min(60,(o.tray-o.shelfEnd)/s-8)
  const single=step==='large', reveal=step==='reveal'
  let message
  // No destination, color, route or shelf lookup while the question label is hidden.
  if(step==='scan')message=retry?'再点一下问号包裹':'点问号包裹扫码'
  else {
    const region=o.rack.labels[zone]
    const double=single && cell && cell[3]>o.layout.cells[zone][0][3]*1.5
    message=retry?'再试试，拖到'+region:single?
      '把大件拖到'+region+(double?'，占两格':''):'把包裹拖到'+region
  }
  g.save()
  g.translate(o.W*.5,(o.tray+o.shelfEnd)*.5)
  g.scale(s,s)
  const y=-h*.5
  rounded(g,-167,y+3,334,h-1,15,'rgba(113,56,18,.32)')
  slice(g,im.markFrame,-170,y,340,h,17,true)
  slice(g,im.markPaper,-165,y+4.5,330,h-10.5,13,false)
  if(single)spool(g,im,-148,-1,1,'now')
  else {
    rounded(g,-143,-3,31,5,2.5,reveal?'#4b9873':'#d6b98d')
    spool(g,im,-148,-1,1,reveal?'done':'now')
    spool(g,im,-117,-1,2,reveal?'now':'next')
  }
  ink(g,message,single?-18:-3,-1,18,cocoa,single?216:190)
  // A small printed status tab with no independent hit area.
  rounded(g,99,-13,59,25,9,'#c2a67c')
  rounded(g,99,-14,59,24.5,9,'#175e51')
  rounded(g,106,-7.5,3.1,11.5,1.45,'#fff7da')
  rounded(g,111.5,-7.5,3.1,11.5,1.45,'#fff7da')
  ink(g,'时停',135,-1.7,15,'#fff7da',33)
  g.restore()
}
function hand(g,img,x,y,h,angle,flip) {
  const w=img.width*h/img.height
  g.save()
  g.translate(x,y)
  if (flip) g.scale(-1,1)
  g.rotate(angle)
  const dpi=Math.abs(g.getTransform().a)+Math.abs(g.getTransform().b)
  g.shadowColor='rgba(66,31,10,.58)'
  g.shadowOffsetY=.95*dpi
  g.shadowBlur=.55*dpi
  // Pivot at the tip of the index finger. Keep the cuff outside the label.
  g.drawImage(img,-w*.343,-h*.017,w,h)
  g.restore()
}

function drag(g,im,o,zone,box,cell,t,reduced) {
  const {s,layout}=o
  const [x,y,w,h]=cell
  const side=zone===0 || (zone<layout.heads.length-1 && box.x>x+w*.5)?1:-1
  const a=layout.heads[zone], b=layout.heads[zone+side]
  const gate=side>0?(a[0]+a[2]+b[0])*.5:(a[0]+b[0]+b[2])*.5
  const fromX=box.x+box.w*.11*side, bottom=box.y+box.h*.5
  const fromY=bottom+4*s, bendY=a[1]-7*s
  const endX=x+w*.5+side*(w*.5-5.5*s), endY=y+h*.5
  const lane=o.lanes[0], badgeBottom=lane.foot+lane.beltH*(.264+.367*.5)
  // Run down the shared stile to the actual one- or two-cell target. Nothing
  // crosses a sign, or the face of a parcel already stacked in a neighboring bay.
  g.lineJoin='round'
  g.lineCap='round'
  g.setLineDash([5*s,7*s])
  for(const [size,paint] of [[5,'#79482a'],[3,'#fff3a8']]) {
    g.beginPath()
    g.moveTo(fromX,fromY)
    g.bezierCurveTo(fromX+(gate-fromX)*.2,fromY+17*s,gate,Math.max(bendY-14*s,badgeBottom+8*s),gate,bendY)
    g.lineTo(gate,endY-13*s)
    g.quadraticCurveTo(gate,endY,endX+5*side*s,endY)
    g.strokeStyle=paint
    g.lineWidth=size*s
    g.stroke()
  }
  g.setLineDash([])
  g.beginPath()
  g.moveTo(endX,endY)
  g.lineTo(endX+10*side*s,endY-9*s)
  g.lineTo(endX+12*side*s,endY+5*s)
  g.closePath()
  g.lineWidth=2*s
  g.strokeStyle='#79482a'
  g.stroke()
  g.fillStyle='#ffed7a'
  g.fill()
  const cycle=t%1800
  const p=reduced || cycle>=1265?0:ease((cycle-200)/730)
  const dist=Math.min(Math.abs(gate-fromX)*.52,68*s)
  const height=Math.min(41*s,(a[1]-fromY)*1.04)
  if(!reduced)g.globalAlpha*=1-ease((cycle-900)/210)*(1-ease((cycle-1420)/210))
  g.beginPath()
  g.rect(0,bottom+1,o.W,a[1]-2-bottom)
  g.clip()
  hand(g,im.markHand,fromX-side*p*dist,fromY+5*s+6*s*p,height,-1.14,side<0)
}
function tap(g,im,o,box,t,reduced) {
  // Press just below the label. Change only the fingertip and one concentric
  // local ring. The tap has no horizontal travel and never points to the rack.
  const {s}=o
  const bottom=box.y+box.h*.5
  const gap=o.sy-bottom-2*s
  const tipX=box.x, tipY=bottom+3*s
  const cycle=t%1450
  const press=reduced?1:ease((cycle-140)/110)*(1-ease((cycle-320)/170))
  const wave=reduced?.55:clamp((cycle-240)/550)
  g.beginPath()
  g.rect(0,bottom+.7*s,o.W,gap)
  g.clip()
  if(wave>0&&wave<1) {
    g.save()
    g.globalAlpha*=1-ease((wave-.65)/.35)
    g.beginPath()
    g.arc(tipX,tipY,(5+11*wave)*s,0,2*Math.PI)
    g.strokeStyle='#17695f'
    g.lineWidth=5*s
    g.stroke()
    g.strokeStyle='#edfff7'
    g.lineWidth=2.8*s
    g.stroke()
    g.restore()
  }
  const height=Math.min(42*s,gap-5*s)
  hand(g,im.markHand,tipX,tipY+(1-press)*2*s,height*(1-press*.105),-.13,false)
}
function draw(g,im,{o,step,t=0,zone=0,box,cell,dragging=false,reduced=false,retry=false}) {
  if(step!=='large'&&step!=='scan'&&step!=='reveal')return
  g.save()
  card(g,im,o,step,zone,cell,retry)
  if(!dragging&&box) {
    if(step==='scan')tap(g,im,o,box,t,reduced)
    else if(cell)drag(g,im,o,zone,box,cell,t,reduced)
  }
  g.restore()
}
const api={files,draw}
if(typeof module!=='undefined'&&module.exports)module.exports=api
root.MarkFX=api
})(globalThis)
