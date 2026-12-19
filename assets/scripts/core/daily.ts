/**
 * 每日固定种子无尽爆单模式纯逻辑（零引擎依赖）。
 *
 * 设计要点：
 * 1. 同一日期（YYYY-MM-DD）通过确定性哈希生成全局唯一固定种子，所有玩家遭遇完全一致的出件与波次。
 * 2. 每 30 秒提升 1 波，每波后 10 秒进入「爆单狂潮峰值」，严格满足 beltTime ≥ BELT_TIME_MIN 硬约束。
 * 3. 基于当日固定种子确定性生成 10 位同城店长 NPC 榜单，与玩家当日最佳成绩实时合并排序，提供冲榜目标感。
 */

import { BELT_CAPACITY, BELT_TIME_MIN, DAILY_WAVE_SECONDS, rescueIntervalFor } from './levels';
import { Rng } from './rng';
import type { LevelConfig, PackageKind, SortThemeId } from './types';

export interface DailyTheme {
  id: string;
  title: string;
  desc: string;
  zones: number;
  slotsPerZone: number;
  spawnInterval: number;
  belts: 1 | 2;
  sortTheme: SortThemeId;
  packageMix: Partial<Record<PackageKind, number>>;
}

export const DAILY_THEMES: readonly DailyTheme[] = [
  {
    id: 'night_rush',
    title: '星夜双十一潮',
    desc: '💄 美妆/🍔 食品/📱 数码/👕 服饰 · 大件与易碎密集来袭！',
    zones: 4,
    slotsPerZone: 4,
    spawnInterval: 1.05,
    belts: 1,
    sortTheme: 'promo',
    packageMix: { normal: 0.64, large: 0.16, fragile: 0.12, urgent: 0.08 },
  },
  {
    id: 'scan_mystery',
    title: '盲盒潮玩夜市',
    desc: '🧠 单品归类（美妆/数码/潮玩/穿搭）· 遮挡盲盒扫码对决！',
    zones: 4,
    slotsPerZone: 4,
    spawnInterval: 1.08,
    belts: 1,
    sortTheme: 'night',
    packageMix: { normal: 0.58, large: 0.12, fragile: 0.12, obscured: 0.18 },
  },
  {
    id: 'heavy_express',
    title: '超级云仓年货潮',
    desc: '🧠 单品归类（美妆/美食/数码/服饰）· 超重磅秤 + 闪送急件！',
    zones: 4,
    slotsPerZone: 5,
    spawnInterval: 1.04,
    belts: 1,
    sortTheme: 'mega',
    packageMix: { normal: 0.58, large: 0.14, overweight: 0.14, urgent: 0.14 },
  },
  {
    id: 'return_storm',
    title: '电商售后退货潮',
    desc: '💄 品类分拣（美妆/食品/数码/服饰）· 切记退货投异常箱！',
    zones: 4,
    slotsPerZone: 4,
    spawnInterval: 1.06,
    belts: 1,
    sortTheme: 'promo',
    packageMix: { normal: 0.58, large: 0.12, fragile: 0.1, obscured: 0.1, return: 0.1 },
  },
  {
    id: 'dual_turbo',
    title: '双带鲜活狂飙夜',
    desc: '🧠 鲜活归类（生鲜/饮品/医药/鲜花）· 上下双传送带手速拉满！',
    zones: 4,
    slotsPerZone: 5,
    spawnInterval: 0.96,
    belts: 2,
    sortTheme: 'fresh',
    packageMix: { normal: 0.66, large: 0.14, fragile: 0.1, urgent: 0.1 },
  },
];

/** 把 YYYY-MM-DD 日期键确定性映射为非零 32 位无符号种子（FNV-1a）。 */
export function dailySeedFromDateKey(dateKey: string): number {
  let hash = 0x811c9dc5;
  const input = `yizhan-daily-${dateKey}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash === 0 ? 0x20261210 : hash;
}

/** 便于展示的 4 位十六进制种子标签（例如 #8A4F）。 */
export function dailySeedTag(seed: number): string {
  return `#${(seed & 0xffff).toString(16).toUpperCase().padStart(4, '0')}`;
}

