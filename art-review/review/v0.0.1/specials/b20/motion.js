'use strict'
// One disposable track per review view. Its only clock is the existing review clock.
;((U,R)=>{
 const {load,preset}=R,{perform,advance,paint}=U
 R.pagesById.home.note='点选模式后看主按钮变化。挑战模式从当前进度开始，首件教学可从下方直接进入。'
 R.pagesById.levels.note='深绿票根标记当前关。点灰色票查看解锁条件，也可以翻章查看其他关卡。'
 const durations={home:170,chosen:145,ticket:208,station:155,receipt:195,panel:170,return:145,notice:180,catalog:205,dialog:160}
 class Motion extends R.Hierarchy{
  constructor(v,keep){
   super();this.v=v
   if(keep)return
   const initial={levels:'ticket',home:'home',station:'station',results:'receipt',catalog:'catalog',dialogs:'dialog'}
   if(v.kind==='dialogs'&&v.a.live.stage)return
   this.start(v.paused||v.trial?.modal?'panel':initial[v.kind])
  }
  start(name,key){
   this.name=this.v.low?'':name
   this.key=key;this.time=this.v.clock
  }
  cancel(){this.name=''}
  dialog(g,v){
   const hide={controls:true}
   if(!this.active||this.name!=='dialog'||v.a.live.stage)return v.base.render(g,{hide}).info
   const model=DialogFX.model(v.o,R.Q.data.dialogs,v.a.id,v.a.live)
   const ms=60+this.age,t=ms/220
   const info=v.base.render(g,{hide,live:{...v.a.live,ms:model.delay+ms}}).info
   // Match the B07 slip's die-cut offset while retaining final-space hit rectangles.
   g.translate(0,(12*Math.max(0,1-1.4*t)**3-1.5*Math.sin(Math.PI*t))*v.o.s)
   return info
  }
  get age(){return this.v.clock-this.time}
  get active(){return !!this.name&&!this.v.low&&this.age<durations[this.name]}
  remaining(part,row=0){
   if(!this.active||this.name!==part)return 0
   const delay=part==='ticket'?row*12:0,duration=part==='ticket'?160:durations[part]
   return Math.max(0,1-Math.max(0,this.age-delay)/duration)**3
  }
  apply(g,v,part,row){
   const k=this.remaining(part,row),s=v.o.s
   if(part==='chosen'||part==='rest')g.translate(0,s*(5*this.remaining('home')+4*k))
   if(!k)return
   if(part==='ticket')g.translate(0,7*k)
   if(part==='station')g.translate(0,5*s*k)
   if(part==='receipt')g.translate(0,8*k)
   if(part==='panel'){
    const {W,H}=v.o
    const x=v.paused?W*.88:W/2,y=v.paused?H*.21:H*.76
    g.translate(x,y+(v.paused?-4:7)*s*k);g.scale(1-k*.022,1-k*.022);g.translate(-x,-y)
   }
  }
  veil(g,v){
   const k=this.remaining('panel')
   U.round(g,0,0,v.o.W,v.o.H,0,'rgba(15,37,34,'+(.68-.21*k)+')')
   this.apply(g,v,'panel')
  }
  feedback(g){
   if(!this.active||!['notice','return'].includes(this.name))return
   const v=this.v,key=this.name==='notice'&&v.kind==='station'?null:this.key
   const r=key?v.targets.find(t=>t.id===key)?.rect:null
   const rect=r||(v.hint&&v.kind==='station'?[12*v.o.s,v.o.inset+3,Math.min(v.o.wx[0],v.o.dy[0])-20*v.o.s,36]:null)
   if(!rect)return
   const [x,y,w,h]=rect,k=this.age/durations[this.name]
   g.save();g.globalAlpha=.9*(1-k);const pad=1+3*k
   U.edge(g,x-pad,y-pad,w+pad*2,h+pad*2,Math.min(h*.4,17),v.warn?'#9e3828':'#177257',2.2)
   g.restore()
  }
 }
 R.preset=id=>{
  const u=preset(id)
  if(id==='home'||id==='levels')u.chapter=Math.ceil(R.Q.data.levels.profiles[u.levelProfile].current/10)
  return u
 }
 R.load=async(...args)=>{
  const v=await load(...args)
  v.ui20=new Motion(v,args[5])
  return v
 }
 U.paint=(g,v,reference=false)=>{
  if(reference==='original')return paint(g,v,true)
  if(!reference){
   const state=paint(g,v)
   v.ui20.feedback(g)
   return state
  }
  // Compare the same state at the same moment. Only the current side owns hit tests.
  const {ui20,trace,targets}=v
  v.ui20=null;v.trace=null
  try{return paint(g,v)}finally{Object.assign(v,{ui20,trace,targets})}
 }
 U.perform=(v,k)=>{
  const fx=v.ui20,modal=v.trial?.modal,paused=v.paused,detail=v.expanded,mode=v.u.mode
  fx.cancel()
  const route=perform(v,k)
  if(route)return route
  if(v.u.mode!==mode)fx.start('chosen')
  else if(v.kind==='dialogs'&&k==='pause')fx.start('dialog')
  else if(v.expanded!==detail||v.paused!==paused||v.trial?.modal!==modal){
   if(v.expanded||v.paused||v.trial?.modal)fx.start('panel')
   else fx.start('return',paused?'pause':detail?'stats':modal)
  }else if(v.hint)fx.start('notice',k)
 }
 U.advance=(v,dt)=>{
  const pending=v.pending,route=advance(v,dt)
  if(!route&&pending&&!v.pending)v.ui20.start('notice',pending)
  return route
 }
})(UI17,Routes17)
