// Canvas renderer. Only the art moves. The input bounds are immutable logical pixels.
;(function(){
  const timings={down:70,up:110,pending:1080,select:98}
  const unit=x=>Math.min(1,Math.max(0,x))
  const ease=t=>1-Math.pow(1-unit(t),3)
  function value(anim,now){
    // A confirmed tap may finish before the first display frame. Only the
    // illustration finishes its downward travel. The selection is already live.
    if(anim.release!=null){
      if(now<anim.release)return anim.from+(1-anim.from)*ease((now-anim.t)/timings.down)
      return 1-ease((now-anim.release)/timings.up)
    }
    if(anim.to===anim.from)return anim.to
    const k=ease((now-anim.t)/(anim.to?timings.down:timings.up))
    return anim.from+(anim.to-anim.from)*k
  }
  function retarget(anim,pressed,now,confirmed=false){
    if(!pressed&&confirmed&&anim.to===1&&now<anim.t+timings.down){
      return {t:anim.t,from:anim.from,to:0,release:anim.t+timings.down}
    }
    return {t:now,from:value(anim,now),to:pressed?1:0}
  }
  function running(anim,now){
    if(anim.release!=null)return now<anim.release+timings.up
    return anim.from!==anim.to&&now<anim.t+(anim.to?timings.down:timings.up)
  }
  function selection(anim,t){
    return anim.from+(anim.to-anim.from)*ease((t-anim.t)/timings.select)
  }
  function draw(g,im,s,o={}){
    const {W,H,top,items,caption}=s
    const {selected=0,lock='ready',time=0,push=[],marks=[],low=false,hits=false}=o
    g.drawImage(im.shop,0,0,W,H)
    g.save();g.translate(0,-top)
    for(const [i,{x,y,w,h}] of items.entries()){
      const p=push[i]||0
      const primary=i===3,active=i===selected
      const mark=low||marks[i]==null?(active?1:0):marks[i]
      const moving=low?0:p
      const offset=1.7*W/360*moving
      g.save()
      g.translate(x+w/2,y+h/2+offset)
      g.scale(1-.012*moving,1-.025*moving)
      const show=(pic,alpha=1,dx=0,dy=0)=>{
        if(alpha<=0)return
        g.globalAlpha=alpha
        const a=primary?w+2*(W-w)/2:w+12
        const b=primary?s.start.h:h+12
        g.drawImage(pic,-a/2+dx,(primary?s.start.y-y-h/2:-b/2)+dy,a,b)
        g.globalAlpha=1
      }
      if(lock!=='ready')show(im[lock+(primary?'Big':'Small'+i)])
      else if(primary)show(im.start)
      else{
        // Blend only the material. Move one text layer aside for the check.
        if(mark<1){
          if(moving<1)show(im.mint)
          show(im.mintDown,moving)
        }
        show(im.gold,mark)
        const shift=15.5*(W/360)*.68*Math.min(1,mark*1.6)
        show(im['word'+i],1,shift,.027*h*moving*(1-mark))
        show(im['tick'+i],Math.max(0,(mark-.42)/.58))
      }
      if(low&&p>0){
        g.beginPath();g.roundRect(-w*.474,-h*.441,w*.948,h*.86,h*.45)
        g.lineWidth=2.5;g.strokeStyle='#1c5047';g.stroke()
      }
      if(lock==='pending'&&primary){
        for(let n=0;n<3;n++){
          g.fillStyle='#44281b';g.beginPath()
          g.globalAlpha=low?1:.38+.62*unit(1-Math.abs(((time/920+1-n*.16)%1)-.45)*3)
          g.arc((56+9*n)*W/360,-1,2.8*W/360,0,Math.PI*2);g.fill()
        }
      }
      g.restore()
      if(hits){
        g.save();g.fillStyle='#135eb615';g.fillRect(x,y,w,h)
        g.lineWidth=1.6;g.strokeStyle='#115c9a';g.setLineDash([5,3]);g.strokeRect(x,y,w,h)
        g.restore()
      }
    }
    g.drawImage(im['caption'+selected],0,caption-11,W,22)
    g.restore()
  }
  const api={draw,timings,retarget,value,running,selection}
  if(typeof module==='object')module.exports=api
  globalThis.ButtonFX=api
}())