export interface DailyLevelBundle {
  dateKey: string;
  seed: number;
  seedTag: string;
  theme: DailyTheme;
  level: LevelConfig;
}

/** 根据日期键构建当日固定种子的无尽爆单关卡配置。 */
export function buildDailyLevel(dateKey: string): DailyLevelBundle {
  const seed = dailySeedFromDateKey(dateKey);
  const seedTag = dailySeedTag(seed);
  const theme = DAILY_THEMES[seed % DAILY_THEMES.length];

  // 计算最大允许波次倍率以派生安全兜底解锁间隔
  const maxRate = maxDailyWaveRate(theme.spawnInterval);
  const level: LevelConfig = {
    id: 900,
    chapter: 0,
    type: 'rush',
    duration: 36000,
    zones: theme.zones,
    slotsPerZone: theme.slotsPerZone,
    spawnInterval: theme.spawnInterval,
    belts: theme.belts,
    rescueInterval: rescueIntervalFor({
      spawnInterval: theme.spawnInterval,
      waves: [{ at: 0, rate: maxRate }],
    }),
    targetScore: 3000,
    packageMix: theme.packageMix,
    waves: [],
    events: [],
    label: theme.title,
    sortTheme: theme.sortTheme,
    prefill: [
      {
        zone: 0,
        kinds: new Array<PackageKind>(Math.max(1, theme.slotsPerZone - 1)).fill('normal'),
      },
    ],
  };

  return { dateKey, seed, seedTag, theme, level };
}

/** 每日无尽允许的最高到达率倍率，严格保障 beltTime ≥ BELT_TIME_MIN。 */
export function maxDailyWaveRate(baseSpawnInterval: number): number {
  const hardCap = (BELT_CAPACITY * baseSpawnInterval) / BELT_TIME_MIN;
  return Number(Math.max(1.0, Math.min(2.4, hardCap)).toFixed(3));
}

/** 当前无尽波次编号（从 1 开始，每 30 秒推进 1 波）。 */
export function dailyWaveNumber(timeSec: number): number {
  return Math.floor(Math.max(0, timeSec) / DAILY_WAVE_SECONDS) + 1;
}

/** 是否正处于当前波次的后 10 秒「爆单狂潮峰值」。 */
export function isDailyWaveSurge(timeSec: number): boolean {
  const inCycle = Math.max(0, timeSec) % DAILY_WAVE_SECONDS;
  return inCycle >= DAILY_WAVE_SECONDS - 10;
}

/**
 * 每日无尽动态波次到达率：
 * - 每 30 秒升级 1 波，基准速度平滑递增（+14%/波）
 * - 每波后 10 秒叠加 ×1.25 爆单狂潮峰值
 * - 严格截断至 maxDailyWaveRate，确保永远不会违背反应窗口下限
 */
export function dailyWaveRateAt(timeSec: number, baseSpawnInterval: number): number {
  const waveIdx = Math.floor(Math.max(0, timeSec) / DAILY_WAVE_SECONDS);
  const base = 1.0 + waveIdx * 0.14;
  const surge = isDailyWaveSurge(timeSec) ? 1.25 : 1.0;
  return Math.min(maxDailyWaveRate(baseSpawnInterval), Number((base * surge).toFixed(3)));
}

export interface DailyTierInfo {
  name: string;
  icon: string;
  color: string;
}

// 以 365 个日期样本校准前两个晋级点，高段位保留长局目标。
const TIERS: ReadonlyArray<DailyTierInfo & { min: number }> = [
  { min: 0, name: '青铜分拣员', icon: '🥉', color: '#E09F70' },
  { min: 4000, name: '白银快手', icon: '🥈', color: '#C7D6F5' },
  { min: 32000, name: '黄金站长', icon: '🥇', color: '#FF9F43' },
  { min: 100000, name: '铂金闪电手', icon: '💎', color: '#52E0FF' },
  { min: 200000, name: '传说爆单王', icon: '👑', color: '#FFD038' },
];

