;(function(module){
// HOME-07 / HOME-13. Stateless Canvas 2D player for Node and browsers.
;(function (api) {
  if (typeof module === 'object' && module.exports) module.exports = api
  else globalThis.AchaiIdle = api
})(function () {
  'use strict'
  const files = {}
  for (const key of ['torso','ear','head','eye_l','eye_r','parcel','shadow','paw_l','paw_r']) {
    files[key] = 'parts/' + key + '.png'
  }
  const period = 10.8
  const rad = Math.PI / 180
  const ease = v => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, v)))) / 2
  function segment(t, a, b, c, d) {
    return ease((t-a)/(b-a)) * (1-ease((t-c)/(d-c)))
  }
  function sample(seconds, reduced) {
    const t = reduced || !Number.isFinite(seconds) ? 0 : ((seconds % period) + period) % period
    const breath = .5 - .5 * Math.cos(2 * Math.PI * t / 3.6)
    const blink = Math.max(...[1.81, 5.46, 8.77].map(s => segment(t, s, s+.070, s+.13, s+.235)))
    const flick = segment(t, 3.04, 3.19, 3.20, 3.38) - .34 * segment(t, 3.38, 3.48, 3.49, 3.71)
    const grip = segment(t, 6.31, 6.55, 7.48, 7.89)
    const tilt = segment(t, 6.47, 6.95, 7.04, 7.41)
    const headDip = segment(t, 6.16, 6.66, 7.08, 7.76)
    // The eyes find the parcel before the neck moves. The box rests on the
    // counter before the wrists take its weight and the curl follows through.
    const look = segment(t, 6.01, 6.22, 7.19, 7.61)
    const settle = segment(t, 7.41, 7.47, 7.48, 7.66)
    const tail = segment(t, 7.445, 7.62, 7.64, 7.87) - .22*segment(t,7.87,7.995,8.015,8.20)
    return {breath, blink, flick, grip, tilt, headDip, look, settle, tail}
  }
  function rotate(g,x,y,degrees) {
    g.translate(x,y)
    g.rotate(degrees*rad)
    g.translate(-x,-y)
  }
  function eye(g, image, x, y, blink) {
    g.save()
    g.translate(x,y)
    g.rotate(-.14)
    // Occlude the eye rather than compressing its highlight. Both lids meet
    // along the same arc and the pupil never doubles with the closed pose.
    const close=ease((blink-.55)/.30)
    if (blink>0) {
      const gap=Math.max(5,46*(1-blink)),half=44-16*close
      const rim=15-12.5*close,bend=-27+12.5*close,round=1.9*close*gap
      g.beginPath()
      g.moveTo(-half,rim-gap)
      g.quadraticCurveTo(0,bend-gap,half,rim-gap)
      g.quadraticCurveTo(half+round,rim,half,rim+gap)
      g.quadraticCurveTo(0,bend+gap,-half,rim+gap)
      g.quadraticCurveTo(-half-round,rim,-half,rim-gap)
      g.closePath()
      g.clip()
    }
    g.rotate(.14)
    if (close<1) g.drawImage(image,-49,-45)
    if (close>0) {
      g.globalAlpha *= close
      g.fillStyle='#4b2d1c'
      g.fillRect(-49,-45,98,90)
    }
    g.restore()
  }
  function coat(g,a,dy,tail) {
    const body = () => g.drawImage(a.torso,198,570,812,460)
    // Tail in the rear, apron between the curl and the bent arms.
    g.save()
    if (tail) rotate(g,365,943,6*tail)
    g.beginPath()
    g.rect(182,746,194,276)
    g.clip()
    body()
    g.restore()
    g.save()
    g.beginPath()
    // Pin the hem to the counter while the shoulders rise.
    g.translate(0,-29-dy)
    g.moveTo(375,818)
    g.bezierCurveTo(358,847,354,944,365,990)
    g.quadraticCurveTo(371,1039,415,1039)
    g.lineTo(853,1039)
    g.quadraticCurveTo(883,1039,884,987)
    g.quadraticCurveTo(886,900,872,818)
    g.closePath()
    g.clip()
    g.drawImage(a.torso,296,235,222,85,325,814,314,230)
    g.drawImage(a.torso,294,235,222,85,638,814,285,230)
    const shade=g.createLinearGradient(342,0,892,0)
    shade.addColorStop(0,'rgba(39,25,11,.29)')
    shade.addColorStop(.08,'rgba(40,25,11,.13)')
    shade.addColorStop(.19,'rgba(40,25,11,.44)')
    shade.addColorStop(.78,'rgba(40,25,11,.42)')
    shade.addColorStop(.94,'rgba(40,25,11,.18)')
    shade.addColorStop(1,'rgba(40,25,11,.36)')
    g.fillStyle=shade
    g.fillRect(310,802,630,250)
    g.restore()
    // Leave the upper sleeves in place and hide the original hanging paws.
    g.save()
    g.beginPath()
    g.moveTo(310,574)
    g.lineTo(972,574)
    g.lineTo(972,730)
    g.lineTo(900,804)
    g.lineTo(864,830)
    g.lineTo(373,830)
    g.lineTo(327,743)
    g.lineTo(310,739)
    g.closePath()
    g.clip()
    body()
    // Keep the short span of bib above the parcel free of a cropped badge.
    for (const x of [620,673]) g.drawImage(a.torso,456,123,32,39,x,716,54,46)
    g.restore()
  }
  function cuffs(g,a) {
    g.save()
    g.beginPath()
    g.moveTo(305,664)
    g.lineTo(487,664)
    g.quadraticCurveTo(490,738,477,765)
    g.quadraticCurveTo(467,786,458,777)
    g.bezierCurveTo(434,745,340,704,327,745)
    g.lineTo(305,728)
    g.closePath()
    g.moveTo(797,665)
    g.lineTo(966,655)
    g.lineTo(966,732)
    g.lineTo(949,738)
    g.quadraticCurveTo(936,706,861,769)
    g.quadraticCurveTo(846,783,833,759)
    g.quadraticCurveTo(807,707,797,665)
    g.closePath()
    g.clip()
    g.drawImage(a.torso,198,570,812,460)
    g.restore()
  }
  function draw(ctx, images, x, y, width, seconds=0, reduced=false, pose) {
    const g=ctx, a=images
    const {breath:b, blink, flick, grip, tilt, headDip:dip, look, settle, tail}=pose||sample(seconds,reduced)
    g.save()
    g.translate(x,y)
    g.scale(width/1000,width/1000)
    // Anchors for the mascot layers are in the original 1254px master.
    g.save()
    g.translate(-15,0)
    g.scale(1000/1254,1000/1254)
    const dy=-29-6*b+2*dip+3*settle
    g.save()
    g.globalAlpha*=.65
    g.drawImage(a.shadow,279,990,686,38)
    g.restore()
    g.save()
    g.translate(0,dy)
    coat(g,a,dy,tail)
    g.restore()
    // Rotate the ear behind the cap, independently of the nod about the neck.
    g.save()
    g.translate(0,-14*b+9*dip)
    rotate(g,630,607,-.6*b+2.5*dip)
    g.save()
    rotate(g,818,190,6*flick)
    g.drawImage(a.ear,702,21)
    g.restore()
    g.drawImage(a.head,294,22)
    eye(g,a.eye_l,540+2*look,381+6*look,blink)
    eye(g,a.eye_r,786-2*look,345+6*look,blink)
    g.restore()
    g.restore()
    // A small rock around the loaded lower-left corner, then true bottom contact.
    g.save()
    // A single contact shadow tightens at the loaded left corner as the
    // right edge rises. Its centre stays on the wood when the box lands.
    g.globalAlpha *= 1-.10*tilt
    g.drawImage(a.shadow,292-5*tilt,826-1.5*tilt+2*settle,416-126*tilt,43+3*tilt-4*settle)
    g.restore()
    g.save()
    rotate(g,360,850,-3.4*tilt)
    g.drawImage(a.parcel,316,522,368,368)
    // The shadows are clipped to the front panel, behind each curved wrist.
    g.beginPath()
    g.rect(338,605,324,204)
    g.clip()
    const wristY=(dy+29)*1000/1254
    for (const [cx,cy] of [[350+5*grip+9*tilt,690+wristY],[648-8*grip+9*tilt,695+wristY]]) {
      const falloff = g.createRadialGradient(cx,cy,38,cx,cy,75)
      falloff.addColorStop(0,'rgba(103,45,15,.36)')
      falloff.addColorStop(1,'rgba(103,45,15,0)')
      g.fillStyle=falloff
      g.fillRect(cx-75,cy-75,150,150)
    }
    g.restore()
    g.save()
    g.translate(-15,0)
    g.scale(1000/1254,1000/1254)
    g.save()
    // Bend the arms inwards under the cuffs without obscuring the barcode.
    g.translate(8+3*grip,dy-2*tilt)
    rotate(g,392,766,-31-3*grip)
    g.drawImage(a.paw_l,299,698,156,278)
    g.restore()
    g.save()
    g.beginPath()
    g.moveTo(828,678)
    g.lineTo(943,678)
    g.quadraticCurveTo(961,731,948,762)
    g.lineTo(981,970)
    g.lineTo(583,1000)
    g.closePath()
    g.clip()
    g.translate(-16-4*grip,dy-19*tilt)
    rotate(g,894,763,34+4*grip)
    g.drawImage(a.paw_r,847,694,149,278)
    g.restore()
    g.translate(0,dy)
    cuffs(g,a)
    g.restore()
    g.restore()
  }
  return {draw, sample, files, period, width:1000, height:900}
}())

})();
;(function(module){
// Seekable per-target contact. Logical confirmation never waits for the animation.
;(function(){
  'use strict'
  const down=70,up=110
  const curve=t=>1-(1-Math.max(0,Math.min(1,t)))**3
  function depth(a,t) {
    if(!a)return 0
    return a.from+(a.to-a.from)*curve((t-a.at)/(a.to?down:up))
  }
  function create(){
    const states=new Map()
    function begin(id,t,low){
      const from=low?1:depth(states.get(id),t)
      states.set(id,{from,to:1,at:t,low,release:false})
    }
    function end(id,t,success){
      const a=states.get(id)
      if(!a)return
      // A fast tap shows one actual contact frame. A rejected gesture never completes the press.
      if(success&&t-a.at<down){a.release=true;return}
      if(a.low)states.delete(id)
      else states.set(id,{from:depth(a,t),to:0,at:t})
    }
    function sample(t){
      const amounts=new Map()
      let moving=false
      for(const [id,a] of states){
        const q=depth(a,t)
        if(q>0)amounts.set(id,q)
        if(t-a.at<(a.to?down:up))moving=true
        else if(a.release){
          if(a.low)states.delete(id)
          else states.set(id,{from:1,to:0,at:t})
          moving=true
        }else if(!a.to)states.delete(id)
      }
      return {amounts,moving}
    }
    return {begin,end,sample,clear:()=>states.clear()}
  }
  // The original front texture already has transparent gutters. Cut only while moving.
  // Leave the mode caption, statistics and other targets at their original coordinates.
  function draw(g,win,ui,start,amounts,low){
    const {width:W,height:H,frames}=win
    const moving=[]
    if(!low&&amounts.size){
      for(const [i,{id,rect:[x,y,w,h]}] of win.targets.entries()){
        if(id==='start'||!amounts.has(id))continue
        const margin=i<3?4:2
        const left=Math.floor(x-margin),top=Math.floor(y-4)
        moving.push({id,origin:[x+w/2,y+h/2],bounds:[left,top,Math.ceil(x+w+margin)-left,Math.ceil(y+h+5)-top]})
      }
    }
    if(moving.length){
      g.save()
      g.beginPath()
      g.rect(0,0,W,H)
      for(const {bounds} of moving)g.rect(...bounds)
      g.clip('evenodd')
      g.drawImage(ui,0,0,W,H)
      g.restore()
    }else g.drawImage(ui,0,0,W,H)
    function transform(id,cx,cy){
      const q=low?0:amounts.get(id)||0
      g.translate(cx,cy+1.7*W/360*q)
      g.scale(1-.012*q,1-.025*q)
      g.translate(-cx,-cy)
    }
    for(const {id,origin,bounds} of moving){
      g.save()
      transform(id,...origin)
      g.drawImage(ui,...bounds.map(v=>2*v),...bounds)
      g.restore()
    }
    const [x,y,w,h]=win.targets[3].rect
    g.save()
    transform('start',x+w/2,y+h/2)
    g.drawImage(start,...frames.start.rect)
    g.restore()
    if(low&&amounts.size){
      g.save()
      for(const [i,{id,rect:[x,y,w,h]}] of win.targets.entries()){
        if(!amounts.has(id))continue
        const pad=i<3?2.25:3
        const r=id==='start'?h/2:Math.min(h*.22,18*W/360)
        g.beginPath();g.roundRect(x+pad,y+pad,w-2*pad,h-2*pad,r)
        g.strokeStyle='#1c5047';g.lineWidth=2.5;g.stroke()
      }
      g.restore()
    }
  }
  const api={down,up,create,draw}
  if(typeof module==='object')module.exports=api
  else globalThis.HomePress=api
}())

})();
;(function(module){
'use strict'
// B11 · Home. Reuse HomePress' contact deformation. Only the texture adapter and
// surface response are specific to the B13 parts. No cached full-screen front.
globalThis.B11Home=async function(data,win,load){
 const o=data.windows[win]
 if(!o)throw Error('Missing home layout '+win)
 const {width:W,targets,parts}=o,s=W/360
 const dog={},images={},route={challenge:'进入选关',daily:'打开今日榜',relax:'直接进入解压'}
 const modes={challenge:parts.challenge,daily:parts.dailyRank,relax:parts.relax}
 const urls=new Set(Object.values(parts).flat().map(p=>p.url))
 await Promise.all([...Object.entries(data.actors).map(async([id,f])=>{dog[id]=await load(f)}),
   ...Array.from(urls,async f=>{images[f]=await load(f)})])
 let mode='challenge',since=-Infinity,note='点选模式，再按开始分拣'
 const front=parts.front.filter(p=>!['modes','navigation'].includes(p.key))
 const cards=parts.front.filter(p=>!front.includes(p)).concat(parts.alerts)
 function confirm(id,ms,low){
  const target=targets.find(t=>t.id===id)
  if(!target)return
  if(modes[id]){
   if(mode!==id)since=low?-Infinity:ms
   mode=id
  }
  note=(modes[id]||id==='start')?target.name+' · '+route[mode]:'打开'+target.name
 }
 // The depressed clay receives an inner bevel. The navigation icons have no
 // physical backing, so compress their contact shadows instead of inventing a tile.
 function surround(g,index,depth,low){
  const [x,y,w,h]=targets[index].rect
  g.save()
  if(index>=4&&!low){
   g.beginPath()
   g.ellipse(x+w/2,y+h*.705,w*(.30-.035*depth),h*.039,0,0,2*Math.PI)
   g.fillStyle='rgba(103,52,19,'+(.25*depth)+')';g.fill()
  }else{
   const main=index===3,nav=index>=4
   const pad=nav?2*s:main?4*s:2.6*s
   const left=x+pad,top=y+pad
   const height=nav?h*.71-pad:(h-2*pad-(main?3*s:0))
   g.beginPath();g.roundRect(left,top,w-2*pad,height,main?height/2:nav?11*s:16*s)
   if(low){
    g.strokeStyle='#1c5047';g.lineWidth=2.5*s
   }else{
    const bevel=g.createLinearGradient(0,top,0,top+height)
    bevel.addColorStop(0,'rgba(98,49,21,.44)')
    bevel.addColorStop(.54,'rgba(98,49,21,.17)')
    bevel.addColorStop(1,'rgba(255,244,177,.64)')
    g.strokeStyle=bevel;g.lineWidth=2.1*s;g.globalAlpha=depth
   }
   g.stroke()
  }
  g.restore()
 }
 function draw(g,ms,low,depths=new Map(),review){
  const seconds=low?0:ms/1000
  function paint(list,src=null,dx=0,dy=0){
   for(const {src:[sx,sy],dest:[x,y,w,h],url} of list){
    const [a,b,c,d]=src||[x,y,w,h],left=Math.max(x,a),top=Math.max(y,b)
    const width=Math.min(x+w,a+c)-left,height=Math.min(y+h,b+d)-top
    if(width>0&&height>0)g.drawImage(images[url],sx+left-x,sy+top-y,width,height,left/2+dx,top/2+dy,width/2,height/2)
   }
  }
  paint(parts.back)
  const [x,y,w,h]=o.frames.leaf.rect,px=x+w*.08,py=y+h*.08
  g.save();g.translate(px,py);g.rotate(1.7*Math.PI/180*Math.sin(2*Math.PI*seconds/5.4))
  paint(parts.leaf,null,-px,-py);g.restore()
  review?.light(g,o.actor)
  globalThis.AchaiIdle.draw(g,dog,...o.actor,seconds,low,review?.pose)
  paint(front);paint(parts.normal)
  const [mark,caption]=modes[mode]
  paint([caption])
  const hold=low?0:(1-Math.min(1,Math.max(0,(ms-since)/98)))**3
  function badge(src){
   // A single badge seats at its final destination. No faded second label or check.
   if(!hold){paint([mark],src);return}
   const [x,y,w,h]=mark.dest,cx=(x+w/2)/2,cy=(y+h/2)/2
   g.save();g.translate(cx,cy);g.scale(1-.22*hold,1-.22*hold)
   g.translate(-cx,-cy);g.globalAlpha=1-.35*hold;paint([mark],src);g.restore()
  }
  const active=new Map([...depths].filter(([id,v])=>v>0&&targets.some(t=>t.id===id)))
  const moving=low?new Map():active
  const ids=targets.map(t=>t.id)
  const moved=ids.filter(id=>id!=='start'&&moving.has(id))
  let next=0
  function blit(image,...args){
   if(image===parts.start){
    paint(parts.start)
    if(moving.has('start'))surround(g,3,moving.get('start'),false)
    return
   }
   const src=args.length===8?args.slice(0,4):null
   if(src){
    const id=moved[next++],i=ids.indexOf(id)
    if(i>=4)surround(g,i,moving.get(id),false)
    paint(cards,src);badge(src)
    if(i<3)surround(g,i,moving.get(id),false)
   }else{paint(cards);badge(null)}
  }
  const proxy=new Proxy(g,{get(ctx,key){
   if(key==='drawImage')return blit
   const v=ctx[key];return typeof v==='function'?v.bind(ctx):v
  }})
  // Draw behind the unattached icons so the small red reminders stay intact.
  if(low)for(const id of active.keys())if(ids.indexOf(id)>=4)surround(g,ids.indexOf(id),1,true)
  globalThis.HomePress.draw(proxy,o,cards,parts.start,moving,false)
  if(low)for(const id of active.keys())if(ids.indexOf(id)<4)surround(g,ids.indexOf(id),1,true)
 }
 return {
  targets:()=>targets.map(({id,name,rect})=>({id,label:name,rect,...(modes[id]?{selected:mode===id}:{})})),
  status:()=>({phase:mode,note}),confirm,draw
 }
}

})();
globalThis.B16HomeData={"actors":{"torso":"../../../../../B02/v0.0.1/mobile/actor/torso.webp","ear":"../../../../../B02/v0.0.1/mobile/actor/ear.webp","head":"../../../../../B02/v0.0.1/mobile/actor/head.webp","eye_l":"../../../../../B02/v0.0.1/mobile/actor/eye_l.webp","eye_r":"../../../../../B02/v0.0.1/mobile/actor/eye_r.webp","parcel":"../../../../../B02/v0.0.1/mobile/actor/parcel.webp","shadow":"../../../../../B02/v0.0.1/mobile/actor/shadow.webp","paw_l":"../../../../../B02/v0.0.1/mobile/actor/paw_l.webp","paw_r":"../../../../../B02/v0.0.1/mobile/actor/paw_r.webp"},"windows":{"360x640":{"width":360,"height":640,"targets":[{"id":"challenge","name":"挑战模式","rect":[12,360,106,77]},{"id":"daily","name":"每日无尽","rect":[127,360,106,77]},{"id":"relax","name":"解压模式","rect":[242,360,106,77]},{"id":"start","name":"开始分拣","rect":[44.64,468,270.72,57]},{"id":"upgrade","name":"驿站升级","rect":[8.5,536,79,62]},{"id":"book","name":"包裹图鉴","rect":[96.5,536,79,62]},{"id":"task","name":"每日任务","rect":[184.5,536,79,62]},{"id":"checkin","name":"每日签到","rect":[272.5,536,79,62]}],"actor":[89.68271299328413,189.56222456568798,180.2830659932286],"parts":{"back":[{"key":"shop","src":[0,0,720,640],"dest":[0,0,720,640],"url":"../../b13/phase2/home/parts/360x640/back_shop.webp"},{"key":"counter","src":[0,2,720,496],"dest":[0,640,720,496],"url":"../../b13/phase2/home/parts/360x640/back_counter.webp"},{"key":"base","src":[0,2,720,144],"dest":[0,1136,720,144],"url":"../../b13/phase2/home/parts/360x640/back_base.webp"}],"leaf":[{"key":"leaf","src":[0,0,248,248],"dest":[0,0,248,248],"url":"../../b13/phase2/home/parts/360x640/leaf_leaf.webp"}],"front":[{"key":"wallet","src":[2,2,662,66],"dest":[24,146,662,66],"url":"../../b13/phase2/home/parts/360x640/front_wallet.webp"},{"key":"flowers","src":[2,2,122,149],"dest":[24,536,122,149],"url":"../../b13/phase2/home/parts/360x640/front_flowers.webp"},{"key":"tape","src":[2,2,123,111],"dest":[524,566,123,111],"url":"../../b13/phase2/home/parts/360x640/front_tape.webp"},{"key":"modes","src":[2,2,679,161],"dest":[20,716,679,161],"url":"../../b13/phase2/home/parts/360x640/front_modes.webp"},{"key":"navigation","src":[2,2,647,120],"dest":[36,1078,647,120],"url":"../../b13/phase2/home/parts/360x640/front_navigation.webp"}],"normal":[{"key":"wallet","src":[2,2,509,35],"dest":[125,156,509,35],"url":"../../b13/phase2/home/parts/360x640/normal_wallet.webp"},{"key":"footer","src":[2,2,376,31],"dest":[172,1208,376,31],"url":"../../b13/phase2/home/parts/360x640/normal_footer.webp"}],"challenge":[{"key":"mark","src":[2,2,60,62],"dest":[161,765,60,62],"url":"../../b13/phase2/home/parts/360x640/challenge_mark.webp"},{"key":"caption","src":[2,2,503,31],"dest":[109,890,503,31],"url":"../../b13/phase2/home/parts/360x640/challenge_caption.webp"}],"dailyRank":[{"key":"mark","src":[2,2,60,62],"dest":[391,765,60,62],"url":"../../b13/phase2/home/parts/360x640/challenge_mark.webp"},{"key":"caption","src":[2,2,573,30],"dest":[72,891,573,30],"url":"../../b13/phase2/home/parts/360x640/dailyRank_caption.webp"}],"relax":[{"key":"mark","src":[2,2,60,62],"dest":[621,765,60,62],"url":"../../b13/phase2/home/parts/360x640/challenge_mark.webp"},{"key":"caption","src":[2,2,502,29],"dest":[109,890,502,29],"url":"../../b13/phase2/home/parts/360x640/relax_caption.webp"}],"alerts":[{"key":"task","src":[2,2,33,34],"dest":[471,1071,33,34],"url":"../../b13/phase2/home/parts/360x640/alerts_task.webp"},{"key":"checkin","src":[2,2,33,34],"dest":[647,1071,33,34],"url":"../../b13/phase2/home/parts/360x640/alerts_task.webp"}],"start":[{"key":"start","src":[2,2,552,126],"dest":[84,934,552,126],"url":"../../b13/phase2/home/parts/360x640/start_start.webp"},{"key":"caption","src":[2,2,309,68],"dest":[206,960,309,68],"url":"../../b13/phase2/home/parts/360x640/start_caption.webp"}]},"frames":{"leaf":{"rect":[0,0,124,124],"src":"layers/360x640/leaf.png"},"start":{"rect":[0,457,360,80],"src":"layers/360x640/start.png"}}},"390x845":{"width":390,"height":845,"targets":[{"id":"challenge","name":"挑战模式","rect":[13,483.83,114.83,96.42]},{"id":"daily","name":"每日无尽","rect":[137.58,483.83,114.83,96.42]},{"id":"relax","name":"解压模式","rect":[262.17,483.83,114.83,96.42]},{"id":"start","name":"开始分拣","rect":[48.36,613.83,293.28,73.67]},{"id":"upgrade","name":"驿站升级","rect":[9.21,702.67,85.58,82.33]},{"id":"book","name":"包裹图鉴","rect":[104.54,702.67,85.58,82.33]},{"id":"task","name":"每日任务","rect":[199.88,702.67,85.58,82.33]},{"id":"checkin","name":"每日签到","rect":[295.21,702.67,85.58,82.33]}],"actor":[63.66554679839405,241.18785424876503,264.35969732289885],"parts":{"back":[{"key":"shop","src":[0,0,780,880],"dest":[0,0,780,880],"url":"../../b13/phase2/home/parts/390x845/back_shop.webp"},{"key":"counter","src":[0,2,780,608],"dest":[0,880,780,608],"url":"../../b13/phase2/home/parts/390x845/back_counter.webp"},{"key":"base","src":[0,2,780,202],"dest":[0,1488,780,202],"url":"../../b13/phase2/home/parts/390x845/back_base.webp"}],"leaf":[{"key":"leaf","src":[0,0,268,268],"dest":[0,0,268,268],"url":"../../b13/phase2/home/parts/390x845/leaf_leaf.webp"}],"front":[{"key":"wallet","src":[2,2,718,89],"dest":[26,184,718,89],"url":"../../b13/phase2/home/parts/390x845/front_wallet.webp"},{"key":"flowers","src":[2,2,133,161],"dest":[26,768,133,161],"url":"../../b13/phase2/home/parts/390x845/front_flowers.webp"},{"key":"tape","src":[2,2,133,119],"dest":[568,802,133,119],"url":"../../b13/phase2/home/parts/390x845/front_tape.webp"},{"key":"modes","src":[2,2,735,199],"dest":[22,964,735,199],"url":"../../b13/phase2/home/parts/390x845/front_modes.webp"},{"key":"navigation","src":[2,2,702,155],"dest":[38,1414,702,155],"url":"../../b13/phase2/home/parts/390x845/front_navigation.webp"}],"normal":[{"key":"wallet","src":[2,2,551,38],"dest":[135,202,551,38],"url":"../../b13/phase2/home/parts/390x845/normal_wallet.webp"},{"key":"footer","src":[2,2,406,33],"dest":[187,1586,406,33],"url":"../../b13/phase2/home/parts/390x845/normal_footer.webp"}],"challenge":[{"key":"mark","src":[2,2,64,67],"dest":[174,1028,64,67],"url":"../../b13/phase2/home/parts/390x845/challenge_mark.webp"},{"key":"caption","src":[2,2,543,32],"dest":[119,1178,543,32],"url":"../../b13/phase2/home/parts/390x845/challenge_caption.webp"}],"dailyRank":[{"key":"mark","src":[2,2,64,67],"dest":[423,1028,64,67],"url":"../../b13/phase2/home/parts/390x845/dailyRank_mark.webp"},{"key":"caption","src":[2,2,621,32],"dest":[78,1178,621,32],"url":"../../b13/phase2/home/parts/390x845/dailyRank_caption.webp"}],"relax":[{"key":"mark","src":[2,2,64,67],"dest":[673,1028,64,67],"url":"../../b13/phase2/home/parts/390x845/relax_mark.webp"},{"key":"caption","src":[2,2,543,32],"dest":[119,1177,543,32],"url":"../../b13/phase2/home/parts/390x845/relax_caption.webp"}],"alerts":[{"key":"task","src":[2,2,35,35],"dest":[511,1409,35,35],"url":"../../b13/phase2/home/parts/390x845/alerts_task.webp"},{"key":"checkin","src":[2,2,36,35],"dest":[701,1409,36,35],"url":"../../b13/phase2/home/parts/390x845/alerts_checkin.webp"}],"start":[{"key":"start","src":[2,2,594,160],"dest":[93,1226,594,160],"url":"../../b13/phase2/home/parts/390x845/start_start.webp"},{"key":"caption","src":[2,2,369,81],"dest":[206,1262,369,81],"url":"../../b13/phase2/home/parts/390x845/start_caption.webp"}]},"frames":{"leaf":{"rect":[0,0,134,134],"src":"layers/390x845/leaf.png"},"start":{"rect":[0,600,390,103],"src":"layers/390x845/start.png"}}},"430x932":{"width":430,"height":932,"targets":[{"id":"challenge","name":"挑战模式","rect":[14.33,537.28,126.61,106.31]},{"id":"daily","name":"每日无尽","rect":[151.69,537.28,126.61,106.31]},{"id":"relax","name":"解压模式","rect":[289.06,537.28,126.61,106.31]},{"id":"start","name":"开始分拣","rect":[53.32,680.61,323.36,81.22]},{"id":"upgrade","name":"驿站升级","rect":[10.15,778.56,94.36,90.78]},{"id":"book","name":"包裹图鉴","rect":[115.26,778.56,94.36,90.78]},{"id":"task","name":"每日任务","rect":[220.38,778.56,94.36,90.78]},{"id":"checkin","name":"每日签到","rect":[325.49,778.56,94.36,90.78]}],"actor":[65.93627419782533,262.369045346062,300.2551047467519],"parts":{"back":[{"key":"shop","src":[0,0,860,976],"dest":[0,0,860,976],"url":"../../b13/phase2/home/parts/430x932/back_shop.webp"},{"key":"counter","src":[0,2,860,672],"dest":[0,976,860,672],"url":"../../b13/phase2/home/parts/430x932/back_counter.webp"},{"key":"base","src":[0,2,860,216],"dest":[0,1648,860,216],"url":"../../b13/phase2/home/parts/430x932/back_base.webp"}],"leaf":[{"key":"leaf","src":[0,0,296,296],"dest":[0,0,296,296],"url":"../../b13/phase2/home/parts/430x932/leaf_leaf.webp"}],"front":[{"key":"wallet","src":[2,2,792,97],"dest":[28,196,792,97],"url":"../../b13/phase2/home/parts/430x932/front_wallet.webp"},{"key":"flowers","src":[2,2,147,178],"dest":[28,854,147,178],"url":"../../b13/phase2/home/parts/430x932/front_flowers.webp"},{"key":"tape","src":[2,2,147,133],"dest":[626,890,147,133],"url":"../../b13/phase2/home/parts/430x932/front_tape.webp"},{"key":"modes","src":[2,2,808,218],"dest":[26,1072,808,218],"url":"../../b13/phase2/home/parts/430x932/front_modes.webp"},{"key":"navigation","src":[2,2,774,171],"dest":[42,1566,774,171],"url":"../../b13/phase2/home/parts/430x932/front_navigation.webp"}],"normal":[{"key":"wallet","src":[2,2,606,40],"dest":[150,218,606,40],"url":"../../b13/phase2/home/parts/430x932/normal_wallet.webp"},{"key":"footer","src":[2,2,446,36],"dest":[208,1755,446,36],"url":"../../b13/phase2/home/parts/430x932/normal_footer.webp"}],"challenge":[{"key":"mark","src":[2,2,69,72],"dest":[193,1142,69,72],"url":"../../b13/phase2/home/parts/430x932/challenge_mark.webp"},{"key":"caption","src":[2,2,599,34],"dest":[131,1308,599,34],"url":"../../b13/phase2/home/parts/430x932/challenge_caption.webp"}],"dailyRank":[{"key":"mark","src":[2,2,70,72],"dest":[467,1142,70,72],"url":"../../b13/phase2/home/parts/430x932/dailyRank_mark.webp"},{"key":"caption","src":[2,2,684,35],"dest":[86,1308,684,35],"url":"../../b13/phase2/home/parts/430x932/dailyRank_caption.webp"}],"relax":[{"key":"mark","src":[2,2,69,72],"dest":[742,1142,69,72],"url":"../../b13/phase2/home/parts/430x932/relax_mark.webp"},{"key":"caption","src":[2,2,598,34],"dest":[131,1308,598,34],"url":"../../b13/phase2/home/parts/430x932/relax_caption.webp"}],"alerts":[{"key":"task","src":[2,2,39,39],"dest":[563,1561,39,39],"url":"../../b13/phase2/home/parts/430x932/alerts_task.webp"},{"key":"checkin","src":[2,2,38,39],"dest":[774,1561,38,39],"url":"../../b13/phase2/home/parts/430x932/alerts_checkin.webp"}],"start":[{"key":"start","src":[2,2,656,176],"dest":[102,1360,656,176],"url":"../../b13/phase2/home/parts/430x932/start_start.webp"},{"key":"caption","src":[2,2,406,87],"dest":[228,1400,406,87],"url":"../../b13/phase2/home/parts/430x932/start_caption.webp"}]},"frames":{"leaf":{"rect":[0,0,148,148],"src":"layers/430x932/leaf.png"},"start":{"rect":[0,665,430,113],"src":"layers/430x932/start.png"}}},"360x840":{"width":360,"height":840,"targets":[{"id":"challenge","name":"挑战模式","rect":[12,469.15,106,102.8]},{"id":"daily","name":"每日无尽","rect":[127,469.15,106,102.8]},{"id":"relax","name":"解压模式","rect":[242,469.15,106,102.8]},{"id":"start","name":"开始分拣","rect":[44.64,611.23,270.72,73.52]},{"id":"upgrade","name":"驿站升级","rect":[8.5,705.38,79,82.62]},{"id":"book","name":"包裹图鉴","rect":[96.5,705.38,79,82.62]},{"id":"task","name":"每日任务","rect":[184.5,705.38,79,82.62]},{"id":"checkin","name":"每日签到","rect":[272.5,705.38,79,82.62]}],"actor":[56.27793084309259,240.85851939834598,249.15890547815962],"parts":{"back":[{"key":"shop","src":[0,0,720,864],"dest":[0,0,720,864],"url":"../../b13/phase2/home/parts/360x840/back_shop.webp"},{"key":"counter","src":[0,2,720,624],"dest":[0,864,720,624],"url":"../../b13/phase2/home/parts/360x840/back_counter.webp"},{"key":"base","src":[0,2,720,192],"dest":[0,1488,720,192],"url":"../../b13/phase2/home/parts/360x840/back_base.webp"}],"leaf":[{"key":"leaf","src":[0,0,248,248],"dest":[0,0,248,248],"url":"../../b13/phase2/home/parts/360x640/leaf_leaf.webp"}],"front":[{"key":"wallet","src":[2,2,662,80],"dest":[24,176,662,80],"url":"../../b13/phase2/home/parts/360x840/front_wallet.webp"},{"key":"flowers","src":[2,2,122,149],"dest":[24,754,122,149],"url":"../../b13/phase2/home/parts/360x840/front_flowers.webp"},{"key":"tape","src":[2,2,123,111],"dest":[524,784,123,111],"url":"../../b13/phase2/home/parts/360x840/front_tape.webp"},{"key":"modes","src":[2,2,679,211],"dest":[20,936,679,211],"url":"../../b13/phase2/home/parts/360x840/front_modes.webp"},{"key":"navigation","src":[2,2,651,155],"dest":[36,1418,651,155],"url":"../../b13/phase2/home/parts/360x840/front_navigation.webp"}],"normal":[{"key":"wallet","src":[2,2,509,35],"dest":[125,193,509,35],"url":"../../b13/phase2/home/parts/360x840/normal_wallet.webp"},{"key":"footer","src":[2,2,376,31],"dest":[172,1588,376,31],"url":"../../b13/phase2/home/parts/360x640/normal_footer.webp"}],"challenge":[{"key":"mark","src":[2,2,60,62],"dest":[161,1007,60,62],"url":"../../b13/phase2/home/parts/360x840/challenge_mark.webp"},{"key":"caption","src":[2,2,503,31],"dest":[109,1168,503,31],"url":"../../b13/phase2/home/parts/360x640/challenge_caption.webp"}],"dailyRank":[{"key":"mark","src":[2,2,60,62],"dest":[391,1007,60,62],"url":"../../b13/phase2/home/parts/360x840/dailyRank_mark.webp"},{"key":"caption","src":[2,2,573,30],"dest":[72,1169,573,30],"url":"../../b13/phase2/home/parts/360x640/dailyRank_caption.webp"}],"relax":[{"key":"mark","src":[2,2,60,62],"dest":[621,1007,60,62],"url":"../../b13/phase2/home/parts/360x840/relax_mark.webp"},{"key":"caption","src":[2,2,502,30],"dest":[109,1168,502,30],"url":"../../b13/phase2/home/parts/360x840/relax_caption.webp"}],"alerts":[{"key":"task","src":[2,2,33,33],"dest":[471,1416,33,33],"url":"../../b13/phase2/home/parts/360x840/alerts_task.webp"},{"key":"checkin","src":[2,2,33,33],"dest":[647,1416,33,33],"url":"../../b13/phase2/home/parts/360x840/alerts_task.webp"}],"start":[{"key":"start","src":[2,2,548,158],"dest":[86,1221,548,158],"url":"../../b13/phase2/home/parts/360x840/start_start.webp"},{"key":"caption","src":[2,2,341,73],"dest":[190,1260,341,73],"url":"../../b13/phase2/home/parts/360x840/start_caption.webp"}]},"frames":{"leaf":{"rect":[0,0,124,124],"src":"layers/360x840/leaf.png"},"start":{"rect":[0,597,360,102],"src":"layers/360x840/start.png"}}}}};
