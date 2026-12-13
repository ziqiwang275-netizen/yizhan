'use strict'
// Recorded rewards come from cues.cjs. This file schedules the visual examples only.
;(function(root){
 const rows={
  vip:['base',7,2920,'万能件','皇冠到货，任意空位','把礼箱拖往西区或北区。投向锁住的南区会回带，东区只差一格就能发货。'],
  gold:['base',7,2920,'满列赏金','上架与赏金合签','把礼箱拖到东区，留意金边发货签。上架分和打包赏金已经计入同一笔。'],
  breath:['rush',33,11900,'喘息','停带和加倍各走一条','轻点左下喘息。急件读秒暂停，扫码与称重继续。6 秒后加倍结束，再过 4 秒恢复走带。'],
  clear:['base',7,2930,'清仓','锁住也能发货','点清仓，再选西区锁列或其他非空列。点空列或再点清仓可取消，不消耗次数。'],
  helper:['fresh',42,4100,'帮手','一次出勤，五件送达','点右下帮手。前三件连续送往两个货架和异常箱，留意手中件与剩余件数。'],
  clerk:['base',7,2560,'店员','普通件交给店员','观察店员跳过特殊件，把普通件送到西区。分数增加，连击保持不变。'],
  urge:['base',7,11500,'催件','只催西区这一列','比较西区和南区的蓝色锁扣。西区自动加固更快，锁住时也能点列主动加固。'],
  stall:['high',10,4800,'抛锚','进件口的小车停了','看扳手标识、停带时长和道具余量。挑战表继续走，3 秒后小车复驶。'],
  group:['high',8,2360,'团购','有效列立即发货','东区已有三件，事件生效时直接发货。查看单笔得分和章面，未使用清仓。'],
  skip:['high',8,2360,'无效团购','锁列保留原件','同一事件遇到锁列，观察货架、得分和打包数。点时间轴对照有效片段。'],
  rescue:['base',7,9500,'挑战救场','先确认，再清带','爆仓后可选模拟复活或放弃。完成前保留积压，成功后清带、溢出归零，保留货架。'],
  daily:['daily',900,9500,'每日救场','每日无尽保留波次','同样的救场动作，换成每日计时和波次。只演示结果，不会播放广告或消耗额度。']
 }
 const family=id=>rows[id][0],vip=id=>id==='vip'||id==='gold'
 const rescue=id=>id==='rescue'||id==='daily'
 const targets=[1150,1183,1216,2060,2960]
 const timing=id=>({start:800,land:vip(id)||id==='clear'?1620:800,duration:rows[id][2]})
 function marks(id){
  if(vip(id))return [[180,'冠尖'],[1300,'拖起'],[1620,'入列'],[1920,id==='gold'?'落章':'加分']]
  if(rescue(id))return [[390,'推荐'],[1180,'确认'],[2120,'等待'],[2560,'清带'],[8580,'恢复']]
  return {
   breath:[[800,'扣合'],[1520,'扫码'],[1710,'称完'],[6800,'停倍'],[10950,'恢复']],
   clear:[[390,'推荐'],[920,'选列'],[1620,'发货'],[1920,'落章']],
   helper:[[905,'起飞'],[1300,'并发'],[2180,'夹取'],[2970,'末件'],[3580,'退场']],
   clerk:[[500,'工牌'],[825,'接件'],[1010,'转入'],[1270,'上架']],
   urge:[[850,'催件'],[1800,'对照'],[2440,'解锁'],[4100,'普通列'],[10950,'结束']],
   stall:[[500,'来件'],[910,'抛锚'],[3550,'停带'],[4000,'复驶']],
   group:[[480,'货架'],[800,'发货'],[1100,'盖章'],[1860,'清空']],
   skip:[[480,'货架'],[800,'触发'],[1100,'锁列'],[1860,'保留']]
  }[id]
 }
 const hit=([x,y,w,h],X,Y)=>X>=x&&X<x+w&&Y>=y&&Y<y+h
 const target=(o,x,y)=>o.layout.targets.findIndex(r=>hit(r,x,y))
 function state(o,id,t,data,live={}){
  const {land,duration}=timing(id),level=rows[id][1],lv=data.levels[level],age=t-land,ms=t-800
  const V=vip(id),R=rescue(id),daily=id==='daily',C=id==='clear',H=id==='helper',B=id==='breath'
  const z=live.zone??(id==='gold'||id==='group'||id==='skip'?0:1)
  const hits=H?targets.filter(ts=>ts<=t).length:0
  const valid=V?data.vip[z].accepted:C?data.clear[z].ok:true
  const event=V?data.vip[z]:C?data.clear[z]:id==='group'?data.group[0]:id==='skip'?data.group[1]:null
  const packed=!!(event?.packs&&age>=0&&!live.cancel),taken=V&&valid&&age>=0
  const selecting=C&&ms>=0&&age<0&&!live.cancel
  const revived=R&&t>=2400&&!live.cancel,failed=R&&t>=800&&!revived
  const stop=B&&ms>=0?Math.max(0,data.breath.stall-ms/1000):
   id==='stall'&&ms>=0?Math.max(0,3-ms/1000):revived?Math.max(0,data.revive-(t-2400)/1000):0
  const flow=B&&ms>=0?Math.max(0,data.breath.flow-ms/1000):0
  const scale=B&&ms>=800,clearAge=revived?t-2400:-1
  const score=V?1500:daily?2670:H?400:B?630:820
  const result=event&&age>=0&&!live.cancel?event:H&&hits?data.crew[hits-1]:id==='clerk'&&ms>=0?data.clerk:scale?data.breath:null
  const bonus=result?.score??0
  const combo=result?.combo??(V?10:B||H?0:3)
  const overflow=R?revived?0:failed?3:2:0
  const counts=V?[3,1,1,0]:C?[2,2,0,1]:id==='group'?[3,0,1,2]:id==='skip'?[2,0,1,2]:
   H?[1,0,1,0,1]:id==='clerk'?[1,0,2,1]:B?[1,0,0,2]:id==='urge'?[1,2,2,1]:[2,1,0,2]
  const locks=V?[2]:C?[1]:id==='skip'?[0]:id==='urge'?[1,2]:[]
  const trigger=lv?.at||12
  const elapsed=R?Math.min(t,800)+Math.max(0,clearAge):t
  const seconds=daily?43.2+elapsed/1000:lv.duration-(['urge','stall','group','skip'].includes(id)?trigger:12)-(elapsed-800)/1000
  const beltElapsed=R?revived?Math.max(0,clearAge-6000):Math.min(800,t):B||id==='stall'?Math.min(800,t)+Math.max(0,ms-(B?10000:3000)):t
  const step=live.cancel?'cancel':R?revived?stop>0?'revived':'resume':t>=1800?'wait':t>=980?'ask':t>=800?'fail':'hint':
   V?taken?packed?'pack':'land':live.drag||!live.interactive&&t>=800?'drag':'ready':
   C?selecting?'select':packed?'pack':'ready':ms<0?'ready':id==='skip'?'skip':packed?'pack':H?hits===5?'leave':'fly':
   id==='urge'?ms<10000?'urge':'done':B||id==='stall'?stop?'stop':'resume':'land'
  return {id,level,V,R,C,H,B,t,age,ms,z,step,stop,flow,seconds,daily,hits,revived,failed,clearAge,packed,valid,
   selecting,taken,counts,locks,scale,score:score+bonus,bonus,combo,overflow,packedCount:2+Number(packed),
   travel:beltElapsed/1000*o.W*940/1080/(lv?.travel||7.35),duration}
 }
 const api={rows,family,vip,rescue,timing,marks,hit,target,targets,state,files:{}}
 root.ShiftStory=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
