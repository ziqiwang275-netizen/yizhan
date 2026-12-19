/**
 * 自动对局 bot，用于批量模拟与难度校准（对应策划案 15.4）。
 *
 * bot 只通过 Game 的公开接口操作（update / place），不接触内部状态，
 * 因此模拟结果与真实玩家路径一致。
 */

import { Game } from './game';
import { Rng } from './rng';
import type { StationBuffs } from './meta';
import { isLocked, isWrapping } from './shelf';
import type { LevelConfig, Mode, Settlement } from './types';

export interface BotProfile {
  name: string;
  /** 反应延迟（秒）：包裹出现后多久才开始处理。 */
  delay: number;
  /**
   * 单次拖拽耗时（秒）：**真人一次只能拖一个包裹**。
   *
   * 这是最关键的现实约束。早期版本的 bot 每帧能同时处理所有到期包裹，
   * 相当于无限吞吐，导致全部 60 关的溢出失败率都是 0%——难度数据完全失真。
   * 加上拖拽耗时后，吞吐上限 = 1 / dragTime，到达率超过它就会溢出。
   */
  dragTime: number;
  /** 放错分区的概率。 */
  errorRate: number;
  /** 遇到空间不足 / 锁定时是否等待重试。 */
  retry: boolean;
}

/**
 * 道具使用策略。
 *
 * 用途：量化道具对难度的影响。bot 的策略是**被动救援**——
 * 只在传送带积压时使用，这与真人的实际用法一致。
 */
export interface PropPolicy {
  /** 本局可用道具总数。受单局广告额度（道具 ≤ 2 次）与库存限制。 */
  budget: number;
  /** 传送带包裹数达到此值才触发使用（被动救援）。 */
  congestAt: number;
  /** 允许使用的道具种类（默认全部）。用于单项隔离测量。 */
  allow?: Array<'breath' | 'clear' | 'helper'>;
}

/** 不使用道具。 */
export const NO_PROPS: PropPolicy = { budget: 0, congestAt: 99 };

export const BOT_PROFILES: BotProfile[] = [
  { name: '新手', delay: 1.6, dragTime: 1.2, errorRate: 0.12, retry: true },
  { name: '普通', delay: 1.0, dragTime: 0.85, errorRate: 0.05, retry: true },
  { name: '熟练', delay: 0.6, dragTime: 0.6, errorRate: 0.02, retry: true },
  { name: '高手', delay: 0.35, dragTime: 0.45, errorRate: 0.0, retry: true },
];

/** 独立于出件、图标和扫码的误放随机流。避免大整数连乘丢失低位。 */
export function botErrorRng(seed: number): Rng {
  return new Rng(seed ^ 0x9e3779b1);
}

/** 兼容单局统计调用；连续闯关还需要结算时的手动包裹种类。 */
export function simulate(...args: Parameters<typeof simulateGame>): Settlement {
  return simulateGame(...args).settlement!;
}

