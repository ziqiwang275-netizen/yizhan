/**
 * 局外循环（驿站升级 / 每日任务 / 7 日签到 / 30 种图鉴）与局内设施增益单元测试。
 */

import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { buildDailyLeaderboard, dailyRankTier } from '../assets/scripts/core/daily';
import { Game } from '../assets/scripts/core/game';
import { getLevel } from '../assets/scripts/core/levels';
import {
  CODEX_ENTRIES,
  calcRunCash,
  computeStationBuffs,
  emptyFacilities,
  totalMaxUpgradeCost,
  upgradeCost,
} from '../assets/scripts/core/meta';
import { occupiedSlots } from '../assets/scripts/core/shelf';
import type { LevelConfig, Settlement } from '../assets/scripts/core/types';
import {
  canCheckInToday,
  claimCheckIn,
  claimDailyTask,
  ensureDailyEndlessToday,
  grantRunMetaRewards,
  hasClaimableDailyTask,
  loadSave,
  recordDailyEndless,
  setStorageBackend,
  unlockCodexFromKinds,
  upgradeFacility,
  type KVBackend,
} from '../assets/scripts/platform/storage';

function memKV(): KVBackend {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => {
      m.set(k, v);
    },
    removeItem: (k) => {
      m.delete(k);
    },
  };
}

function fakeLevel(over: Partial<LevelConfig> = {}): LevelConfig {
  return {
    id: 1,
    chapter: 1,
    type: 'normal',
    duration: 60,
    zones: 2,
    slotsPerZone: 3,
    spawnInterval: 1.0,
    rescueInterval: 6,
    targetScore: 100,
    packageMix: { normal: 1 },
    waves: [],
    events: [],
    ...over,
  };
}

function fakeSettlement(over: Partial<Settlement> = {}): Settlement {
  return {
    score: 500,
    grade: 'A',
    stars: 2,
    cleared: true,
    failed: false,
    maxCombo: 16,
    overflow: 0,
    placed: 20,
    wrong: 0,
    rejected: 0,
    packs: 5,
    maxChain: 2,
    placeScore: 200,
    packScore: 300,
    duration: 30,
    propsUsed: { breath: 0, clear: 0, helper: 0 },
    shortfall: 0,
    packsNeeded: 0,
    ...over,
  };
}

describe('局外经济与设施公式（core/meta.ts）', () => {
  it('6 项设施全部升满总成本严格对齐策划案 5.3（37,337 钞票）', () => {
    assert.equal(totalMaxUpgradeCost(), 37337);
    assert.equal(upgradeCost('shelf', 0), 500);
    assert.equal(upgradeCost('shelf', 3), null);
    assert.equal(upgradeCost('basket', 1), 3000);
  });

  it('单局钞票公式对齐 6.2 且第 3 次起重复通关 ×0.5', () => {
    assert.equal(calcRunCash(1, 'C', 0), 100);
    assert.equal(calcRunCash(1, 'B', 0), 150);
    assert.equal(calcRunCash(1, 'A', 0), 200);
    assert.equal(calcRunCash(1, 'S', 0), 300);
    assert.equal(calcRunCash(3, 'A', 0), 260);
    assert.equal(calcRunCash(6, 'S', 0), 525);
    assert.equal(calcRunCash(1, 'A', 1), 200);
    assert.equal(calcRunCash(1, 'A', 2), 100, '第 3 次通关起钞票减半');
  });

  it('30 种包裹图鉴结构完整（普通 8 / 特殊 12 / 奇葩 10，合计 600 好评）', () => {
    assert.equal(CODEX_ENTRIES.length, 30);
    assert.equal(CODEX_ENTRIES.filter((e) => e.category === 'normal').length, 8);
    assert.equal(CODEX_ENTRIES.filter((e) => e.category === 'special').length, 12);
    assert.equal(CODEX_ENTRIES.filter((e) => e.category === 'weird').length, 10);
    const totalPraise = CODEX_ENTRIES.reduce((s, e) => s + e.rewardPraise, 0);
    assert.equal(totalPraise, 600);
  });
});

