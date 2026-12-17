'use strict'
globalThis.Route=(()=>{
 const {profiles,chapters,book,facilities,tasks,rewards,days}=B36
 const names={levels:'关卡选择',up:'驿站升级',task:'每日任务',sign:'每日签到',rank:'今日爆单',book:'包裹图鉴',home:'首页'}
 const sets={
  levels:{mid:'当前关与已通关',new:'新档',early:'挑战未过关',gate:'解锁下一章差一星',across:'跨章继续',final:'终章第 99 关',complete:'全关通过'},
  up:{mix:'可升级与差额',zero:'零余额',short:'差一张钞票',max:'全部满级',rich:'连续升级',after:'升级后余额'},
  task:{mix:'可领、进行中、已领',ready:'全部可领',none:'今日刚开始',all:'全部已领'},
  sign:{last:'第七天可领',first:'第一天',third:'第三天',claimed:'第七天已领',next:'第二轮第一天'},
  rank:{mid:'已上榜',none:'未挑战',zero:'零分未上榜',out:'前十名以外',top:'第一名',long:'长昵称'},
  book:{mix:'部分收集',old:'文件袋与锁定',empty:'尚未收集',full:'全部收集',last:'末页与剪影'},
  home:{mid:'经营入口'}
 }
 const tabs=['全部','普通','特殊','奇葩'],categories=['all','normal','special','weird']
 function list(i){return book.filter(e=>!i||e.category===categories[i])}
 function shelf(s){return list(s.filter).slice(s.page*12,s.page*12+12)}
 function create(view='levels',key=Object.keys(sets[view])[0]){
  const profile=view==='levels'?key:'mid',p=profiles[profile]
  const s={view,profile,ch:Math.ceil(p.current/10)-1,cash:1280,praise:386,levels:[1,2,1,0,0,1],
   progress:[3,11,1],claimed:[false,false,true],total:6,signed:false,day:0,rank:'mid',mode:view==='rank'?1:0,
   collected:book.filter((e,i)=>i%3!==2&&i!==28).map(e=>e.id),page:0,filter:0,selected:null,msg:'',entry:null}
  if(profile==='gate')s.ch=1
  if(profile==='new'){s.cash=0;s.praise=0;s.collected=[];s.progress=[0,0,0];s.claimed.fill(false);s.levels.fill(0);s.total=0}
  if(view==='up'){
   if(key==='max')s.levels=facilities.map(f=>f.maxLevel)
   if(key==='zero'||key==='short'||key==='rich'){s.cash={zero:0,short:499,rich:99999}[key];s.levels.fill(0)}
   if(key==='after'){s.cash=700;s.praise=0;s.profile='new';s.collected=[];s.levels.fill(0);act(s,'buy0')}
  }
  if(view==='task'&&key!=='mix'){s.progress=tasks.map(t=>key==='none'?0:t.target);s.claimed.fill(key==='all')}
  if(view==='sign'){s.total={first:0,third:2,last:6,claimed:7,next:7}[key];s.signed=key==='claimed'}
  if(view==='rank')s.rank=key
  if(view==='book'){
   if(key==='old'){s.collected=book.slice(0,2).map(e=>e.id);s.selected='n_doc';s.cash=400;s.praise=40;s.profile='first'}
   if(key==='empty')s.collected=[]
   if(key==='full'){s.collected=book.map(e=>e.id);s.praise=606}
   if(key==='last'){s.page=2;s.selected='w_mystery'}
  }
  return s
 }
 const available=(s,i)=>!s.claimed[i]&&s.progress[i]>=tasks[i].target
 const canBuy=(s,i)=>s.levels[i]<facilities[i].maxLevel&&s.cash>=facilities[i].states[s.levels[i]].cost
 const dots=s=>[facilities.some((f,i)=>canBuy(s,i)),false,tasks.some((t,i)=>available(s,i)),!s.signed]
 function act(s,id){
  const i=Number(id.match(/\d+$/)?.[0]),p=profiles[s.profile]
  if(id==='back'){s.view='home';s.msg='';s.entry=null;return}
  if(id==='return'){s.entry=null;return}
  if(names[id]){
   s.view=id;s.msg='';s.entry=null
   if(id==='levels'){s.ch=Math.ceil(p.current/10)-1;s.mode=0}
   if(id==='rank')s.mode=1
   return
  }
  if(id==='prior'||id==='later'){s.ch=Math.max(0,Math.min(9,s.ch+(id==='prior'?-1:1)));return}
  if(id.startsWith('go')&&p.unlocked[i-1]){s.entry={title:'第 '+i+' 关',ch:s.ch,id:i};return}
  if(id==='start'){s.entry={...days[s.day].entry};return}
  if(id==='relax'){s.entry={title:'解压分拣 · 悠闲'};return}
  if(id.startsWith('buy')&&canBuy(s,i)){
   const f=facilities[i],cost=f.states[s.levels[i]].cost
   s.cash-=cost;s.levels[i]++;s.msg=f.name+'  Lv.'+s.levels[i]+'   ·   消耗 '+cost+' 钞票';return
  }
  if(id.startsWith('claim')&&available(s,i)){
   s.claimed[i]=true;s.cash+=tasks[i].rewardCash;s.msg='领取成功   ·   钞票 +'+tasks[i].rewardCash;return
  }
  if(id==='receive'&&!s.signed){
   const r=rewards[s.total%7];s[r.currency]+=r.amount;s.total++;s.signed=true
   s.msg='签到成功   ·   '+(r.currency==='cash'?'钞票':'好评')+' +'+r.amount;return
  }
  if(id.startsWith('tab')){s.filter=i;s.page=0;s.selected=null;return}
  if(id==='prev'||id==='next'){
   const page=s.page+(id==='prev'?-1:1)
   if(page>=0&&page*12<list(s.filter).length){s.page=page;s.selected=null}
   return
  }
  if(shelf(s).find(e=>e.id===id))s.selected=id
 }
 return {names,sets,tabs,create,act,shelf,list,available,canBuy,dots}
})()
