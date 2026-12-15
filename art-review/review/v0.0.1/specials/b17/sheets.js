'use strict'
;((U)=>{
 const {ink,green,muted,light,red,text,edge,round,cue,icon,add,drawKey,scaled,panel,veil}=U
 const {Q}=Routes17
 function levels(g,v){
  const {u,o,icons:im}=v,{s}=o
  const m=ChapterArt.model(o,Q.data.levels,u.levelProfile,u.chapter)
  v.base.render(g,{hide:{cards:true,status:!!v.hint}})
  if(v.hint)cue(g,v,o.status,v.hint,true)
  for(const b of m.targets.filter(t=>!t.act.startsWith('lv'))){
   add(v,b.act,b.rect,b.label,b.enabled,b.act==='prev'?'已经是第一章':'已经是最后一章')
   if(b.enabled&&v.depths.get(b.act))edge(g,...b.rect,13*s,green,2)
  }
  for(const item of m.cards){
   const {act,state,rect:r,wide,enabled}=item
   const [x,y,W,H]=r,w=W/s,h=H/s,d=v.low?0:v.depths.get(act)||0
   const current=state==='current',locked=!enabled
   const why=state==='chapter'?'还差 '+m.page.gap+' 星章':'请先通过第 '+(item.id-1)+' 关'
   add(v,act,r,'第 '+item.id+' 关 · '+(locked?why:'目标 '+item.targetScore),enabled,why)
   g.save();g.translate(x+W/2,y+H/2+1.7*s*d);g.scale(s*(1-d*.012),s*(1-d*.025));g.translate(-w/2,-h/2)
   v.ui20?.apply(g,v,'ticket',Math.floor((item.id-1)%10/2))
   const seam=wide?w-77:w-59,cx=(w+seam)*.5
   round(g,0,3,w,h-2,13,'#603e2e52')
   if(locked){
    round(g,0,2,w,h-2,12,'#74948e')
    round(g,0,0,w,h-4,12,'#dcebe6')
    round(g,seam,0,w-seam,h-4,10,'#c8ded9')
   }else{
    Clay.tile(g,v.parts,current?'oat':'cream',0,0,w,h)
    round(g,3,3,seam-4,h-10,10,current?'#ffedb8':'#fffae8')
   }
   if(current&&v.ui20)round(g,seam,2,w-seam-2,h-7,10,green)
   if(current||v.depths.get(act))edge(g,1,1,w-2,h-3,12,current&&!v.ui20?'#a6441b':green,2.4)
   const main=locked?'#2f4e51':ink,gray=locked?'#375658':muted
   const tag=ChapterArt.types[item.type]
   const [bg,fg]=locked?['#c2dad4',main]:({normal:['#f0dfbf',muted],rush:['#166653',light],boss:['#8b2535',light],tutorial:['#cae6fc','#254856']})[item.type]
   const y0=(h-4)*.30,y1=(h-4)*.59,y2=(h-4)*.805
   if(wide){
    icon(g,im.crown,37,h*.46,49)
    text(g,'99',96,h*.46,34,55,main,'center',.75)
    text(g,'终章 Boss',135,y0,18,111,main,'left',.25)
    text(g,item.duration+' 秒',135,y1,14,106,gray,'left')
    text(g,'目标 '+item.targetScore,135,y2,15,111,main,'left')
   }else{
    text(g,item.id,28,y0,Math.min(28,h*.36),42,main,'center',.75)
    round(g,51,y0-10,42,20,7,bg)
    text(g,tag,72,y0,13,39,fg)
    if(locked){
     text(g,'目标 '+item.targetScore,11,h*.57,14,86,gray,'left')
     text(g,item.duration+' 秒',11,h*.78,12,82,gray,'left')
    }else{
     text(g,'目标 '+item.targetScore,11,h*.56,14,86,main,'left')
     icon(g,im.clock,18,h*.775,14)
     text(g,item.duration+' 秒',30,h*.775,13,64,gray,'left')
    }
   }
   g.save();g.setLineDash([3,4]);g.strokeStyle=locked?'#819c94':'#be9568';g.lineWidth=1.3
   g.beginPath();g.moveTo(seam,7);g.lineTo(seam,h-9);g.stroke();g.restore()
   if(state==='passed')ChapterArt.grade(g,im,item.grade,item.stars,cx,h*.30,h*.732,Math.min(36,h*.45),wide?19:16)
   else if(current){
    icon(g,im.flag,cx,h*.292,Math.min(36,h*.46))
    text(g,'当前',cx,h*.74,14,51,v.ui20?light:'#842c18','center',.34)
   }else{
    icon(g,im.lock,cx,h*.32,Math.min(26,h*.37))
    text(g,state==='chapter'?'章未开':'先过'+(item.id-1)+'关',cx,h*.72,12,54,gray)
   }
   g.restore()
  }
 }
 function dialogs(g,v){
  const {o}=v
  if(v.resumed){
   v.base.render(g,{mode:'base'})
   const a=DialogFX.model(o,Q.data.dialogs,v.a.id,v.a.live)
   add(v,'pause',a.b.pause,'暂停')
   return
  }
  const m=v.ui20?v.ui20.dialog(g,v):v.base.render(g,{hide:{controls:true}}).info
  for(const t of m.targets){
   const style=!t.enabled?'off':t.style==='main'?'coral':t.style==='mint'?'mint':t.act==='giveup'?'quiet':'cream'
   const title=t.act==='giveup'?'放弃复活，进入结算':t.label
   drawKey(g,v,t.act,t.rect,title,style,t.style==='main'?20:17,t.enabled,t.label)
  }
  if(v.pending||v.message){
   v.targets=[];veil(g,v)
   cue(g,v,[o.W*.12,o.H*.46,o.W*.76,54*o.s],v.pending?'正在等待模拟视频结果…':v.message)
   if(v.message)drawKey(g,v,'close',[o.W*.25,o.H*.46+70*o.s,o.W*.50,50*o.s],'知道了','cream')
  }
 }
 function receipt(g,v){
  const {o,data:d,icons:im,u}=v,{s}=o
  const l=ResultSheet.layout(o,d),claim=u.claims[d.id],r=ResultRewards.summary(d,claim)
  const a=d.s,relax=d.mode==='relax',daily=d.mode==='daily'
  v.base.render(g,{hide:{stats:true,reward:true,controls:true}})
  const top=l.gridY+5,h=l.rewardY-top-6,mid=top+h*.50
  const row=(x,label,value)=>{
   text(g,label,x,mid+h*.025,14,95,muted)
   text(g,value,x,mid+h*.178,19,96,ink,'center',.4)
  }
  g.save();g.scale(s,s)
  const head=relax?'本次整理':daily?'本次得分':'本局得分'
  const high=d.newBest?'个人新高':d.newToday?'今日新高':''
  if(v.ui20)v.ui20.score(g,v,top,h,head,high,relax?a.placed+' 件':a.score)
  else{
  text(g,head,42,top+h*.2,16,80,muted,'left')
  if(high){
   round(g,42,top+h*.2+14,69,20,9,green)
   text(g,high,76,top+h*.2+24,13,66,light)
  }
  text(g,relax?a.placed+' 件':a.score,317,top+h*.22,Math.min(43,h*.226),192,relax?green:'#872f16','right',1)
  }
  round(g,38,mid-h*.064,284,h*.334,11,'#fae9c8')
  if(daily){row(85,'今日最佳',d.today);row(180,'历史最佳',d.best);row(275,'存活时间',a.duration+' 秒')}
  else{row(85,'打包',a.packs+' 次');row(180,'最高连包',a.maxChain+' 次');row(275,'最高连击',a.maxCombo+' 次')}
  for(const x of [132,228])round(g,x,mid+h*.006,1.4,h*.20,1,'#dcbd8e')
  const y=l.rewardY,H=l.rewardH
  round(g,28,y,304,H,12,relax||v.ui20&&claim==='claimed'?'#d9eeda':'#ffe7b0')
  if(relax){
   icon(g,im.star,62,y+H/2,37)
   text(g,'累计打包 '+d.totalPacks+' 次',95,y+H*.34,17,220,green,'left')
   text(g,'共整理 '+d.sessions+' 轮',95,y+H*.70,14,221,muted,'left')
  }else{
   const detailed=d.names.length>0
   const y1=y+H*(detailed?.22:.32),y2=y+H*(detailed?.526:.69)
   icon(g,im.cash,49,y1,24)
   text(g,'+'+r.amount,66,y1,18,69,ink,'left',.35)
   text(g,'共 '+r.total,209,y1,13,74,muted,'right')
   if(d.first)icon(g,im.heart,49,y2,19)
   text(g,d.first?'章节首通好评 +'+d.first:claim==='claimed'?'双倍钞票已到账':d.offer?'可再领 '+d.cash+' 钞票':'本局钞票已到账',d.first?64:39,y2,14,154,d.first?red:green,'left')
   if(detailed)text(g,'新图鉴  '+d.names.join('、')+'   好评 +'+d.praise,39,y+H*.823,13,281,muted,'left')
  }
  g.restore()
  const r0=scaled(s,98,top+h-45,164,44)
  drawKey(g,v,'stats',r0,'查看明细','mint',16)
  if(d.offer)drawKey(g,v,'double',scaled(s,...l.offer),claim==='claimed'?'双倍到账':v.pending?'等待中':'模拟翻倍',claim==='claimed'||v.pending?'off':'oat',15,r.available&&!v.pending,'本次已领取')
  for(const [i,t]of l.acts.entries())drawKey(g,v,t.act,scaled(s,...t.rect),t.caption,i?'mint':'coral',i?17:20)
  if(v.pending)v.targets=[]
  if(v.expanded){
   v.targets=[];veil(g,v)
   const rows=ResultSheet.rows(d),height=Math.min((o.H-o.inset-o.bottom-53)/s,154+rows.length*39)
   const t=(o.H-o.bottom+o.inset+43-height*s)/(2*s),rh=(height-146)/rows.length
   g.save();g.scale(s,s);panel(g,v,[14,t,332,height])
   text(g,'分拣明细',180,t+34,22,242,ink,'center',.6)
   for(const [i,[k,n,record]]of rows.entries()){
    const cy=t+61+rh*(i+.5)
    if(i%2===0)round(g,29,cy-rh*.48,302,rh*.96,7,i?'#f4e7cb':'#ffe1a4')
    text(g,k,37,cy,14,i===9?75:134,muted,'left')
    if(record)text(g,record,194,cy,12,58,green)
    text(g,n,323,cy,15,i===9?202:record?99:148,ink,'right',i===0?.34:0)
   }
   g.restore()
   drawKey(g,v,'closeStats',scaled(s,79,t+height-72,202,49),'收起明细','mint')
  }
 }
 Object.assign(U,{levels,dialogs,results:receipt})
})(UI17)
