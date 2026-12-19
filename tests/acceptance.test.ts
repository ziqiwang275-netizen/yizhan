import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BOT_PROFILES, botErrorRng, simulate, simulateGame } from '../assets/scripts/core/bot';
import { buildDailyLevel } from '../assets/scripts/core/daily';
import { Game } from '../assets/scripts/core/game';
import { LEVELS } from '../assets/scripts/core/levels';
import { FACILITIES, computeStationBuffs, emptyFacilities } from '../assets/scripts/core/meta';
import {
  recommendUpgrade, grantRunMetaRewards, loadSave, recordDailyEndless, setStorageBackend, todayKey,
} from '../assets/scripts/platform/storage';

function fresh() {
  const entries = new Map<string, string>();
  setStorageBackend({
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key),
  });
  return loadSave();
}

test('P08.2 经营建议按章节与等级调整，保留玩家余额和自主选择', () => {
  const save = fresh();
  const advance = (stage:number) => {
    for(let i=1;i<stage;i++) save.records[i]={grade:'S',stars:3,bestScore:50000};
  };
  assert.equal(recommendUpgrade(save)?.id,'shelf');
  save.facilities.shelf=1;
  assert.equal(recommendUpgrade(save)?.id,'conveyor');
  advance(11);
  assert.equal(recommendUpgrade(save,'scanner')?.id,'packTable');
  advance(14);
  assert.equal(recommendUpgrade(save)?.id,'scanner');
  advance(21);
  assert.equal(recommendUpgrade(save)?.id,'conveyor');
  advance(31);
  save.cash=1350;
  const before=structuredClone(save);
  assert.deepEqual(recommendUpgrade(save),{id:'clerk',name:'雇佣店员',saving:true,cost:2000,targeted:false});
  assert.deepEqual(save,before);
  save.cash=2000;
  assert.equal(recommendUpgrade(save)?.saving,false);
  save.facilities.clerk=1;
  save.facilities.conveyor=save.facilities.scanner=save.facilities.packTable=2;
  assert.equal(recommendUpgrade(save)?.id,'basket');
  advance(41);
  assert.equal(recommendUpgrade(save)?.id,'scanner');
  save.facilities.scanner=3;
  assert.equal(recommendUpgrade(save)?.id,'conveyor');
  assert.equal(recommendUpgrade(save,'basket')?.id,'basket');
  advance(51);
  save.facilities.basket=1;
  assert.equal(recommendUpgrade(save)?.id,'clerk');
  advance(71);
  assert.equal(recommendUpgrade(save)?.id,'shelf');
  for (const f of FACILITIES) save.facilities[f.id]=f.maxLevel;
  assert.equal(recommendUpgrade(save,'clerk'),null);
});

test('P08.2 按真实漏件、积压、分差和爆仓推荐六种设施，跳过挂机、已过关和复活前积压',()=>{
  const build=()=>{
    const g=new Game({...LEVELS[39],events:[]},19);
    g.manualHandled=1;
    return g;
  };
  const parcel=(id:number,kind:'normal'|'obscured'|'large')=>({
    id,kind,zone:0,progress:.2,belt:0,dragging:false,graced:false,revealed:kind!=='obscured',scanningLeft:0,
  });
  const near=build();
  near.score=11159;near.end();
  assert.equal(near.upgradeNeed(),'shelf');
  const hidden=build();
  for(let i=0;i<2;i++)hidden.belt.push({...parcel(i,'obscured'),progress:1});
  hidden.update(.01);hidden.end();
  assert.equal(hidden.upgradeNeed(),'scanner');
  const large=build();
  for(let i=0;i<3;i++){
    large.belt.push({...parcel(300+i,'large'),zone:i+1});
    assert.ok(large.place(300+i,i+1).accepted);
  }
  large.end();assert.equal(large.upgradeNeed(),'packTable');
  for(const kind of ['normal','large'] as const){
    const g=build();g.time=69;
    for(let i=0;i<4;i++)g.belt.push(parcel(300+i,kind));
    g.update(.01);g.end();
    assert.equal(g.upgradeNeed(),kind==='normal'?'clerk':'conveyor');
  }
  const spill=build();spill.score=12000;spill.overflow=spill.overflowLimit;
  for(let i=0;i<4;i++)spill.belt.push(parcel(300+i,'normal'));
  spill.update(.01);
  assert.equal(spill.upgradeNeed(),'basket');
  assert.ok(spill.revive());spill.score=0;spill.end();
  assert.equal(spill.upgradeNeed(),undefined);
  const idle=build();idle.manualHandled=0;idle.score=11159;idle.end();
  assert.equal(idle.upgradeNeed(),undefined);
  const win=build();win.score=12000;win.end();
  assert.equal(win.upgradeNeed(),undefined);
});

