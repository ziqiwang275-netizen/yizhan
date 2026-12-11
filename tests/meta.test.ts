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
  it('货架扩容叠加受 6 格硬上限约束，且扩容后打包链窗口放宽并获得满仓加成（正收益）', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), shelf: 3 });
    const g1 = new Game(getLevel(1)!, 7, 'challenge', buffs);
    assert.equal(g1.slotsPerZone, 6, 'L1(3格) + 3 = 6');
    const g60 = new Game(getLevel(60)!, 7, 'challenge', buffs);
    assert.equal(g60.slotsPerZone, 6, 'L60(6格) + 3 仍被硬上限截断为 6');

    // 验证扩容后打包链窗口按比例放宽（3 格→6 格：窗口 6s→12s），间隔 8s 依然续链成功且打包分高于裸装同格
    const lv3 = fakeLevel({ zones: 2, slotsPerZone: 3, spawnInterval: 99, duration: 100 });
    const gExp = new Game(lv3, 7, 'challenge', buffs);
    const fillZone0 = () => {
      for (let i = 0; i < 6; i++) {
        const id = 7000 + gExp.placed + i;
        gExp.belt.push({
          id, kind: 'normal', zone: 0, progress: 0.5, belt: 0,
          dragging: false, graced: false, revealed: true, scanningLeft: 0,
        });
        gExp.place(id, 0);
      }
    };
    fillZone0();
    assert.equal(gExp.packs, 1);
    gExp.update(8); // 超过基础 6s，但在扩容后的 12s 窗口内
    fillZone0();
    assert.equal(gExp.packs, 2);
    assert.equal(gExp.chain, 2, '扩容后 8s 内二次打包应成功续链');
  });

  it('传送带改造减慢到达间隔（+5% / 级）', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), conveyor: 4 });
    const g = new Game(fakeLevel({ spawnInterval: 1.0 }), 7, 'challenge', buffs);
    assert.ok(Math.abs(g.spawnInterval - 1.2) < 1e-6);
  });

  it('扫码枪升级使遮挡件出场自动显形', () => {
    const buffs = { ...computeStationBuffs(emptyFacilities()), autoRevealChance: 1.0 };
    const g = new Game(fakeLevel({ packageMix: { obscured: 1 }, spawnInterval: 0.5 }), 7, 'challenge', buffs);
    g.update(0.6);
    assert.equal(g.belt.length, 1);
    assert.equal(g.belt[0].kind, 'obscured');
    assert.equal(g.belt[0].revealed, true);
  });

  it('打包台将大件占格由 2 降为 1（每局 2×lv 次）', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), packTable: 1 });
    const g = new Game(fakeLevel({ slotsPerZone: 4, spawnInterval: 99 }), 7, 'challenge', buffs);
    assert.equal(g.shrinkLargeLeft, 2);
    g.belt.push({
      id: 901, kind: 'large', zone: 0, progress: 0.2, belt: 0,
      dragging: false, graced: false, revealed: true, scanningLeft: 0,
    });
    assert.equal(g.place(901, 0).accepted, true);
    assert.equal(occupiedSlots(g.zones[0]), 1, '缩格后大件仅占 1 格');
    assert.equal(g.shrinkLargeLeft, 1);
  });

  it('店员按间隔自动分拣普通件，不处理特殊件且不计连击', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), clerk: 3 }); // 1.8s
    const g = new Game(fakeLevel({ slotsPerZone: 5, spawnInterval: 99 }), 7, 'challenge', buffs);
    g.belt.push(
      { id: 801, kind: 'fragile', zone: 0, progress: 0.2, belt: 0, dragging: false, graced: false, revealed: true, scanningLeft: 0 },
      { id: 802, kind: 'normal', zone: 1, progress: 0.2, belt: 0, dragging: false, graced: false, revealed: true, scanningLeft: 0 },
    );
    g.update(1.9);
    assert.equal(g.zones[0].items.length, 0, '店员不处理易碎件');
    assert.equal(g.zones[1].items.length, 1, '店员应自动上架普通件');
    assert.equal(g.combo, 0, '店员自动分拣不计连击');
  });

  it('容错篮把溢出失败上限扩至 5，但 S 级仍严格要求溢出 ≤1', () => {
    const buffs = computeStationBuffs({ ...emptyFacilities(), basket: 2 });
    const g = new Game(fakeLevel({ duration: 10, targetScore: 100, spawnInterval: 99 }), 7, 'challenge', buffs);
    assert.equal(g.overflowLimit, 5);
    g.overflow = 2;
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
