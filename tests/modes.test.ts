import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../assets/scripts/core/game';
import { LEVELS, getLevel, RELAX_TIERS, relaxLevel } from '../assets/scripts/core/levels';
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
  const g=eventGame(7,30),west=g.zones[1],south=g.zones[2];
  for(const z of [west,south])z.items=[item(z.index,'fragile')];
  g.update(.01);
  assert.equal(g.urgeRemaining(1),9.99);
  assert.equal(g.rescueProgress(west),2*g.rescueProgress(south));
  assert.ok(g.wrap(1).ok);
  for(let i=0;i<41;i++)g.update(.01);
  assert.ok(!isLocked(west)&&isLocked(south)&&g.isUrged(1));
});

test('B39 抛锚小车到期时喘息及加倍按各自时间继续，急件冻结',()=>{
  const g=eventGame(99,117);
  g.belt.push({...item(0,'urgent'),urgentLeft:2.65,urgentTotal:2.65});
  assert.ok(g.useProp('breath').ok);
  g.update(.01);
  assert.equal(g.breakdownAge,0);
  for(let i=0;i<301;i++)g.update(.01);
  assert.equal(g.breakdownAge,null);
  assert.ok(g.stallLeftTime>6&&g.stallLeftTime<7&&g.flowLeftTime>2&&g.flowLeftTime<3);
  assert.equal(g.belt[0].urgentLeft,2.65);
});

test('B39 团购仅在实际发货时标记，空列锁列无补发，清仓无团购签',()=>{
  for(const state of ['stock','empty','locked','clear']) {
    const g=eventGame(99,129);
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
      if(i===hz*7)assert.ok(g.stalled&&!g.inFlow);
      if(i===hz*11)assert.ok(!g.stalled&&!g.inFlow);
    }
    assert.equal(g.score,0);
  }
});
