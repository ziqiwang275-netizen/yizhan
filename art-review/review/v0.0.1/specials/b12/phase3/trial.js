// Local B06-shaped review gesture. A single marked parcel, no game state.
;(function(root){
 'use strict'
 const {min,max,sin,PI,hypot}=Math,clamp=x=>min(1,max(0,x)),mix=(a,b,k)=>a+(b-a)*k
 function trial(scene){
  const {o,fx,id,q,pack,zone}=scene
  const {waits}=root.ShopFocus
  const gate=root.ShopFocus.focus(),live={},radius=o.W*94/1080,half=o.W*940/1080/14
  let hand=null,back=null,drop=null,until=-1
  let sealed=scene.scan,scanAt=null,pickTime=sealed?q.scan:q.start
  const box=()=>fx.boxAt(o,id,pickTime,live.graced)
  function pickup(){
   return back?back.shown&&back.shown.alpha!==0?back.shown:null:box()
  }
  function near(x,y,neighbors=[]){
   const b=pickup()
   if(!b)return false
   const d=hypot(x-b.x,y-b.y)
   return Math.abs(x-b.x)<=half&&d<=radius&&neighbors.every(pt=>d<hypot(x-pt.x,y-pt.y))
  }
  function pose(now,low){
   const p=hand,b=box(),age=now-p.born
   const k=low?1:max(clamp((age-60)/100),clamp(hypot(p.x-p.x0,p.y-p.y0)/12))
   const w=b.w*(1+(low?0:.07*k)),h=w*.891*(1-(low?0:.055*sin(PI*clamp(age/60))*(1-k)))
   const x=max(w*.54,min(o.W-w*.54,mix(b.x,p.x,k)))
   const full=p.target>=0&&o.rack.counts[p.target]===o.rack.rows-1
   const y=root.SlotFX.lift(o,p.y,p.y-40,h*.55,full,clamp((now-p.moved)/90))
   return root.ShopReturn.carry({x,y:mix(b.y,y,k),w,h,angle:low?0:p.turn*(1-clamp((now-p.moved)/80)),target:p.target},p,now,low)
  }
  function begin(now,x,y,neighbors){
   if(hand||sealed&&scanAt!==null||drop!==null||!near(x,y,neighbors))return false
   if(!sealed)scanAt=null
   const caught=back?.shown
   back=null
   hand={x,y,caught,tap:sealed,x0:x,y0:y,target:-1,born:now,moved:now,turn:0}
   until=-1;gate.press(now);return true
  }
  function move(now,x,y){
   if(!hand)return
   if(hand.tap&&!near(x,y))hand.lost=true
   Object.assign(hand,{x,y,turn:max(-.07,min(.07,(x-hand.x)*.008)),target:fx.target(o,x,y),moved:now})
  }
  function end(now,low,cancel=false){
   if(!hand)return
   if(hand.tap){
    if(!cancel&&!hand.lost){
     scanAt=now
     gate.release(now,q.start-q.scan+100)
    }else gate.release(now,waits.cancel)
    hand=null
    return
   }
   const target=hand.target,wrong=!cancel&&target>=0
   if(wrong&&target===zone){
    drop=now;gate.release(now,pack?waits.pack:waits.land)
   }else{
    const duration=low?125:wrong?190:130
    back={born:now,pos:pose(now,low),duration,wrong}
    if(wrong){live.wrong=true;live.bad=target;until=now+waits.wrong}
    else live.graced=true
    gate.release(now,wrong?waits.wrong:waits.cancel)
   }
   hand=null
  }
  function frame(now,low){
   if(scanAt!==null){
    pickTime=min(q.start,q.scan+now-scanAt)
    sealed=pickTime<q.reveal
    if(pickTime===q.start)scanAt=null
   }
   let drag=hand&&!hand.tap&&pose(now,low)
   if(back){
    drag=back.shown=root.ShopReturn.paint(back,box(),now,low)
    if(!drag)back=null
   }
   return {live:{...live,scanning:scanAt!==null,touch:hand?.tap&&!hand.lost,drag,back:!!back,mistake:!!back?.wrong,message:now<until},
    actionTime:drop===null?pickTime:min(q.duration,q.land+now-drop),level:gate.sample(now)}
  }
  return {frame,begin,move,end,pickup,half,radius,get hand(){return hand},
   get finished(){return drop!==null},get waiting(){return !hand&&!back&&(!sealed||scanAt===null)&&drop===null},
   active:now=>scanAt!==null||gate.active(now)||now<until||!!back||drop!==null&&now-drop<q.duration-q.land}
 }
 root.ShopTrial=trial
})(globalThis)
