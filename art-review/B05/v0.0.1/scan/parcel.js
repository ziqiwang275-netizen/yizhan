// Artwork only. The caller owns the moving parcel, tap handling and scan timer.
;(function(root){
'use strict'
const files={
  scanZone0:'../../../B03/v0.0.1/packages/region_0.png',
  scanZone1:'../../../B03/v0.0.1/packages/region_1.png',
  scanZone2:'../../../B03/v0.0.1/packages/region_2.png',
  scanZone3:'png/region_3.png',
  scanBase:'parts/neutral.png',
  scanCover:'parts/sticker.png',
  scanFinder:'parts/finder.png',
  scanMark:'parts/question.png',
  scanBeam:'parts/beam.png',
  scanRoll:'parts/curl.png'
}
const clamp=n=>Math.max(0,Math.min(1,n))
const ease=n=>(n=clamp(n),n*n*(3-2*n))
function lift(ms){
  const k=ease((ms-432)/168)
  return {y:302-227*k,tilt:-.078*Math.sin(Math.PI*k)}
}
function cover(g,im,ms,reduced){
  // The face behind the sticker is blank. Never read a destination texture here,
  // even while a partially peeled sticker reveals the backing paper.
  g.drawImage(im.scanBase,0,0,360,321)
  const lifting=ms>432&&!reduced
  const {y,tilt}=lift(ms)
  g.save()
  if(lifting){
    g.beginPath()
    g.moveTo(0,0);g.lineTo(360,0)
    g.lineTo(360,y+180*tilt);g.lineTo(0,y-180*tilt)
    g.closePath();g.clip()
  }
  g.drawImage(im.scanCover,0,0,360,321)
  g.drawImage(im.scanFinder,0,0,360,321)
  g.drawImage(im.scanMark,0,0,360,321)
  if(ms>=0){
    const cy=reduced?226:120+151*clamp(ms/432)
    g.drawImage(im.scanBeam,62,cy-24,236,48)
  }
  g.restore()
  if(lifting){
    g.save()
    g.globalAlpha*=ease((ms-432)/42)
    g.translate(180,y)
    g.rotate(Math.atan(tilt))
    g.drawImage(im.scanRoll,-139,-21,278,42)
    g.restore()
  }
}
function finish(g,im,ms){
  // At the exact reveal frame the entire face, including its tint, is already
  // clear. Only the roll above the label remains, then retracts onto the tape.
  const k=clamp((ms-600)/152),u=1-(1-k)**3
  g.save()
  g.globalAlpha*=1-ease((k-.33)/.67)
  g.translate(180+71*u,75-41*u)
  g.rotate(-.19*u)
  g.scale(1-.82*u,1-.44*u)
  g.drawImage(im.scanRoll,-139,-21,278,42)
  g.restore()
}
function draw(g,im,{x,y,w,h=w*.891,zone=0,angle=0,ms=-1,auto=false,reduced=false}){
  const visible=auto||ms>=600
  g.save()
  g.translate(x,y)
  g.rotate(angle)
  if(visible)g.drawImage(im['scanZone'+zone],-w*.5,-h*.5,w,h)
  if(!visible||(!auto&&!reduced&&ms<752)){
    g.scale(w/360,h/321)
    g.translate(-180,-160.5)
    if(!visible)cover(g,im,ms,reduced)
    else finish(g,im,ms)
  }
  g.restore()
}
const api={files,draw}
if(typeof module==='object'&&module.exports)module.exports=api
root.ScanFX=api
})(globalThis)
