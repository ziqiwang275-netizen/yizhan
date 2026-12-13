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
