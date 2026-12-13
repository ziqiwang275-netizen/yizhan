// Three short lessons. Reuse the frame proportions and glove pivot of B05 step cards.
;(function (root) {
'use strict'
const files = {
  markHand: '../../../../B03/v0.0.1/props/hand.png',
  markFrame: '../../../../B01/v0.0.1/foundation/png/frame.png',
  markPaper: '../../../../B01/v0.0.1/foundation/png/paper.png',
  markCheck: '../../../../B01/v0.0.1/foundation/icons/png/check.png'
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

function draw(g,im,{o,kind,box,focus,t,held,low,retry,badge}){
 const {W,s,work,layout:L,tray,trayH}=o
 const urgent=kind==='rush',bin=kind==='returns',a=focus
 const [x,y,w,h]=a
 g.save()
 // Leave the score, native menu reservation and level label untouched.
 g.beginPath();g.rect(0,work,W,tray-work)
 g.roundRect(x+1,y+1,w-2,h-2,10*s)
 if(!held){
  const top=badge?badge[1]-1:box.y-box.h*.5-3*s
  g.roundRect(box.x-box.w/2-2,top,box.w+4,box.y+box.h*.5+4*s-top,9*s)
 }
 g.fillStyle='#30273f66';g.fill('evenodd')
 const cell=L.cells[1][0],gap=bin?3:urgent?2:1
 const A=L.heads[gap-1],B=L.heads[gap],mid=(A[0]+A[2]+B[0])*.5
 const endY=urgent?cell[1]+cell[3]*.47:y+4*s
 const endX=urgent?cell[0]+cell[2]-6*s:mid
 if(!held){
  const top=box.y+box.h*.5+3*s,bend=A[1]-6*s
  g.lineCap='round';g.lineJoin='round';g.setLineDash([5*s,7*s])
  for(const [th,color]of [[5,'#76431f'],[2.7,'#fff6a7']]){
   g.beginPath();g.moveTo(box.x,top)
   g.bezierCurveTo(box.x-6*s,bend-6*s,mid,bend-19*s,mid,bend)
   g.lineTo(mid,endY-(urgent?11:4)*s)
   if(urgent)g.quadraticCurveTo(mid,endY,endX,endY)
   g.lineWidth=th*s;g.strokeStyle=color;g.stroke()
  }
  g.setLineDash([])
  g.save();g.translate(endX,endY);if(urgent)g.rotate(Math.PI/2)
  g.beginPath();g.moveTo(0,1);g.lineTo(-6*s,-10*s);g.lineTo(6*s,-10*s);g.closePath()
  g.lineWidth=1.7*s;g.strokeStyle='#75441f';g.stroke();g.fillStyle='#fff3a0';g.fill()
  g.restore()
  const phase=t%1800,u=low?0:ease((phase-125)/820)
  g.save()
  g.globalAlpha*=low?1:1-ease((phase-940)/250)+ease((phase-1510)/270)
  const dx=Math.min(59*s,(box.x-mid)*.59)
  hand(g,im.markHand,box.x+1-u*dx,top+5*s+7*s*u,Math.min(40*s,(A[1]-top)*1.02),-1.13,false)
  g.restore()
 }
 // Cover the unavailable props during this lesson, never the station.
 g.fillStyle='#a25b32';g.fillRect(0,tray,W,trayH)
 const grad=g.createLinearGradient(0,tray,0,tray+trayH)
 grad.addColorStop(0,'#b77545');grad.addColorStop(.19,'#f3bb80');grad.addColorStop(1,'#e5a269')
 g.fillStyle=grad;g.fillRect(0,tray+1,W,trayH-1)
 const hh=Math.min(64,trayH/s-8)
 g.translate(W/2,tray+trayH*.5);g.scale(s,s)
 slice(g,im.markFrame,-171,-hh/2,342,hh,18,true)
 slice(g,im.markPaper,-166,-hh/2+4.5,332,hh-10.5,13,false)
 spool(g,im,-147,-1,1,'now')
 const text=urgent?(retry?'再试试，拖到食品列':'把急件拖到食品列'):bin?
   (retry?'退货放右下异常箱':'把退货袋拖到右下异常箱'):(retry?'先放左下磅秤':'把超重件拖到左下磅秤')
 ink(g,text,-16,-1,17.5,cocoa,220)
 rounded(g,103,-13,54,26,9,'#b38761')
 rounded(g,103,-14,54,24.5,9,'#175e51')
 for(const x of [109,115])rounded(g,x,-7.5,3,11.5,1.5,'#fff7da')
 ink(g,'时停',136.5,-1.7,14,'#fff7da',31)
 g.restore()
}
const api={files,draw}
root.StationGuide=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
