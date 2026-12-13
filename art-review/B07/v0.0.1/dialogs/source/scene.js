'use strict'
// FLOW-04–07. Display fixtures only. No runtime adapter, saved progress or real video.
;(function(root){
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3
 const names={breath:'喘息救场',clear:'清仓打包',helper:'帮手无人机'}
 const waitMs=1200
 function quota(r,p){
  const used=(p.propUsed||0)+(p.reviveUsed||0)+(p.doubleUsed||0)
  return Math.max(0,Math.min(r.total-used,r[p.kind]-(p[p.kind+'Used']||0)))
 }
 function eligible(b,left){
  return left>0&&!b.revived&&b.overflow>=b.limit&&(b.mode==='daily'||(b.mode==='challenge'&&b.seconds>0))
 }
 function model(o,data,id,l={}){
  const p=data.cases[id],r=data.rules,kind=p.kind,stage=l.stage||'open',method=l.method||''
  const done=stage==='done',rev=kind==='revive',s=o.s,W=o.W
  const base=p.board||(kind==='pause'?id:'challenge')
  const before=data.boards[base].find(v=>v.id===o.id)
  const board=done&&rev?(id==='dailyRevive'?'dailySaved':'saved'):
   done&&kind==='prop'?p.prop+'Used'+(p.prop==='clear'?l.selected:''):base
  const b=data.boards[board].find(v=>v.id===o.id),daily=b.mode==='daily',relax=b.mode==='relax'
  const left=quota(r,p),item=p.prop,prop=names[item],remain=before.dock.find(x=>x.id===item)?.amount
  const open=stage==='open',pick=stage==='pick',video=kind==='double'?'双倍钞票':rev?'复活':prop
  const delay=open&&rev?180:0
  const m={p,b,board,stage,method,kind,targets:[],delay,left,remain,granted:done,base:140}
  const btn=(act,label,icon,style='quiet',enabled=true)=>m.targets.push({act,label,icon,style:enabled?style:'off',enabled})
  const announce=(label,flag='normal')=>{m.notice=label;m.flag=flag;return m}
  if(stage==='closed'){
   if(kind==='pause')m.targets.push({act:'pause',label:'重新查看暂停面板',rect:b.pause,enabled:true})
   return announce(method==='resume'?'继续分拣':method==='retry'?(daily?'原题重新开始':'重开第 '+b.level+' 关'):
    method==='back'?(relax?'结束整理':daily?'返回每日爆单榜':'返回关卡列表'):kind==='double'?'保留原有 '+p.cash+' 钞票':'已取消，未用道具')
  }
  if(stage==='settled')return announce('未复活，进入结算')
  if(pick){
   m.targets=b.targets.map(([x,y,w,h],i)=>({act:'rack'+i,rect:[x+3*s,y,w-6*s,h],
    label:b.labels[i]+'架，'+(b.counts[i]?b.counts[i]+' 件，选择并观看模拟视频':'空架，请另选'),enabled:true}))
   m.targets.push({act:'cancel',label:'取消清仓',style:'quiet',enabled:true,icon:'close',
    rect:[W/2-94*s,b.tray+(b.trayH-52*s)/2,188*s,52*s]})
   return m
  }
  if(done&&rev)return m
  if(open&&kind==='prop'&&!remain)return announce('本局'+prop.slice(0,2)+'已用完','off')
  if(open&&item==='clear'&&!b.counts.some(Boolean))return announce('货架全空，无需清仓','off')
  if(open&&rev&&!eligible(b,left))return announce('复活用尽，进入结算','off')
  if(!open){
   const tv=method==='video',column=item==='clear'?b.labels[l.selected]+'架':''
   const where=column?column+' · '+prop:video
   if(stage==='waiting'){
    m.hero='wait';m.title='视频处理中';m.line=where+' · 模拟';m.note='等待播放结果，尚未生效';m.progress=true;m.base=222
   }else if(done){
    m.hero=tv?'done':'check';m.title=item?prop+'已生效':'双倍钞票已领取'
    m.line=item==='breath'?'停带 '+r.breath+' 秒 · 得分加倍 '+r.boost+' 秒':item==='helper'?'自动处理接下来 '+r.helper+' 件包裹':
     column?column+' · 已打包 '+before.counts[l.selected]+' 件':p.cash+' + '+p.cash+' = '+p.cash*2+' 钞票'
    m.note=method==='stock'?'库存剩 '+(p.stock-1)+' 次':method==='free'?'今日免费次数已用完':method==='buy'?'剩余好评 '+(p.praise-r.price):'模拟视频已完成'
    if(item)m.note+=remain>1?' · 本局还可用 '+(remain-1)+' 次':' · 本局次数已用完'
    m.base=184
   }else{
    const failed=stage==='failed'
    m.hero=failed?'failed':'close';m.title=failed?'视频暂不可用':'视频已取消'
    m.line=where+' · 未生效';m.note='模拟视频 · 未扣次数'
    if(rev)btn('settle','进入结算','back')
    else {btn('again','重新查看选项','retry','mint');btn('cancel','取消','close')}
    m.base=171
   }
  }else if(kind==='pause'){
   m.hero='pause';m.title='分拣暂停'
   m.badge=relax?id:b.theme
   m.line=relax?'解压 · '+b.title+'　'+b.cols+' 列 × '+b.rows+' 层':daily?'每日爆单 · '+b.title:'第 '+b.level+' 关 · '+b.title
   m.note=relax?'已打包 '+b.packed+' 次 · 换档后重新开始':daily?b.dateKey.replaceAll('-','.')+'　'+b.seedTag+' · 重开沿用今日种子':
    '当前 '+b.score+' 分　·　剩余 '+Math.ceil(b.seconds)+' 秒'
   m.base=171
   btn('resume','继续分拣','play','main')
   if(relax)btn('switch','切换到'+b.nextTitle,b.next,'mint')
   else btn('retry',daily?'重开今日':'重开本关','retry','mint')
   btn('back',relax?'结束整理':daily?'返回每日爆单榜':'返回关卡列表','back')
  }else if(kind==='prop'){
   m.hero=item;m.title=prop
   m.line=item==='breath'?'停带 '+r.breath+' 秒 · 前 '+r.boost+' 秒得分 ×2':item==='clear'?'先选有货的货架，再看视频打包':'接下来 '+r.helper+' 件包裹自动正确上架'
   m.note='本局还可用 '+remain+' 次 · '+(item==='breath'?'当前好评 '+p.praise:item==='clear'?'可解冻并计入连包':'计分并累计连击')
   m.base=169
   if(item==='breath'){
    if(p.stock>0)btn('stock','使用库存 · 剩 '+p.stock+' 次','breath','main')
    else if(p.free)btn('free','领取今日免费 '+r.free+' 次','breath','main')
    btn('buy',p.praise<r.price?'好评不足 · 需 '+r.price:'兑换 · 消耗 '+r.price+' 好评','heart',m.targets.length?'mint':'main',p.praise>=r.price)
   }
   const hasPrimary=m.targets.some(t=>t.enabled)
   btn('video',left? (item==='clear'?'去选货架':'看视频')+' · 模拟 '+left+'/'+r.prop:'模拟视频 · 次数已用完',left?'video':'lock',hasPrimary?'quiet':'main',left>0)
   btn('cancel','取消','close','link')
  }else if(rev){
   m.hero='alert';m.title='爆仓了，要复活吗？';m.benefits=true
   const gap=Math.max(0,Math.round(b.goal*.6)-b.score)
   m.line=daily?'已得 '+b.score+' 分 · 继续冲今日爆单榜':'剩余 '+Math.ceil(b.seconds)+' 秒 · '+(gap?'还差 '+gap+' 分过关':'已达过关线')
   m.note='仅限一次 · 保留分数、连击和货架';m.base=271
   btn('video','看视频复活 · 模拟','video','main')
   btn('giveup','放弃，进入结算','back')
  }else{
   m.hero='cash';m.title='双倍钞票';m.line='本局 '+p.cash+' 钞票 · 翻倍后 '+p.cash*2
   m.note='仅限本次结算 · 最多领取一次';m.base=172
   btn('video',left?'看视频翻倍 · 模拟':'模拟视频 · 次数已用完',left?'video':'lock','main',left>0&&p.cash>0&&!relax)
   btn('cancel','暂不领取','close','link')
  }
  let cursor=m.base
  for(const t of m.targets){
   const h=t.style==='main'?58:t.style==='link'?48:52
   t.rect=[W/2-131*s,cursor*s,262*s,h*s];cursor+=h+10
  }
  const h=(cursor+(m.targets.at(-1)?.style==='link'?10:23))*s
  const y=Math.round((o.H+o.inset-o.bottom-h)/2+17*s)
  m.card=[W/2-158*s,y,316*s,h]
  for(const t of m.targets)t.rect[1]+=y
  return m
 }
 const ink='#35251f',wood='#694838',green='#12624f'
 function box(g,x,y,w,h,r,color){
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()
 }
 function glow(g,k=1){
  g.shadowColor='#401c1266';g.shadowBlur=4*k;g.shadowOffsetY=3*k
 }
 function arc(g,x,y,r,colors){
  const f=g.createRadialGradient(x-r*.42,y-r*.55,r*.06,x,y,r)
  colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v))
  box(g,x-r,y-r,2*r,2*r,r,f)
 }
 function icon(g,im,k,x,y,w){
  const a=im[k],q=w/Math.max(a.width,a.height)
  g.drawImage(a,x-q*a.width/2,y-q*a.height/2,q*a.width,q*a.height)
 }
 function text(g,word,x,y,size,width,color=ink){
  g.save()
  g.font='bold '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
  g.textAlign='center';g.textBaseline='alphabetic'
  const m=g.measureText(word),base=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  g.fillStyle=color;g.fillText(word,x,base,width);g.restore()
  return m.width
 }
 function button(g,im,t,l,s){
  const [x,y,w,h]=t.rect,style=t.style,main=style==='main',mint=style==='mint',link=style==='link'
  const press=l.press===t.act&&t.enabled?l.push||0:0,p=l.low?0:press
  const a=w/s,b=h/s
  g.save();g.translate(x+w/2,y+h/2+1.8*s*p);g.scale(s*(1-.02*p),s*(1-.035*p))
  g.save()
  if(t.enabled&&!link)glow(g,.72)
  if(main)g.drawImage(im.button,-a*.5225,-b*.675,a*1.045,b*1.35)
  else if(!link)g.drawImage(!t.enabled?im.secondary_disabled:mint?(p>.58?im.secondary_down:im.secondary_up):im.quiet,-a/2,-b/2,a,b)
  g.restore()
  const size=link?17:main&&t.label.length<8?22:main?19:mint?18:17
  const iy=main?-2.4:mint?-3+2*p:link?0:-1.5
  const color=main?ink:mint?'#154534':!t.enabled?'#594e46':wood
  const iw=t.icon==='video'||['easy','mild','brisk'].includes(t.icon)?32:link?21:main?27:25
  const offset=(iw+6)/2,limit=a-39-iw
  const len=text(g,t.label,offset,iy,size,limit,color)
  icon(g,im,t.icon,-Math.min(limit,len)/2-3,iy,iw)
  if(press&&(l.low||link)){
   g.beginPath();g.roundRect(-a/2+5,-b/2+2,a-10,b-4,b/2)
   g.strokeStyle='#743619';g.lineWidth=2.8;g.stroke()
  }
  g.restore()
 }
 function header(g,im,m,l,ms,rules){
  const {hero,title,benefits,badge}=m
  g.save();glow(g,1.5)
  if(['alert','close','check'].includes(hero)){
   arc(g,0,0,34,['#fffbe3','#ffeaa6','#c87a3b'])
   g.shadowColor='transparent'
   arc(g,0,-1,30,hero==='check'?['#e4ffdf','#8cdabd','#316a60']:['#ffffd5','#ffe479','#f6982b'])
   icon(g,im,hero,0,-2,49)
  }else icon(g,im,hero,0,0,hero==='pause'?76:84)
  g.restore()
  text(g,title,0,59,benefits?23:25,278,benefits?'#9d3c21':ink)
  const width=text(g,m.line,badge?17:0,93,16,badge?226:272,benefits?'#7b3023':green)
  if(badge)icon(g,im,badge,-Math.min(width,226)/2-3,92,33)
  if(benefits){
   g.drawImage(im.strip,-133,125,266,92)
   const names=['清空积压','溢出归零','停带 '+rules.freeze+' 秒']
   ;['sweep','reset','stop'].forEach((k,i)=>{
    const x=(i-1)*88
    icon(g,im,k,x,157,52)
    text(g,names[i],x,198,14,82,'#1e4a46')
   })
  }
  text(g,m.note,0,benefits?241:140,14,272,wood)
  if(m.progress){
   if(!l.low)box(g,-103,173,206,9,4.5,'#d6bc98')
   const p=clamp(ms/waitMs)
   if(!l.low)box(g,-102,174,Math.max(6,204*p),7,3.5,'#248675')
   text(g,l.low?'正在模拟播放…':'模拟播放',0,l.low?183:201,13,174,green)
  }
 }
 function ribbon(g,x,y,w,h,word,color='#183f3e',size=16){
  g.save();box(g,x,y+2.4,w,h,h*.43,'#23122285')
  box(g,x,y,w,h,h*.43,color)
  g.strokeStyle='#ffedc8';g.lineWidth=1.6;g.stroke()
  text(g,word,x+w/2,y+h/2,size,w-20,'#fff9dd');g.restore()
 }
 function paintPick(g,im,o,m,l,hide){
  const b=m.b,{W,H,s}=o
  g.save()
  if(!hide.scrim)g.drawImage(im.scrim,0,0,W,H)
  for(let i=0;i<b.cols;i++){
   const t=m.targets[i],[x,y,w,h]=t.rect,held=l.press===t.act&&l.push>0,valid=b.counts[i]>0
   if(valid&&!hide.scrim)g.drawImage(im[m.board+'_'+o.id],2*x,2*y,2*w,2*h,x,y,w,h)
   if(hide.controls)continue
   box(g,x,y,w,h,10*s,held?'#ffffb94d':'#ffcf440d')
   g.strokeStyle=held?'#ffffff':valid?'#ffe17a':'#bcaf9e';g.lineWidth=(held?4:2.3)*s;g.stroke()
   const n=valid?b.counts[i]+' 件':'空架'
   box(g,x+w/2-24*s,y+41*s,48*s,22*s,11*s,valid?'#1b5148':'#4c4543')
   text(g,n,x+w/2,y+52*s,14*s,w-10,'#fff9e9')
  }
  if(!hide.header){
   const by=b.sy-86*s
   // The instruction slip shares the dispatch board's paper and folded edge.
   g.save();g.translate(16*s,by);g.scale(s,s)
   const paper=g.createLinearGradient(0,0,12,72)
   paper.addColorStop(0,'#fffef4');paper.addColorStop(.78,'#fff3dd');paper.addColorStop(1,'#fbe4bb')
   g.save();glow(g,.9);box(g,0,3,328,72,20,'#ad6434');g.restore()
   box(g,0,1.6,328,71.8,20,'#e4a65c')
   box(g,0,0,328,71,20,paper)
   for(let y=11;y<64;y+=7){
    box(g,78,y+1,1.6,4,.7,'#fffefa')
    box(g,78,y,1.6,4,.7,'#dbb686')
  }
  g.restore()
  icon(g,im,'clear',54*s,by+37*s,50*s)
  text(g,l.empty?'这是空架，请换一列':'选择要清仓的货架',211*s,by+25*s,19*s,232*s,l.empty?'#983b1a':ink)
  text(g,'选好后播放模拟视频 · 成功才打包',211*s,by+51*s,13*s,229*s,green)
  }
  if(!hide.controls)button(g,im,m.targets.at(-1),l,s)
  g.restore()
 }
 function render(g,im,o,data,id,l={},hide={}){
  const m=model(o,data,id,l),{b,stage,card}=m,{W,H,s}=o
  const age=l.low?1e4:l.ms??1e4
  const ms=age-m.delay,t=clamp(ms/220)
  g.save()
  g.drawImage(im[m.board+'_'+o.id],0,0,W,H)
  if(stage==='pick')paintPick(g,im,o,m,l,hide)
  else if(stage==='done'&&m.kind==='revive'){
   if(!hide.header)ribbon(g,...b.stopRect,'复活成功 · 紧急停带 '+b.stallLeft+' 秒','#1c5559',15*s)
  }else if(m.notice){
   if(ms>=0){
    // The hand-off shows the shelf again before the next page opens.
    if(!hide.scrim&&(stage==='settled'||m.kind==='revive')){
     g.save();g.globalAlpha*=.8;g.drawImage(im.scrim,0,0,W,H);g.restore()
    }
    const bw=Math.min(W-32*s,Math.max(152,m.notice.length*16+30)*s)
    if(!hide.header)ribbon(g,(W-bw)/2,(b.tray+b.shelfEnd-42*s)/2,bw,42*s,m.notice,m.flag==='off'?'#633826':'#174846',16*s)
   }
   if(l.press==='pause'&&l.push){box(g,...b.pause,17,'#1d151438')}
  }else if(ms>=0){
   const [x,y,w,h]=card
   g.save();g.globalAlpha=stage==='open'?ease(ms/125):1
   if(!hide.scrim)g.drawImage(im.scrim,0,0,W,H)
   // Translate the slip into the die, then settle by one logical pixel.
   g.translate(W/2,y+(12*(1-ease(t*1.4))-Math.sin(Math.PI*t)*1.5)*s)
   g.scale(s,s)
   if(!hide.paper){
    g.save();glow(g,2)
    const a=im.slip,h0=h/s,cy=Math.round(122*a.height/320),cy2=Math.round(275*a.height/320)
    box(g,-154,5,308,h0-7,24,'#925027');g.restore()
    g.drawImage(a,0,0,a.width,cy,-158,0,316,122)
    g.drawImage(a,0,cy,a.width,cy2-cy,-158,121.8,316,h0-166.6)
    g.drawImage(a,0,cy2,a.width,a.height-cy2,-158,h0-45,316,45)
   }
   if(!hide.header)header(g,im,m,l,age,data.rules)
   g.translate(0,-y/s)
   if(!hide.controls)for(const a of m.targets)button(g,im,{...a,rect:[(a.rect[0]-W/2)/s,...a.rect.slice(1).map(v=>v/s)]},l,1)
   g.restore()
  }
  g.restore()
  return m
 }
 const api={model,render,quota,eligible,waitMs}
 if(typeof module!=='undefined')module.exports=api
 else root.DialogFX=api
})(globalThis)
