'use strict'
;(function(root){
 const C=root.StationChrome||require('./chrome.js')
 const {paper,text,ink,muted,icon,round,button}=C
 const green='#0c5746',red='#922f27',files={...C.files}
 for(const k of ['bronze','silver','gold','platinum','legend','shelf','conveyor','scanner','packTable','clerk','basket'])files[k]='../mobile/'+k+'.png'
 for(const k of ['task','cup','calendar','flame','star'])files[k]='../../../../B02/v0.0.1/tokens/png/'+k+'.png'
 files.check='../../../../B01/v0.0.1/foundation/icons/png/check.png'
 files.claim='../../../../B01/v0.0.1/foundation/icons/png/claim.png'
 for(const k of ['dot','progress_fill','progress_track'])files[k]='../../../../B01/v0.0.1/foundation/png/'+k+'.png'
 const scenes={upgrades:'设施 · 混合等级',start:'设施 · 全部可升',poor:'设施 · 余额不足',full:'设施 · 全部满级',tasks:'任务 · 三种状态',claim:'任务 · 全部可领',claimed:'任务 · 已领已签',checkin:'签到 · 第三天',seventh:'签到 · 第七天',cycle:'签到 · 新一轮',dailyBoard:'每日榜 · 第四名',first:'每日榜 · 榜首',outside:'每日榜 · 榜外',unplayed:'每日榜 · 未挑战'}
 const labels={upgrades:'设施升级',tasks:'每日任务',checkin:'七日签到',dailyBoard:'每日爆单榜'}
 const unit=t=>Math.min(1,Math.max(0,t)),ease=t=>1-Math.pow(1-unit(t),3)
 function init(D,id){
  const board=['unplayed','outside','dailyBoard','first'].indexOf(id)
  const page=board>=0?'dailyBoard':['tasks','claim','claimed'].includes(id)?'tasks':['checkin','seventh','cycle'].includes(id)?'checkin':'upgrades'
  const tasks=D.tasks.map((v,i)=>({progress:id==='tasks'?[3,11,1][i]:v.target,claimed:id==='claimed'||(id==='tasks'&&i===2)}))
  const levels=D.facilities.map((f,i)=>id==='full'?f.maxLevel:id==='upgrades'?[1,2,0,3,1,2][i]:0)
  return {id,page,levels,tasks,cash:id==='start'?D.total:id==='poor'?180:1800,praise:260,day:id==='seventh'?7:id==='cycle'?1:3,signed:id==='claimed',board,serial:0}
 }
 function apply(D,s,act){
  let delta=0,currency='cash',message=''
  if(act==='sign'&&!s.signed){
   const r=D.rewards[s.day-1]
   delta=r.amount;currency=r.currency;s.signed=true
  }else if(act==='checkin')s.page='checkin'
  else if(act==='back'||act==='challenge')message=act==='back'?'返回首页':'进入今日挑战'
  else if(act.startsWith('claim')){
   const i=+act.slice(5),t=s.tasks[i]
   if(!t||t.claimed||t.progress<D.tasks[i].target)return
   delta=D.tasks[i].rewardCash;t.claimed=true
  }else{
   const i=D.facilities.findIndex(f=>f.id===act)
   if(i<0)return
   const cost=D.facilities[i].levels[s.levels[i]].cost
   if(cost===null||cost>s.cash)return
   delta=-cost;s.levels[i]++
  }
  s[currency]+=delta;s.serial++
  return {act,delta,currency,message}
 }
 function draw(g,im,o,D,s,v={}){
  const {fx={},low=false,ms=1e5}=v,t=low?1:unit(ms/520)
  const burst=Math.sin(Math.PI*unit(t*1.8)),fade=low?1-unit(ms/140):1-ease((t-.45)/.55)
  const hide=im.hide||{}
  const targets=[],scale=o.s,top=o.gridY/scale,end=o.gridEnd/scale,total=end-top
  const flash=fx.delta&&fade>0,active=fx.act
  const amounts={cash:s.cash,praise:s.praise}
  if(flash)amounts[fx.currency]-=Math.round(fx.delta*(1-ease(t*1.65)))
  C.draw(g,im,{...o,...amounts,title:labels[s.page],currency:fx.currency,bump:flash?.055*burst:0})
  if(s.page==='dailyBoard'&&!im.paintRoom){
   const view=im['dailyWindow'+o.id]
   g.drawImage(view,0,0,o.W,view.height/2)
  }
  g.save();g.scale(scale,scale)
  const left=(str,x,y,n,w,c=ink)=>text(g,str,x,y,n,w,c,'left')
  const right=(str,x,y,n,w,c=ink)=>text(g,str,x,y,n,w,c,'right')
  function add(act,label,x,y,w,h,enabled=true){
   const ready=enabled&&!v.pending
   targets.push({act,label,enabled:ready,rect:[x,y,w,h].map(k=>k*scale)})
   return low||!ready?0:v.depth?.[act]||0
  }
  function key(act,label,x,y,w,h,style='mint',enabled=true,alert=false){
   const busy=v.pending===act,locked=!busy&&(v.pending||v.showLocks&&!enabled&&act.startsWith('claim'))
   const caption=busy?(act==='sign'?'签到中':'领取中'):label
   const push=add(act,caption,x,y,w,h,enabled)
   if(hide[act==='back'||act==='challenge'?'nav':'controls'])return
   const award=enabled&&act.startsWith('claim')
   button(g,im,x,y,w,h,cy=>{
    if(busy||locked){
     const cx=busy?(act==='sign'?-33:-25):act==='back'?-43:-28
     if(busy&&!low&&!hide.effects&&ms<320){
      const pulse=Math.sin(Math.PI*unit(ms/320))
      round(g,cx-14,cy-14,28,28,14,'rgba(255,247,201,'+(.18+.47*pulse)+')')
     }
     icon(g,busy?im.wait:im.lock,cx,cy,busy?(act==='sign'?24:21):19)
     text(g,caption,act==='sign'?15:12,cy,act==='sign'?19:16,w-38,ink)
    }else{
     if(award)icon(g,im.claim,-21,cy,25)
     text(g,label,award?12:0,cy,Math.min(19,h*.38),w-(award?41:10),ink)
     if(alert)icon(g,im.dot,w/2-9,cy-h/2+8,15)
    }
   },enabled&&!locked?style:'off',push)
  }
  function sheet(x,y,w,h,hi=false,r=13){
   if(hide.paper)return
   paper(g,im,x,y,w,h,r)
   if(hi){
    g.save();g.strokeStyle='#b44123';g.lineWidth=2.8;g.beginPath();g.roundRect(x+2,y+2,w-4,h-4,r-2);g.stroke();g.restore()
   }
  }
  function meter(x,y,portion){
   C.nine(g,im.progress_track,x,y-6,125,12,[24,19,24,23],12/45)
   if(portion<=0)return
   const fill=122*portion
   g.save();g.beginPath();g.rect(x+1.5,y-5,fill,9);g.clip()
   C.nine(g,im.progress_fill,x+1.5,y-5,Math.max(fill,10),9,[19,16,19,19],9/36)
   round(g,x+1.5,y-4.6,Math.max(fill,10),8.6,4.3,'#0c5746ed')
   g.restore()
  }
  function glint(x,y,r,h){
   if(hide.effects||low||t>=.72)return
   const p=Math.sin(Math.PI*t/.72)
   g.save();g.fillStyle='#bd5a17'
   for(const side of [-1,1])for(const dy of [-1,1]){
    const n=p*(side*dy<0?4.2:3)
    const a=x+side*(r+6*t),b=y+dy*(h+7*t)
    g.beginPath();g.moveTo(a,b-n*1.38);g.lineTo(a+n,b);g.lineTo(a,b+n*1.38);g.lineTo(a-n,b);g.fill()
   }
   g.restore()
  }
  function check(x,y,k,hot){
   const gain=hot?burst:0
   g.save();g.translate(x,y);g.rotate(-gain*.15)
   round(g,-k/2,-k/2,k,k,k*.5,'#c9edcf')
   icon(g,im.check,0,0,k*(.94+gain*.18-(hot?.6*(1-ease(t*7)):0)))
   g.restore()
   if(hot)glint(x,y,13,10)
  }
  if(s.page==='upgrades'){
   const gap=total<480?5:7,h=(total-5*gap)/6
   D.facilities.forEach((f,i)=>{
    const y=top+(h+gap)*i,mid=y+h/2,l=s.levels[i],a=f.levels[l],b=f.levels[l+1],max=!b,can=!max&&s.cash>=a.cost
    const hot=active===f.id&&flash
    sheet(14,y,332,h)
    if(!hide.objects)icon(g,im[f.id],45,mid,Math.min(49,h*.73)*(1+(hot?.083*burst:0)))
    const y1=y+h*.315,y2=y+h*.685
    if(!hide.copy){
     left(f.name,76,y1,17,90)
     right(l+'级',201,y1,14,28,green)
     for(let j=0;j<f.maxLevel;j++){
      const x=205+j*6
      round(g,x,y1-6,4.8,12,2,j<l?'#126551':'#ddc8ac')
      if(hot&&j===l-1)round(g,x-1.6*burst,y1-6-3*burst,4.8+3.2*burst,12+6*burst,2,'#ac471d')
     }
     const value=a.value+(b?' → '+b.value:'')
     const info=['每区 '+value+' · 最多6格','到达间隔 '+value,'自动显形 '+value,'每局缩格 '+value,'普通件 '+value+'/件','溢出上限 '+value][i]
     left(info,76,y2,14,160,muted)
    }
    const x=239,w=99,bh=52,py=mid-bh/2
    const caption=max?'已满级':can?'升级':'余额不足'
    const depth=add(f.id,f.name+'，'+caption+(max?'':'，'+a.cost+' 钞票'),x,py,w,bh,can)
    if(!hide.controls)button(g,im,x,py,w,bh,my=>{
     if(max&&!hot){
      icon(g,im.star,-27.5,my,22);left('已满级',-13.5,my,16,51)
     }else{
      text(g,hot?'升级成功':caption,0,my-9,can?16:14,82,hot||can?ink:red)
      icon(g,im.stCash,-21.5,my+9,19)
      text(g,hot?fx.delta:a.cost,9.5,my+9,16,46)
     }
    },can?'mint':'off',depth)
    if(hot)glint(45,mid,22,17)
   })
  }
  if(s.page==='tasks'){
   const gap=total<480?7:10,band=Math.min(94,total*.19),h=(total-band-3*gap)/3
   D.tasks.forEach((r,i)=>{
    const y=top+i*(gap+h),{progress,claimed}=s.tasks[i],done=progress===r.target
    const can=done&&!claimed,act='claim'+i,hot=active===act&&flash
    sheet(14,y,332,h)
    if(!hide.objects)icon(g,im[['task','flame','cup'][i]],47,y+h*.39,49)
    if(!hide.copy){
     left(r.title,78,y+h*.24,18,142)
     left(r.desc,78,y+h*.49,14,149,muted)
     meter(31,y+h*.76,progress/r.target)
     right(progress+' / '+r.target,217,y+h*.76,15,57)
     icon(g,im.stCash,259,y+h*.25,25)
     left('+'+r.rewardCash,276,y+h*.25,17,58)
    }
    const yb=y+h*.63-24
    if(claimed){
     add(act,'已领取',229,yb,107,48,false)
     if(!hide.controls){
      check(254,yb+24,31,hot)
      left('已领取',274,yb+24,16,54,green)
     }
    }else{
     key(act,can?'领取':'进行中',229,yb,107,48,'mint',can,can)
    }
   })
   const cy=end-band/2
   sheet(14,end-band,332,band)
   if(!hide.objects)icon(g,im.calendar,47,cy,47)
   if(!hide.copy){
    left('七日签到',78,cy-12,18,143)
    left(s.signed?'今日已签，明天再来':'第七天领 50 好评',78,cy+13,14,145,muted)
   }
   key('checkin','去签到',229,cy-24,107,48,'main',true,!s.signed)
  }
  if(s.page==='checkin'){
   const gap=9,big=Math.min(144,total*.27),h=(total-3*gap-big-53)/2,w=(332-2*gap)/3
   D.rewards.forEach((r,i)=>{
    const day=i+1,last=day===7,now=day===s.day,got=day<s.day||(now&&s.signed)
    const x=14+i%3*(w+gap),y=top+Math.floor(i/3)*(h+gap)
    const cx=x+w/2,cy=y+big/2
    sheet(x,y,last?332:w,last?big:h,now&&!got)
    if(last){
     if(!hide.objects)icon(g,im.stPraise,69,cy,Math.min(85,big*.78))
     if(!hide.copy){
      left('第七日大奖',119,cy-16,18,116)
      left('50 好评',119,cy+16,22,117,red)
      if(!got)text(g,now?'今日可领':'未到',288,cy,16,86,now?red:muted)
     }
    }else{
     if(!hide.copy)text(g,'第 '+day+' 天',cx,y+h*.176,15,86)
     const n=Math.min(47,h*.30),stacks=Math.floor(i/2)+1
     if(!hide.objects)for(let j=0;j<stacks;j++){
      const off=j-(stacks-1)/2
      icon(g,im.stCash,cx+off*n*.44,y+h*.417+(j%2)*n*.056,n)
     }
     if(!hide.copy){
      text(g,r.amount,cx,y+h*.666,17,80)
      if(!got)text(g,now?'今日可领':'未到',cx,y+h*.846,14,86,now?red:muted)
     }
    }
    if(got&&!hide.stamps){
     const hot=now&&active==='sign'&&flash
     g.save();g.translate(last?289:cx,last?cy:y+h*.85)
     const k=hot?1+.36*(1-ease(t*4))-.09*Math.sin(Math.PI*unit(t*3.4)):1
     g.rotate(last?-.10:-.055);g.scale(k,k)
     round(g,-31,-11,62,22,6,'#175946')
     text(g,'已签到',0,0,14,54,'#fffbe5')
     g.restore()
     if(hot)glint(last?289:cx,last?cy:y+h*.85,35,7)
    }
   })
   key('sign',s.signed?(s.day===7?'已签满，明日开启新一轮':'今日已签到，明天再来'):'签到领 '+D.rewards[s.day-1].label,49,end-53,262,53,'main',!s.signed)
  }
  if(s.page==='dailyBoard'){
   const b=D.boards[s.board],bh=Math.min(151,total*.283),base=top+bh+7,rh=(end-base-14)/11
   sheet(14,top,332,bh)
   if(!hide.objects)icon(g,im.badge,47,top+bh*.24,46)
   if(!hide.copy){
    left(D.theme,74,top+bh*.155,17,159)
    left(b.dateKey+'   种子 '+b.seedTag,74,top+bh*.356,13,228,muted)
   }
   if(b.score&&!hide.objects)icon(g,im[b.tier.id],306,top+bh*.254,Math.min(53,bh*.39))
   if(!hide.copy){
    round(g,24,top+bh*.5,312,bh*.427,10,'#f2dfba')
    left(b.score?'第 '+b.playerRank+' 名 · '+b.tier.name:'今日尚未挑战',34,top+bh*.62,15,180,green)
    right(b.score?b.score+' 分':'暂无记录',326,top+bh*.62,17,112)
    left(b.score?'坚持 '+b.duration+' 秒    最高 '+b.combo+' 连击':'同一天，所有店长面对相同节奏',34,top+bh*.8,14,288,muted)
   }
   sheet(14,base,332,end-base)
   if(!hide.rows){
    const cells=(n,name,score,combo,y,c)=>{
     text(g,n,43,y,14,36,c)
     left(name,74,y,14,113,c)
     right(combo,241,y,14,49,c)
     right(score,325,y,15,78,c)
    }
    cells('名次','店长','分数','连击',base+7+rh/2,muted)
    b.rows.forEach((row,i)=>{
     const y=base+7+rh*(1.5+i)
     if(row.isPlayer||i%2===0)round(g,22,y-rh/2,316,rh,7,row.isPlayer?'#abe5c6':'#f7e8ca')
     if(i<3){
      const r=Math.min(14,rh*.444),a=g.createLinearGradient(43,y-r,43,y+r)
      a.addColorStop(0,['#ffe69b','#e7f6f9','#ffdbb0'][i]);a.addColorStop(1,['#ffbb25','#b1c7d5','#e4a072'][i])
      round(g,43-r,y-r+1,2*r,2*r,r,['#a46218','#60788e','#a6552f'][i])
      round(g,44-r,y-r,2*r-2,2*r-2,r-1,a)
     }
     cells(row.rank,row.name,row.score,row.maxCombo,y,row.isPlayer?green:ink)
    })
   }
   key('challenge',b.score?'再战今日爆单':'立即冲榜',139,end+8,204,48,'main')
  }
  if(s.page==='dailyBoard')key('back','返回首页',17,end+8,112,48)
  else key('back','返回首页',79,end+8,202,48)
  if(flash&&!hide.effects){
   const cx=fx.currency==='cash'?198:299
   g.save();g.globalAlpha=fade
   const cy=top-14-(low?0:4*ease(t))
   round(g,cx-35,cy-10,70,20,10,fx.delta>0?green:red)
   text(g,(fx.delta>0?'+':'')+fx.delta,cx,cy,14,65,'#fffbea')
   g.restore()
  }
  g.restore()
  if(low&&!hide.effects){
   g.save()
   for(const {act,enabled,rect:[x,y,w,h]}of targets)if(enabled&&v.depth?.[act]>0){
    g.strokeStyle='#3f251e';g.lineWidth=2.5
    g.beginPath();g.roundRect(x+4,y+5,w-8,h-12,Math.min(18,h/3));g.stroke()
   }
   g.restore()
  }
  return targets
 }
 const api={files,init,apply,draw,scenes,labels}
 root.StationDesk=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)

