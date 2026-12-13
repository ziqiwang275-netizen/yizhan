'use strict'
// Controlled inputs, live game decisions. No runtime dependency on Cocos or exported TS.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {getLevel,Game,buildDailyLevel,URGENT_RATIO}=require('./core.cjs')
const dailyKey='2026-12-05'
const scripts={
 rush:{title:'警报中的三连包',scene:'six',start:113.55,duration:3520,score:48630,combo:11,overflow:1,counts:[5,5,5,2,3,2],
  pieces:[[1,3,.79],[1,1,.56],[1,-1,.32,'vip'],[1,4,.09],[0,2,.62],[0,5,.404,'urgent',2.43],[0,0,.116],[1,5,0,'normal',0,820],[0,1,0,'normal',0,590],[0,3,0,'normal',0,1600],[1,2,0,'normal',0,1880],[0,4,0,'normal',0,2630],[1,5,0,'normal',0,2920]],
  moves:[[2,320,1210,0],[1,1310,1310,1,true],[4,1410,1410,2,true],[5,1470,2170,5],[3,2470,3180,4]],
  marks:[[0,'高峰'],[440,'提起'],[900,'警报'],[1210,'狂热'],[1510,'落章'],[1900,'急件'],[2240,'入柜'],[3240,'再放']]},
 stop:{title:'喘息与急件',scene:'six',start:108.8,duration:12100,score:42160,combo:8,overflow:1,counts:[4,1,4,2,3,3],
  pieces:[[0,0,.437],[0,3,.277,'urgent',2.68],[0,2,.04],[1,4,.41],[1,5,.16],[1,1,0,'normal',0,480]],
  breath:900,moves:[],marks:[[0,'运行'],[900,'停带'],[4300,'加倍'],[6230,'红表'],[6900,'加倍结束'],[10400,'待恢复'],[10950,'恢复'],[11950,'急件']]},
 loss:{title:'漏件与复活',scene:'six',start:98,duration:10200,score:36550,combo:8,overflow:1,counts:[3,2,3,1,4,2],
  pieces:[[1,1,.82],[0,2,.564],[1,3,.53,'urgent',1.58],[0,4,.34],[1,2,.192],[0,1,.054],[1,3,0,'normal',0,9000],[0,2,0,'normal',0,9500]],
  moves:[[2,800,1580,3,false,true]],revive:3000,marks:[[0,'末端'],[760,'警报'],[1280,'拖动'],[1580,'超时'],[1820,'爆仓'],[3060,'复活'],[8400,'停带'],[10000,'重启']]},
 peak:{title:'双带提速',scene:'six',start:88.6,duration:3650,score:31500,combo:7,overflow:0,counts:[2,3,2,3,4,2],
  pieces:[[0,2,.62],[0,0,.37],[0,5,.12],[1,3,.5],[1,1,.245],[1,4,.006],[0,2,0,'normal',0,740],[1,0,0,'normal',0,1450],[0,4,0,'normal',0,1890],[1,3,0,'normal',0,2510],[0,1,0,'normal',0,3020],[1,2,0,'normal',0,3550]],
  moves:[[0,170,880,2],[3,1020,1800,3],[1,2020,2700,0],[4,2810,3510,1]],marks:[[0,'平峰'],[1260,'提速前'],[1500,'入峰'],[1850,'双箭头'],[2740,'放置'],[3540,'连击']]},
 wave:{title:'每日高峰换波',scene:'daily',start:118.5,duration:3520,score:14200,combo:5,overflow:0,counts:[2,3,3,2],
  pieces:[[0,0,.59],[0,2,.315],[0,3,.06],[1,3,.47],[1,1,.19],[0,3,0,'normal',0,790],[1,2,0,'normal',0,410],[1,0,0,'normal',0,1470],[0,2,0,'normal',0,1960],[1,1,0,'normal',0,2700],[0,0,0,'normal',0,3250]],
  moves:[[0,190,780,0],[3,890,1680,3],[1,1890,2590,2],[4,2640,3390,1]],marks:[[0,'第 4 波'],[1400,'翻牌前'],[1610,'翻牌'],[1930,'第 5 波'],[2300,'高峰持续'],[3400,'上架']]},
 flow:{title:'单带充能',scene:'one',start:15,duration:8620,score:1560,combo:11,overflow:0,counts:[1,1,0],
  pieces:[[0,1,.68],[0,0,.4],[0,2,.119],[0,0,0,'normal',0,1700],[0,2,0,'normal',0,4070],[0,1,0,'normal',0,6510]],
  moves:[[0,210,1000,1],[1,2340,3170,0],[2,4300,5160,2],[3,5650,6540,0]],
  marks:[[0,'11 连击'],[1000,'狂热'],[1350,'双线'],[3200,'加倍'],[6580,'发货'],[7850,'尾秒'],[8110,'消退'],[8590,'常态']]}
}
const fixed=n=>Math.round(n*1e6)/1e6
function run(id,s){
 const daily=s.scene==='daily',level=daily?buildDailyLevel(dailyKey).level:getLevel(s.scene==='six'?56:2)
 assert.equal(level.zones,s.counts.length)
 // Replace the random stream and incidental shop events only in this private fixture.
 const prefill=s.counts.map((n,zone)=>({zone,kinds:Array(n).fill('normal')}))
 const game=new Game({...level,prefill,events:[]},12,daily?'daily':'challenge')
 Object.assign(game,{time:s.start,spawnTimer:-1000,score:s.score,combo:s.combo,overflow:s.overflow,packs:level.id===2?1:13})
 const frames=[],events=[],motions=[],dt=10
 let travel=0,prev=null,signature=''
 const markers={}
 function mark(k,t){markers[k+'At']=t}
 for(let t=0;t<=s.duration;t+=dt){
  if(t){
   const play=game.phase==='playing',move=play&&!game.stalled
   const loss=game.overflow,oldScore=game.score
   const existing=game.belt.slice()
   game.update(.01)
   for(const k of ['time','flowLeft','stallLeft'])game[k]=fixed(game[k])
   if(move)travel+=.01/game.beltTime
   if(game.overflow>loss){
    const lost=existing.find(b=>!game.belt.includes(b))
    assert(lost)
    events.push({t,kind:lost.kind==='urgent'?'timeout':'leak',id:lost.id,lane:lost.belt,zone:lost.zone,cost:oldScore-game.score})
    mark('leak',t);markers.leakLane=lost.belt
   }
  }
  if(t===s.revive){
   assert(game.canRevive&&game.revive())
   events.push({kind:'revived',t})
  }
  for(const [i,[belt,zone,progress,kind='normal',urgent,born=0]] of s.pieces.entries()){
   if(t!==born)continue
   game.belt.push({id:i+100,belt,zone,kind,progress,graced:false,dragging:false,revealed:true,scanningLeft:0,
    ...(kind==='urgent'?{urgentLeft:urgent,urgentTotal:Number((game.beltTime*URGENT_RATIO).toFixed(3))}:{})})
  }
  if(t===s.breath){
   assert(game.useProp('breath').ok)
   events.push({kind:'breath',t})
  }
  for(const [i,start,end,zone,auto=false,expired=false] of s.moves){
   const key=i+100
   if(t===start&&!auto){
    const b=game.belt.find(p=>p.id===key);assert(b,id+' missing '+key)
    game.setDragging(key,true)
    motions.push({start,end,zone,id:key,lane:b.belt,progress:fixed(b.progress),row:game.zones[zone].items.length,expired})
   }
   if(t===end&&!expired){
    const b=game.belt.find(p=>p.id===key);assert(b,id+' too late '+key)
    const row=game.zones[zone].items.length
    const result=game.place(key,zone,auto)
    assert(result.accepted)
    const pack=result.packed?game.packEvents.at(-1):null
    events.push({kind:pack?'pack':'land',t,zone,auto,row,id:key,points:result.gain+(pack?.gain||0),gain:result.gain,fast:!!result.fast,combo:game.combo,...(pack?{pack}:{} )})
   }
  }
  const now={score:game.score,combo:game.combo,overflow:game.overflow,packed:game.packs,chain:game.chain,flow:game.inFlow,alarm:game.alert,
   wave:daily?game.dailyWave:0,rate:game.waveRate,boost:game.rushActive,stopped:game.stalled,failed:game.phase==='settled',revived:game.revived,
   clock:!daily&&fixed(game.timeLeft)<=10,inventory:game.propLeft('breath')}
  for(const [k,name,off] of [['flow','flow','flowEnd'],['alarm','warning','clear'],['clock','clock'],['boost','boost'],['wave','wave']]){
   if(prev&&prev[k]!==now[k]){if(now[k])mark(name,t);else if(off)mark(off,t)}
  }
  prev=now
  const sig=JSON.stringify([now,game.belt.map(b=>[b.id,b.dragging]),events.length])
  if(sig===signature)continue
  signature=sig
  frames.push({t,...now,...markers,travel:fixed(travel),seconds:fixed(daily?game.time:game.timeLeft),flowLeft:fixed(game.flowLeftTime),pauseLeft:fixed(game.stallLeft),beltTime:fixed(game.beltTime),
   counts:game.zones.map(z=>z.items.length),
   boxes:game.belt.map(b=>({id:b.id,l:b.belt,col:b.zone,p:fixed(b.progress),drag:b.dragging,...(b.kind==='urgent'?{urgent:fixed(b.urgentLeft),urgentTotal:b.urgentTotal}:{})}))})
 }
 const {title,duration,scene,marks}=s
 return {title,duration,scene,marks,events,frames,motions,mode:game.mode,level:level.id,goal:level.targetScore,limit:game.overflowLimit}
}
const data=Object.fromEntries(Object.entries(scripts).map(([id,s])=>[id,run(id,s)]))
if(require.main===module){
 for(const [id,v] of Object.entries(data))console.log(id,v.frames.length,v.events.map(e=>[e.t,e.kind,e.points||-e.cost||0]),v.frames.at(-1).score)
 fs.writeFileSync(path.join(__dirname,'tracks.json'),JSON.stringify(data,null,2)+'\n')
}
module.exports={dailyKey,scripts,data}
