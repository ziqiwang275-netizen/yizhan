// FX-10 to FX-12. Draw in phone logical pixels. Nothing in this file changes a score.
;(function (root) {
  'use strict'
  const files = { ticketImprint:'../../../B03/v0.0.1/actor/stamp_imprint.png' }
  const ink='#35251F', green='#12624F', loss='#A52924'
  const clamp=n=>Math.min(1,Math.max(0,n))
  const out=t=>1-(1-clamp(t))**3
  const smooth=t=>clamp(t)**2*(3-2*clamp(t))
  function grad(g,y,h,...colors) {
    const f=g.createLinearGradient(0,y,0,y+h)
    colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
    return f
  }
  function rect(g,x,y,w,h,r,c) {
    g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(w/2,h/2,r));g.fill()
  }
  function dot(g,x,y,r,c) {
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  // Keep numeric strings intact. Constrain their width only on the narrowest shelf.
  function type(g,t,x,y,size,max,c=ink,rim=0) {
    g.save()
    g.font='800 '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
    g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round'
    const m=g.measureText(t),base=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
    g.translate(x,y);g.scale(Math.min(1,max/Math.max(m.width,1)),1)
    if(rim) {
      g.strokeStyle='#63340d72';g.lineWidth=rim+.75;g.strokeText(t,0,base+1)
      g.strokeStyle='#fffcf4';g.lineWidth=rim;g.strokeText(t,0,base)
    }
    g.strokeStyle=c;g.fillStyle=c;g.lineWidth=size*.028
    g.strokeText(t,0,base);g.fillText(t,0,base)
    g.restore()
  }
  function clip(g,x,y,w,h) {
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+w/2,y+h/2)
  }
  function crown(g,x,y) {
    g.save();g.translate(x,y);g.rotate(.175)
    g.lineJoin='round';g.lineWidth=1.4;g.strokeStyle='#784221'
    g.beginPath();g.moveTo(-7,5);g.lineTo(-10,-5);g.lineTo(-4,-2)
    g.lineTo(0,-8);g.lineTo(4,-2);g.lineTo(10,-5);g.lineTo(7,5);g.closePath()
    g.fillStyle=grad(g,-7,14,'#fff1a5','#ffcc36','#e5871f')
    g.stroke();g.fill()
    for(const j of [-1,0,1])dot(g,10*j,j?-5:-8,1.54,'#fbd351')
    rect(g,-7.7,3,15.4,3.1,1.5,'#794325')
    rect(g,-7.2,3.2,14.4,2,1,'#ffe581')
    dot(g,0,.25,2.1,'#f47758');dot(g,-.6,-.35,.76,'#fffadd')
    g.restore()
  }
  // A rolled lip and half-round nicks on both edges of the perforation.
  function paper(g,w,h,t,offset) {
    const x=-w/2+offset,y=-h/2+offset,r=5-offset,R=2.65+offset*.3
    g.beginPath();g.moveTo(x+r,y);g.lineTo(-x-r,y);g.quadraticCurveTo(-x,y,-x,y+r)
    g.lineTo(-x,t-R);g.arc(-x,t,R,-Math.PI/2,-Math.PI*1.5,true)
    g.lineTo(-x,-y-r);g.quadraticCurveTo(-x,-y,-x-r,-y)
    g.lineTo(x+r,-y);g.quadraticCurveTo(x,-y,x,-y-r)
    g.lineTo(x,t+R);g.arc(x,t,R,Math.PI/2,-Math.PI/2,true)
    g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()
  }
  // The unprinted row signals how many marks will arrive on contact.
  function stamps(g,im,x,y,count,hit,header) {
    const d=count===1 ? 17 : count===2 ? 12 : 9
    const width=count===1 ? 21 : count===2 ? 27 : 29
    const height=Math.min(header-4,count<=3&&count>1?16:20)
    rect(g,x-width/2,y-height/2,width,height,height*.4,grad(g,y-height/2,height,'#653e26','#996137'))
    rect(g,x-width/2+.7,y-height/2+1.3,width-1.4,height-2,height*.4,grad(g,y-height/2,height,'#1c554a','#247161'))
    g.save()
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    for(let i=0;i<count;i++) {
      const n=count<=2?count:i<3?3:count-3
      const cx=x+(i%3-(n-1)/2)*d,cy=y+(count<=3?0:i<3?-4.1:4.1)
      if(!hit) {
        dot(g,cx,cy,count===1 ? 3.5:1.8,'#163f35')
        dot(g,cx,cy,count===1 ? 2.4:1,'#f7d56b')
        continue
      }
      g.save();g.translate(cx,cy+.4);g.rotate(i%2 ? .1 : -.1)
      g.drawImage(im,-d/2,-d*.44,d,d*.88)
      g.restore()
    }
    g.restore()
  }
  function pack(g,im,data,a) {
    const {ms,w,h,points,vip,urgent,chain,multiplier,reduced,grouped}=data
    const strong=chain>=4||vip
    const common=grouped&&urgent, separate=urgent&&!grouped
    const W=Math.min(w-8,114),H=Math.min(h-(urgent?5.5:8),separate?59:common?48:44)
    const header=H-(separate?33:common?22:17.5),mid=-H/2+header
    const rise=reduced?0:(.5-a.rise)*Math.min(29,h-H-5)
    const lift=reduced?1:.94+.06*a.enter
    g.translate(0,rise-.7);g.scale(lift,lift)
    g.save();g.translate(0,2);paper(g,W,H,mid,0);g.fillStyle='#68381983';g.fill();g.restore()
    paper(g,W,H,mid,0)
    g.fillStyle=strong?grad(g,-H/2,H,'#fff4a6','#ffcf32','#d39627'):'#c48248';g.fill()
    g.save()
    paper(g,W,H,mid,strong?2:1);g.clip()
    rect(g,-W/2,-H/2,W,H,0,grad(g,-H/2,header,'#fffcf4','#fff3dd','#ffdfa6'))
    rect(g,-W/2,mid,W,H/2-mid,0,strong?grad(g,mid,17,'#ffe99d','#f7d56b'):'#fef4da')
    if(separate)rect(g,-W/2,mid+16,W,17,0,loss)
    g.strokeStyle='#be7e40';g.lineWidth=1;g.setLineDash([2,3])
    g.beginPath();g.moveTo(-W/2+4,mid);g.lineTo(W/2-4,mid);g.stroke();g.restore()
    const dy=(mid-H/2)/2
    const p=Math.max(1,Math.min(5,chain||1))
    const imprint=im.ticketImprint
    const stub=imprint&&W>=82 ? (p===1 ? 27 : p===2 ? 33 : 35) : 4
    const room=W-stub-(vip?12:4)
    // Stamps appear on the contact frame, not on a speculative placement.
    if(stub!==4)stamps(g,imprint,(-W+stub+3)/2,dy,p,ms>=(reduced?32:300),header)
    const zoom=1+.12*a.press
    type(g,points,(-W+2*stub+room)/2,dy,Math.min(header-3,21)*zoom,room-3,green)
    const baseline=mid+(urgent?7.9:8.35)
    // A grouped score includes different multipliers. Never label the sum
    // with the last parcel's factor. Only show a shared danger bonus.
    if(common){
      const half=W*.5,tag=Math.min(54,W*.53)
      const center=half-tag*.5-3
      rect(g,half-tag-3,mid+2,tag,17.5,5,'#79261e')
      rect(g,half-tag-3,mid+2,tag,16,5,grad(g,mid+2,16,'#bb442a','#a52924'))
      type(g,chain+' 连包',-tag*.5+1,mid+10.5,14,W-tag-7)
      type(g,'危急×2',center,mid+10.1,12,tag-4,'#fff')
    }else if(grouped){
      type(g,chain+' 连包',0,baseline,14,W-10)
    }else if(chain>=2) {
      const show=Number.isFinite(multiplier)&&multiplier>1
      type(g,chain+' 连包',show?-W*.175:0,baseline,14,show?W*.53:W-10)
      if(show){
        rect(g,W*.098,mid+2.6,1,11,0,'#c48449')
        type(g,'×'+multiplier,W*.282,baseline,12,W*.318)
      }
    } else type(g,'已发货',0,baseline,12.4,W-8)
    if(separate)type(g,'打包 ×2',0,mid+23.45,12,W-8,'#fff')
    if(vip){
      g.save();g.translate(W*.5-5.2,-H*.5+5.6);g.scale(.73,.73)
      crown(g,0,0);g.restore()
    }
  }
  function motion(ms,packed,reduced) {
    const end=packed?620:490,delay=packed&&!reduced?112:0
    if(ms<delay||ms>=end)return null
    const enter=out((ms-delay)/(reduced?110:93))
    return {
      alpha:enter*(1-smooth((ms-end+104)/104)),enter,
      rise:reduced ? .5:out((ms-delay)/(end-delay+65)),
      press:reduced?0:ms<300?smooth((ms-265)/35):1-smooth((ms-300)/92)
    }
  }
  function draw(g,images,{ms,x,y,w,h,points,packed=false,chain=1,multiplier,vip=false,urgent=false,grouped=false,reduced=false}) {
    const a=motion(ms,packed,reduced)
    if(!a||a.alpha<=0||!Number.isFinite(points)||points===0||w<=0||h<=0)return false
    clip(g,x,y,w,h);g.globalAlpha*=a.alpha
    const digits=(points>0?'+':'−')+Math.abs(points)
    if(packed&&points>0&&w>=78&&h>=(urgent?58:51)) {
      pack(g,images||{},{ms,x,y,w,h,points:digits,chain,multiplier,vip,urgent,grouped,reduced},a)
    } else {
      const size=Math.min(20,h*.425)
      const dy=(.5-a.rise)*Math.min(32,h-size*.85-2)
      type(g,digits,0,dy,size,w-5,points>0?green:loss,3.3)
    }
    g.restore()
    return true
  }
  function isMilestone(combo) {
    return [10,20,30,50,75,100].includes(combo)||(combo>100&&combo%50===0)
  }
  // Overlay the existing combo readout only during an event. On a break the caller
  // supplies the old number here and keeps the underlying HUD at its new value.
  function milestone(g,images,{ms,x,y,w,h,combo,reduced=false,broken=false}) {
    if(ms<0||ms>=(broken?145:280)||!(broken||isMilestone(combo))||combo<=0)return false
    clip(g,x,y,w,h)
    const t=broken?smooth(ms/145):0
    const pulse=reduced||broken?0:ms<82?out(ms/82):1-smooth((ms-82)/198)
    const d=Math.min(30,h-1),r=d/(2*1.2),cx=-w*.5+d*.5+.5
    g.globalAlpha*=1-t
    if(!reduced&&broken)g.scale(1-.2*t,1-.2*t)
    rect(g,cx,-r+1.5,w*.5-cx-1,2*r-3,r,grad(g,-r,2*r,'#ffefa6','#f7d56b','#e3a43b'))
    type(g,'连击',d*.25+4,0,Math.min(14,r*1.18),w-d-8)
    g.translate(cx,0);g.scale(1+.2*pulse,1+.2*pulse)
    dot(g,0,0,r,'#a96323');dot(g,0,-.5,r-.7,grad(g,-r,2*r,'#fffaca','#ffdc6b','#fbbc42'))
    type(g,String(combo),0,-.5,Math.min(16,1.36*r),2*r-3)
    g.restore()
    return true
  }
  const api={draw,files,isMilestone,milestone,motion}
  root.TicketFX=api
  if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)

