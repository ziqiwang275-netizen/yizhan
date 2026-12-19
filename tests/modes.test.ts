import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../assets/scripts/core/game';
import { BOT_PROFILES, simulate } from '../assets/scripts/core/bot';
import { computeStationBuffs } from '../assets/scripts/core/meta';
import { CHAPTER_1, LEVELS, getLevel, RELAX_TIERS, relaxLevel } from '../assets/scripts/core/levels';
import { TUNING } from '../assets/scripts/core/tuning';
import { buildDailyLevel } from '../assets/scripts/core/daily';
import { isLocked } from '../assets/scripts/core/shelf';
import type { Package } from '../assets/scripts/core/types';
import { collectDispatch } from '../assets/scripts/view/clayMotion';

function item(zone:number,kind:Package['kind']='normal'):Package {
  return {id:500+zone,zone,kind,belt:0,progress:0,dragging:false,graced:false,revealed:true,scanningLeft:0};
}

function eventGame(id:number,at:number) {
  const level=getLevel(id)!;
  const g=new Game({...level,events:level.events.filter(e=>Math.abs(e.at*level.duration-at)<.001)},19);
  assert.equal(g.level.events.length,1);
  g.time=at-.01;
  return g;
}

test('P03 首章总时长 510 秒，校准表保留闯关目标分，两次高峰后均有缓冲',()=>{
  assert.equal(CHAPTER_1.reduce((sum,l)=>sum+l.duration,0),510);
  for(const level of CHAPTER_1) {
    assert.equal(TUNING[level.id].targetScore,level.targetScore);
    assert.ok(Math.abs(Object.values(level.packageMix).reduce((sum,w)=>sum+w,0)-1)<1e-9);
  }
  for(const id of [4,8]) {
    const peak=getLevel(id)!,rest=getLevel(id+1)!;
    assert.ok(rest.targetScore<peak.targetScore);
    assert.ok(rest.spawnInterval>=peak.spawnInterval);
    assert.ok(Math.max(...rest.waves.map(w=>w.rate))<Math.max(...peak.waves.map(w=>w.rate)));
  }
});

test('P03 只有第 4、8、10 关提示首章高峰，各波之间恢复正常',()=>{
  for(const level of CHAPTER_1) {
    const g=new Game(level);
    const active=level.waves.filter(w=>{
      g.time=level.duration*w.at+.001;
      return g.rushActive;
    });
    const expected=level.id===10?[.22,.56,.8]:level.id===8?[.28,.72]:level.id===4?[.3,.74]:[];
    assert.deepEqual(active.map(w=>w.at),expected,`第 ${level.id} 关`);
  }
});

test('P08.1 单带积压保护只在有效手动处理后分档生效，清到三件即时解除',()=>{
  const level=getLevel(40)!;
  const g=new Game(level,19);
  const base=g.spawnInterval;
  for(let i=0;i<7;i++)g.belt.push({...item(1),id:100+i});
  assert.equal(g.place(100,2).accepted,false);
  assert.equal(g.place(100,1,true).accepted,true);
  assert.equal(g.manualHandled,0);
  assert.equal(g.spawnInterval,base);
  g.belt.push({...item(2),id:107});
  assert.equal(g.place(107,2).accepted,true);
  assert.equal(g.manualHandled,1);
  g.belt.push({...item(2),id:108});
  for(const factor of [1.15,1.15,1.10,1.05,1]){
    assert.ok(Math.abs(g.spawnInterval/base-factor)<1e-9);
    assert.ok(Math.abs(g.beltTime-7*base*factor)<1e-9);
    g.belt.pop();
  }
});

