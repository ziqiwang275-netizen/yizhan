'use strict'
// The page navigator only manipulates disposable review fixtures. No persistent state.
;((U)=>{
 const {M}=Routes17,D=M.D
 const contains=([l,t,w,h],x,y)=>x>=l&&x<l+w&&y>=t&&y<t+h
 function hit(v,x,y){
  return v.targets.find(t=>contains(t.rect,x,y))||
    (!v.paused&&v.trial?.pick?{id:'outside',enabled:true,rect:[0,0,v.o.W,v.o.H],label:'取消选列'}:null)
 }
 function notify(v,msg,warn=false){
  v.hint=msg;v.warn=warn;v.until=v.clock+1600
 }
 function beginWait(v,id,ms,fn){
  v.pending=id;v.due=v.clock+ms;v.effect=fn
 }
 function advance(v,dt){
  v.clock+=dt
  if(v.until&&v.clock>=v.until){v.hint='';v.until=0}
  if(v.pending&&v.due<=v.clock){
   const run=v.effect;v.effect=null;v.pending=null
   return run()
  }
  if(v.trial&&!v.paused)PropArt.tick(v.trial,dt)
 }
 function toLevel(v,n){
  v.u.level=n;v.u.chapter=Math.ceil(n/10)
  return n===1?'lesson':n===4?'rush':n===10?'boss':n===99?'final':'selected'
 }
 function perform(v,k){
  const {id,kind,u}=v
  const t=v.targets.find(t=>t.id===k)
  if(v.pending||!t&&!(v.trial?.pick&&k==='outside'))return
  if(t&&!t.enabled){notify(v,t.why||t.label,true);return}
  v.hint='';v.until=0
  if(kind==='home'){
   if(['challenge','relax','daily'].includes(k)){u.mode=k;v.ref.confirm(k,v.clock,v.low);return}
   if(k==='start')return {challenge:'levels',relax:'relax',daily:'daily'}[u.mode]
   if(k==='book'){u.detail=false;u.selected=null;u.page=0;u.filter='all'}
   return {task:'tasks',upgrade:'upgrades',checkin:'checkin',book:'book'}[k]
  }
  if(kind==='levels'){
   if(k==='back')return 'home'
   if(k.startsWith('lv'))return toLevel(v,+k.slice(2))
   u.chapter+=k==='next'?1:-1
   return 'levels'
  }
  if(kind==='station'){
   if(k==='back')return 'home'
   if(k==='checkin')return 'checkin'
   if(k==='challenge'){u.daily='heavy_express';u.mode='daily';return 'tournament'}
   const reward=k==='sign'||k.startsWith('claim')
   beginWait(v,k,reward?320:180,()=>{
    const op=StationDesk.apply(D,u,k)
    if(!op)return
    const currency=op.currency==='cash'?'钞票':'好评'
    notify(v,reward?(k==='sign'?'签到成功':'领取成功')+'   '+currency+' +'+op.delta:
     D.facilities.find(a=>a.id===k).name+'升级成功   '+currency+' '+op.delta)
   })
  }else if(kind==='catalog'){
   if(k==='back')return 'home'
   if(k==='close')u.detail=false
   else if(k.startsWith('tab-'))Object.assign(u,{filter:k.slice(4),page:0,selected:null})
   else if(['prev','next'].includes(k)){u.page+=k==='prev'?-1:1;u.selected=null}
   else {u.selected=k;u.detail=true}
   return 'book'
  }else if(kind==='game'){
   if(k==='replay'){v.time=0;v.started=true;v.play=true;return}
   if(k==='pause'){v.paused=true;v.restart=v.play;v.play=false;return}
   if(k==='resume'){v.paused=false;v.play=v.restart;return}
   if(k==='retry'){v.restart=false;return id}
   if(k==='back'){
    const r=v.art.r
    if(r.mode==='challenge')u.chapter=Math.ceil(r.level/10)
    return r.mode==='relax'?'done':r.mode==='daily'?'daily':'levels'
   }
   if(k==='switch'){u.tier={easy:'mild',mild:'brisk',brisk:'easy'}[u.tier];return 'relax'}
   if(k==='againLesson'){v.landed=false;v.miss=false;return}
   if(k==='parcel'){v.drag=null;v.landed=!!v.correct;v.miss=!v.landed;v.correct=false;return}
   if(k.startsWith('demo-')){
    v.trial=PropArt.make(v.art,'stock');k=k.slice(5);v.play=false
   }
   if(v.trial){
    PropArt.activate(v.art,v.trial,k)
    v.depths.clear()
    if(!v.trial.modal&&v.trial.notice)notify(v,v.trial.notice)
   }
  }else if(kind==='dialogs'){
   const daily=id==='dailyPause'||id==='dailyRevive'
   if(k==='close')return 'home'
   if(k==='resume'){v.resumed=true;return}
   if(k==='pause'){v.resumed=false;return}
   if(k==='retry')return daily?'tournament':toLevel(v,21)
   if(k==='switch'){u.tier='mild';return 'relax'}
   if(k==='back')return daily?'daily':id==='softPause'?'done':'levels'
   if(k==='again'||k==='cancel')return id==='double'?'home':k==='again'?'clear':'props'
   if(k==='giveup'||k==='settle'){
    if(daily){v.message='本次分拣结束 · '+QScore(v)+' 分';return}
    return 'loss'
   }
   if(k==='video'){
    beginWait(v,k,1200,()=>{
     if(id==='double'){
      v.message='模拟到账 · '+v.data.cash+' × 2 = '+v.data.cash*2+' 钞票'
     }else return daily?'savedDaily':'saved'
    })
   }
  }else if(kind==='results'){
   const n=v.data.level
   if(k==='stats'||k==='closeStats'){v.expanded=k==='stats';return}
   if(k==='double'){
    beginWait(v,k,1200,()=>{u.claims[v.data.id]='claimed'})
    return
   }
   if(k==='next'||k==='retry')return toLevel(v,n+Number(k==='next'))
   if(k==='levels'){u.chapter=Math.ceil(n/10);return 'levels'}
   if(k==='board'||k==='daily')u.mode='daily'
   return {again:'relax',home:'home',board:'daily',daily:'tournament'}[k]
  }
 }
 function QScore(v){return DialogFX.model(v.o,Routes17.Q.data.dialogs,v.a.id,v.a.live).b.score}
 Object.assign(U,{hit,contains,advance,perform})
})(UI17)