/** 单局模拟。dt 建议 1/60。返回已结算的对局供存档模拟读取。 */
export function simulateGame(
  level: LevelConfig,
  profile: BotProfile,
  seed: number,
  mode: Mode = 'challenge',
  dt = 1 / 60,
  propPolicy: PropPolicy = NO_PROPS,
  buffs?: StationBuffs,
): Game {
  const game = new Game(level, seed, mode, buffs);
  const firstSeen = new Map<number, number>();
  const done = new Set<number>();
  /** 放错过一次的包裹：此后只投正确分区（玩家会纠正）。 */
  const corrected = new Set<number>();
  /** 下一次可以开始拖拽的时刻（真人一次只能拖一个）。 */
  let nextFreeAt = 0;
  const errors = botErrorRng(seed);

  // 解压模式与每日无尽模式没有固定结束时间，为批量模拟设置安全上限。
  const maxTime = mode === 'relax' ? level.duration : mode === 'daily' ? 300 : Infinity;

  while (game.phase === 'playing' && game.time < maxTime) {
    game.update(dt);
    if (game.phase !== 'playing') break;

    // 0. 易碎件加固：有货架被易碎件锁住且尚未开始缠泡泡纸时，优先点击货架缠泡泡纸（0.25s 点击成本）
    if (game.time >= nextFreeAt) {
      const needWrap = game.zones.find((z) => isLocked(z) && !isWrapping(z));
      if (needWrap) {
        game.wrap(needWrap.index);
        nextFreeAt = game.time + Math.min(0.25, profile.dragTime * 0.4);
      }
    }

    // 优先处理急件（按剩余时间升序），其次按出现顺序处理
    const ordered = [...game.belt].sort((a, b) => {
      const au = a.kind === 'urgent' ? (a.urgentLeft ?? 99) : 999;
      const bu = b.kind === 'urgent' ? (b.urgentLeft ?? 99) : 999;
      if (au !== bu) return au - bu;
      return b.progress - a.progress;
    });

    for (const pkg of ordered) {
      if (done.has(pkg.id)) continue;
      if (!firstSeen.has(pkg.id)) firstSeen.set(pkg.id, game.time);
      const waited = game.time - firstSeen.get(pkg.id)!;
      if (waited < profile.delay) continue;
      // 手上有包裹在拖：必须等这次拖完
      if (game.time < nextFreeAt) continue;

      // 1. 面单遮挡：先点击扫码（0.25s 点击操作，不阻断后续等待）
      if (pkg.kind === 'obscured' && !pkg.revealed) {
        if (pkg.scanningLeft <= 0) {
          game.scan(pkg.id);
          nextFreeAt = game.time + Math.min(0.25, profile.dragTime * 0.4);
        }
        continue;
      }

      // 2. 超重件：拖入磅秤（若磅秤占用则先处理其他包裹）
      if (pkg.kind === 'overweight') {
        if (game.scaleSlot === null) {
          const wr = game.weigh(pkg.id);
          nextFreeAt = game.time + profile.dragTime;
          if (wr.ok) done.add(pkg.id);
        }
        continue;
      }

      // 3. 退货件：拖入异常箱
      if (pkg.kind === 'return') {
        const rr = game.disposeReturn(pkg.id);
        nextFreeAt = game.time + profile.dragTime;
        if (rr.accepted) done.add(pkg.id);
        continue;
      }

      // 4. VIP 万能件：优先投入最接近打包的未锁定货架
      if (pkg.kind === 'vip') {
        const bestZone = game.pickBestVipZone();
        if (bestZone >= 0) {
          const r = game.place(pkg.id, bestZone);
          nextFreeAt = game.time + profile.dragTime;
          if (r.accepted) done.add(pkg.id);
        }
        continue;
      }

      // 5. 其余件（普通 / 大件 / 易碎 / 已显形遮挡 / 急件）：拖入目标货架
      let target = pkg.zone;
      if (!corrected.has(pkg.id) && profile.errorRate > 0 && errors.next() < profile.errorRate) {
        target = (pkg.zone + 1) % level.zones;
      }
      const r = game.place(pkg.id, target);
      nextFreeAt = game.time + profile.dragTime;
      if (r.accepted) {
        done.add(pkg.id);
      } else if (r.reason === 'wrong_zone') {
        corrected.add(pkg.id);
      } else if (!profile.retry) {
        done.add(pkg.id);
      }
    }

    // 道具：传送带积压时被动使用，优先级 喘息 → 帮手 → 清仓
    if (propPolicy.budget > 0 && game.belt.length >= propPolicy.congestAt) {
      const allow = propPolicy.allow ?? ['breath', 'helper', 'clear'];
      if (allow.includes('breath') && game.propLeft('breath') > 0 && !game.stalled) {
        if (game.useProp('breath').ok) propPolicy.budget -= 1;
      } else if (allow.includes('helper') && game.propLeft('helper') > 0 && !game.helperActive) {
        if (game.useProp('helper').ok) propPolicy.budget -= 1;
      } else if (allow.includes('clear') && game.propLeft('clear') > 0) {
        // 清仓已改版为「指定列立即打包」：优先挑被易碎件冻结的列（立即解冻+打包），
        // 其次挑任意有包裹的列触发打包加分与打包链。
        let best = -1;
        let bestScore = 0;
        for (const z of game.zones) {
          const score = (isLocked(z) ? 100 : 0) + z.items.length;
          if (z.items.length > 0 && score > bestScore) {
            bestScore = score;
            best = z.index;
          }
        }
        if (best >= 0 && game.useProp('clear', best).ok) propPolicy.budget -= 1;
      }
    }
  }

  if (game.phase === 'playing') game.end();
  return game;
}

