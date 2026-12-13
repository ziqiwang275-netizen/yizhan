'use strict'
;(function(root){
 // Cash and praise are separate ledgers. Only cash can be doubled.
 function summary(d,state){
  if(d.mode==='relax')return {available:false,amount:0,total:0}
  const credited=state==='claimed'&&d.offer
  const extra=credited?d.cash:0
  return {available:d.offer&&state!=='pending'&&!credited,amount:d.cash+extra,total:d.total+extra,extra,credited}
 }
 function draw(p,d,l,m,live){
  const {image,box,text,key}=p,{rewardY:y,rewardH:h}=l
  const state=live.claim||'ready',balance=summary(d,state)
  box(28,y,304,h,10,d.mode==='relax'?'#daefd7':'#fae1ab')
  if(d.mode==='relax'){
   image('mild',58,y+h/2,42)
   text('累计打包 '+d.totalPacks+' 次',87,y+h*.34,17,214,'#184d40','left')
   text('共整理 '+d.sessions+' 轮',87,y+h*.69,14,205,'#61432b','left')
   return balance
  }
  const {amount,total,credited}=balance
  const detailed=d.names.length
  const y0=y+h*(detailed?.245:.32),y1=y+h*(detailed?.54:.705),blink=m.bonus||m.reward
  image('cash',49,y0,30+4*blink)
  text('钞票 +'+amount,67,y0,17,122,'#53310f','left')
  if(d.first)text('共 '+total,213,y0,13,62,'#49301c','right')
  if(d.first){
   image('heart',46,y1,22)
   text('章节首通好评 +'+d.first,64,y1,14,149,'#7a291e','left')
  }else text('现有钞票  '+total,67,y1,14,145,'#604128','left')
  if(d.names.length){
   image('book',46,y+h*.823,21)
   text('新图鉴  '+d.names.join('、')+'   好评 +'+d.praise,63,y+h*.823,13.5,259,'#543521','left')
  }
  if(blink>0){
   p.g.save()
   p.g.strokeStyle='rgba(170,85,11,'+blink*.72+')';p.g.lineWidth=1.8
   p.g.beginPath();p.g.roundRect(28,y,304,h,10);p.g.stroke();p.g.restore()
  }
  if(d.offer){
   const [x,a,w,b]=l.offer,pressed=live.press==='double'?live.push:0
   const pending=state==='pending',cancel=state==='cancelled',bad=state==='error'
   const active=balance.available&&m.open>=.99
   key('double',l.offer,pending?'pending':credited?'mint':'gold',pressed,active,()=>{
    if(pending||credited){
     text('模拟视频',0,-12,12.5,75)
     image(credited?'check':'clock',-31,3,17)
     text(credited?'双倍到账':'等待中',9,3,13.5,55)
    }else{
     text(cancel?'模拟已取消':bad?'模拟未到账':'模拟视频',0,-11,12.5,76)
     text(cancel||bad?'重新试领':'再领 +'+d.cash,0,7,14,86)
    }
   },credited?'模拟视频双倍钞票已到账':pending?'模拟视频等待中':'模拟视频领取额外 '+d.cash+' 钞票')
  }
  return balance
 }
 const api={summary,draw}
 root.ResultRewards=api
 if(typeof module==='object')module.exports=api
})(globalThis)
