'use strict'
;(function(root){
 const {chrome:C,desk:A}=root.B11RewardArt
 const wait=1080
 root.B11Reward=async function({D,layouts,images},win,load){
  const o=layouts.find(v=>v.id===win)
  if(!o)throw Error('未知窗口 '+win)
  const im={},s=A.init(D,'tasks')
  await Promise.all(Object.entries(images).map(async([id,path])=>{
   if(!id.startsWith('stRoom')||id==='stRoom'+win)im[id]=await load(path)
  }))
  let pending=null,result=null,lastLow=null,note='试领第一项，再核对进行中和已领取。'
  const k=o.s,top=o.gridY/k,end=o.gridEnd/k,total=end-top
  const gap=total<480?7:10,band=Math.min(94,total*.19),h=(total-band-gap*3)/3
  function targets(){
   const list=[]
   function add(id,label,x,y,w,height,disabled=false){
    const busy=pending?.id===id
    list.push({id,rect:[x,y,w,height].map(v=>v*k),busy,disabled:disabled||!!pending,label:busy?(id==='sign'?'签到中':'领取中'):label})
   }
   if(s.page==='tasks'){
    for(const [i,t]of s.tasks.entries()){
     const task=D.tasks[i],ready=t.progress===task.target&&!t.claimed
     const label=t.claimed?'已领取':ready?'领取 '+task.rewardCash+' 钞票':'进行中，'+t.progress+' / '+task.target
     add('claim'+i,task.title+'，'+label,229,top+i*(gap+h)+h*.63-24,107,48,!ready)
    }
    add('checkin','去签到',229,end-band/2-24,107,48)
   }else add('sign',s.signed?'今日已签到，明天再来':'签到领 '+D.rewards[s.day-1].label,49,end-53,262,53,s.signed)
   add('back',s.page==='tasks'?'返回首页':'返回任务',79,end+8,202,48)
   return list
  }
  function confirm(id,ms,low){
   if(!targets().some(t=>t.id===id&&!t.disabled))return
   result=null
   if(id==='back'){
    if(s.page==='tasks')note='返回首页 · 仅展示去向'
    else{s.page='tasks';note='已返回任务单，领取记录保留。'}
   }else if(id==='checkin'){
    A.apply(D,s,id)
    note=s.signed?'今日已签到，明天再来。':'第三天可签，等待期间不会提前入账。'
   }else{
    pending={id,start:ms,until:ms+wait}
    note=id==='sign'?'正在确认今日签到，余额不变。':'正在领取任务奖励，余额不变。'
   }
  }
  function tick(ms,low){
   if(lastLow!==null&&low!==lastLow)result=null
   lastLow=low
   if(!pending||ms<pending.until)return
   const {id,until}=pending
   pending=null
   const fx=A.apply(D,s,id)
   if(!fx?.delta)throw Error('奖励样例与当前状态不一致')
   result={fx,start:until}
   note=(id==='sign'?'已签到':'已领取')+' · 钞票 +'+fx.delta+'，现有 '+s.cash
  }
  function interrupt(){
   if(pending)note='已中断，本次未入账，可重新点按。'
   pending=null
   result=null
  }
  function status(){
   const phase=pending?'pending':s.page==='checkin'?(s.signed?'signed':'checkin'):(s.tasks[0].claimed?'claimed':'ready')
   return {phase,note,cash:s.cash}
  }
  function draw(g,ms,low,depths){
   const keys=targets(),depth=low?{}:Object.fromEntries(depths)
   im.paintButton=(ctx,x,y,w,bh,word,style,push,scale)=>{
    const t=keys.find(v=>Math.abs(v.rect[0]-x*k)<.01&&Math.abs(v.rect[1]-y*k)<.01)
    if(!t)throw Error('任务定位与底板不一致')
    const active=t.busy
    if(active||t.id==='claim1'){
     const sign=t.id==='sign',caption=active?(sign?'签到中':'领取中'):'进行中'
     word=cy=>{
      const cx=sign?-33:-25,icon=active?im.wait:im.lock
      if(active&&!low){
       const pulse=Math.sin(Math.PI*Math.min(1,(ms-pending.start)/320))
       C.round(ctx,cx-14,cy-14,28,28,14,'rgba(255,247,201,'+(.18+.47*pulse)+')')
      }
      C.icon(ctx,icon,cx,cy,sign?24:21)
      C.text(ctx,caption,sign?15:12,cy,sign?19:16,sign?85:57,C.ink)
     }
    }else if(pending&&(t.id==='checkin'||t.id==='back')){
     style='off'
     word=cy=>{
      C.icon(ctx,im.lock,t.id==='back'?-43:-28,cy,19)
      C.text(ctx,t.label,11,cy,16,w-38,C.ink)
     }
    }else if(t.id==='back'&&s.page==='checkin')word='返回任务'
    // Paint the contact under the word and notification bead so neither is crossed out.
    const q=depths.get(t.id)||0
    if(q>0&&(!t.disabled||active)){
     const paint=word
     word=cy=>{
      ctx.save()
      ctx.strokeStyle=low?'#1c5047':'rgba(83,40,14,'+(.31*q)+')'
      ctx.lineWidth=low?2.5/k:1.9
      ctx.beginPath();ctx.roundRect(-w/2+5,cy-bh*.5+8,w-10,bh-15,Math.min(18,bh/3));ctx.stroke()
      ctx.restore()
      if(typeof paint==='function')paint(cy)
      else C.text(ctx,paint,0,cy,Math.min(19,bh*.38),w-10,C.ink)
     }
    }
    C.button(ctx,im,x,y,w,bh,word,style,push,scale)
   }
   return A.draw(g,im,o,D,s,{fx:result?.fx||{},ms:result?ms-result.start:1e5,low,depth})
  }
  return {targets,confirm,tick,draw,status,interrupt}
 }
})(globalThis)