test('P08.1 只影响 31–50 关单带挑战，不改变每日、解压或双带规则',()=>{
  for(const level of LEVELS){
    const g=new Game(level,10);
    const before=g.spawnInterval;
    g.manualHandled=1;
    g.belt.push(item(0),item(1),item(2),item(3));
    const expected=level.id>=31&&level.id<=50?1.05:1;
    assert.ok(Math.abs(g.spawnInterval/before-expected)<1e-9,'L'+level.id);
  }
  for(const mode of ['daily','relax','challenge'] as const){
    const g=new Game({...getLevel(40)!,belts:mode==='challenge'?2:1},18,mode);
    const before=g.spawnInterval;
    g.manualHandled=1;
    g.belt.push(item(0),item(1),item(2),item(3));
    assert.equal(g.spawnInterval,before);
  }
});

test('P08.1 高峰叠加传送带设施最多延长 30%，提示和有效急件计时保持',()=>{
  const level=getLevel(50)!;
  const buffs=computeStationBuffs({shelf:0,conveyor:5,scanner:0,packTable:0,clerk:0,basket:0});
  const g=new Game({...level,events:[]},8,'challenge',buffs);
  g.time=level.duration*.84;
  const peak=level.waves[level.waves.length-1].rate;
  const before=g.spawnInterval;
  assert.ok(Math.abs(before-level.spawnInterval/(1+(peak-1)*.6))<1e-9);
  g.belt.push(item(0),item(1),item(2),item(3),item(4),{...item(2,'urgent'),id:600,urgentLeft:2});
  g.manualHandled=1;
  assert.ok(g.rushActive);
  assert.ok(Math.abs(g.spawnInterval-before*1.15)<1e-9);
  assert.ok(g.spawnInterval<level.spawnInterval/peak*1.30);
  // 满级削峰降至 40% 后，实际第 50 关略低于上限，另用强峰验证限幅。
  const capped=new Game({...level,waves:[{at:0,rate:1.6}]},8,'challenge',buffs);
  capped.belt.push(...g.belt);
  capped.manualHandled=1;
  assert.ok(Math.abs(capped.spawnInterval-level.spawnInterval/1.6*1.30)<1e-9);
  const step=.1/g.beltTime;
  g.update(.1);
  assert.ok(Math.abs(g.beltTravel-step)<1e-9);
  assert.equal(g.belt[5].urgentLeft,1.9);
  g.belt.length=3;
  assert.equal(g.spawnInterval,before);
});

test('P08.1 五个压力关间隔、目标分和 B 线与校准表一致',()=>{
  for(const [id,interval,target] of [[38,1.29,17800],[40,1.32,18600],[45,1.27,21200],[48,1.25,19200],[50,1.27,22200]]){
    const level=getLevel(id)!;
    assert.equal(level.spawnInterval,interval);
    assert.equal(level.targetScore,target);
    assert.equal(TUNING[id].targetScore,target);
    const g=new Game(level,5);
    g.manualHandled=1;
    g.score=target*.6;
    g.end();
    assert.equal(g.settlement?.grade,'B');
  }
});

test('P08.1 无店员新手在五个压力关都有通关机会，仍需操作',()=>{
  const novice=BOT_PROFILES.find(p=>p.name==='新手')!;
  const buffs=computeStationBuffs({shelf:3,conveyor:4,scanner:3,packTable:2,clerk:0,basket:1});
  for(const id of [38,40,45,48,50]){
    let passed=0;
    for(let i=0;i<32;i++){
      if(simulate(getLevel(id)!,novice,900001+i,'challenge',1/60,undefined,buffs).cleared)passed++;
    }
    assert.ok(passed>=10 && passed<32,`L${id} 无店员新手通关 ${passed}/32`);
  }
});