describe('局外设施增益接入局内（core/game.ts）', () => {
  function addParcel(g: Game, kind: 'normal' | 'large', zone = 0) {
    const id = 7000 + g.placed + g.belt.length;
    g.belt.push({ id, kind, zone, progress: .2, belt: 0, dragging: false, graced: false,
      revealed: true, scanningLeft: 0 });
    return id;
  }

  it('P04 货架逐级增加打包分，格数、预填、打包频率和 6 秒打包链不变', () => {
    for (const shelf of [0, 1, 2, 3]) {
      const buffs = computeStationBuffs({ ...emptyFacilities(), shelf });
      for (const id of [1, 3, 8, 60]) {
        const level = getLevel(id)!;
        const g = new Game(level, 7, 'challenge', buffs);
        assert.equal(g.slotsPerZone, level.slotsPerZone);
        assert.equal(g.zones[0].items.length, level.prefill![0].kinds.length);
      }
      const g = new Game(fakeLevel({ spawnInterval: 99 }), 7, 'challenge', buffs);
      for (let i = 0; i < 3; i++) g.place(addParcel(g, 'normal'), 0);
      assert.equal(g.packScore, 100 + 5 * shelf);
      g.update(6.1);
      for (let i = 0; i < 3; i++) g.place(addParcel(g, 'normal'), 0);
      assert.equal(g.packs, 2);
      assert.equal(g.chain, 1);
    }
  });

  it('P04 传送带只削减额外速度，原波次提示保留，双带积压解除后恢复', () => {
    const level = fakeLevel({ chapter: 6, belts: 2, waves: [{ at: 0, rate: 1 }, { at: .5, rate: 1.4 }] });
    for (let conveyor = 0; conveyor <= 5; conveyor++) {
      const buffs = computeStationBuffs({ ...emptyFacilities(), conveyor });
      const g = new Game(level, 7, 'challenge', buffs);
      assert.equal(g.spawnInterval, 1);
      g.time = 31;
      assert.ok(Math.abs(g.waveRate - (1.4 - conveyor * .04)) < 1e-8);
      assert.ok(g.rushActive);
      const peak = g.spawnInterval;
      for (let i = 0; i < 3; i++) addParcel(g, 'normal');
      assert.ok(Math.abs(g.spawnInterval - (1 + .065 * conveyor) / 1.4) < 1e-8);
      g.belt.shift();
      assert.equal(g.spawnInterval, peak);
    }
  });

  it('P04 扫码概率逐级提升，同种子出件和分区不随升级改变', () => {
    const level = fakeLevel({ packageMix: { obscured: .8, normal: .2 }, spawnInterval: 1 });
    const sets = Array.from({ length: 6 }, (_, scanner) => {
      const buffs = computeStationBuffs({ ...emptyFacilities(), scanner });
      assert.ok(Math.abs(buffs.autoRevealChance - scanner * .15) < 1e-8);
      const g = new Game(level, 37, 'challenge', buffs);
      for (let i = 0; i < 6; i++) g.update(1);
      return g.belt;
    });
    for (const belt of sets) {
      assert.deepEqual(belt.map(p => [p.kind, p.zone]), sets[0].map(p => [p.kind, p.zone]));
    }
    for (let i = 1; i < sets.length; i++) {
      assert.ok(sets[i-1].every((p, j) => !p.revealed || sets[i][j].revealed));
    }
  });

  it('P04 有高峰的关卡保留传送带打包与续链补偿，平速关不改变打包分', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), conveyor: 5 });
    for (const waves of [[], [{ at: 0, rate: 1 }, { at: .5, rate: 1.4 }]]) {
      const g = new Game(fakeLevel({ spawnInterval: 99, waves }), 7, 'challenge', buffs);
      for (let i = 0; i < 3; i++) g.place(addParcel(g, 'normal'), 0);
      assert.equal(g.packScore, waves.length ? 125 : 100);
      g.update(7);
      for (let i = 0; i < 3; i++) g.place(addParcel(g, 'normal'), 0);
      assert.equal(g.chain, waves.length ? 2 : 1);
    }
  });

  it('扫码枪升级使遮挡件出场自动显形', () => {
    const buffs = { ...computeStationBuffs(emptyFacilities()), autoRevealChance: 1.0 };
    const g = new Game(fakeLevel({ packageMix: { obscured: 1 }, spawnInterval: 0.5 }), 7, 'challenge', buffs);
    g.update(0.6);
    assert.equal(g.belt.length, 1);
    assert.equal(g.belt[0].kind, 'obscured');
    assert.equal(g.belt[0].revealed, true);
  });

  it('P04 大件始终占两格，两件大件同包只加成一次，货架加成相加', () => {
    for (const packTable of [0, 1, 2, 3]) {
      const buffs = computeStationBuffs({ ...emptyFacilities(), packTable, shelf: 3 });
      const g = new Game(fakeLevel({ slotsPerZone: 4, spawnInterval: 99 }), 7, 'challenge', buffs);
      g.place(addParcel(g, 'large'), 0);
      assert.equal(occupiedSlots(g.zones[0]), 2);
      const r = g.place(addParcel(g, 'large'), 0);
      assert.equal(r.packGain, Math.round(100 * 4 / 3 * (1.15 + .1 * packTable)));
      const normal = new Game(fakeLevel(), 7, 'challenge', buffs);
      for (let i = 0; i < 3; i++) normal.place(addParcel(normal, 'normal'), 0);
      assert.equal(normal.packScore, 115);
      const last = new Game(fakeLevel({ spawnInterval: 99 }), 7, 'challenge', buffs);
      for (let i = 0; i < 2; i++) last.place(addParcel(last, 'normal'), 0);
      addParcel(last, 'large');
      assert.ok(last.useProp('helper').ok);
      last.update(.01);
      assert.equal(last.packScore, 115 + 10 * packTable);
    }
  });

  it('P04 店员按间隔自动分拣普通件，贡献连击，不处理特殊件和手中件，不享受极速', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), clerk: 3 }); // 1.8s
    const g = new Game(fakeLevel({ slotsPerZone: 5, spawnInterval: 99 }), 7, 'challenge', buffs);
    g.belt.push(
      { id: 801, kind: 'fragile', zone: 0, progress: 0.2, belt: 0, dragging: false, graced: false, revealed: true, scanningLeft: 0 },
      { id: 802, kind: 'normal', zone: 1, progress: 0.2, belt: 0, dragging: false, graced: false, revealed: true, scanningLeft: 0 },
    );
    g.setDragging(802, true);
    g.update(1.9);
    assert.equal(g.placed, 0);
    g.setDragging(802, false);
    g.update(.01);
    assert.equal(g.zones[0].items.length, 0, '店员不处理易碎件');
    assert.equal(g.zones[1].items.length, 1, '店员应自动上架普通件');
    assert.equal(g.combo, 1);
    assert.equal(g.fastPlacements, 0);
    assert.equal(g.placeScore, 10);
    addParcel(g, 'normal');
    g.update(1.79);
    assert.equal(g.placed, 1);
    g.update(.02);
    assert.equal(g.combo, 2);
  });

  it('P04 店员和手动分拣共用连击里程碑，店员不领取极速奖励', () => {
    for (const [clerk, interval] of [[1, 4], [2, 2.5], [3, 1.8]]) {
      const buffs = computeStationBuffs({ ...emptyFacilities(), clerk });
      const g = new Game(fakeLevel({ spawnInterval: 99 }), 7, 'challenge', buffs);
      for (let i = 0; i < 11; i++) g.place(addParcel(g, 'normal'), 0);
      addParcel(g, 'normal');
      g.update(interval);
      assert.equal(g.maxCombo, 12);
      assert.ok(g.inFlow);
      assert.equal(g.fastPlacements, 11);
      assert.equal(g.packs, 4);
    }
  });

  it('P04 店员就绪时不在出件帧拿走唯一普通件，未拖动则稍后接手', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), clerk: 3 });
    const g = new Game(fakeLevel({ spawnInterval: 2 }), 7, 'challenge', buffs);
    for (let i = 0; i < 42; i++) g.update(.05);
    assert.equal(g.belt.length, 1);
    assert.equal(g.placed, 0);
    for (let i = 0; i < 8; i++) g.update(.05);
    assert.equal(g.placed, 1);
  });

  it('容错篮把溢出失败上限扩至 5，但 S 级仍严格要求溢出 ≤1', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), basket: 2 });
    const g = new Game(fakeLevel({ duration: 10, targetScore: 100, spawnInterval: 99 }), 7, 'challenge', buffs);
    assert.equal(g.overflowLimit, 5);
    g.overflow = 2;
    assert.equal(g.alert, false);
    for (let i = 0; i < 3; i++) g.place(addParcel(g, 'normal'), 0);
    assert.equal(g.packScore, 200, '不能因容错篮推迟溢出加倍');
    g.score = 9999;
    g.update(10.1);
    assert.equal(g.phase, 'settled');
    assert.equal(g.settlement!.failed, false, '溢出 2 不触发失败');
    assert.equal(g.settlement!.grade, 'A', '溢出 2 不可拿 S（S 级要求溢出 ≤1）');
  });
});

