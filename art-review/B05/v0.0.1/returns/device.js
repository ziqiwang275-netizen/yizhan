// Independent artwork. All rectangles are the fixed logical B03 station bounds.
;(function(root){
'use strict'
const files={
  rtnMail:'png/mail.png',
  rtnBed:'parts/bin.png',
  rtnLid:'parts/lid.png',
  rtnFace:'parts/front.png',
  rtnArrow:'parts/turn.png',
  rtnError:'../../../B01/v0.0.1/foundation/icons/png/error.png',
  rtnCheck:'../../../B01/v0.0.1/foundation/icons/png/check.png'
}
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
function anchor([x,y,w,h]){
  const width=.51*h
  return {x:x+w*.5,y:y+h*.25,w:width,h:width*.891}
}
function parcel(g,im,{x,y,w,h=w*.891,angle=0}){
  g.save()
  g.translate(x,y)
  g.rotate(angle)
  g.drawImage(im.rtnMail,-w/2,-h/2,w,h)
  g.restore()
}
// B01 heading and tabular number tokens, as used by the B03 HUD.
function label(g,word,x,y,size,maxWidth,ink,digits=false){
  g.save()
  g.fillStyle=g.strokeStyle=ink
  g.lineJoin=g.lineCap='round'
  g.lineWidth=size*(digits?.009:.019)
  g.font=(digits?'800 ':'700 ')+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
  g.textAlign='left'
  g.textBaseline='alphabetic'
  const run=digits?[...word]:[word]
  const widths=run.map(c=>digits&&/[0-9]/.test(c)?size*.617:g.measureText(c).width)
  const width=widths.reduce((a,b)=>a+b,0)
  const m=g.measureText(digits?'8':word)
  g.translate(x,y)
  g.scale(Math.min(1,maxWidth/Math.max(1,width)),1)
  let pos=-width/2
  const base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
  for(let i=0;i<run.length;i++){
    const dx=pos+(widths[i]-g.measureText(run[i]).width)*.5
    g.strokeText(run[i],dx,base)
    g.fillText(run[i],dx,base)
    pos+=widths[i]
  }
  g.restore()
}
function lip(g,im,q){
  // A hinge has two visible faces and a finite edge at the half-open pose.
  const axis=13.4,a=-1.12+2.24*q,projection=Math.sin(a)
  const height=Math.max(2.8,Math.abs(projection)*(projection<0?14.3:10.8))
  const y=projection<0?axis-height:axis-1.8*q
  g.drawImage(im.rtnLid,7,y,136,height)
  if(Math.abs(projection)>.16){
    const w=20.5,h=height*.9
    g.drawImage(im.rtnArrow,107,y+height*.05,w,h)
  }
}
function draw(g,im,{rect,ms=-1,count=0,reduced=false,hover=false,error=''}){
  const [x,y,w,h]=rect
  const accepted=!error&&ms>=0&&ms<420
  const live=accepted&&!reduced
  const q=live?ease((ms-96)/108)*(1-ease((ms-238)/164)):0
  const press=live?ease((ms-166)/52)*(1-ease((ms-218)/95)):0
  const tick=accepted&&(reduced||ms>=140)
  g.save()
  g.translate(x,y)
  g.scale(w/150,h/50)
  g.beginPath();g.rect(0,0,150,50);g.clip()
  // Push from the top, keeping the lower edge and input rectangle still.
  g.translate(0,press*2)
  g.scale(1,1-press*.04)
  g.drawImage(im.rtnBed,0,0,150,50)
  if(q<.5)lip(g,im,q)
  if(live&&ms<135){
    const u=clamp(ms/135)
    const entry=anchor(rect)
    const width=entry.w*(1-.12*u)
    g.save()
    g.scale(150/w,50/h)
    // Stop behind the opaque front, above the basket's translucent lower lip.
    parcel(g,im,{x:entry.x-x,y:entry.y-y+h*Math.min(.44,.61*u*u),w:width,angle:-.075*Math.sin(u*Math.PI)})
    g.restore()
  }
  if(q>=.5)lip(g,im,q)
  g.drawImage(im.rtnFace,0,0,150,50)
  if(hover&&!error&&!accepted){
    g.beginPath();g.roundRect(5.5,13,139,12.6,5.4)
    g.lineWidth=1.9
    g.strokeStyle='#fff0a1';g.stroke()
  }
  if(error||tick){
    const stamp=error&&!reduced&&ms>=0&&ms<185
    const size=stamp?17+5*ease(ms/64)-2*ease((ms-64)/121):20
    g.drawImage(error?im.rtnError:im.rtnCheck,19-size/2,35-size/2,size,size)
  }
  label(g,error?'只收退货':'异常箱',error?62:54,35.1,error?15.4:16.4,64,error?'#982b27':'#35251f')
  const n=String(count)
  label(g,n.length>2?n:n+'件',122,35.1,16,37,'#35251f',true)
  g.restore()
}
const api={files,parcel,draw,anchor}
root.ReturnFX=api
if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
