function stock(g,im,m,t,low,j){
 const {o,counts,drag,locked}=m,{cells,boxW:w}=o.layout,slot=cells[j],n=counts[j]
 // Each occupied row keeps its own 280 ms spring. A second landing must not
 // teleport the first parcel from its compressed pose back to rest.
 const recent=[],limit=420
 for(let k=m.events.length-1;k>=0;k--){
  const a=m.events[k]
  if(a.zone!==j||a.t>t)continue
  if(a.packed||a.kind==='pack'||t-a.t>=limit)break
  if(a.kind==='land')recent.push(a)
 }
 const l=recent[0],age=l?t-l.t:1e5
 if(n===2&&locked!==j&&!drag&&!m.teaching){
  const latest=l||m.events.findLast(e=>e.zone===j&&e.kind==='land'&&e.t<=t)
  const [x,y,b,h]=slot[2],pulse=low?0:sin(PI*span(latest?t-latest.t:t,0,1400))
  g.save();g.globalAlpha=.6+.35*pulse
  round(g,x+4,y+h-4,b-8,3,1.5,'#ffeb84')
  if(pulse>0){g.globalAlpha=pulse*.65;line(g,x+2,y+2,b-4,h-4,7,'#ffe674',1.9)}
  g.restore()
 }
 for(let i=0;i<n;i++){
  const [x,y,b,h]=slot[i],cx=x+b*.5,bottom=y+h
  let squash=0,rebound=0
  if(!low)for(const e of recent){
   if(e.row<i||t-e.t>=280)continue
   const a=t-e.t,weight=e.row===i?1:.3
   squash=1-(1-squash)*(1-weight*(smooth(a,0,70)-smooth(a,70,150)))
   rebound=1-(1-rebound)*(1-weight*(smooth(a,70,150)-smooth(a,150,280)))
  }
  const bw=w*(1+.08*squash-.035*rebound),bh=w*.891*(1-.10*squash+.04*rebound)
  // The foot is the pivot. Wider umbra and reflected light stay on the wood.
  put(g,im.contact,cx,bottom,bw*(1.12+.08*squash),w*(.112+.03*squash-.015*rebound))
  if(squash>0){
   g.save();g.globalAlpha=.64*squash
   put(g,im.contact,cx,bottom,bw*.97,w*.093)
   const half=min(.5*b-4,bw*.62),lineY=bottom+1.1
   const glint=g.createLinearGradient(cx-half,lineY,cx+half,lineY)
   glint.addColorStop(0,'#ffedaa00');glint.addColorStop(.22,'#ffde85')
   glint.addColorStop(.46,'#fff7c8');glint.addColorStop(1,'#ffc96500')
   round(g,cx-half,lineY,2*half,1.55,1,glint);g.restore()
  }
  parcel(g,im,j,cx,bottom-bh*.5,bw,bh)
 }
 if(locked===j){
  const [x,y,b,h]=slot[max(0,n-1)],cx=x+b-10,cy=y+12
  const e=m.events.findLast(a=>a.kind==='lock'),q=e?span(t-e.t,0,226):1
  g.save();g.translate(cx,cy);g.rotate(low?0:sin(4*PI*q)*(1-q)*.29)
  badge(g,0,0,26,26,'#c4efff','#498daf');put(g,im.lock,0,0,22);g.restore()
 }
 // Only the newest completed placement may show a check. Never mark a target
 // under the finger, or show an old result through a newer refusal or lock.
 if(!l||!n||n-1!==l.row||drag?.target===j||locked===j||
    m.events.some(e=>e.zone===j&&e.t>l.t&&e.t<=t&&e.from))return 0
 const [x,y,b,h]=slot[n-1],r=clamp(h*.176,10,14),cx=x+b-r-3,cy=y+r+2
 const press=low?0:1-smooth(age,0,70)
 g.save();g.globalAlpha=1-smooth(age,300,420)
 g.translate(cx,cy);g.scale(1-.16*press,1-.16*press)
 badge(g,0,0,r*2,r*2,grad(g,-r,r*2,'#219465','#086746'),'#104936')
 g.beginPath();g.strokeStyle='#a9efc5';g.lineWidth=1.05;g.lineCap='round'
 g.arc(0,0,r-1.45,-2.55,-1.23);g.stroke()
 put(g,im.check_cream,0,0,r*1.48)
 g.restore()
 if(!low&&l.fast&&age<160){
  const u=span(age,0,160),lift=1-(1-u)**2
  const sx=x+b*.127,sy=y+h*(.66-.23*lift)
  g.save();g.globalAlpha=1-smooth(age,100,160)
  root.PackFX.particle(g,'arc',sx+2,sy,r*.98,2.67,'#ffe276')
  root.PackFX.particle(g,'star',sx+lift*2,sy-r*1.18,r*.72,.48*lift,'#ffe075')
  g.restore();return 2
 }
 return 0
}
