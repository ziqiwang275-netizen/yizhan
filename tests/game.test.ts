/**
 * 对局规则单元测试（v3.0 · 打包发货）。
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  SORT_THEMES,
  getSortTheme,
  sortThemeForChapter,
  zoneDisplayName,
  zoneSignLabel,
} from '../assets/scripts/core/categories';
import {
  buildDailyLevel,
  dailySeedFromDateKey,
  dailyWaveRateAt,
} from '../assets/scripts/core/daily';
import { Game } from '../assets/scripts/core/game';
import {
  computeLayout,
  hitZone,
} from '../assets/scripts/view/layout';
import {
  BASE_SCORE,
  BELT_TIME_MIN,
  BREATH_DURATION,
  CHAPTER_1,
  CHAPTER_COUNT,
  FAST_PLACE_MULT,
  FLOW_COMBO_STEP,
  FLOW_DURATION,
  HELPER_COUNT,
  LEVELS,
  MAX_STARS,
  PACK_BASE,
  PROP_LIMIT,
  RELAX_TIERS,
  REVIVE_BREATH_DURATION,
  RUSH_VIP_COMBO_STEP,
  SCAN_DURATION,
  SCALE_DURATION,
  TOTAL_LEVELS,
  URGENT_PLACE_MULT,
  URGENT_RATIO,
  URGENT_TIMEOUT_PENALTY,
  VIP_COMBO_STEP,
  VIP_PACK_BONUS_RATE,
  VIP_PLACE_MULT,
  WRAP_DURATION,
  beltTime,
  chainMultiplier,
  chapterBossLevelId,
  chapterLevels,
  comboMultiplier,
  getLevel,
  packFrequency,
  relaxLevel,
} from '../assets/scripts/core/levels';
import type { LevelConfig, PackageKind } from '../assets/scripts/core/types';

test('P0-5：全部关卡 beltTime ≥ 2.0s 硬约束（含波次峰值与解压模式）', () => {
  for (const lv of CHAPTER_1) {
    const peak = lv.waves.length ? Math.max(...lv.waves.map((w) => w.rate)) : 1;
    const worst = beltTime(lv.spawnInterval, peak);
    assert.ok(worst >= BELT_TIME_MIN, `第 ${lv.id} 关峰值 beltTime ${worst.toFixed(2)}s 过短`);
    // 解压模式再放慢 1.5 倍，只会更宽松
    assert.ok(beltTime(lv.spawnInterval, peak) * 1.5 >= BELT_TIME_MIN);
  }
});

test('连击倍率分档', () => {
  assert.equal(comboMultiplier(1), 1.0);
  assert.equal(comboMultiplier(4), 1.0);
  assert.equal(comboMultiplier(5), 1.5);
  assert.equal(comboMultiplier(9), 1.5);
  assert.equal(comboMultiplier(10), 2.0);
  assert.equal(comboMultiplier(19), 2.0);
  assert.equal(comboMultiplier(20), 3.0);
});

test('打包链倍率：1 → ×1，5+ → ×3', () => {
  assert.equal(chainMultiplier(1), 1.0);
  assert.equal(chainMultiplier(2), 1.5);
  assert.equal(chainMultiplier(3), 2.0);
  assert.equal(chainMultiplier(4), 2.5);
  assert.equal(chainMultiplier(5), 3.0);
  assert.equal(chainMultiplier(9), 3.0);
});

test('打包频率 = 1 ÷ (格数 × 到达间隔)，与分区数无关', () => {
  assert.equal(packFrequency(3, 2.4), 1 / 7.2);
  assert.equal(packFrequency(4, 1.0), 0.25);
});

function simpleLevel(over: Partial<LevelConfig> = {}): LevelConfig {
  return {
    id: 99, chapter: 1, type: 'normal', duration: 60,
    zones: 2, slotsPerZone: 4, spawnInterval: 1.0, rescueInterval: 6,
    targetScore: 100, packageMix: { normal: 1, large: 0, fragile: 0 },
    waves: [], events: [], ...over,
  };
}

function inject(game: Game, kind: PackageKind, zone: number, progress = 0.5) {
  const urgentWin = kind === 'urgent' ? game.beltTime * URGENT_RATIO : undefined;
  const p = {
    id: 1000 + game.belt.length + game.placed + Math.floor(Math.random() * 10000),
    kind,
    zone: kind === 'return' ? -1 : zone,
    progress,
    belt: 0,
    dragging: false,
    graced: false,
    revealed: kind !== 'obscured',
    scanningLeft: 0,
    urgentLeft: urgentWin,
    urgentTotal: urgentWin,
  };
  game.belt.push(p);
  return p;
}

test('放错分区：清连击、包裹留在传送带', () => {
  const g = new Game(simpleLevel(), 7);
  const p = inject(g, 'normal', 0);
  const r = g.place(p.id, 1);
  assert.equal(r.accepted, false);
  assert.equal(r.reason, 'wrong_zone');
  assert.equal(r.comboBroken, true);
  assert.equal(g.combo, 0);
  assert.equal(g.belt.length, 1);
});

test('正确放置：计分、连击递增、包裹离开传送带', () => {
  const g = new Game(simpleLevel(), 7);
  const p = inject(g, 'normal', 0);
  const r = g.place(p.id, 0);
  assert.equal(r.accepted, true);
  assert.equal(r.gain, 10);
  assert.equal(r.packed, false);
  assert.equal(g.combo, 1);
  assert.equal(g.score, 10);
  assert.equal(g.zones[0].items.length, 1);
});

test('连击倍率生效：第 5 件起 ×1.5', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 6 }), 7);
  const gains: number[] = [];
  for (let i = 0; i < 6; i++) {
    const p = inject(g, 'normal', 0);
    gains.push(g.place(p.id, 0).gain);
  }
  assert.deepEqual(gains, [10, 10, 10, 10, 15, 15]);
});

test('凑满整列 → 立即打包清空并给奖励', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 3 }), 7);
  let last = g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(last.packed, false);
  g.place(inject(g, 'normal', 0).id, 0);
  last = g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(last.packed, true);
  // 3 格列：格数倍率 ×1，连击 3 → ×1.0，链 1 → ×1.0，无顺手无警报
  assert.equal(last.packGain, PACK_BASE);
  assert.equal(g.zones[0].items.length, 0, '整列应被清空');
  assert.equal(g.packs, 1);
  assert.equal(g.packScore, PACK_BASE);
  assert.equal(g.packEvents.length, 1);
});

test('大件可一次性填满并触发打包', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 3 }), 7);
  g.place(inject(g, 'normal', 0).id, 0);
  const r = g.place(inject(g, 'large', 0).id, 0);
  assert.equal(r.accepted, true);
  assert.equal(r.packed, true);
});

test('打包链：连续打包倍率递增，超时重置', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 2, spawnInterval: 99 }), 7);
  const packOnce = () => {
    g.place(inject(g, 'normal', 0).id, 0);
    return g.place(inject(g, 'normal', 0).id, 0);
  };
  // 两次打包的连击倍率同为 ×1.0（连击 2 与 4），格数倍率相同，
  // 因此得分差异只来自打包链倍率。直接断言倍率构成，避免取整误差。
  const r1 = packOnce();
  assert.equal(r1.packed, true);
  packOnce();
  assert.equal(g.chain, 2);
  assert.equal(g.packEvents[0].multipliers.chain, 1.0);
  assert.equal(g.packEvents[1].multipliers.chain, 1.5);
  assert.equal(g.packEvents[1].multipliers.combo, g.packEvents[0].multipliers.combo);

  // 超过链窗口后重置
  g.update(7);
  const r3 = packOnce();
  assert.equal(g.chain, 1);
  assert.equal(g.packEvents[2].multipliers.chain, 1.0);
  assert.ok(r3.packGain > 0);
});

test('顺手狂热状态：连击达 12 触发，7 秒内得分 ×2 且缠泡泡纸速度 ×2', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 30, spawnInterval: 99, duration: 100 }), 7);
  for (let i = 0; i < FLOW_COMBO_STEP - 1; i++) g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(g.inFlow, false);
  const r = g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(g.inFlow, true);
  // 第 12 连击落在 ×2.0 档（10–19），叠加顺手狂热 ×2
  assert.equal(r.gain, 10 * 2.0 * 2);
  assert.ok(g.flowLeftTime > FLOW_DURATION - 1);

  // 顺手狂热期间缠泡泡纸加速 ×2：只需 WRAP_DURATION * 0.5（0.2s）即完成加固
  g.place(inject(g, 'fragile', 1).id, 1);
  assert.equal(g.wrap(1).ok, true);
  g.update(WRAP_DURATION * 0.55);
  assert.equal(g.zones[1].items[0].wrapped, true, '顺手狂热下 0.2s 即可缠完泡泡纸');
});

test('极速手速奖励：包裹在传送带前 38% 迅速上架触发 fast=+25% 加分', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 10, spawnInterval: 99 }), 7);
  const fastPkg = inject(g, 'normal', 0, 0.2);
  const rFast = g.place(fastPkg.id, 0);
  assert.equal(rFast.accepted, true);
  assert.equal(rFast.fast, true);
  assert.equal(rFast.gain, Math.round(BASE_SCORE * 1.25));
  assert.equal(g.fastPlacements, 1);

  const slowPkg = inject(g, 'normal', 0, 0.7);
  const rSlow = g.place(slowPkg.id, 0);
  assert.equal(rSlow.fast, false);
  assert.equal(rSlow.gain, BASE_SCORE);
});

test('爆仓复活（看广告救场）：清空传送带、溢出归零、赠送 6 秒喘息且每局限 1 次', () => {
  const g = new Game(simpleLevel({ spawnInterval: 0.05, duration: 600 }), 3, 'challenge');
  for (let i = 0; i < 5000 && g.phase === 'playing'; i++) g.update(0.05);
  assert.equal(g.phase, 'settled');
  assert.equal(g.settlement?.failed, true);
  assert.equal(g.canRevive, true);

  assert.equal(g.revive(), true);
  assert.equal(g.phase, 'playing');
  assert.equal(g.settlement, null);
  assert.equal(g.overflow, 0);
  assert.equal(g.belt.length, 0);
  assert.equal(g.stalled, true, `复活应赠送 ${REVIVE_BREATH_DURATION}s 喘息`);
  assert.equal(g.revived, true);

  // 再次溢出爆仓后不可二次复活
  for (let i = 0; i < 8000 && g.phase === 'playing'; i++) g.update(0.05);
  assert.equal(g.phase, 'settled');
  assert.equal(g.canRevive, false);
  assert.equal(g.revive(), false);
});

test('爆仓警报：溢出 ≥2 时打包奖励 ×2', () => {
  const run = (overflow: number) => {
    const g = new Game(simpleLevel({ slotsPerZone: 2, spawnInterval: 99 }), 7);
    g.overflow = overflow;
    g.place(inject(g, 'normal', 0).id, 0);
    g.place(inject(g, 'normal', 0).id, 0);
    return g.packEvents[0].multipliers;
  };
  assert.equal(run(0).alert, 1);
  assert.equal(run(2).alert, 2);
});

test('大件只需 1 格可用：剩 1 格时放入并立即触发打包', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 3 }), 7);
  g.place(inject(g, 'normal', 0).id, 0);
  g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(g.combo, 2);
  const r = g.place(inject(g, 'large', 0).id, 0);
  assert.equal(r.accepted, true, '剩 1 格应可放入大件');
  assert.equal(r.packed, true, '超出槽位应立即打包');
  assert.equal(g.zones[0].items.length, 0);
});

test('易碎件可放入非空列，并冻结该列', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 4 }), 7);
  assert.equal(g.place(inject(g, 'normal', 0).id, 0).accepted, true);
  const r = g.place(inject(g, 'fragile', 0).id, 0);
  assert.equal(r.accepted, true, '有空格即可放易碎件');
  const blocked = g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(blocked.accepted, false, '冻结期间不可再放置');
  assert.equal(blocked.reason, 'locked');
  assert.equal(blocked.comboBroken, false, '冻结弹回不清连击');
});

test('易碎件兜底加固时长固定，未满列到点后就地加固并恢复可用', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 4, spawnInterval: 99, duration: 100 }), 7);
  g.place(inject(g, 'normal', 0).id, 0);
  g.place(inject(g, 'fragile', 0).id, 0);
  assert.equal(g.zones[0].items.length, 2);
  g.update(g.level.rescueInterval + 0.1);
  assert.equal(g.zones[0].items.length, 2, '未满列加固应保留易碎件不消失');
  assert.equal(g.zones[0].items[1].wrapped, true);
  const r = g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(r.accepted, true, '加固后该列恢复可用');
});

test('回归：3 普通 + 1 易碎凑满 4 格，兜底加固瞬间立即整列打包消除全部 4 个包裹', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 4, spawnInterval: 99, duration: 100 }), 7);
  g.place(inject(g, 'normal', 0).id, 0);
  g.place(inject(g, 'normal', 0).id, 0);
  g.place(inject(g, 'normal', 0).id, 0);
  const r = g.place(inject(g, 'fragile', 0).id, 0);
  assert.equal(r.accepted, true);
  assert.equal(r.packed, false, '刚放入易碎件处于锁定状态，暂不打包');
  assert.equal(g.zones[0].items.length, 4);
  assert.equal(g.packs, 0);

  // 推进至兜底加固
  g.update(g.level.rescueInterval + 0.05);
  assert.equal(g.zones[0].items.length, 0, '加固后应消除整列全部 4 个包裹，不能只消失易碎包裹');
  assert.equal(g.packs, 1, '应计入 1 次打包');
  assert.ok(g.packScore > 0, '应发放打包分');
  assert.equal(g.packEvents.length, 1, '应发出打包动画事件');
});

test('方案 C：主动点击货架缠泡泡纸 0.4s 解锁（未满列恢复可用，满列立即整列打包）', () => {
  // 1) 未满列主动缠泡泡纸
  const g1 = new Game(simpleLevel({ slotsPerZone: 4, spawnInterval: 99, duration: 100 }), 7);
  assert.equal(g1.wrap(0).reason, 'not_locked', '空列不可缠泡泡纸');
  g1.place(inject(g1, 'normal', 0).id, 0);
  g1.place(inject(g1, 'fragile', 0).id, 0);
  assert.equal(g1.wrap(0).ok, true);
  assert.equal(g1.wrap(0).reason, 'already_wrapping', '缠绕中不可重复点击');
  g1.update(WRAP_DURATION * 0.5);
  assert.equal(g1.zones[0].items[1].wrapped, undefined, '未满 0.4s 尚未加固完成');
  g1.update(WRAP_DURATION * 0.6);
  assert.equal(g1.zones[0].items.length, 2);
  assert.equal(g1.zones[0].items[1].wrapped, true);
  assert.equal(g1.place(inject(g1, 'normal', 0).id, 0).accepted, true, '加固完成后立即可继续上架');

  // 2) 满列主动缠泡泡纸 → 0.4s 完成瞬间立即触发打包
  const g2 = new Game(simpleLevel({ slotsPerZone: 4, spawnInterval: 99, duration: 100 }), 7);
  g2.place(inject(g2, 'normal', 0).id, 0);
  g2.place(inject(g2, 'normal', 0).id, 0);
  g2.place(inject(g2, 'normal', 0).id, 0);
  g2.place(inject(g2, 'fragile', 0).id, 0);
  assert.equal(g2.packs, 0);
  assert.equal(g2.wrap(0).ok, true);
  g2.update(WRAP_DURATION + 0.05);
  assert.equal(g2.zones[0].items.length, 0, '满列缠完泡泡纸瞬间立即整列打包');
  assert.equal(g2.packs, 1);
  assert.ok(g2.packScore > 0);
  assert.equal(g2.packEvents.length, 1);
});

test('全装置首秀关时停教学：L3/L4/L14/L24/L33/L42/L51 均有正确标记且第 2 件必刷对应新装置', () => {
  const cases: Array<{ id: number; tut: string; kind: PackageKind; belt?: number }> = [
    { id: 3, tut: 'large', kind: 'large' },
    { id: 4, tut: 'fragile', kind: 'fragile' },
    { id: 14, tut: 'obscured', kind: 'obscured' },
    { id: 24, tut: 'overweight', kind: 'overweight' },
    { id: 33, tut: 'urgent', kind: 'urgent' },
    { id: 42, tut: 'return', kind: 'return' },
    { id: 51, tut: 'dual_belt', kind: 'normal', belt: 1 },
  ];
  for (const c of cases) {
    const lv = getLevel(c.id)!;
    assert.equal(lv.tutorial, c.tut, `L${c.id} 应配置 tutorial=${c.tut}`);
    for (const seed of [1, 7, 42]) {
      const g = new Game(lv, seed);
      let second: { kind: PackageKind; belt: number } | null = null;
      for (let i = 0; i < 600 && second === null; i++) {
        g.update(0.05);
        if (g.belt.length >= 2) {
          second = { kind: g.belt[1].kind, belt: g.belt[1].belt };
        }
      }
      assert.ok(second, `L${c.id} seed=${seed} 未能刷出第 2 件`);
      assert.equal(second!.kind, c.kind, `L${c.id} seed=${seed} 第 2 件应为 ${c.kind}`);
      if (c.belt !== undefined) {
        assert.equal(second!.belt, c.belt, `L${c.id} seed=${seed} 第 2 件应落在下带 belt=${c.belt}`);
      }
    }
  }
});

test('回归：帮手遇到队首目标列被冻结时，应跳过并继续自动上架后面可放置的包裹', () => {
  const g = new Game(simpleLevel({ zones: 2, slotsPerZone: 4, spawnInterval: 99 }), 7);
  // 冻结 0 号列
  g.place(inject(g, 'fragile', 0).id, 0);
  g.useProp('helper');
  // 队首件去 0 号列（被冻结），第 2 件去 1 号列（畅通）
  inject(g, 'normal', 0, 0.5);
  inject(g, 'normal', 1, 0.3);
  g.update(1 / 60);
  assert.equal(g.zones[1].items.length, 1, '帮手不应被队首冻结列卡死，应先上架 1 号列包裹');
  assert.equal(g.helperLeft, HELPER_COUNT - 1);
});

test('挑战模式：溢出满 3 格即失败，记 C / 0 星 / 未通关', () => {
  const g = new Game(simpleLevel({ spawnInterval: 0.05, duration: 600 }), 3, 'challenge');
  for (let i = 0; i < 5000 && g.phase === 'playing'; i++) g.update(0.05);
  const s = g.settlement!;
  assert.equal(s.failed, true);
  assert.equal(s.grade, 'C');
  assert.equal(s.stars, 0);
  assert.equal(s.cleared, false);
});

test('挑战模式：时长结束未失败 → 正常结算并评级', () => {
  const g = new Game(simpleLevel({ duration: 5 }), 3, 'challenge');
  for (let i = 0; i < 200 && g.phase === 'playing'; i++) g.update(0.05);
  const s = g.settlement!;
  assert.equal(s.failed, false);
  assert.equal(g.phase, 'settled');
});

test('评级阈值与「通关 = 评级 ≥ B」', () => {
  const cases: Array<[number, number, string, boolean]> = [
    [150, 0, 'S', true],
    [150, 2, 'A', true],
    [100, 2, 'A', true],
    [99, 0, 'B', true],
    [60, 0, 'B', true],
    [59, 0, 'C', false],
  ];
  for (const [score, overflow, grade, cleared] of cases) {
    const g = new Game(simpleLevel(), 1, 'challenge');
    g.manualHandled = g.placed = 1;
    g.score = score;
    g.overflow = overflow;
    g.time = g.level.duration;
    g.update(0.0001);
    const s = g.settlement;
    assert.ok(s);
    assert.equal(s.grade, grade, `得分 ${score} / 溢出 ${overflow} 应为 ${grade}`);
    assert.equal(s.cleared, cleared);
  }
});

test('解压模式：无失败、无计时、到达更慢、不评级', () => {
  const g = new Game(simpleLevel({ spawnInterval: 0.05, duration: 5 }), 3, 'relax');
  for (let i = 0; i < 2000; i++) g.update(0.05);
  assert.equal(g.phase, 'playing', '解压模式不应因时间或溢出结束');
  assert.ok(g.overflow > 0, '溢出仍在计数但不导致失败');
  assert.equal(g.timeLeft, Infinity);
  g.end();
  const s = g.settlement!;
  assert.equal(s.failed, false);
  assert.equal(s.stars, 0);
  assert.equal(s.cleared, false);
});

test('解压模式到达间隔为挑战模式的 1.5 倍', () => {
  const lv = simpleLevel();
  const c = new Game(lv, 1, 'challenge');
  const r = new Game(lv, 1, 'relax');
  assert.ok(Math.abs(r.spawnInterval / c.spawnInterval - 1.5) < 1e-9);
});

test('确定性：同种子同操作序列结果一致', () => {
  const run = (seed: number) => {
    const g = new Game(getLevel(9)!, seed);
    for (let i = 0; i < 600 && g.phase === 'playing'; i++) {
      g.update(1 / 60);
      const first = g.belt[0];
      if (first) g.place(first.id, first.zone);
    }
    return { score: g.score, overflow: g.overflow, packs: g.packs, placed: g.placed };
  };
  assert.deepEqual(run(42), run(42));
  assert.notDeepEqual(run(42), run(43));
});

test('拖起的包裹暂停移动', () => {
  const g = new Game(simpleLevel({ spawnInterval: 99 }), 7);
  const p = inject(g, 'normal', 0, 0.5);
  g.setDragging(p.id, true);
  g.update(1.0);
  assert.equal(p.progress, 0.5);
  g.setDragging(p.id, false);
  g.update(1.0);
  assert.ok(p.progress > 0.5);
});

test('抛锚：传送带停顿 3 秒，剩余时间仍推进传送带', () => {
  const lv = simpleLevel({
    spawnInterval: 99, duration: 100, events: [{ at: 0.01, kind: 'stall' }],
  });
  const g = new Game(lv, 7);
  const p = inject(g, 'normal', 0, 0.1);
  g.update(1.5);
  assert.equal(g.stalled, true);
  assert.equal(p.progress, 0.1);
  g.update(2.0);
  assert.equal(g.stalled, false);
  assert.ok(p.progress > 0.1, '抛锚结束后的剩余时间应推进传送带');
});

test('团购事件：立即为该列免费打包', () => {
  const lv = simpleLevel({
    spawnInterval: 99, duration: 100, slotsPerZone: 6,
    events: [{ at: 0.01, kind: 'group', zone: 0 }],
  });
  const g = new Game(lv, 7);
  for (let i = 0; i < 3; i++) g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(g.zones[0].items.length, 3);
  g.update(1.5);
  assert.equal(g.zones[0].items.length, 0, '应整列打包清空');
  assert.equal(g.packs, 1);
});

test('开局预置：第 1 关开局即有「差 1 件满」的列', () => {
  const lv = getLevel(1)!;
  const g = new Game(lv, 1);
  assert.ok(lv.prefill && lv.prefill.length > 0, '第 1 关应配置 prefill');
  assert.equal(g.zones[0].items.length, lv.slotsPerZone - 1, '预置列应差 1 件满');
  // 第一次放置即触发打包
  const r = g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(r.packed, true, '首次拖放应立即触发打包');
});

test('每一关都预置了「差 1 件满」的列（开局即爽）', () => {
  for (const lv of CHAPTER_1) {
    assert.ok(lv.prefill && lv.prefill.length > 0, `第 ${lv.id} 关缺少 prefill`);
    const g = new Game(lv, 1);
    const zone = g.zones[lv.prefill![0].zone];
    assert.equal(zone.items.length, lv.slotsPerZone - 1, `第 ${lv.id} 关预置数量不对`);
  }
});

test('教学关不因溢出判负，但分数不达标仍不能通关', () => {
  const lv = getLevel(1)!;
  const g = new Game(lv, 3, 'challenge');
  assert.equal(g.noFail, true);
  // 完全不操作：溢出满 3 格也不判失败，但分数为 0 → C 级 → 未通关
  for (let i = 0; i < 3000 && g.phase === 'playing'; i++) g.update(0.05);
  assert.equal(g.phase, 'settled');
  const s = g.settlement!;
  assert.equal(s.failed, false, '教学关不应因溢出判负');
  assert.equal(s.cleared, false, '分数未达 B 线则不能通关（不能白送解锁）');
  assert.equal(s.grade, 'C');
  assert.equal(s.stars, 0);
});

test('教学关正常游玩即可达标（目标分足够低）', () => {
  const lv = getLevel(1)!;
  const g = new Game(lv, 3, 'challenge');
  // 预置列差 1 件满：放 4 件应至少触发 1 次打包
  for (let i = 0; i < 4; i++) {
    const p = inject(g, 'normal', 0);
    g.place(p.id, 0);
  }
  g.time = g.level.duration;
  g.update(0.0001);
  const s = g.settlement!;
  assert.equal(s.cleared, true, '放 4 件应已达标');
  assert.ok(s.score >= lv.targetScore * 0.6);
});

test('任何关卡：未达 B 线都不能解锁下一关', () => {
  for (const lv of CHAPTER_1) {
    const g = new Game(lv, 5, 'challenge');
    // 什么都不做，直接让时间走完
    for (let i = 0; i < 20000 && g.phase === 'playing'; i++) g.update(0.05);
    const s = g.settlement!;
    if (s.score < lv.targetScore * 0.6) {
      assert.equal(s.cleared, false, `第 ${lv.id} 关分数 ${s.score} 未达 B 线却判通关`);
      assert.equal(s.stars, 0);
    }
  }
});

test('「就差一点」：未达标时给出缺口与所需打包次数', () => {
  // 2 格列：放 2 件即触发一次打包，才能算出「再打包几次」
  const g = new Game(simpleLevel({ targetScore: 1000, slotsPerZone: 2 }), 1, 'challenge');
  g.place(inject(g, 'normal', 0).id, 0);
  g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(g.packs, 1, '应已触发一次打包');
  g.time = g.level.duration;
  g.update(0.0001);
  const s = g.settlement!;
  if (!s.cleared) {
    assert.ok(s.shortfall > 0, '未达标应有缺口');
    assert.ok(s.packsNeeded > 0, '应给出还需打包次数');
  } else {
    assert.equal(s.shortfall, 0);
    assert.equal(s.packsNeeded, 0);
  }
});

test('各关已回填通关率（用于结算展示）', () => {
  for (const lv of CHAPTER_1) {
    assert.ok(typeof lv.clearRate === 'number', `第 ${lv.id} 关缺少 clearRate`);
    assert.ok(lv.clearRate! > 0 && lv.clearRate! <= 1);
  }
});

test('解压档位：不设关卡进度，三档节奏可切换', () => {
  assert.equal(RELAX_TIERS.length, 3);
  for (const tier of RELAX_TIERS) {
    const lv = relaxLevel(tier.key);
    assert.equal(lv.id, 0, '解压关卡不占用关卡编号');
    assert.equal(lv.targetScore, 0, '解压模式无目标分');
    assert.equal(lv.duration, 3600, '解压模式无有效计时');
    assert.ok(lv.prefill && lv.prefill.length > 0, '解压模式同样开局即爽');
    const g = new Game(lv, 1, 'relax');
    assert.equal(g.noFail, false);
    assert.equal(g.mode, 'relax');
  }
});

test('解压档位的实际到达间隔 = 基准 × 1.5', () => {
  for (const tier of RELAX_TIERS) {
    const g = new Game(relaxLevel(tier.key), 1, 'relax');
    assert.ok(Math.abs(g.spawnInterval - tier.spawnInterval * 1.5) < 1e-9);
  }
});

test('解压模式进度与挑战模式完全隔离', () => {
  // 解压关卡 id 为 0，不参与挑战模式的线性解锁
  const lv = relaxLevel('easy');
  assert.equal(lv.id, 0);
  // 挑战模式的关卡列表不含解压档位
  assert.equal(CHAPTER_1.some((l) => l.id === 0), false);
});

test('放回传送带：给一次性进度缓冲，且每个包裹只能用一次', () => {
  const g = new Game(simpleLevel({ spawnInterval: 99 }), 7);
  const p = inject(g, 'normal', 0, 0.8);
  g.setDragging(p.id, true);
  g.releaseToBelt(p.id);
  assert.equal(p.dragging, false, '放回后应恢复移动');
  assert.ok(p.progress < 0.8, '应回退一段进度作为缓冲');
  const afterFirst = p.progress;
  // 第二次放回不再给缓冲（防止反复刷时间）
  g.setDragging(p.id, true);
  g.releaseToBelt(p.id);
  assert.equal(p.progress, afterFirst, '第二次放回不应再回退');
});

test('放回缓冲不会把进度压到负数', () => {
  const g = new Game(simpleLevel({ spawnInterval: 99 }), 7);
  const p = inject(g, 'normal', 0, 0.05);
  g.setDragging(p.id, true);
  g.releaseToBelt(p.id);
  assert.equal(p.progress, 0);
});

test('命中测试必须校验 y：货架区外松手不算投放', () => {
  const layout = computeLayout(3, 4);
  // 货架区内：命中
  assert.equal(hitZone(layout, 300, (layout.shelfTop + layout.shelfEnd) / 2), 0);
  // 功能区（货架下方）：不命中
  assert.equal(hitZone(layout, 300, layout.shelfEnd + 200), -1);
  // 传送带区域（货架上方）：不命中
  assert.equal(hitZone(layout, 300, layout.beltY), -1);
  // x 在分区之间的缝隙：不命中
  const gapX = (layout.zones[0].x + layout.zones[0].w + layout.zones[1].x) / 2;
  assert.equal(hitZone(layout, gapX, (layout.shelfTop + layout.shelfEnd) / 2), -1);
});

// ---------- 局内道具 ----------

test('P05 扫码、错放、称重等待不计件，成功投递退货、称重入列和手动上架只计一次', () => {
  const g = new Game(simpleLevel({spawnInterval:99}), 7);
  const a=inject(g,'obscured',0);
  assert.equal(g.place(a.id,0).accepted,false);
  assert.ok(g.scan(a.id).ok);
  g.update(1);
  assert.equal(g.place(a.id,1).accepted,false);
  assert.equal(g.manualHandled,0);
  assert.ok(g.place(a.id,0).accepted);
  assert.ok(!g.place(a.id,0).accepted);
  const heavy=inject(g,'overweight',0,.1);
  assert.ok(g.weigh(heavy.id).ok);
  assert.equal(g.manualHandled,1);
  g.update(.81);
  assert.equal(g.manualHandled,2);
  assert.equal(g.fastPlacements,0);
  assert.ok(g.disposeReturn(inject(g,'return',-1).id).accepted);
  assert.ok(g.place(inject(g,'vip',0).id,0).accepted);
  assert.deepEqual([...g.manualKinds],['obscured','overweight','return','vip']);
  g.end();
  assert.equal(g.settlement!.manualHandled,4);
});

test('P05 帮手处理五种包裹和清仓均不算手动，复活保留手动件数', () => {
  const g = new Game(simpleLevel({spawnInterval:99}), 7);
  for (const kind of ['return','obscured','overweight','normal','vip'] as const) inject(g,kind,0);
  assert.ok(g.useProp('helper').ok);
  for(let i=0;i<5;i++)g.update(.02);
  assert.equal(g.placed,5);
  assert.equal(g.manualHandled,0);
  assert.equal(g.manualKinds.size,0);
  assert.ok(g.place(inject(g,'normal',1).id,1).accepted);
  assert.ok(g.useProp('clear',1).ok);
  g.overflow=g.overflowLimit;
  g.update(.01);
  assert.equal(g.settlement!.manualHandled,1);
  assert.ok(g.revive());
  assert.ok(g.disposeReturn(inject(g,'return',-1).id).accepted);
  g.end();
  assert.equal(g.settlement!.manualHandled,2);
  assert.equal(g.settlement!.placed,7);
});

test('喘息：传送带暂停 5 秒，恢复后双倍仍剩 1 秒', () => {
  const g = new Game(simpleLevel({ spawnInterval: 99 }), 7);
  const p = inject(g, 'normal', 0, 0.1);
  const r = g.useProp('breath');
  assert.equal(r.ok, true);
  assert.equal(g.stalled, true);
  assert.equal(BREATH_DURATION, 5);
  g.update(5);
  assert.equal(g.flowLeftTime, 1);
  assert.equal(p.progress, 0.1, '暂停期间传送带不移动');
  g.update(BREATH_DURATION - 5 + 0.1);
  assert.equal(g.stalled, false);
  assert.ok(p.progress > 0.1, '恢复后继续移动');
});

test('喘息与抛锚取较大值，不累加', () => {
  const lv = simpleLevel({
    spawnInterval: 99, duration: 100, events: [{ at: 0.001, kind: 'stall' }],
  });
  const g = new Game(lv, 7);
  g.update(0.2);
  assert.equal(g.stalled, true, '抛锚已生效（3 秒）');
  g.useProp('breath');
  // 剩余停顿应为 5 秒而非 3 + 5 = 8 秒
  const p = inject(g, 'normal', 0, 0.1);
  assert.equal(g.stallLeftTime,5);
  g.update(5.1);
  assert.equal(g.stalled, false, '应在 5 秒后恢复，而非 8 秒');
  assert.ok(p.progress > 0.1);
});

test('清仓：立即清空指定列，且不计分、不计打包链', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 5, spawnInterval: 99 }), 7);
  for (let i = 0; i < 3; i++) g.place(inject(g, 'normal', 0).id, 0);
  const scoreBefore = g.score;
  const packsBefore = g.packs;
  const r = g.useProp('clear', 0);
  assert.equal(r.ok, true);
  assert.equal(r.zone, 0);
  assert.ok((r.packGain ?? 0) > 0, '方案 B：清仓立即打包应产生打包分');
  assert.equal(g.zones[0].items.length, 0);
  assert.ok(g.score > scoreBefore, '清仓立即打包应计分');
  assert.equal(g.packs, packsBefore + 1, '清仓立即打包应计入打包次数');
  assert.equal(g.chain, 1, '清仓立即打包应计打包链');
  assert.equal(g.packEvents.length, 1, '清仓立即打包应产生打包事件');
});

test('清仓（方案 B）：可直接打包并解冻被易碎件锁住的列', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 4, spawnInterval: 99 }), 7);
  g.place(inject(g, 'fragile', 0).id, 0);
  const r = g.useProp('clear', 0);
  assert.equal(r.ok, true);
  assert.equal(g.zones[0].items.length, 0, '易碎件锁定列应被立即清空打包');
  assert.equal(g.packs, 1);
});

test('清仓：空列不消耗次数', () => {
  const g = new Game(simpleLevel({ spawnInterval: 99 }), 7);
  const r = g.useProp('clear', 0);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'nothing_to_clear');
  assert.equal(g.propsUsed.clear, 0, '失败不应消耗次数');
});

test('清仓：未指定列或列不存在时失败', () => {
  const g = new Game(simpleLevel({ spawnInterval: 99 }), 7);
  assert.equal(g.useProp('clear').reason, 'no_target');
  assert.equal(g.useProp('clear', 99).reason, 'no_target');
  assert.equal(g.propsUsed.clear, 0);
});

test('帮手：接下来 HELPER_COUNT 件自动正确上架，等价手动放置', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 10, spawnInterval: 99 }), 7);
  g.useProp('helper');
  assert.equal(g.helperLeft, HELPER_COUNT);
  assert.equal(g.helperActive, true);

  // 放入 HELPER_COUNT 件包裹：帮手应全部自动放到正确分区
  for (let i = 0; i < HELPER_COUNT; i++) {
    g.belt.push({
      id: 500 + i, kind: 'normal', zone: 1, progress: 0.2, belt: 0,
      dragging: false, graced: false, revealed: true, scanningLeft: 0,
    });
  }
  for (let i = 0; i < 200 && g.helperLeft > 0; i++) g.update(1 / 60);
  assert.equal(g.helperLeft, 0, `${HELPER_COUNT} 件应全部自动上架`);
  assert.equal(g.zones[1].items.length, HELPER_COUNT, '应全部落入正确分区');
  assert.equal(g.wrong, 0, '帮手不应放错');
  assert.equal(g.combo, HELPER_COUNT, '自动放置应计连击');
  assert.equal(g.placed, HELPER_COUNT);
});

test('帮手：放置失败不消耗次数', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 1, spawnInterval: 99 }), 7);
  // 先放一件把 0 号列占满并触发打包
  g.place(inject(g, 'normal', 0).id, 0);
  g.useProp('helper');
  // 放一件易碎件冻结 0 号列
  g.place(inject(g, 'fragile', 0).id, 0);
  assert.equal(g.zones[0].items.length, 1);
  g.belt.push({
    id: 600, kind: 'normal', zone: 0, progress: 0.2, belt: 0,
    dragging: false, graced: false, revealed: true, scanningLeft: 0,
  });
  g.update(1 / 60);
  assert.equal(g.helperLeft, HELPER_COUNT, '放置失败不应消耗次数');
});

test('帮手：可触发打包', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 2, spawnInterval: 99 }), 7);
  g.useProp('helper');
  for (let i = 0; i < 2; i++) {
    g.belt.push({
      id: 700 + i, kind: 'normal', zone: 0, progress: 0.2, belt: 0,
      dragging: false, graced: false, revealed: true, scanningLeft: 0,
    });
  }
  for (let i = 0; i < 200 && g.packs === 0; i++) g.update(1 / 60);
  assert.equal(g.packs, 1, '自动上架填满一列应触发打包');
});

test('单局使用上限：喘息 2 / 清仓 1 / 帮手 2', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 5, spawnInterval: 99 }), 7);
  assert.equal(g.propLeft('breath'), PROP_LIMIT.breath);
  for (let i = 0; i < PROP_LIMIT.breath; i++) {
    assert.equal(g.useProp('breath').ok, true);
  }
  const over = g.useProp('breath');
  assert.equal(over.ok, false);
  assert.equal(over.reason, 'limit');
  assert.equal(g.propLeft('breath'), 0);

  g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(g.useProp('clear', 0).ok, true);
  g.place(inject(g, 'normal', 0).id, 0);
  assert.equal(g.useProp('clear', 0).reason, 'limit');

  assert.equal(g.useProp('helper').ok, true);
  assert.equal(g.useProp('helper').ok, true);
  assert.equal(g.useProp('helper').reason, 'limit');
});

test('结算记录道具使用次数', () => {
  const g = new Game(simpleLevel({ duration: 5, spawnInterval: 99 }), 7);
  g.useProp('breath');
  g.useProp('helper');
  for (let i = 0; i < 200 && g.phase === 'playing'; i++) g.update(0.05);
  const s = g.settlement!;
  assert.equal(s.propsUsed.breath, 1);
  assert.equal(s.propsUsed.helper, 1);
  assert.equal(s.propsUsed.clear, 0);
});

test('结算后不能使用道具', () => {
  const g = new Game(simpleLevel({ duration: 1, spawnInterval: 99 }), 7);
  for (let i = 0; i < 100 && g.phase === 'playing'; i++) g.update(0.05);
  assert.equal(g.phase, 'settled');
  assert.equal(g.useProp('breath').reason, 'not_playing');
});

// ---------- 中后期 5 种装置（L14–L60，策划案 3.5） ----------

test('装置 3（L14+ 面单遮挡 + 扫码枪）：未扫码不可上架，扫码 0.6s 期间传送带不暂停，显形后可上架', () => {
  const g = new Game(simpleLevel({ spawnInterval: 1.5 }), 7);
  const p = inject(g, 'obscured', 0, 0.2);
  assert.equal(p.revealed, false);

  const r1 = g.place(p.id, 0);
  assert.equal(r1.accepted, false);
  assert.equal(r1.reason, 'unrevealed');
  assert.equal(r1.comboBroken, false);

  assert.equal(g.scan(p.id).ok, true);
  assert.equal(g.scan(p.id).reason, 'already_scanning');
  const progBefore = p.progress;
  g.update(SCAN_DURATION / 2);
  assert.ok(p.progress > progBefore, '扫码期间传送带不应暂停');
  assert.equal(p.revealed, false);

  g.update(SCAN_DURATION / 2 + 0.01);
  assert.equal(p.revealed, true);
  assert.equal(g.place(p.id, 0).accepted, true);
});

test('装置 4（L24+ 超重件 + 磅秤）：不可直接上架，称重 0.8s 后自动入列计连击且满列即打包', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 2, spawnInterval: 99 }), 7);
  g.place(inject(g, 'normal', 0).id, 0); // 1/2
  const heavy1 = inject(g, 'overweight', 0, 0.2);
  const heavy2 = inject(g, 'overweight', 1, 0.2);

  const direct = g.place(heavy1.id, 0);
  assert.equal(direct.accepted, false);
  assert.equal(direct.reason, 'needs_weigh');
  assert.equal(direct.comboBroken, false);

  assert.equal(g.weigh(heavy1.id).ok, true);
  assert.equal(g.weigh(heavy2.id).reason, 'scale_busy', '磅秤同时只容纳 1 件');
  assert.equal(g.belt.some((b) => b.id === heavy1.id), false);

  g.update(SCALE_DURATION + 0.01);
  assert.equal(g.scaleSlot, null);
  assert.equal(g.combo, 2, '自动上架应计连击');
  assert.equal(g.packs, 1, '满列应立即打包');
});

test('装置 5（L33+ 急件）：倒计时内放置分 ×1.5 且不影响打包分', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 2, spawnInterval: 2.0 }), 7);
  g.place(inject(g, 'normal', 0).id, 0);
  const u = inject(g, 'urgent', 0, 0.5);
  assert.ok(Math.abs((u.urgentLeft ?? 0) - g.beltTime * URGENT_RATIO) < 0.01);

  const r = g.place(u.id, 0);
  assert.equal(r.accepted, true);
  assert.equal(r.gain, Math.round(BASE_SCORE * URGENT_PLACE_MULT));
  assert.equal(r.packed, true);
  assert.equal(r.packGain, Math.round(PACK_BASE * (2 / 3)), '急件倍率只乘放置分，不乘打包分');
});

test('装置 5（L33+ 急件）：超时扣 50 分、连击清零并按溢出处理', () => {
  const g = new Game(simpleLevel({ duration: 60, spawnInterval: 1.0 }), 7);
  g.place(inject(g, 'normal', 0).id, 0);
  g.score = 100;
  assert.equal(g.combo, 1);

  const u = inject(g, 'urgent', 0, 0.0);
  const wait = (u.urgentLeft ?? 5) + 0.05;
  g.update(wait);
  assert.equal(g.score, 100 - URGENT_TIMEOUT_PENALTY);
  assert.equal(g.combo, 0);
  assert.equal(g.overflow, 1);
  assert.equal(g.belt.some((b) => b.id === u.id), false);
});

test('装置 6（L42+ 退货件 + 异常箱）：放货架算错，投异常箱计连击但不触发打包也不计链', () => {
  const g = new Game(simpleLevel({ slotsPerZone: 2, spawnInterval: 99 }), 7);
  const ret = inject(g, 'return', -1, 0.2);
  const norm = inject(g, 'normal', 0, 0.2);

  const wrongShelf = g.place(ret.id, 0);
  assert.equal(wrongShelf.accepted, false);
  assert.equal(wrongShelf.reason, 'wrong_zone');
  assert.equal(wrongShelf.comboBroken, true);

  const wrongBin = g.disposeReturn(norm.id);
  assert.equal(wrongBin.accepted, false);
  assert.equal(wrongBin.reason, 'not_return');

  const ok = g.disposeReturn(ret.id);
  assert.equal(ok.accepted, true);
  assert.ok(ok.gain > 0);
  assert.equal(g.combo, 1);
  assert.equal(g.packs, 0);
  assert.equal(g.chain, 0);
  assert.equal(g.returnsHandled, 1);
});

test('装置 7（L51+ 双传送带）：双带交替出件、总到达率不变且全 99 关满足 beltTime ≥ 2.0s', () => {
  const l51 = getLevel(51)!;
  assert.equal(l51.belts, 2);
  const g = new Game(l51, 7);
  assert.equal(g.beltCount, 2);
  for (let i = 0; i < 400 && g.belt.length < 4; i++) g.update(1 / 60);
  assert.ok(g.belt.some((p) => p.belt === 0), '应有上带包裹');
  assert.ok(g.belt.some((p) => p.belt === 1), '应有下带包裹');

  assert.equal(CHAPTER_COUNT, 10);
  assert.equal(TOTAL_LEVELS, 99);
  assert.equal(LEVELS.length, 99);
  assert.equal(MAX_STARS, 297);
  for (let ch = 1; ch <= 9; ch++) {
    assert.equal(chapterLevels(ch).length, 10, `第 ${ch} 章应为 10 关`);
    assert.equal(chapterBossLevelId(ch), ch * 10);
  }
  assert.equal(chapterLevels(10).length, 9, '第 10 章应为 9 关（L91–L99）');
  assert.equal(chapterBossLevelId(10), 99);
  assert.equal(getLevel(99)?.type, 'boss', '第 99 关应为终极总 Boss');

  for (const lv of LEVELS) {
    const peak = lv.waves.length ? Math.max(...lv.waves.map((w) => w.rate)) : 1;
    const bt = beltTime(lv.spawnInterval, peak);
    assert.ok(bt >= BELT_TIME_MIN, `L${lv.id} beltTime 过短`);
    assert.ok(lv.rescueInterval < bt, `L${lv.id} 冻结时长不得 ≥ beltTime`);
    assert.ok(lv.targetScore > 0, `L${lv.id} 应有已校准的目标分`);
    if (lv.id >= 14) assert.ok((lv.packageMix.obscured ?? 0) > 0, `L${lv.id} 应含遮挡件`);
    if (lv.id >= 24) assert.ok((lv.packageMix.overweight ?? 0) > 0, `L${lv.id} 应含超重件`);
    if (lv.id >= 33) assert.ok((lv.packageMix.urgent ?? 0) > 0, `L${lv.id} 应含急件`);
    if (lv.id >= 42) assert.ok((lv.packageMix.return ?? 0) > 0, `L${lv.id} 应含退货件`);
    if (lv.id >= 51) assert.equal(lv.belts, 2, `L${lv.id} 应启用双传送带`);
  }
});

test('金色 VIP 万能包裹：高连击自动预约生成、任意未锁定列可放、放置 ×2 与打包 +50% 黄金赏金', () => {
  const g = new Game(simpleLevel({ zones: 3, slotsPerZone: 3, spawnInterval: 0.5, duration: 100 }), 11);
  // 连续上架 10 件普通件触发 VIP 预约
  for (let i = 0; i < VIP_COMBO_STEP; i++) {
    const z = i % 3;
    const r = g.place(inject(g, 'normal', z, 0.5).id, z);
    assert.equal(r.accepted, true);
  }
  assert.equal(g.combo, VIP_COMBO_STEP);

  // 推进 0.55s 刷出下一件，必为金色 VIP 万能包裹
  g.update(0.55);
  const vip = g.belt.find((p) => p.kind === 'vip');
  assert.ok(vip, '达到 10 连击后下一件应生成金色 VIP 万能包裹');
  assert.equal(vip!.zone, -1, 'VIP 初始目标分区为 -1（万能任意列）');
  assert.equal(g.vipSpawned, 1);

  // 清空 2 号列并垫 2 件普通件，验证 VIP 放入任意非锁定列（2 号列）且直接触发黄金打包
  g.zones[2].items = [];
  g.place(inject(g, 'normal', 2, 0.5).id, 2);
  g.place(inject(g, 'normal', 2, 0.5).id, 2);
  const packBefore = g.packEvents.length;

  const res = g.place(vip!.id, 2);
  assert.equal(res.accepted, true);
  assert.equal(res.vip, true);
  assert.equal(res.packed, true);
  assert.equal(g.vipPlaced, 1);

  // 验证放置分包含 VIP ×2.0 + 极速手速 ×1.25（刚刷出 progress < 38%）+ 连击 13 (×2.0) + 顺手狂热 (×2)
  assert.equal(res.fast, true);
  assert.equal(
    res.gain,
    Math.round(BASE_SCORE * VIP_PLACE_MULT * FAST_PLACE_MULT * comboMultiplier(g.combo) * 2),
  );

  // 验证黄金打包赏金（+50%）
  const ev = g.packEvents[packBefore];
  assert.ok(ev && (ev.vipBonus ?? 0) > 0, '含 VIP 的列打包应发放额外黄金赏金');
  const basePack = ev.gain - (ev.vipBonus ?? 0);
  assert.equal(ev.vipBonus, Math.round(basePack * VIP_PACK_BONUS_RATE));
});

test('帮手自动处理 VIP 万能包裹：优先投入差 1 件即可打包的列', () => {
  const g = new Game(simpleLevel({ zones: 3, slotsPerZone: 3, spawnInterval: 99 }), 7);
  // 0 号列空，1 号列已有 2 件（差 1 件满），2 号列已有 1 件
  g.place(inject(g, 'normal', 1, 0.5).id, 1);
  g.place(inject(g, 'normal', 1, 0.5).id, 1);
  g.place(inject(g, 'normal', 2, 0.5).id, 2);

  inject(g, 'vip', -1, 0.3);
  g.useProp('helper');
  g.update(1 / 60);

  assert.equal(g.packs, 1, '帮手应把 VIP 投入差 1 件满的 1 号列直接触发打包');
  assert.equal(g.zones[1].items.length, 0);
  assert.equal(g.vipPlaced, 1);
});

test('每日固定种子无尽爆单：同日期序列完全复现、波次阶梯加速且严格满足 beltTime ≥ 2.0s', () => {
  const d1 = buildDailyLevel('2026-12-10');
  const d2 = buildDailyLevel('2026-12-10');
  const dOther = buildDailyLevel('2026-12-11');
  assert.equal(d1.seed, d2.seed);
  assert.notEqual(d1.seed, dOther.seed);
  assert.equal(dailySeedFromDateKey('2026-12-10'), d1.seed);

  // 同日期两局推进相同时间，刷出的包裹类型与目标分区完全一致
  const g1 = new Game(d1.level, d1.seed, 'daily');
  const g2 = new Game(d2.level, d2.seed, 'daily');
  for (let i = 0; i < 120; i++) {
    g1.update(0.05);
    g2.update(0.05);
  }
  assert.deepEqual(
    g1.belt.map((p) => [p.kind, p.zone, p.belt]),
    g2.belt.map((p) => [p.kind, p.zone, p.belt]),
  );

  // 动态波次加速与 beltTime 硬约束校验
  for (const t of [0, 25, 35, 55, 95, 240, 600]) {
    const rate = dailyWaveRateAt(t, d1.level.spawnInterval);
    assert.ok(beltTime(d1.level.spawnInterval, rate) >= BELT_TIME_MIN, `t=${t}s 时 beltTime 不得低于 2.0s`);
  }
  assert.ok(dailyWaveRateAt(95, d1.level.spawnInterval) > dailyWaveRateAt(5, d1.level.spawnInterval));

  // 每日无尽不因时间结束，但溢出满格触发失败且支持 1 次复活
  const gEnd = new Game(d1.level, d1.seed, 'daily');
  assert.equal(gEnd.timeLeft, Infinity);
  for (let i = 0; i < 6000 && gEnd.phase === 'playing'; i++) gEnd.update(0.05);
  assert.equal(gEnd.phase, 'settled');
  assert.equal(gEnd.settlement?.failed, true);
  assert.equal(gEnd.canRevive, true);
  assert.equal(gEnd.revive(), true);
  assert.equal(gEnd.phase, 'playing');
});

test('分章主题品类化（Ch3+ 品类分拣、Ch5+ 单品归类）与每日无尽品类确定性复现', () => {
  // 1. 校验 10 个章节的分类主题分配
  assert.equal(getLevel(1)?.sortTheme, 'region');
  assert.equal(getLevel(20)?.sortTheme, 'region');
  assert.equal(getLevel(21)?.sortTheme, 'promo');
  assert.equal(getLevel(40)?.sortTheme, 'promo');
  assert.equal(getLevel(41)?.sortTheme, 'fresh');
  assert.equal(getLevel(60)?.sortTheme, 'fresh');
  assert.equal(getLevel(61)?.sortTheme, 'night');
  assert.equal(getLevel(80)?.sortTheme, 'night');
  assert.equal(getLevel(81)?.sortTheme, 'mega');
  assert.equal(getLevel(99)?.sortTheme, 'mega');

  // 2. 校验全部 5 套主题均有完整的 6 分区定义，且单品归类主题每区至少 4 种单品
  for (const theme of Object.values(SORT_THEMES)) {
    assert.equal(theme.zones.length, 6, `${theme.id} 应定义全部 6 个分区`);
    if (theme.subItemMode) {
      for (const z of theme.zones) {
        assert.ok(z.items.length >= 4, `${theme.id}/${z.name} 至少需 4 种具体单品`);
      }
    }
  }
  assert.equal(zoneSignLabel('region', 0), '东 区');
  assert.equal(zoneSignLabel('promo', 0), '💄 美妆');
  assert.equal(zoneDisplayName('mega', 2), '📱数码');
  assert.equal(getSortTheme(sortThemeForChapter(5)).subItemMode, true);

  // 3. Ch5（L41）单品归类刷件：包裹携带对应大类的具体单品图标与名称，且同种子完全复现
  const lv41 = getLevel(41)!;
  const gA = new Game(lv41, 1234, 'challenge');
  const gB = new Game(lv41, 1234, 'challenge');
  for (let i = 0; i < 180; i++) {
    gA.update(0.05);
    gB.update(0.05);
  }
  const normalA = gA.belt.filter((p) => p.zone >= 0);
  assert.ok(normalA.length >= 3, 'L41 应刷出足够包裹');
  for (const p of normalA) {
    assert.ok(p.itemIcon && p.itemName, '品类关卡包裹应携带 itemIcon 与 itemName');
    const allowed = SORT_THEMES.fresh.zones[p.zone].items.map((it) => it.icon);
    assert.ok(allowed.includes(p.itemIcon!), `单品 ${p.itemIcon} 必须属于目标分区大类`);
  }
  assert.deepEqual(
    gA.belt.map((p) => [p.kind, p.zone, p.itemIcon, p.itemName]),
    gB.belt.map((p) => [p.kind, p.zone, p.itemIcon, p.itemName]),
    '同种子下品类单品抽取必须 100% 确定复现',
  );

  // 4. 每日无尽全部主题均为非片区品类主题，玩家首日即可玩到品类/单品归类
  const bundle = buildDailyLevel('2026-12-11');
  assert.notEqual(bundle.level.sortTheme, 'region');
});

test('冲分关专属机制：Rush 关每 6 连击触发金色 VIP 万能件（普通关为 10 连击）', () => {
  const normalLv = getLevel(11)!;
  const rushLv = getLevel(15)!;
  assert.equal(normalLv.type, 'normal');
  assert.equal(rushLv.type, 'rush');

  const gNormal = new Game(normalLv, 19);
  const gRush = new Game(rushLv, 19);
  assert.equal(gNormal.vipComboStep, VIP_COMBO_STEP);
  assert.equal(gRush.vipComboStep, RUSH_VIP_COMBO_STEP);
  assert.equal(RUSH_VIP_COMBO_STEP, 6);

  // Rush 关连续上架 6 件后立即预约下一件为金色 VIP
  for (let i = 0; i < RUSH_VIP_COMBO_STEP; i++) {
    const z = i % rushLv.zones;
    assert.equal(gRush.place(inject(gRush, 'normal', z, 0.5).id, z).accepted, true);
  }
  assert.equal(gRush.combo, RUSH_VIP_COMBO_STEP);
  for (let i = 0; i < 40 && gRush.vipSpawned === 0; i++) {
    gRush.update(0.05);
  }
  assert.equal(gRush.vipSpawned, 1, 'Rush 关达成 6 连击后应刷出金色 VIP 万能件');
});

test('Boss 关三波高潮结构与 L99 终极总 Boss 双列预填机制', () => {
  for (let ch = 1; ch <= CHAPTER_COUNT; ch++) {
    const boss = getLevel(chapterBossLevelId(ch))!;
    assert.equal(boss.type, 'boss');
    assert.equal(boss.waves.length, 6, `第 ${ch} 章 Boss（L${boss.id}）应具备三波递增高潮（6 个波次段）`);
  }

  // L99 终极总 Boss：双列预填差 1 件开局爽爆 + 末段团购
  const l99 = getLevel(TOTAL_LEVELS)!;
  assert.equal(l99.id, 99);
  assert.ok((l99.prefill?.length ?? 0) >= 2, 'L99 应预填 2 列');
  assert.ok(l99.events.some((e) => e.kind === 'group' && e.at >= 0.8), 'L99 应在终盘配置团购狂欢事件');

  const g99 = new Game(l99, 77);
  assert.equal(g99.zones[0].items.length, l99.slotsPerZone - 1, 'L99 0 号列开局应差 1 件满');
  assert.equal(g99.zones[1].items.length, l99.slotsPerZone - 1, 'L99 1 号列开局应差 1 件满');
});