export function dailyRankTier(score: number): DailyTierInfo {
  for (let i = TIERS.length - 1; i > 0; i--) if (score >= TIERS[i].min) return TIERS[i];
  return TIERS[0];
}

export function nextDailyTier(score: number) {
  return TIERS.find(t => t.min > Math.max(0, score));
}

export interface DailyBoardRow {
  rank: number;
  name: string;
  score: number;
  duration: number;
  maxCombo: number;
  isPlayer: boolean;
}

export interface DailyLeaderboardSnapshot {
  dateKey: string;
  seedTag: string;
  rows: DailyBoardRow[];
  playerRank: number | null;
  beatPercent: number;
  gapToNext: number;
  nextRankName: string | null;
}

const NPC_NAMES = [
  '星夜阿柴',
  '闪电分拣王',
  '泡泡纸大师',
  '双十一战神',
  '老王不爆仓',
  '巷口猫掌柜',
  '顺手狂热者',
  '极速打包侠',
  '小区神算子',
  '午夜拆箱猫',
  '金箱猎人',
  '无影扫码枪',
  '铁臂称重王',
  '夜市急送哥',
];

/**
 * 构建今日固定种子的每日无尽爆单 Top 10 排行榜。
 * 10 位 NPC 成绩由当日种子确定性生成；若玩家今日已有成绩则合并排名。
 */
export function buildDailyLeaderboard(
  dateKey: string,
  playerBestScore: number,
  playerDuration = 0,
  playerCombo = 0,
): DailyLeaderboardSnapshot {
  const seed = dailySeedFromDateKey(dateKey);
  const rng = new Rng((seed ^ 0x9e3779b9) >>> 0);

  // 洗牌选取 10 个不重复店长名
  const pool = [...NPC_NAMES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = rng.int(0, i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  // 10 档梯度分数锚点（未出战时也填满 Top 10 榜单无空位，玩家上榜后自然挤入排名）
  const anchors = [2500, 5500, 12000, 26000, 48000, 78000, 115000, 165000, 230000, 310000];
  const entries: Array<Omit<DailyBoardRow, 'rank'>> = anchors.map((anchor, idx) => {
    const jitter = Math.round((rng.next() - 0.5) * anchor * 0.14);
    const score = Math.max(1500, Math.round((anchor + jitter) / 100) * 100);
    const duration = Math.round(24 + idx * 26 + rng.next() * 16);
    const maxCombo = Math.round(12 + idx * 29 + rng.next() * 14);
    return {
      name: pool[idx],
      score,
      duration,
      maxCombo,
      isPlayer: false,
    };
  });

  if (playerBestScore > 0) {
    entries.push({
      name: '我（本店长）',
      score: playerBestScore,
      duration: Math.round(playerDuration),
      maxCombo: playerCombo,
      isPlayer: true,
    });
  }

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.isPlayer ? -1 : b.isPlayer ? 1 : 0;
  });

  const rows: DailyBoardRow[] = entries.slice(0, 10).map((e, i) => ({
    ...e,
    rank: i + 1,
  }));

  let playerRank: number | null = null;
  let beatPercent = 0;
  let gapToNext = 0;
  let nextRankName: string | null = null;

  if (playerBestScore > 0) {
    const fullIdx = entries.findIndex((e) => e.isPlayer);
    playerRank = fullIdx + 1;
    // 同分时玩家排在前面，但不算严格超越。
    const beaten = entries.filter(e => e.score < playerBestScore).length;
    beatPercent = Math.round(beaten * 100 / anchors.length);
    if (fullIdx > 0) {
      const ahead = entries[fullIdx - 1];
      gapToNext = Math.max(1, ahead.score - playerBestScore);
      nextRankName = ahead.name;
    }
  } else {
    gapToNext = entries[entries.length - 1]?.score ?? 1500;
    nextRankName = entries[entries.length - 1]?.name ?? null;
  }

  return {
    dateKey,
    seedTag: dailySeedTag(seed),
    rows,
    playerRank,
    beatPercent,
    gapToNext,
    nextRankName,
  };
}
