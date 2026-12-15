'use strict'
;((U)=>{
 const {ink,muted,red,green,light,add,round,edge,text,icon,drawKey,cue,scaled}=U
 const {M,Q}=Routes17,D=M.D,{min}=Math
 function tick(g,x,y,r,on=true){
  round(g,x-r,y-r+1,r*2,r*2,r,on?'#114d3e':'#96693a')
  round(g,x-r,y-r,r*2,r*2-1,r,on?'#19745a':'#ffd987')
  g.beginPath();g.moveTo(x-r*.49,y-r*.04);g.lineTo(x-r*.13,y+r*.32);g.lineTo(x+r*.5,y-r*.4)
  g.strokeStyle=on?light:ink;g.lineCap=g.lineJoin='round';g.lineWidth=r*.23;g.stroke()
 }
 function home(g,v){
  const {u,layout,icons:im,o:{s,W},depths}=v
  v.home.draw(g,v.time,v.low,new Map())
  const {targets,parts}=layout
  const stars=Q.data.levels.profiles[u.levelProfile].total
  const [,ty,,th]=parts.front[0].dest,cy=(ty+th/2)/2
  for(const [i,[key,cx,w,value]] of [['cash',71,112,u.cash],['heart',187,100,u.praise],['star',294,94,stars]].entries()){
   const x=(cx-w/2)*s,h=th*.49
   Clay.tile(g,v.parts,'biscuit',x,cy-h/2,w*s,h)
   round(g,x+2,cy-h/2+1,w*s-4,h-5,h/2,'#fffae8e8')
   icon(g,im[key],x+17*s,cy-2,min(29*s,h-2))
   text(g,value,(cx+13)*s,cy-1,18*s,(w-37)*s,ink,'center',.28)
  }
  const unlocked=M.catalog.profiles[u.profile].ids.length
  if(v.ui20)return v.ui20.modes(g,v,unlocked)
  for(const [i,t] of targets.entries()){
   const {id,name,rect:r}=t,[x,y,w,h]=r,c=x+w*.5,mid=y+h*.5
   const d=depths.get(id)||0,press=v.low?0:d
   if(i===3){
    const title={challenge:'开始分拣',daily:'查看今日榜',relax:'开始解压'}[u.mode]
    drawKey(g,v,id,r,title,'coral',23,true,'',()=>{
     text(g,title,-10*s,-2*s,23*s,w-69*s,ink,'center',.85)
     const px=(title.length*11.5+9)*s
     g.beginPath();g.moveTo(px,-10*s);g.lineTo(px+11*s,-2*s);g.lineTo(px,6*s);g.closePath()
     g.fillStyle=g.strokeStyle=ink;g.lineJoin='round';g.lineWidth=2.4*s;g.fill();g.stroke()
    })
    continue
   }
   add(v,id,r,name)
   g.save();g.translate(c,mid+1.7*press);g.scale(1-.018*press,1-.025*press)
   if(i<3){
    const active=u.mode===id
    round(g,-w/2,-h/2+3,w,h-1,16*s,'#99532356')
    Clay.tile(g,v.parts,['oat','sky','mint'][i],-w/2,-h/2,w,h)
    if(!active)round(g,-w/2+2,-h/2+2,w-4,h-7,15*s,'#fff8e952')
    if(active||d)edge(g,-w/2+1,-h/2+1,w-2,h-4,15*s,active?'#14654c':muted,active?2.6:1.8)
    icon(g,im[['clock','flame','cup'][i]],0,-h*.186,h*.53)
    text(g,name,0,h*.235,17*s,w-6,active?'#164b3e':ink,'center',.36)
    if(active)tick(g,w/2-13*s,-h/2+14*s,10.5*s)
   }else{
    const k=['upgrade','book','task','calendar'][i-4]
    const size=min(h*.67,w*.68)
    round(g,-size*.39,h*.19,size*.78,h*.084,5,'#71371925')
    icon(g,im[k],0,-h*.117,size)
    text(g,name,0,h*.35,15*s,w-3,ink,'center',.28)
    const dot=[D.facilities.some((f,j)=>{const a=f.levels[u.levels[j]].cost;return a!=null&&a<=u.cash}),false,u.tasks.some((a,j)=>!a.claimed&&a.progress>=D.tasks[j].target),!u.signed][i-4]
    if(dot||d){
     const x=w*.246,y=-h*.365
     if(d)edge(g,-w/2,-h/2,w,h,14,green,2)
     if(dot){round(g,x-7*s,y-7*s,14*s,14*s,7*s,'#ad2920');text(g,'!',x,y,12*s,11*s,light)}
    }
   }
   g.restore()
  }
  const b=D.boards[u.board]
  const desc={challenge:'10 章 99 关    ·    选关分拣，收集星章',daily:D.theme+'    ·    '+(b.score?'今日第 '+b.playerRank+' 名':'今日还没挑战'),relax:'不限时   ·   不会失败   ·   三档节奏随心换'}[u.mode]
  text(g,desc,W/2,(targets[0].rect[1]+targets[0].rect[3]+targets[3].rect[1])/2,14*s,W-22,muted)
  const [,fy,,fh]=parts.normal[1].dest
  text(g,'累计星章 '+stars+' / 297     ·     图鉴 '+unlocked+' / 30',W/2,(fy+fh/2)/2,12.4*s,W-20,ink)
 }
 function station(g,v){
  const {im,o,u,a}=v,{s,gridY,gridEnd}=o,group=a.group
  const top=gridY/s,end=gridEnd/s,total=end-top
  const pending=!!v.pending
  const title=group==='upgrades'?'驿站升级':StationDesk.labels[group]
  StationChrome.draw(g,im,{...o,cash:u.cash,praise:u.praise,title})
  v.ui20?.apply(g,v,'station')
  const key=(id,r,name,style,px,en=true,why='',paint)=>drawKey(g,v,id,scaled(s,...r),name,style,px,en&&!pending,why,paint)
  const board=group==='dailyBoard'
  const label=(str,x,y,size,w,col=ink,align='left',b=0)=>text(g,str,x,y,size,w,col,align,b)
  const paper=(x,y,w,h)=>StationChrome.paper(g,im,x,y,w,h)
  g.save();g.scale(s,s)
  if(group==='upgrades'){
   const gap=total<480?5:8,h=(total-5*gap)/6
   D.facilities.forEach((f,i)=>{
    const y=top+i*(gap+h),l=u.levels[i],a=f.levels[l],b=f.levels[l+1]
    paper(14,y,332,h)
    icon(g,im[f.id],44,y+h*.48,min(h*.72,50))
    label(f.name,73,y+h*.304,17,93,ink,'left',.28)
    round(g,170,y+h*.30-10,53,20,9,b?'#e1eed6':'#ffe1a0')
    label(l+' / '+f.maxLevel+' 级',196.5,y+h*.30,12,50,b?green:muted,'center')
    const name=['每区','来件间隔','自动显形','每局缩格','普通件','溢出上限'][i]
    let value=a.value+(b?' → '+b.value:'')
    if(i===4)value=value.replaceAll('秒','秒/件')
    label(name+' '+value+(i===0?' · 最多6格':''),73,y+h*.666,14,154,muted)
   })
  }else if(group==='tasks'){
   const gap=8,band=min(94,total*.19),h=(total-band-3*gap)/3
   D.tasks.forEach((r,i)=>{
    const y=top+i*(gap+h),t=u.tasks[i],done=t.progress>=r.target
    paper(14,y,332,h)
    if(v.ui20&&done&&!t.claimed)round(g,21,y+14,4,h-31,2,green)
    icon(g,im[['task','flame','cup'][i]],46,y+h*.385,46)
    label(r.title,75,y+h*.234,18,146,ink,'left',.35)
    label(r.desc,75,y+h*.493,14,151,muted)
    round(g,31,y+h*.755-5,121,10,5,'#d5b98a')
    if(t.progress)round(g,31,y+h*.755-5,121*min(1,t.progress/r.target),10,5,done?'#24755c':'#99572f')
    label(t.progress+' / '+r.target,213,y+h*.755,15,57,green,'right')
    icon(g,im.stCash,254,y+h*.214,24)
    label('+'+r.rewardCash,272,y+h*.215,17,60)
   })
   const cy=end-band/2
   paper(14,end-band,332,band)
   icon(g,im.calendar,46,cy,44)
   label('七日签到',75,cy-12,18,135)
   label(u.signed?'今日已签到':'第七天领 50 好评',75,cy+12,14,147,muted)
  }else if(group==='checkin'){
   // Preserve the original day order, stamp placement and independent reward amounts.
   g.restore()
   StationDesk.draw(g,{...im,paintRoom:()=>{},hide:{title:true,wallet:true,nav:true,controls:true}},o,D,{...u,page:group},{low:v.low})
   g.save();g.scale(s,s)
  }else if(board){
   const b=D.boards[u.board],bh=min(159,total*.313),base=top+bh+8,rh=(end-base-12)/11
   paper(14,top,332,bh)
   icon(g,im.badge,46,top+bh*.205,43)
   label(D.theme,73,top+bh*.156,17,201,ink,'left',.32)
   const sample=OpeningData.cases[u.daily].name!==D.theme
   label((sample?'榜单样本 · ':'')+b.dateKey+'    种子 '+b.seedTag,73,top+bh*.326,13,204,muted)
   if(b.score)icon(g,im[b.tier.id],311,top+bh*.229,46)
   round(g,23,top+bh*.47,314,bh*.455,11,'#d6eddc')
   label(b.score?'第 '+b.playerRank+' 名 · '+b.tier.name:'今日尚未挑战',33,top+bh*.598,16,172,green)
   label(b.score?b.score+' 分':'暂无记录',327,top+bh*.598,19,116,ink,'right',.46)
   const next=b.gapToNext?'距前一名 '+b.gapToNext+' 分':'今日榜首'
   label(b.score?'坚持 '+b.duration+' 秒  ·  '+b.combo+' 连击  ·  '+next:'同日同题，挑战你的最好成绩',33,top+bh*.805,13,297,muted)
   paper(14,base,332,end-base)
   for(const [i,row]of [null,...b.rows].entries()){
    const y=base+6+rh*(i+.5),active=row?.isPlayer
    if(active||i%2===1)round(g,21,y-rh/2,318,rh,7,active?green:'#f7e8cf')
    const col=active?light:!i?muted:ink
    if(i&&i<4)round(g,43-rh*.39,y-rh*.39,rh*.78,rh*.78,rh*.39,['','#ffd677','#d3dfe0','#ffbc8a'][i])
    label(row?.rank??'名次',43,y,14,36,col,'center')
    label(row?.name??'店长',74,y,14,113,col)
    label(row?.maxCombo??'连击',237,y,14,45,col,'right')
    label(row?.score??'分数',324,y,15,80,col,'right',active?.3:0)
   }
  }
  g.restore()
  if(group==='upgrades'){
   const gap=total<480?5:8,h=(total-5*gap)/6
   D.facilities.forEach((f,i)=>{
    const a=f.levels[u.levels[i]],max=a.cost===null,can=!max&&u.cash>=a.cost
    const caption=max?'已满级':can?'升级':'还差 '+(a.cost-u.cash)
    key(f.id,[232,top+i*(gap+h)+(h-52)/2,105,52],caption+(max?'':' · '+a.cost+' 钞票'),can?'mint':'off',16,can,max?'设施已满级':'还差 '+(a.cost-u.cash)+' 钞票',()=>{
     if(max){icon(g,im.star,-30*s,-2*s,22*s);text(g,caption,9*s,-2*s,16*s,62*s,muted);return}
     text(g,caption,0,-12*s,(can?16:14)*s,91*s,can?green:red)
     icon(g,im.stCash,-22*s,8*s,19*s)
     text(g,a.cost,10*s,8*s,16*s,48*s)
    })
   })
  }else if(group==='tasks'){
   const gap=8,band=min(94,total*.19),h=(total-band-3*gap)/3
   D.tasks.forEach((r,i)=>{
    const t=u.tasks[i],ready=t.progress>=r.target&&!t.claimed,id='claim'+i
    const label=t.claimed?'已领取':v.pending===id?'领取中':ready?'领取':'进行中'
    const rect=[229,top+i*(h+gap)+h*.644-24,107,48]
    if(ready)key(id,rect,label,pending?'off':'coral',17)
    else{
     const cy=(rect[1]+24)*s
     if(t.claimed)tick(g,252*s,cy,11*s)
     text(g,label,(t.claimed?294:282)*s,cy,16*s,76*s,t.claimed?green:muted)
    }
   })
   key('checkin',[229,end-band/2-24,107,48],u.signed?'查看签到':'去签到','mint',16)
  }else if(group==='checkin'){
   const word=u.signed?u.day===7?'已签满，明日开启新一轮':'今日已签到，明天再来':pending?'签到中':'签到领 '+D.rewards[u.day-1].label
   key('sign',[49,end-53,262,53],word,u.signed||pending?'off':'coral',18,!u.signed,'今天已签到')
  }else if(board)key('challenge',[139,end+8,204,48],D.boards[u.board].score?'再战今日爆单':'立即冲榜','coral',17)
  key('back',board?[17,end+8,112,48]:[79,end+8,202,48],'返回首页','mint',16)
  if(v.hint)cue(g,v,[12*s,o.inset+3,Math.min(o.wx[0],o.dy[0])-20*s,36],v.hint,v.warn)
 }
 function catalog(g,v){
  const {o,u,im}=v,{s}=o,press=Array.from(v.depths.keys()).at(-1)
  const view={...v.view,low:v.low,press,push:v.depths.get(press)||0}
  if(v.ui20?.active&&v.ui20.name==='catalog')Object.assign(view,{ms:v.ui20.age,turn:u.detail?0:u.page?-1:1})
  // Keep the room, 30 illustrations, silhouettes and reveal masks from B08.
  const skin={...im,hide:{wallet:true,title:true,counts:true},paintRoom:ctx=>{
   StationChrome.draw(ctx,im,{...o,title:'包裹图鉴',cash:u.cash,praise:u.praise})
   const n=M.catalog.profiles[u.profile].ids.length,all=M.catalog.entries.length
   const y=o.gridY+16*s
   round(ctx,14*s,y-11*s,332*s,22*s,11*s,'#175443')
   text(ctx,'收集 '+n+' / '+all,24*s,y,14*s,104*s,light,'left')
   round(ctx,122*s,y-3*s,74*s,6*s,3*s,'#9ec7b0')
   if(n)round(ctx,122*s,y-3*s,74*s*n/all,6*s,3*s,'#ffe19b')
   text(ctx,'已领 '+n*M.catalog.reward+' / '+all*M.catalog.reward+' 好评',336*s,y,13*s,138*s,light,'right')
  }}
  const m=CatalogFX.render(g,skin,o,M.catalog,view)
  for(const t of m.targets)add(v,t.act,t.rect,t.label,t.enabled,t.act==='prev'?'已经是第一页':'已经是最后一页')
  if(!m.detail){
   const a=m.tabs.find(t=>t.selected)
   edge(g,a.rect[0]+1,a.rect[1]+1,a.rect[2]-2,a.rect[3]-3,16*s,green,2.3)
   if(v.hint)cue(g,v,[17*s,o.gridY,326*s,32*s],v.hint)
  }
 }
 Object.assign(U,{home,station,catalog,tick})
})(UI17)
