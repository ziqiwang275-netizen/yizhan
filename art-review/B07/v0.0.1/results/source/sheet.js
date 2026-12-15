'use strict'
;(function(root){
 const {min,max,round}=Math
 const ink='#35251f',muted='#694838',red='#972821',jade='#164d40'
 const rows=d=>{
  const a=d.s
  if(d.mode==='daily')return [
   ['本局得分',a.score],['今日最佳',d.today,d.newToday?'今日新高':''],['个人历史最高',d.best,d.newBest?'历史新高':''],
   ['打包次数 / 最高连包',a.packs+' 次  /  '+a.maxChain+' 连'],['最高连击',a.maxCombo+' 次'],
   ['上架 / VIP 万能件',a.placed+' 件  /  '+a.vipPlaced+' 件'],['存活时长',a.duration.toFixed(1)+' 秒'],['今日挑战次数','第 '+d.attempts+' 次']]
  return [
   ['本局得分',a.score,d.newBest?'个人新高':''],['打包得分',a.packScore],['上架得分',a.placeScore],['打包次数',a.packs+' 次'],
   ['最高连包',a.maxChain+' 次'],['最高连击',a.maxCombo+' 次'],['上架 / VIP 万能件',a.placed+' 件  /  '+a.vipPlaced+' 件'],
   ['放错 / 弹回',a.wrong+' 次  /  '+a.rejected+' 次'],['溢出次数',a.overflow+' 次'],
   ['道具使用','喘息 '+a.propsUsed.breath+'   清仓 '+a.propsUsed.clear+'   帮手 '+a.propsUsed.helper],
   ['整理用时',a.duration.toFixed(1)+' 秒']]
 }
 function buttons(d){
  if(d.mode==='relax')return [['again','再来一次'],['home','返回首页']]
  if(d.mode==='daily')return [['daily','再战今日'],['board','查看今日榜'],['home','返回首页']]
  const arr=[['retry','重玩本关'],['levels','返回选关']]
  if(d.last)arr.unshift(['board','前往每日爆单榜'])
  else if(d.s.cleared&&!d.gap)arr.unshift(['next','下一关 · 第 '+(d.level+1)+' 关'])
  return arr
 }
 function layout(o,d){
  const {s,H,bottom,inset}=o,y=(inset+43)/s+6
  const end=(H-bottom)/s-5,footer=end-110,h=footer-y-12
  const factor=Math.min(1,Math.max(0,(h-416)/134))
  const header=86+35*factor,intro=40+15*factor
  const rewardH=d.names?.length?72+19*factor:61+13*factor
  const rewardY=y+h-12-rewardH
  const gridY=y+header+intro+1,rowH=(rewardY-gridY-10)/rows(d).length
  const offer=[222,rewardY+(d.names?.length?3:(rewardH-48)/2),103,48]
  const acts=buttons(d).map(([act,caption],i,list)=>{
   const rect=i===0?[36,footer,288,54]:list.length===3?[19+(i-1)*165,footer+62,157,48]:[75,footer+62,210,48]
   return {act,caption,rect}
  })
  return {y,h,header,intro,rewardY,rewardH,gridY,rowH,footer,offer,acts}
 }
 function copy(d){
  if(d.mode==='daily'&&d.rank==null)return ['今日暂未上榜','获得分数后可查看今日排名']
  if(d.mode==='daily')return [
   d.rank===1?'今日榜首   ·   超越 '+d.beat+'% 店长':'今日第 '+d.rank+' 名   ·   超越 '+d.beat+'% 店长',
   d.rank===1?'已登顶今日爆单榜':'距上一名「'+d.ahead+'」还差 '+d.gap+' 分']
  if(d.mode==='relax')return ['本轮整理了 '+d.s.placed+' 件包裹','今日收工，辛苦啦']
  const a=d.s
  const note=d.last?'全部 99 关已通关':d.gap?'再攒 '+d.gap+' 颗星章解锁第 '+(Math.floor(d.level/10)+1)+' 章':
   a.cleared?'可以挑战第 '+(d.level+1)+' 关了':a.failed?'溢出满格   ·   剩 '+d.remain+' 秒，距 B 线 '+a.shortfall+' 分':
    '未达 B 线   ·   还差 '+a.shortfall+' 分，约 '+a.packsNeeded+' 次打包'
  return [note,'B 线 '+round(d.goal*.6)+'    目标 '+d.goal+'    S 线 '+round(d.goal*1.5)]
 }
 function painter(g,im,live,info,o){
  const image=(name,x,y,w,h=w)=>g.drawImage(im[name],x-w/2,y-h/2,w,h)
  function box(x,y,w,h,r,color){
   g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill()
  }
  function text(value,x,y,fontSize,limit,color=ink,align='center',weight=700){
   const word=String(value)
   g.fillStyle=color
   g.font=weight+' '+fontSize+'px "Microsoft YaHei","PingFang SC",sans-serif'
   g.textAlign=align;g.textBaseline='alphabetic'
   const m=g.measureText(word),w=min(limit,m.width)
   const ascent=m.actualBoundingBoxAscent,desc=m.actualBoundingBoxDescent
   const pos=x-(align==='center'?w*.5:align==='right'?w:0)
   const rect=[pos,y-(ascent+desc)/2,w,ascent+desc]
   if(live.trace){
    const a=g.getTransform()
    const bounds=[rect[0]*a.a+a.e,rect[1]*a.d+a.f,rect[2]*a.a,rect[3]*a.d]
    const entry={word,color,bounds,size:fontSize*o.s,fit:w/m.width}
    info.texts.push(entry)
    live.trace(g,entry)
   }
   g.fillText(word,x,y+(ascent-desc)/2,limit)
  }
  function key(act,rect,style,press,enabled,contents,caption){
   const [x,y,w,h]=rect,depth=live.low?0:press||0
   info.targets.push({act,caption,rect:rect.map(n=>n*o.s),enabled})
   g.save();g.translate(x+w/2,y+h/2+depth*1.7);g.scale(1-depth*.014,1-depth*.032)
   const base=style==='primary'?'button':style==='mint'?'alt':style==='pending'?'pending':'gold'
   if(base==='gold'||base==='pending'){
    const gold=base==='gold',face=g.createLinearGradient(-8,-h/2,0,h/2-4)
    const stops=gold?['#fff6b6','#ffe58a','#f7d56b','#eca242']:['#f3f7ee','#e4ebe3','#d3ded9','#a8b5ae']
    for(const [i,y]of [0,.18,.81,1].entries())face.addColorStop(y,stops[i])
    box(-w/2,-h/2+2,w,h-2,13,gold?'#b76122':'#83877f')
    box(-w/2,-h/2+1,w,h-3,13,gold?'#dd872f':'#9eaaa3')
    box(-w/2,-h/2,w,h-4,13,gold?'#fff5bc':'#e0e6e3')
    box(-w/2+1,-h/2+1.5,w-2,h-6.5,12,face)
   }else if(base==='button'){
    image(base,0,0,w*1.03,h*1.31)
    // Warm, broad front light on the coral face. Keep the darker clay lip untouched.
    const light=g.createLinearGradient(0,-h/2+5,0,h/2-10)
    light.addColorStop(0,'#fff2d900');light.addColorStop(.24,'#ffdcc12c')
    light.addColorStop(.77,'#ffbe981f');light.addColorStop(1,'#ffbe9800')
    box(-w/2+11,-h/2+5,w-22,h-15,(h-15)/2,light)
   }else image(base,0,0,w,h)
   contents()
   if(live.low&&press){
    // Keep the contact mark inside the rounded key. The baked lip casts its own shade.
    const inset=base==='button'?12:5,top=base==='button'?7:3,tail=base==='button'?11:6
    g.strokeStyle='#472b1d';g.lineWidth=2.5;g.beginPath()
    g.roundRect(-w/2+inset,-h/2+top,w-2*inset,h-top-tail,base==='button'?19:12);g.stroke()
   }
   g.restore()
  }
  return {g,image,text,box,key}
 }
 function hero(p,d,l,m,live,hide){
  const {image,text,box,g}=p,{y,header:h}=l
  const a=d.s,challenge=d.mode==='challenge',daily=d.mode==='daily'
  const cy=y+h*.49,name=challenge?a.grade:daily?d.emblem:'mild'
  const w=challenge?min(78,h*.78):min(76,h*.77)
  if(!hide.header){
   if(m.grade>.03){
    const d0=w*min(m.grade,1.105)
    g.save();g.translate(65,cy);g.rotate(challenge?-.092:0)
    image(name,0,0,d0);g.restore()
   }
   const title=challenge?'第 '+d.level+' 关  ·  通关率 '+d.rate+'%':daily?d.dateKey.replaceAll('-','.')+'  '+d.seedTag:'解压 · '+d.tier
   text(title,169,y+h*.185,challenge?12.5:13.5,134,muted)
   text(d.title,169,y+h*.467,min(27,h*.27),132,d.pose==='loss'?red:ink)
   if(challenge&&a.cleared){
    for(const i of [0,1,2]){
     const x=169+(i-1)*35,cy=y+h*.755+(i===1?-3:1)
     const n=min(1.2,m.star[i]),side=(i===1?34:29)*min(1,h/105)
     if(!n)image('empty',x,cy,side)
     else image('full',x,cy,side*n)
    }
   }else text(challenge?'未通关':daily?d.tier:'打包 '+a.packs+' 次',169,y+h*.764,17,130,challenge?red:jade)
  }
  const actorW=min(118,h*1.17)
  if(!hide.actor)root.AchaiResult.draw(g,p.im,d.pose,live.actorTime??m.t,282-actorW/2,y+h-actorW*.799,actorW,live.low)
  if(hide.header)return
  g.save();g.translate(180,y+h+(l.intro-2)/2)
  g.scale(1,max(.08,m.flip));g.translate(0,-(l.intro-2)/2)
  box(-150,1.5,300,l.intro-2,8,d.pose==='loss'?'#d9ac90':'#87b9a1')
  box(-150,0,300,l.intro-2,8,m.turn?'#86bfa8':d.pose==='loss'?'#f9d7c1':'#d1edda')
  if(!m.turn){
   const [a1,a2]=copy(d)
   text(a1,0,l.intro*.265,15,286,d.pose==='loss'?red:jade)
   text(a2,0,l.intro*.711,13,286,ink)
  }
  g.restore()
 }
 function stats(p,d,l){
  const {box,text}=p,r=rows(d),h=l.rowH
  for(const [i,[name,value,record]]of r.entries()){
   const cy=l.gridY+(i+.5)*h+3
   if(i===0)box(28,cy-h*.53,304,h*1.1,6,'#ffe19c')
   else if(i%2===0)box(28,cy-h*.46,304,h*.92,4,'#ae702214')
   text(name,40,cy,i===0?16:14,145,i===0?ink:muted,'left')
   if(record){
    box(149,cy-8,72,16,7,'#1c664f')
    text(record,185,cy,12,64,'#fffdf0')
   }
   text(value,320,cy,i===0?min(23,h*1.036):i<3?16:14,i===9?208:record?95:156,i===0?'#812714':ink,'right')
  }
 }
 function render(g,im,o,d,live={},hide={}){
  const {W,H,s}=o,l=layout(o,d),m=root.SlipMotion.sample(d,live)
  const info={id:d.id,targets:[],texts:[],l,pose:d.pose,mode:d.mode,rows:rows(d).length,stars:m.star.filter(Boolean).length,
   open:m.open,skip:live.low||live.skip||false}
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(im[d.theme+'_'+o.id],0,0,W,H)
  g.scale(s,s)
  const p=painter(g,im,live,info,o);p.im=im
  g.save()
  const exit=live.destination?m.closing:0
  if(live.destination){
   g.translate(180,l.y+l.h*.4)
   g.scale(.965+.035*exit,.84+.16*exit)
   g.translate(-180,-l.y-l.h*.4)
  }
  const hh=l.header+(l.h-l.header)*m.open
  if(m.open<1){
   g.beginPath();g.rect(0,l.y-4,360,hh+5);g.clip()
  }
  g.shadowColor='#30160d75';g.shadowOffsetY=3*s;g.shadowBlur=5*s
  if(!hide.paper)p.image('slip',180,l.y+l.h/2,332,l.h)
  g.shadowColor='transparent';g.shadowOffsetY=0;g.shadowBlur=0
  hero(p,d,l,m,live,hide)
  if(!hide.stats)stats(p,d,l)
  if(!hide.reward)info.reward=root.ResultRewards.draw(p,d,l,m,live)
  if(!hide.paper&&m.open<1){
   const band=6+5*Math.sin(Math.PI*m.open),y=l.y+hh-band
   const lip=g.createLinearGradient(0,y,0,y+band)
   for(const [stop,v]of [[0,'#aa622157'],[.28,'#fffbee'],[.67,'#ffe5bb'],[1,'#d59557']])lip.addColorStop(stop,v)
   p.box(16,y,328,band,4,lip)
  }
  g.restore()
  if(!hide.controls)for(const [i,{act,caption,rect}]of l.acts.entries()){
   p.key(act,rect,i===0?'primary':'mint',live.press===act?live.push:0,true,()=>{
    const icon=act==='next'?'next':act==='board'?'cup':act==='home'||act==='levels'?'back':'retry'
    const size=i?17:21
    g.font='700 '+size+'px "Microsoft YaHei","PingFang SC",sans-serif'
    const span=min(rect[2]-46,g.measureText(caption).width)
    const center=i?-2:-3
    p.image(icon,-(span*.5+6),center,i?20:23)
    p.text(caption,13,center,size,rect[2]-46,ink)
   },caption)
  }
  if(live.destination){
   g.fillStyle='rgba(34,25,31,.61)';g.fillRect(0,0,360,H/s)
   g.save();g.translate(180,H/s*.49+10*m.closing)
   p.box(-145,-41,290,82,15,'#fff4dc')
   p.text(live.destination,0,-12,20,266)
   p.text('离线预览  ·  轻触返回成绩单',0,18,14,268,muted)
   g.restore()
  }
  g.restore()
  return info
 }
 const api={render,layout,rows,copy,buttons}
 root.ResultSheet=api
 if(typeof module==='object')module.exports=api
})(globalThis)