test('P06 章节衔接、教学和双带适应段不叠加长高峰',()=>{
  const ten=getLevel(10)!,eleven=getLevel(11)!;
  assert.equal(eleven.duration,ten.duration);
  assert.ok(eleven.spawnInterval>=ten.spawnInterval && eleven.targetScore<=ten.targetScore);
  const stages=LEVELS.slice(10);
  assert.equal(stages.length,89);
  assert.deepEqual(stages.filter(l=>l.tutorial).map(l=>l.id),[14,24,33,42,51]);
  for(const l of stages) {
    assert.equal(l.belts,l.id<51?1:2);
    assert.equal(TUNING[l.id].targetScore,l.targetScore);
    assert.ok(l.duration>=65 && l.duration<=115 && l.spawnInterval>0);
    assert.equal(l.waves[0].at,0);
    for(const [i,w] of l.waves.entries()){
      assert.ok(w.rate>0 && w.at<1 && (!i || w.at>l.waves[i-1].at));
    }
    if(l.tutorial)assert.ok(l.waves.every(w=>w.at>=.7 || w.rate<1.35));
    if(l.type==='boss')assert.equal(l.waves.filter(w=>w.rate>1).length,3);
  }
});

test('P06 每章两次提速后分别给一关缓冲，终章第 98 关收束',()=>{
  for(let chapter=2;chapter<=10;chapter++){
    for(const pos of [5,chapter===10?7:8]){
      const high=getLevel(10*(chapter-1)+pos)!,low=getLevel(high.id+1)!;
      assert.ok(high.duration>low.duration && high.spawnInterval<low.spawnInterval);
      assert.ok(high.targetScore>low.targetScore);
      assert.ok(Math.max(...high.waves.map(w=>w.rate))>Math.max(...low.waves.map(w=>w.rate)));
    }
  }
});

test('P08.4 双带压力关目标分与原有两次高峰、教学和章末预热一致',()=>{
  const target = new Map([[55,30000],[58,24300],[60,30400],[65,37200],[68,33600],[70,36800],[75,40600],[78,38400],[80,42400],[85,45000],[88,41100],[90,44900],[95,49600],[97,45700],[99,52100]]);
  for(const l of LEVELS.slice(50)){
    const waves=l.waves.filter(w=>w.rate>=1.35);
    if(!target.has(l.id)){
      assert.ok(waves.length<=1);
      continue;
    }
    assert.equal(l.targetScore,target.get(l.id));
    assert.equal(waves.length,2);
    const lead=1;
    const boost=l.chapter<=7?1.03:1.01;
    const boss=l.type==='boss';
    if(boss)assert.deepEqual(l.waves[1],{at:.2,rate:1.22});
    for(const [i,w] of waves.entries()){
      const start=(boss?[.48,.8]:[.26,.7])[i];
      assert.ok(Math.abs((start-w.at)*l.duration-lead)<1e-8);
      const rate=i?1.35+(l.chapter-2)*.01:1.35;
      assert.ok(Math.abs(w.rate-rate*boost)<=.000501);
    }
  }
});

test('P06 独立种子抽检第二章入口和最后两章，普通档不依赖满级设施、道具或复活',()=>{
  const novice=BOT_PROFILES.find(p=>p.name==='新手')!;
  const normal=BOT_PROFILES.find(p=>p.name==='普通')!;
  const buffs=computeStationBuffs({shelf:2,conveyor:3,scanner:2,packTable:2,clerk:1,basket:1});
  const count=(id:number,profile=normal,upgraded=false)=>{
    let passed=0;
    for(let i=0;i<32;i++){
      const s=simulate(getLevel(id)!,profile,42000+i,'challenge',1/60,undefined,upgraded?buffs:undefined);
      if(s.cleared)passed++;
    }
    return passed;
  };
  assert.ok(count(11,novice)>=16);
  for(const id of [80,85,88,90,95,97,99]){
    const base=count(id),growth=count(id,normal,true);
    assert.ok(base>0 && growth>=20 && growth>base,`L${id} 零设施 ${base}，升级后 ${growth}`);
  }
});

