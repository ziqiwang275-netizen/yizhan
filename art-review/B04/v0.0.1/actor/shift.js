// FX-16. Independent, seekable desk actor. Time and event ages are milliseconds.
;(function(){
  'use strict'
  const files={}
  for(const key of ['shirt','tail','face','ear_l','ear_r','paw_l','paw_r','eye','muzzle'])files[key]='parts/'+key+'.png'
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
  const ease=t=>.5-.5*Math.cos(Math.PI*clamp(t))
  const beat=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
  const period=10800
  function sample({t=0,ms=-1,look=.6,alarm=false,release=-1,again=false,dragging=false,reduced=false}={}){
    const time=(t%period+period)%period
    const tense=alarm?1:release<0||reduced?0:1-ease(release/200)
    const room=dragging?.38:1
    const free=room*(1-tense)*(reduced?0:1)
    const blink=Math.max(...[1010,4640,7960].map(s=>beat(time,s,s+60,s+99,s+186)))
    const twitch=beat(time,2160,2270,2300,2470)-.32*beat(time,2470,2540,2570,2740)
    const give=again?0:free
    const grip=beat(ms,115,210,240,314)
    const tap=beat(ms,247,300,340,454)
    const up=beat(ms,209,321,374,555)
    const tail=beat(ms,245,300,313,397)-.26*beat(ms,398,437,452,555)
    const stir=beat(ms,164,272,306,459)
    return {
      tense, gaze:clamp(look,-1,1)*(1-tense)-tense,
      blink:Math.max(blink*free,give*beat(ms,215,283,366,475)),
      twitch:twitch*free,ear:free*stir,
      dip:grip*give, joy:up*give,
      grip:reduced||again?0:grip*room*(1-tense),
      tap:again?0:reduced?.38*beat(ms,0,32,74,140):tap*room,
      wag:tail*free
    }
  }
  function pivot(g,x,y,rad){
    g.translate(x,y);g.rotate(rad);g.translate(-x,-y)
  }
  function eye(g,a,x,y,blink,k){
    g.save();g.translate(x,y);g.rotate(-.14)
    // Cross over from a narrowing eye to a single curved lid at the same pivot.
    const lid=ease((blink-.48)/.29)
    if(lid<1){
      g.save();g.globalAlpha*=1-lid;g.scale(k,(1-blink)*k);g.rotate(.14)
      g.drawImage(a.eye,-49,-45,98,90)
      g.restore()
    }
    if(lid>0){
      g.globalAlpha*=lid
      g.beginPath();g.moveTo(-30,8);g.quadraticCurveTo(0,-25,30,6)
      g.strokeStyle='#442618';g.lineWidth=14;g.lineCap='round';g.stroke()
    }
    g.restore()
  }
  function bead(g,x,y,opacity){
    g.save();g.globalAlpha*=opacity;g.translate(x,y);g.rotate(-.24)
    const grad=g.createRadialGradient(-13,2,3,1,12,44)
    grad.addColorStop(0,'#e2ffff');grad.addColorStop(.42,'#8ce6ff');grad.addColorStop(1,'#3c99cf')
    g.fillStyle=grad;g.strokeStyle='#347a99';g.lineWidth=4
    g.beginPath();g.moveTo(-6,-49)
    g.quadraticCurveTo(0,-57,6,-49)
    g.bezierCurveTo(15,-33,38,-9,38,13)
    g.bezierCurveTo(38,61,-38,61,-38,13)
    g.quadraticCurveTo(-38,-9,-6,-49)
    g.fill();g.stroke()
    g.fillStyle='#f6ffff';g.beginPath();g.ellipse(-14,5,6,11,.55,0,Math.PI*2);g.fill()
    g.restore()
  }
  function draw(g,a,opt){
    const {x,bottom,w,h}=opt
    const p=sample(opt)
    const scale=Math.min(w/950,h/824)
    g.save()
    g.translate(x,bottom);g.scale(scale,scale);g.translate(-578,-833)
    g.save()
    g.beginPath();g.rect(118,454,988,354);g.clip()
    // Tail follows the shoulders but rotates about its hidden root.
    g.save()
    pivot(g,354,792,.52*p.wag-.11*p.tense)
    g.drawImage(a.tail,196,684,189,274.68)
    g.restore()
    const lift=29*p.tense+7*p.joy-12*p.dip
    g.translate(0,808);g.scale(1,1+lift/282)
    g.drawImage(a.shirt,312,-282,680,282)
    g.restore()
    g.save()
    g.translate(552-30*p.tense,604+34*p.tense+15*p.dip-23*p.joy)
    g.scale(1.09,.95)
    g.rotate(-.14+.19*p.tense-.035*p.joy+.03*p.dip)
    g.translate(-640,-604)
    g.save();pivot(g,432,215,.23*p.tense-.065*p.ear)
    g.drawImage(a.ear_l,294,22,205,356);g.restore()
    g.save();pivot(g,818,190,-.14*p.tense+.125*p.twitch+.09*p.ear)
    g.drawImage(a.ear_r,702,21,235,285);g.restore()
    g.drawImage(a.face,294,22,699,629)
    if(p.tense>0){
      g.save();g.globalAlpha*=p.tense
      g.drawImage(a.muzzle,555,413,258,210);g.restore()
    }
    const dx=12*p.gaze,dy=-10-3*p.joy-5*p.tense
    eye(g,a,540+dx,381+dy,p.blink,1)
    eye(g,a,786+dx,345+dy,p.blink,.942)
    if(p.tense>0)bead(g,861,242,p.tense)
    g.restore()
    // Keep both contacts planted during compression. Only the wrists anticipate.
    const squeeze=p.tap*.17+p.tense*.065
    for(const [side,px,py,rad,sx,sy,ox,oy] of [
      [-1,430,779,-.13,1.2,.81,-78,-74],[1,938,768,.09,1.25,.81,-81,-64]
    ]){
      g.save()
      g.translate(px-side*(19*p.tense+6*p.grip),py-20*p.grip+61*squeeze)
      g.scale(1+.55*squeeze,1-squeeze)
      g.rotate(rad-side*.06*p.tense)
      g.scale(sx,sy)
      g.drawImage(side<0?a.paw_l:a.paw_r,ox,oy,158,140)
      g.restore()
    }
    g.restore()
  }
  const api={draw,files,sample,period}
  if(typeof module!=='undefined'&&module.exports)module.exports=api
  globalThis.ShiftFX=api
}())
