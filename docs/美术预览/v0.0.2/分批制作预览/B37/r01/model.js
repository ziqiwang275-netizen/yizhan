'use strict'
globalThis.Flow37=(()=>{
 const cases={
  '暂停':{pause:'挑战 · 第 1 关',dailyPause:'每日 · 同题重开',relax:'解压 · 换档或收工'},
  '道具':{free:'今日免费 · 直接使用',stock:'库存 ×3 · 直接使用',buy:'好评兑换 · 刚好够',short:'差 1 好评',none:'好评和视频均不足',empty:'本局道具用尽',helper:'帮手无人机',clear:'清仓 · 选列后扣次数'},
  '复活':{revive:'挑战 · 第 99 关长数字',rescue:'挑战 · 还剩 7 秒',dailyFail:'每日 · 继续冲榜'},
  '挑战结算':{win:'满星 · 第 1 关',repeat:'重复通关 · 奖励减半',time:'到时 · 未达 B 线',overflow:'爆仓 · 已过 B 线',limit:'过 S 线 · 溢出两次',gate:'缺一星 · 章节首通',end:'终章 · 多项到账',spent:'共享视频额度用尽'},
  '每日爆单':{daily:'历史对照 · 长数字',today:'刷新今日最佳',behind:'未破今日纪录',top:'登顶'},
  '解压分拣':{rest:'历史对照 · 零件收工',finish:'主动收工 · 悠闲',mild:'舒缓',brisk:'轻快'}
 }
 const ads=s=>Math.min(3-s.used,2-s.props)
 function create(key){
  const id=({spent:'end',mild:'finish',brisk:'finish'})[key]||key
  const result=B37.results[id],pause=['pause','dailyPause','relax'].includes(key),revive=['rescue','revive','dailyFail'].includes(key)
  const plate=({dailyPause:'daily',relax:'rest',rescue:'overflow',revive:'burst',none:'buy',short:'buy'})[key]||key
  const mode=result?.mode||(['dailyPause','dailyFail'].includes(key)?'daily':key==='relax'?'relax':'challenge')
  const view=result?'result':pause?'pause':revive?'revive':['free','stock','empty'].includes(key)?'direct':'prop'
  return {key,plate,mode,view,r:result,tier:key==='brisk'?2:key==='mild'?1:0,praise:key==='buy'?50:['none','short'].includes(key)?49:0,
   used:key==='spent'?3:key==='none'?2:0,props:['spent','none'].includes(key)?2:0,bonus:0,stock:key==='stock'?3:0,free:key==='free',busy:null,note:'',exit:'',rev:0}
 }
 function leave(s,label){s.exit=label;s.note='';s.view='out';s.rev++}
 function settle(s,id){s.r=B37.results[id];s.view='result';s.rev++}
 function act(s,key){
  if(s.busy||s.exit)return
  const {view,mode,key:k,r}=s,d=mode==='daily',z=mode==='relax'
  if(view==='pause'){
   if(key==='resume')leave(s,'继续分拣')
   if(key==='again')leave(s,d?'再战今日 '+B37.tag:'重开第 1 关')
   if(key==='back')leave(s,d?'今日爆单榜':'关卡列表')
   if(key==='tier'){s.tier=(s.tier+1)%3;leave(s,B37.tiers[s.tier]+' · 重新开始')}
   if(key==='end')settle(s,'finish')
  }
  if(view==='direct'&&key==='use'){
   if(k==='empty'){s.note='本局次数已用完';return}
   if(s.stock)s.stock--;else s.free=false
   leave(s,'停带 10 秒 · 得分加倍 6 秒')
  }
  if(view==='prop'&&key==='buy'&&s.plate==='buy'&&s.praise>=B37.price){
   s.praise-=B37.price;leave(s,'好评 -50 · 停带 10 秒')
  }
  if((view==='pick'||view==='prop')&&key==='cancel')leave(s,'已取消 · 继续分拣')
  if(view==='revive'&&key==='quit')settle(s,d?'today':s.plate)
  if(key==='video'){
   if(view==='prop'&&k==='clear'&&ads(s)){s.view='pick';s.rev++;return}
   if(view==='result'&&(!r.cash||s.bonus)||s.used>=3||view==='prop'&&!ads(s))return
   if(['prop','result','revive'].includes(view))s.busy={place:view}
  }
  if(view==='pick'&&key==='first'&&ads(s))s.busy={place:'prop'}
  if(s.busy){s.note='';s.rev++;return s.busy}
  if(view==='result'){
   const labels={up:'驿站升级',board:'今日爆单榜',home:'返回首页',levels:'关卡列表',next:'第 '+(r.id+1)+' 关',again:d?'再战今日 '+B37.tag:z?B37.tiers[s.tier]+' · 再来一次':'重玩第 '+r.id+' 关'}
   if(labels[key])leave(s,labels[key])
  }
 }
 function finish(s,ticket,outcome){
  if(!ticket||s.busy!==ticket)return false
  s.busy=null;s.rev++
  const ok=outcome==='ok',fail=outcome==='cancel'?'已取消':'视频未完成'
  if(ticket.place==='revive'&&!ok)settle(s,s.mode==='daily'?'today':s.plate)
  if(!ok){
   s.note=fail+' · 未扣次数'
   if(ticket.place==='prop')leave(s,s.note)
   return true
  }
  s.used++
  if(ticket.place==='result'){s.bonus=s.r.cash;s.note=''}
  else if(ticket.place==='revive')leave(s,'已复活 · 清带 · 溢出归零 · 停带 6 秒')
  else{s.props++;leave(s,s.key==='helper'?'帮手生效 · 自动上架 5 件':s.key==='clear'?'已清仓发货':'停带 10 秒 · 得分加倍 6 秒')}
  return true
 }
 return {cases,create,act,finish,ads}
})()