test('B39 挑战营业事件总数不变，每日五题同种子重开，解压三档无事件',()=>{
  const events=LEVELS.flatMap(l=>l.events);
  assert.deepEqual(['urge','stall','group'].map(k=>events.filter(e=>e.kind===k).length),[67,63,63]);
  const titles=new Set<string>();
  for(let day=13;day<=17;day++) {
    const open=()=>{
      const {level,seed}=buildDailyLevel('2026-12-'+day);
      assert.equal(level.events.length,0);
      titles.add(level.label!);
      const g=new Game(level,seed,'daily');
      for(let j=0;j<180;j++)g.update(1/60);
      assert.ok(g.belt.length);
      return g.belt;
    };
    assert.deepEqual(open(),open());
  }
  assert.equal(titles.size,5);
  assert.deepEqual(RELAX_TIERS.map(t=>relaxLevel(t.key).events.length),[0,0,0]);
});

test('B39 催件剩余时长独立于锁定，手动加固后仍可见',()=>{
  const g=eventGame(7,getLevel(7)!.duration*.4),west=g.zones[1],south=g.zones[2];
  for(const z of [west,south])z.items=[item(z.index,'fragile')];
  g.update(.01);
  assert.equal(g.urgeRemaining(1),9.99);
  assert.equal(g.rescueProgress(west),2*g.rescueProgress(south));
  assert.ok(g.wrap(1).ok);
  for(let i=0;i<41;i++)g.update(.01);
  assert.ok(!isLocked(west)&&isLocked(south)&&g.isUrged(1));
});

test('B39 抛锚小车到期时喘息及加倍按各自时间继续，急件冻结',()=>{
  const g=eventGame(99,getLevel(99)!.duration*.78);
  g.belt.push({...item(0,'urgent'),urgentLeft:2.65,urgentTotal:2.65});
  assert.ok(g.useProp('breath').ok);
  g.update(.01);
  assert.equal(g.breakdownAge,0);
  for(let i=0;i<301;i++)g.update(.01);
  assert.equal(g.breakdownAge,null);
  assert.ok(g.stallLeftTime>1&&g.stallLeftTime<2&&g.flowLeftTime>2&&g.flowLeftTime<3);
  assert.equal(g.belt[0].urgentLeft,2.65);
});

test('B39 团购仅在实际发货时标记，空列锁列无补发，清仓无团购签',()=>{
  for(const state of ['stock','empty','locked','clear']) {
    const g=eventGame(99,getLevel(99)!.duration*.86);
    const z=g.zones[0];
    z.items=state==='empty'?[]:[item(0),item(0),item(0,state==='locked'?'fragile':'normal')];
    g.score=1860;
    if(state==='clear') assert.ok(g.useProp('clear',0).ok);
    g.update(.01);
    if(state==='locked')assert.ok(g.wrap(0).ok);
    for(let i=0;i<50;i++)g.update(.01);
    if(state==='stock'||state==='clear') {
      assert.equal(g.score,2060);
      assert.equal(g.packEvents.length,1);
      assert.equal(collectDispatch([],g.packEvents[0],0).orderZone,state==='stock'?0:undefined);
    }else {
      assert.equal(g.score,1860);
      assert.equal(g.packEvents.length,0);
    }
  }
});

test('B39 停带跨第二波，20、30、60 Hz 读数和得分一致',()=>{
  for(const hz of [20,30,60]){
    const {level,seed}=buildDailyLevel('2026-12-14');
    const g=new Game(level,seed,'daily');
    g.time=28.6;
    assert.ok(g.useProp('breath').ok);
    for(let i=1;i<=hz*11;i++) {
      g.update(1/hz);
      if(i===hz*2)assert.ok(g.dailyWave===2&&g.stalled&&g.inFlow);
      if(i===hz*5.5)assert.ok(!g.stalled&&g.inFlow);
      if(i===hz*7)assert.ok(!g.stalled&&!g.inFlow);
      if(i===hz*11)assert.ok(!g.stalled&&!g.inFlow);
    }
    assert.equal(g.score,0);
  }
});