test('P08 · 99 关全满设施挂机不发奖励，即使店员打过分数线也不能过关', () => {
  const data = fresh();
  const levels = emptyFacilities();
  for (const f of FACILITIES) levels[f.id] = f.maxLevel;
  const buffs = computeStationBuffs(levels);
  let crossed = 0;
  for (const level of LEVELS) {
    const game = new Game(level, 410000 + level.id, 'challenge', buffs);
    for (let tick=0; tick<=level.duration*60 && !game.settlement; tick++) game.update(1/60);
    const s = game.settlement!;
    assert.ok(s);
    assert.deepEqual([s.manualHandled, s.cleared, s.grade, s.stars], [0, false, 'C', 0]);
    if (s.score >= level.targetScore * .6) crossed++;
    const before = structuredClone(data);
    const result = grantRunMetaRewards(data, level.chapter, level.id, s, game.manualKinds);
    assert.equal(result.cashEarned, 0);
    assert.deepEqual(data, before);
  }
  assert.ok(crossed > 0);
});

test('P08.3 模拟失误在连续存档的大种子下可复现，首个随机数分散且符合各档设定', () => {
  for (const start of [410000, 3470031]) {
    const first = new Set<number>();
    const misses = BOT_PROFILES.map(() => 0);
    for (let sample = 0; sample < 200; sample++) {
      for (const level of LEVELS) {
        const seed = start + sample * 10000 + level.id * 100;
        const rng = botErrorRng(seed);
        const r = rng.next();
        const replay = botErrorRng(seed);
        assert.equal(r, replay.next());
        assert.equal(rng.next(), replay.next());
        first.add(r);
        BOT_PROFILES.forEach((p, i) => { if (r < p.errorRate) misses[i]++; });
      }
    }
    const count = 200 * LEVELS.length;
    assert.ok(first.size > count * .99);
    BOT_PROFILES.forEach((p, i) => assert.ok(Math.abs(misses[i] / count - p.errorRate) < .01));
  }
});

test('P08 · 连续存档模拟和原单局结果一致，图鉴使用手动处理的实际类型', () => {
  for (const id of [1, 11, 40, 51, 99]) {
    const level = LEVELS[id - 1];
    const game = simulateGame(level, BOT_PROFILES[1], 888);
    assert.deepEqual(game.settlement, simulate(level, BOT_PROFILES[1], 888));
    assert.ok(game.manualKinds.size > 0);
    const result = grantRunMetaRewards(fresh(), level.chapter, id, game.settlement!, game.manualKinds);
    assert.ok(result.unlockedCodex.length > 0 && result.unlockedCodex.length <= 2);
    for (const entry of result.unlockedCodex) assert.ok(game.manualKinds.has(entry.kind));
  }
});

test('P08 · 连续七天每日挑战，挂机不占次数，第三次同分衰减且不重复发破纪录奖', () => {
  const data = fresh();
  let record = 0;
  for (let i=1; i<=7; i++) {
    const day = new Date(2026, 0, i, 12);
    const { level, seed } = buildDailyLevel(todayKey(day));
    const idle = simulateGame(level, {...BOT_PROFILES[0], delay: Infinity}, seed, 'daily');
    const empty = recordDailyEndless(data, idle.settlement!, idle.manualKinds, day);
    assert.deepEqual([empty.attemptsToday, empty.cashEarned, empty.todayBest, empty.allTimeBest], [0, 0, 0, record]);
    const game = simulateGame(level, BOT_PROFILES[1], seed, 'daily');
    const result = game.settlement!;
    const amount = Math.min(420, 80 + Math.floor(result.score / 40));
    record = Math.max(record, result.score);
    for (let attempt=1; attempt<=3; attempt++) {
      const reward = recordDailyEndless(data, result, game.manualKinds, day);
      assert.equal(reward.attemptsToday, attempt);
      assert.equal(reward.isNewDailyBest, attempt === 1);
      assert.equal(reward.cashEarned, attempt<3 ? amount : Math.round(amount/2));
      assert.equal(reward.allTimeBest, record);
      assert.deepEqual(loadSave(), data);
    }
  }
});