/**
 * 混合人群构成（用于估算「本关通关率」）。
 * 假设：新手 40%、普通 35%、熟练 20%、高手 5%。
 */
export const POPULATION_MIX: Array<{ profile: string; weight: number }> = [
  { profile: '新手', weight: 0.4 },
  { profile: '普通', weight: 0.35 },
  { profile: '熟练', weight: 0.2 },
  { profile: '高手', weight: 0.05 },
];

/** 按混合人群估算某关的通关率（0–1）。 */
export function estimateClearRate(level: LevelConfig, runs = 200): number {
  let rate = 0;
  for (const part of POPULATION_MIX) {
    const profile = BOT_PROFILES.find((p) => p.name === part.profile);
    if (!profile) continue;
    rate += simulateLevel(level, profile, runs).clearRate * part.weight;
  }
  return rate;
}

export interface LevelStat {
  levelId: number;
  profile: string;
  runs: number;
  clearRate: number;
  /** 每局的得分与是否因溢出失败，供按任意目标分重算通关率。 */
  outcomes: Array<{ score: number; failed: boolean }>;
  /**
   * 溢出失败率（0–1）。
   *
   * **与目标分无关**，因此可作为「该档位能否维持本关」的判据。
   * 校准时用它选基准档位，避免「目标分依赖基准档位、基准档位又依赖目标分」的循环依赖。
   */
  overflowFailRate: number;
  gradeDist: Record<string, number>;
  avgScore: number;
  avgOverflow: number;
  avgMaxCombo: number;
  avgPacks: number;
  avgMaxChain: number;
  failRate: number;
}

export function simulateLevel(
  level: LevelConfig,
  profile: BotProfile,
  runs = 200,
  mode: Mode = 'challenge',
  propPolicy: PropPolicy = NO_PROPS,
): LevelStat {
  const grades: Record<string, number> = { S: 0, A: 0, B: 0, C: 0 };
  let score = 0;
  let overflow = 0;
  let combo = 0;
  let packs = 0;
  let chain = 0;
  let cleared = 0;
  let failed = 0;
  const outcomes: Array<{ score: number; failed: boolean }> = [];
  for (let i = 0; i < runs; i++) {
    // 每局独立一份道具额度
    const s = simulate(level, profile, 1000 + i, mode, 1 / 60, { ...propPolicy });
    grades[s.grade] += 1;
    score += s.score;
    overflow += s.overflow;
    combo += s.maxCombo;
    packs += s.packs;
    chain += s.maxChain;
    if (s.cleared) cleared += 1;
    if (s.failed) failed += 1;
    outcomes.push({ score: s.score, failed: s.failed });
  }
  return {
    levelId: level.id,
    profile: profile.name,
    runs,
    clearRate: cleared / runs,
    outcomes,
    overflowFailRate: failed / runs,
    gradeDist: grades,
    avgScore: score / runs,
    avgOverflow: overflow / runs,
    avgMaxCombo: combo / runs,
    avgPacks: packs / runs,
    avgMaxChain: chain / runs,
    failRate: failed / runs,
  };
}

/**
 * 按给定目标分重算通关率。
 *
 * 通关 = 未因溢出失败 且 得分 ≥ 目标分 × 0.6（B 线）。
 * 校准脚本必须用**当次算出的目标分**来算通关率，否则首轮 TUNING 为空、
 * 目标分为 0 会让通关率虚高到 100%。
 */
export function clearRateAt(stat: LevelStat, targetScore: number): number {
  const bLine = targetScore * 0.6;
  let ok = 0;
  for (const o of stat.outcomes) {
    if (!o.failed && o.score >= bLine) ok += 1;
  }
  return ok / stat.outcomes.length;
}
