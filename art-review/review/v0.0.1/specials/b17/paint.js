'use strict'
;((U)=>{
 const {text,ink,green,light,red,muted,round,edge,scaled,drawKey,panel,veil,cue,add,icon}=U
 const {min,max,ceil}=Math
 function old(g,v){
  if(v.kind==='home')return v.ref.draw(g,v.time,v.low,v.depths)
  if(v.kind==='catalog'||v.kind==='station')return v.ref(g)
  if(v.kind==='game'){
   if(v.game.scene)return B16.draw(g,v.game,v.time,v.low,true,v.trial?{a:v.trial}:null)
   return Opening.render(g,v.game.old,v.time,{low:v.low})
  }
  ;(v.previous||v.base).render(g)
 }
 function pause(g,v){
  const {o,art:{r},trial:a}=v,{W,H,s}=o
  v.targets=[];veil(g,v)
  const height=v.practice?394:334
  const y=(H+o.inset+43-o.bottom-height*s)/2
  panel(g,v,[W/2-156*s,y,312*s,height*s])
  if(v.ui20)round(g,W/2-137*s,y+62*s,274*s,60*s,13*s,'#daecda')
  text(g,'分拣暂停',W/2,y+43*s,24*s,235*s,ink,'center',.62)
  const name=r.mode==='challenge'?'第 '+r.level+' 关 · '+r.title:r.name
  text(g,name,W/2,y+79*s,17*s,270*s,green)
  const easy=r.mode==='relax',daily=r.mode==='daily'
  const next=({easy:'舒缓',mild:'轻快',brisk:'悠闲'})[v.u.tier]
  const state=v.practice?.frame??(v.scene.motion?SortMotion.frame(v.art,v.time,v.low):null)
  const sec=state?.seconds??r.seconds-((v.scene.trial?0:min(v.time,r.lesson?.ms??v.time))+(a?.elapsed||0))/1000
  const note=easy?'换档后会重新开始整理':daily?'重开沿用今天的题目':'当前 '+(state?.score??a?.score??0)+' 分    ·    剩余 '+ceil(sec)+' 秒'
  text(g,note,W/2,y+107*s,14*s,274*s,muted)
  const restart=easy?'切换到'+next:daily?'重开今日':v.scene.trial?'复位样本':'重开本关'
  const options=[['resume','继续分拣','coral'],[easy?'switch':'retry',restart,'mint'],['back',easy?'结束整理':daily?'返回今日榜':'返回选关','cream']]
  if(v.practice)options.splice(2,0,['tryProps','道具试按 · 独立样本','cream'])
  options.forEach(([id,label,style],i)=>drawKey(g,v,id,[W/2-122*s,y+(134+i*60)*s,244*s,50*s],label,style,i?17:20))
 }
 function claim(g,v){
  const a=v.trial,{s,W,H}=v.o,k=a.modal
  const name={breath:'喘息',clear:'清仓',helper:'帮手'}[k]
  const more=k==='breath',h=more?362:304,y=(H+v.o.inset+43-v.o.bottom-h*s)*.5
  v.targets=[];veil(g,v)
  panel(g,v,[W/2-156*s,y,312*s,h*s])
  if(v.ui20)round(g,W/2-137*s,y+76*s,274*s,57*s,13*s,'#daecda')
  Clay.tile(g,v.parts,'oat',W/2-33*s,y-34*s,66*s,66*s)
  icon(g,v.game.materials[k],W/2,y-3*s,48*s)
  text(g,name+' · 获取方式',W/2,y+57*s,22*s,262*s,ink,'center',.52)
  const info=more?'停带 10 秒，前 6 秒得分翻倍':k==='clear'?'选中有货列后才扣额度':'接下来 5 件包裹自动上架'
  text(g,info,W/2,y+91*s,16*s,276*s,green)
  text(g,'本局剩 '+a.left[k]+' 次'+(more?'    ·    现有 '+a.coins+' 好评':''),W/2,y+118*s,14*s,260*s,muted)
  const b=(id,top,label,tone,en=true,why='')=>drawKey(g,v,id,[W/2-127*s,y+top*s,254*s,50*s],label,en?tone:'off',16,en,why)
  b('ad',144,a.ads?(k==='clear'?'模拟广告后选列':'模拟广告领取')+' · 剩 '+a.ads+' 次':'模拟广告次数已用完','teal',a.ads>0,'模拟广告次数已用完')
  if(more)b('praise',202,a.coins>=50?'兑换 · 消耗 50 好评':'好评不足 · 需 50','mint',a.coins>=50,'好评不足')
  b('cancel',more?260:202,'取消','cream')
  text(g,'仅作演示，不会播放真实广告',W/2,y+(h-31)*s,12*s,275*s,muted)
 }
 function guide(g,v,result){
  const {art,o}=v,{W,s,layout:L}=o
  const rect=v.drag?v.pickBox:result.boxes.find(b=>b.id===art.r.lesson.id)?.rect
  const dest=L.cells[1][0]
  v.goal=L.targets[1]
  const [x,y,w,h]=dest,cx=x+w/2,cy=y+h/2
  const top=L.cells[1].at(-1)[1]
  if(!v.landed&&rect){
   const [l,t,a,b]=rect
   v.pickBox=rect
   const size=max(44,a+6)
   add(v,'parcel',[l+(a-size)/2,t+(b-size)/2,size,size],'拿起西区纸箱')
   if(!v.drag)edge(g,l-3,t-3,a+6,b+6,9,'#fff4b0',2.6)
  }
  if(v.landed||v.drag){
   const size=L.boxW,point=v.landed?[cx,y+h-1-size*.4455]:v.drag
   if(v.landed)g.drawImage(art.im.contact,cx-size*.55,y+h-size*.07,size*1.1,size*.14)
   g.drawImage(art.im.region1,point[0]-size/2,point[1]-size*.4455,size,size*.891)
  }
  if(!v.landed){
   edge(g,x+3,y+2,w-6,h-5,8,'#fff2a0',3)
   edge(g,x+5,y+4,w-10,h-9,7,green,2)
   if(!v.drag)cue(g,v,[cx-48*s,cy-15*s,96*s,30*s],'放在这里')
  }
  const msg=v.landed?'放对了 · 西区':v.miss?'再试试 · 看面单':'拖到西区'
  const ph=min(44*s,L.cells[1].at(-1)[3]-4)
  cue(g,v,[x+4,top+5,w-8,ph],msg,v.miss)
  if(v.landed)drawKey(g,v,'againLesson',[x+7,top+L.cells[1].at(-1)[3]+3,w-14,max(44,44*s)],'再试一次','cream',15)
 }
 function game(g,v){
  const {o,art,scene,game:b,time:t,trial:a,low}=v,{W,hud,s}=o
  const lesson=art.r.level===1&&t>=art.r.lesson.ms
  let state,frame
  if(a)a.depths=v.depths
  if(scene.motion){
   frame=SortMotion.frame(art,t,low)
   SortPaint.draw(g,art,frame,false)
   const y=o.lanes[0].cy-22*s
   add(v,'replay',[8*s,y,W-16*s,o.lanes.at(-1).foot+13*s-y],'回放三连包')
  }else{
   const view=lesson&&(v.drag||v.landed)?{...art,r:{...art.r,belt:art.r.belt.filter(p=>p.id!==art.r.lesson.id)}}:art
   const props=a?.modal?{...a,modal:null}:a
   const depth=!props&&v.depths.size?new Map(art.e.dock.map(d=>[d.id,v.depths.get('demo-'+d.id)||0])):null
   state=Opening.render(g,view,scene.trial?0:t,{low,preserveBelt:!scene.trial,dockDepths:depth,trial:props,hideTip:lesson||!!art.r.intro||!!a})
   const p=StageArt.banner(art,t,{low,trial:a})
   if(p)Clay.banner(g,b.materials,art,p)
  }
  // Keep the meter's four stable slots and the safety warning. Show score progress
  // below the readout only. B grade is indicated by a tick, not another counter.
  const h=max(48,Math.round(hud.h*.61)),r=art.r
  if(r.mode==='challenge'&&r.goal){
   const progress=min(1,(frame?.score??a?.score??0)/r.goal)
   const x=W*.049,y=hud.y+h-4.6,w=W*.157
   round(g,x,y,w,3.4,2,'#a36e4b')
   if(progress>0)round(g,x,y,w*progress,3.4,2,green)
   round(g,x+w*.6-1,y-1,2,5,1,'#54341d')
  }
  if(lesson)guide(g,v,state)
  if(lesson&&v.compact&&!v.landed){
   add(v,'overview',[8,o.inset,64,44],'缩览')
   cue(g,v,[9,o.inset+4,62,33],'缩览')
  }
  const pauseRect=[W-53,hud.y+Math.round(h/2)-24,48,48]
  if(!a?.pick)add(v,'pause',pauseRect,'暂停')
  if(v.depths.get('pause'))edge(g,...pauseRect,16,green,2)
  if(a?.pick){
   for(const [k,rect]of PropArt.controls(art,a))add(v,k,rect,'选择第 '+(+k.slice(4)+1)+' 列')
  }else if(a){
   for(const d of v.art.e.dock)add(v,d.id,d.rect,d.name)
  }else if(!scene.motion&&r.level!==1&&r.mode!=='relax'){
   for(const d of art.e.dock)add(v,'demo-'+d.id,d.rect,d.name+' · 试按校样')
  }
  if(a?.modal)claim(g,v)
  if(v.paused)pause(g,v)
  return state||frame
 }
 function paint(ctx,v,reference=false){
  ctx.save()
  try{
   if(reference)return old(ctx,v)
   v.targets=[]
   const g=U.unified(ctx,v)
   const state=U[v.kind](g,v)
   if(v.pending)for(const a of v.targets)a.enabled=false
   if(v.showHot){
    for(const t of v.targets)edge(g,...t.rect,6,t.enabled?'#f23c13':'#606188',1.6)
    for(const b of [v.o.wx,v.o.dy])if(b)edge(g,...b,13,'#f32961')
   }
   return state
  }finally{ctx.restore()}
 }
 Object.assign(U,{game,paint,pause})
})(UI17)