describe('局外存档闭环（platform/storage.ts）', () => {
  beforeEach(() => {
    setStorageBackend(memKV());
  });

  it('设施升级扣钞票并持久化，余额不足或满级时拒绝', () => {
    const save = loadSave();
    save.cash = 1000;
    assert.equal(upgradeFacility(save, 'shelf').ok, true);
    assert.equal(save.facilities.shelf, 1);
    assert.equal(save.cash, 500);
    // 升 2 级需要 800 钞票，余额 500 应拒绝
    const fail = upgradeFacility(save, 'shelf');
    assert.equal(fail.ok, false);
    assert.equal(fail.reason, 'insufficient_cash');
    assert.equal(loadSave().facilities.shelf, 1);
  });

  it('每日任务推进、领取与跨日重置', () => {
    const save = loadSave();
    const day1 = new Date(2026, 11, 9);
    const day2 = new Date(2026, 11, 10);

    grantRunMetaRewards(save, 1, 1, fakeSettlement({ maxCombo: 16, overflow: 0 }), ['normal'], day1);
    assert.equal(hasClaimableDailyTask(save, day1), true);
    assert.equal(claimDailyTask(save, 'combo15', day1), 200);
    assert.equal(claimDailyTask(save, 'combo15', day1), 0, '不可重复领取');
    assert.equal(claimDailyTask(save, 'zeroOverflow', day1), 200);
    assert.equal(claimDailyTask(save, 'runs3', day1), 0, '仅完成 1 局不可领 runs3');

    // 跨日重置
    assert.equal(hasClaimableDailyTask(save, day2), false);
    assert.equal(save.dailyTasks.progress.runs3, 0);
  });

  it('7 日循环签到：断签不重置、第 7 天给 50 好评、第 8 天循环回第 1 天', () => {
    const save = loadSave();
    const expectedCash = [100, 150, 200, 250, 300, 400];
    for (let i = 0; i < 6; i++) {
      // 刻意跳 2 天模拟断签
      const d = new Date(2026, 11, 1 + i * 2);
      assert.equal(canCheckInToday(save, d), true);
      const rw = claimCheckIn(save, d);
      assert.equal(rw?.currency, 'cash');
      assert.equal(rw?.amount, expectedCash[i]);
      assert.equal(canCheckInToday(save, d), false);
    }
    const day7 = new Date(2026, 11, 20);
    const r7 = claimCheckIn(save, day7);
    assert.equal(r7?.currency, 'praise');
    assert.equal(r7?.amount, 50);
    assert.equal(save.praise, 50);

    const day8 = new Date(2026, 11, 21);
    const r8 = claimCheckIn(save, day8);
    assert.equal(r8?.day, 1);
    assert.equal(r8?.amount, 100);
  });

  it('图鉴按局内遭遇类型解锁并自动发放 +20 好评且不重复', () => {
    const save = loadSave();
    const first = unlockCodexFromKinds(save, ['normal', 'large'], 2);
    assert.equal(first.length, 2);
    assert.equal(save.praise, 40);
    assert.equal(save.codexUnlocked.length, 2);

    const second = unlockCodexFromKinds(save, ['large'], 2);
    assert.ok(second.every((e) => e.kind === 'large'));
    // 再次用相同类型直到该类型全解锁后不再重复发放
    const again = unlockCodexFromKinds(save, ['large'], 5);
    assert.equal(again.length, 0);
  });

  it('每日无尽爆单榜：确定性 NPC 榜单合并排序、刷新纪录与跨日重置', () => {
    const save = loadSave();
    const day1 = new Date(2026, 11, 10);
    const day2 = new Date(2026, 11, 11);

    // 未出战时榜单稳定填满 Top 10 NPC 且 playerRank=null
    const emptyA = buildDailyLeaderboard('2026-12-10', 0);
    const emptyB = buildDailyLeaderboard('2026-12-10', 0);
    assert.deepEqual(emptyA.rows, emptyB.rows);
    assert.equal(emptyA.playerRank, null);
    assert.equal(emptyA.rows.length, 10);

    // 第 1 局 50000 分：记录今日最佳与历史最高
    const r1 = recordDailyEndless(save, fakeSettlement({ score: 50000, duration: 72, maxCombo: 18 }), ['normal', 'vip'], day1);
    assert.equal(r1.isNewDailyBest, true);
    assert.equal(r1.isNewAllTimeBest, true);
    assert.ok(r1.cashEarned > 0);
    assert.equal(save.dailyEndless.today.bestScore, 50000);
    assert.equal(save.dailyEndless.allTime.bestScore, 50000);

    // 合并排行榜后玩家进入 Top 10 且排名合法
    const board1 = buildDailyLeaderboard('2026-12-10', 50000, 72, 18);
    assert.equal(board1.rows.length, 10);
    assert.ok(board1.playerRank !== null && board1.playerRank >= 1 && board1.playerRank <= 10);
    assert.equal(dailyRankTier(50000).name, '黄金站长');
    assert.equal(dailyRankTier(220000).name, '传说爆单王');

    // 当日第 2 局刷出 360000 分：登顶第 1 名并获刷新纪录额外钞票
    const r2 = recordDailyEndless(save, fakeSettlement({ score: 360000, duration: 165, maxCombo: 45 }), ['normal'], day1);
    assert.equal(r2.isNewDailyBest, true);
    assert.equal(r2.isNewAllTimeBest, true);
    const topBoard = buildDailyLeaderboard('2026-12-10', 360000, 165, 45);
    assert.equal(topBoard.playerRank, 1);
    assert.equal(topBoard.gapToNext, 0);

    // 跨日后今日纪录清零，但历史最高保留
    const nextDayToday = ensureDailyEndlessToday(save, day2);
    assert.equal(nextDayToday.bestScore, 0);
    assert.equal(nextDayToday.attempts, 0);
    assert.equal(save.dailyEndless.allTime.bestScore, 360000);
  });
});
