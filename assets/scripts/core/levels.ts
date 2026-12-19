/**
 * 关卡配置表与数值常量（v3.0 · 打包发货）。
 *
 * 首章按新手连续闯关表现设定目标分，后续章节由 tools/calibrate.mjs 校准。
 */

import { sortThemeForChapter } from './categories';
import { TUNING } from './tuning';
import type { EventKind, LevelConfig, LevelEvent, PackageKind, SortThemeId, Wave } from './types';

/** 传送带单带容量（件）：1080px ÷ 140px 包裹图标，取整。 */
export const BELT_CAPACITY = 7;

/**
 * 易碎件冻结时长占 beltTime 的比例。
 *
 * **硬约束：冻结时长必须显著小于 beltTime**。
 * 若冻结时长 ≥ beltTime，目标为该列的包裹必然在解冻前到达传送带末端溢出——
 * 与「易碎件」本身无关，是纯粹的结构性死局。
 * v3.2 校准时 rescueInterval 固定 4 秒，第 39 关起 beltTime 降到 3.7 秒以下，
 * 全档位 bot 通关率归零。改为按 beltTime 派生后问题消失。
 */
export const RESCUE_RATIO = 0.6;

/** 某关在波次峰值时的最小 beltTime（秒）。 */
export function minBeltTime(lv: Pick<LevelConfig, 'spawnInterval' | 'waves'>): number {
  const peak = lv.waves.length > 0 ? Math.max(...lv.waves.map((w) => w.rate)) : 1;
  return BELT_CAPACITY * (lv.spawnInterval / peak);
}

/**
 * 由「波次峰值时的最小 beltTime」派生兜底出库（易碎件冻结）间隔。
 *
 * 必须用**峰值**而非基准值：波次高峰段 beltTime 会缩短，
 * 若按基准值派生，高峰段就会出现冻结时长 ≥ beltTime 的死局。
 */
export function rescueIntervalFor(lv: Pick<LevelConfig, 'spawnInterval' | 'waves'>): number {
  return Number((minBeltTime(lv) * RESCUE_RATIO).toFixed(2));
}

/** beltTime 硬约束（秒）：最慢单件处理链为超重件拖拽 + 0.8s 称重。 */
export const BELT_TIME_MIN = 2.0;

// ---------- 局内道具（策划案 5.1） ----------

/** 喘息：传送带暂停时长（秒）。 */
export const BREATH_DURATION = 5;

/** 帮手：一次使用可自动上架的件数（5 件连飞上架，强爽感且易触发打包链）。 */
export const HELPER_COUNT = 5;

/** 单局使用上限（与广告额度无关，免费与好评兑换获取的次数同样计入）。 */
export const PROP_LIMIT: Record<'breath' | 'clear' | 'helper', number> = {
  breath: 2,
  clear: 1,
  helper: 2,
};

/** 单局激励广告额度池（复活 1 + 道具 2 + 双倍 1 共享）。 */
export const AD_QUOTA_PER_RUN = 3;

/** 单局通过激励广告获取道具的次数上限。 */
export const PROP_AD_LIMIT = 2;

/** 好评兑换「喘息」免费次数的价格。 */
export const BREATH_PRICE = 50;

/** 每日免费喘息次数。 */
export const BREATH_FREE_DAILY = 1;

/** 章节首通奖励好评（10 章 × 100 = 1000）。 */
export const CHAPTER_CLEAR_PRAISE = 100;

/** 挑战模式溢出上限（满则失败）。 */
export const OVERFLOW_LIMIT = 3;

/** 爆仓警报阈值：溢出达到此值时打包奖励 ×2。 */
export const ALERT_AT = 2;

/** 放置基础分。 */
export const BASE_SCORE = 10;

/** 打包基础分。 */
export const PACK_BASE = 100;

/** 打包链窗口（秒）：两次打包间隔不超过此值则链 +1。 */
export const PACK_CHAIN_WINDOW = 6;

/** 打包链倍率上限对应的链数。 */
export const PACK_CHAIN_MAX = 5;

/** 顺手狂热（充能）触发所需的连击数（12 连击即可点燃高潮）。 */
export const FLOW_COMBO_STEP = 12;

/** 顺手狂热状态持续时间（秒）：得分 ×2 且缠泡泡纸速度 ×2。 */
export const FLOW_DURATION = 7;

/** 极速手速判定阈值：包裹在传送带前 38% 进度内被手动精准上架触发加分。 */
export const FAST_PLACE_PROGRESS = 0.38;

/** 极速手速放置分倍率（+25% 爽感加分）。 */
export const FAST_PLACE_MULT = 1.25;

/** 首章冲分关与 Boss 降速后，仍在各自的高峰波次提示加速。 */
export const CH1_RUSH_WAVE_THRESHOLD = 1.2;
export const RUSH_WAVE_THRESHOLD = 1.35;

/** 爆仓复活赠送的紧急喘息时长（秒）。 */
export const REVIVE_BREATH_DURATION = 6;

/** 高连击触发金色「VIP 万能包裹」的连击步长（常规关每 10 连击奖励 1 件）。 */
export const VIP_COMBO_STEP = 10;

/** 冲分关（rush）专属高频 VIP 步长（每 6 连击即送 1 件金色 VIP 万能包裹，爽刷高分）。 */
export const RUSH_VIP_COMBO_STEP = 6;

/** 金色 VIP 万能包裹放置分倍率（×2.0）。 */
export const VIP_PLACE_MULT = 2.0;

/** 含 VIP 万能包裹的货架触发打包时的额外黄金赏金比例（+50%）。 */
export const VIP_PACK_BONUS_RATE = 0.5;

/** 每日无尽爆单每波时长（秒）。 */
export const DAILY_WAVE_SECONDS = 30;

/** 解压模式的到达间隔倍率（>1 更慢）。 */
export const RELAX_INTERVAL_RATE = 1.5;

// ---------- 中后期 5 种装置常量（策划案 3.5） ----------

/** 易碎件：点击货架缠泡泡纸加固耗时（秒）。 */
export const WRAP_DURATION = 0.4;

/** 面单遮挡：扫码枪显形耗时（秒）。 */
export const SCAN_DURATION = 0.6;

/** 超重件：磅秤称重耗时（秒）。 */
export const SCALE_DURATION = 0.8;

/** 急件：倒计时占 beltTime 的比例（策划案 3.5：0.7）。 */
export const URGENT_RATIO = 0.7;

/** 急件：倒计时内上架的放置分倍率（不影响打包分）。 */
export const URGENT_PLACE_MULT = 1.5;

/** 急件：超时扣分（同时连击清零、按溢出处理）。 */
export const URGENT_TIMEOUT_PENALTY = 50;

/** 连击倍率分档。 */
export function comboMultiplier(combo: number): number {
  if (combo >= 20) return 3.0;
  if (combo >= 10) return 2.0;
  if (combo >= 5) return 1.5;
  return 1.0;
}

/**
 * 打包链倍率。
 *
 * 链 1 → ×1，2 → ×1.5，3 → ×2，4 → ×2.5，5+ → ×3。
 */
export function chainMultiplier(chain: number): number {
  const c = Math.max(1, Math.min(chain, PACK_CHAIN_MAX));
  return 1 + 0.5 * (c - 1);
}

/**
 * 打包频率（次/秒）= 1 ÷ (每区格数 × 到达间隔)。
 *
 * 推导：每列接收速率为 1 ÷ (到达间隔 × 分区数)，填满一列需「格数」件，
 * 因此单列打包周期 = 格数 × 到达间隔 × 分区数；全部分区合计
 * = 分区数 ÷ 单列周期 = 1 ÷ (格数 × 到达间隔)。
 * **与分区数无关**——这是打包节奏的核心公式。
 */
export function packFrequency(slots: number, spawnInterval: number): number {
  return 1 / (slots * spawnInterval);
}

/**
 * 波次 `rate` 的语义：到达**率**倍率（有效间隔 = spawnInterval ÷ rate）。
 *
 * 策划案 4.3 写「到达间隔倍率」，但同段又规定「高峰段 rate 1.2–1.5，制造压力峰值」。
 * 若 rate 直接乘在间隔上，高峰段反而更慢，与意图矛盾。此处按意图实现，
 * 该措辞冲突仍需在策划案 4.3 中订正。
 */
export function effectiveSpawnInterval(spawnInterval: number, rate: number): number {
  return spawnInterval / rate;
}

/** 反应窗口 beltTime（秒）= 单带容量 × 有效到达间隔。 */
export function beltTime(spawnInterval: number, rate = 1): number {
  return BELT_CAPACITY * effectiveSpawnInterval(spawnInterval, rate);
}

/** 某时刻的波次倍率（按关卡时长归一）。 */
export function waveRateAt(waves: Wave[], t: number, duration: number): number {
  if (waves.length === 0) return 1;
  const progress = duration > 0 ? t / duration : 0;
  let rate = waves[0].rate;
  for (const w of waves) {
    if (progress >= w.at) rate = w.rate;
  }
  return rate;
}

const ALL_NORMAL: Partial<Record<PackageKind, number>> = { normal: 1 };
/** 第 3 关引入大件。 */
const WITH_LARGE: Partial<Record<PackageKind, number>> = { normal: 0.82, large: 0.18 };
/** 首章第 4–5 关共用易碎件入门配比，第 7–9 关共用综合练习配比。 */
const CH1_EASY: Partial<Record<PackageKind, number>> = { normal: 0.84, large: 0.1, fragile: 0.06 };
const CH1_MIX: Partial<Record<PackageKind, number>> = { normal: 0.8, large: 0.12, fragile: 0.08 };
/** 解压轻快档混合包。 */
const WITH_FRAGILE: Partial<Record<PackageKind, number>> = { normal: 0.86, large: 0.09, fragile: 0.05 };

/** 第 2 关尾段轻度加速：首次建立时间压迫感。 */
const WAVES_WARMUP: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.55, rate: 1.15 },
];
/** 第 3 关中段小高峰。 */
const WAVES_L3: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.35, rate: 1.16 },
  { at: 0.75, rate: 1.05 },
];
/** 第 4 关首次加固教学，中段和尾段各一次小高峰。 */
const WAVES_SPIKE: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.3, rate: 1.22 },
  { at: 0.56, rate: 1.0 },
  { at: 0.74, rate: 1.26 },
];
const WAVES_STANDARD: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.3, rate: 1.16 },
  { at: 0.58, rate: 1.02 },
  { at: 0.74, rate: 1.18 },
];
const WAVES_L6: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.28, rate: 1.16 },
  { at: 0.55, rate: 1.04 },
  { at: 0.72, rate: 1.18 },
];
const WAVES_L7: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.28, rate: 1.17 },
  { at: 0.55, rate: 1.04 },
  { at: 0.72, rate: 1.20 },
];
const WAVES_L8: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.28, rate: 1.20 },
  { at: 0.55, rate: 1.04 },
  { at: 0.72, rate: 1.23 },
];
const WAVES_L9: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.28, rate: 1.17 },
  { at: 0.54, rate: 1.05 },
  { at: 0.72, rate: 1.20 },
];
/** 第 1 章 Boss 关专属三波压轴高峰。 */
const WAVES_BOSS_CH1: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.22, rate: 1.20 },
  { at: 0.44, rate: 1.02 },
  { at: 0.56, rate: 1.23 },
  { at: 0.72, rate: 1.04 },
  { at: 0.80, rate: 1.26 },
];

/** 营业事件按关卡进度触发，缩短时长后保留原波次内的位置。 */
const EVENTS_L8: LevelEvent[] = [{ at: 0.4, kind: 'urge', zone: 1 }];
const EVENTS_L9: LevelEvent[] = [
  { at: 0.3, kind: 'group', zone: 0 },
  { at: 0.7, kind: 'urge', zone: 2 },
];
const EVENTS_L10: LevelEvent[] = [
  { at: 0.35, kind: 'stall' },
  { at: 0.65, kind: 'urge', zone: 1 },
];
const EVENTS_L4: LevelEvent[] = [
  { at: 0.3, kind: 'urge', zone: 1 },
  { at: 0.6, kind: 'stall' },
];
const NO_EVENTS: LevelEvent[] = [];

/**
 * 开局预置：让 0 号列「差 1 件满」。
 *
 * 设计原则：**每一关都必须在开局 3 秒内给出第一次打包**。
 * 玩家进入关卡后第一次拖放就触发爽点，而不是干等 10 秒。
 */
function prefillOne(slots: number): Array<{ zone: number; kinds: PackageKind[] }> {
  return [{ zone: 0, kinds: new Array<PackageKind>(Math.max(1, slots - 1)).fill('normal') }];
}

/**
 * 第一章：第 3 关引入大件，第 4 关引入易碎件。
 * 第 4、8 关形成双峰，第 5、9 关放缓，第 10 关以三波高峰收尾。
 */
const CH1_RAW: Omit<LevelConfig, 'rescueInterval'>[] = [
  {
    // 教学关：预置东区 2/3，第一次拖放即打包。溢出不判负。
    id: 1, chapter: 1, type: 'tutorial', duration: 30,
    zones: 2, slotsPerZone: 3, spawnInterval: 1.55,
    targetScore: 200, packageMix: ALL_NORMAL, waves: [], events: NO_EVENTS,
    tutorial: 'drag', prefill: [{ zone: 0, kinds: ['normal', 'normal'] }],
  },
  {
    // 引入三分区与尾段提速：首次感受节奏压力。
    id: 2, chapter: 1, type: 'normal', duration: 40,
    zones: 3, slotsPerZone: 3, spawnInterval: 1.45,
    targetScore: 2600, packageMix: ALL_NORMAL, waves: WAVES_WARMUP, events: NO_EVENTS,
    tutorial: 'pack', prefill: prefillOne(3),
  },
  {
    // 引入大件 + 首次中段小高峰（大件首秀时停教学）
    id: 3, chapter: 1, type: 'normal', duration: 45,
    zones: 3, slotsPerZone: 4, spawnInterval: 1.4,
    targetScore: 3500, packageMix: WITH_LARGE, waves: WAVES_L3, events: NO_EVENTS,
    tutorial: 'large', prefill: prefillOne(4),
  },
  {
    id: 4, chapter: 1, type: 'rush', duration: 50,
    zones: 3, slotsPerZone: 4, spawnInterval: 1.4,
    targetScore: 5100, packageMix: CH1_EASY, waves: WAVES_SPIKE, events: EVENTS_L4,
    tutorial: 'fragile', prefill: prefillOne(4),
  },
  {
    id: 5, chapter: 1, type: 'normal', duration: 50,
    zones: 3, slotsPerZone: 4, spawnInterval: 1.41,
    targetScore: 3900, packageMix: CH1_EASY, waves: WAVES_STANDARD, events: NO_EVENTS,
    prefill: prefillOne(4),
  },
  {
    id: 6, chapter: 1, type: 'normal', duration: 55,
    zones: 4, slotsPerZone: 4, spawnInterval: 1.39,
    targetScore: 4900, packageMix: { normal: 0.83, large: 0.1, fragile: 0.07 }, waves: WAVES_L6, events: NO_EVENTS,
    prefill: prefillOne(4),
  },
  {
    id: 7, chapter: 1, type: 'normal', duration: 55,
    zones: 4, slotsPerZone: 4, spawnInterval: 1.39,
    targetScore: 5500, packageMix: CH1_MIX, waves: WAVES_L7, events: EVENTS_L8,
    prefill: prefillOne(4),
  },
  {
    id: 8, chapter: 1, type: 'rush', duration: 60,
    zones: 4, slotsPerZone: 5, spawnInterval: 1.39,
    targetScore: 7300, packageMix: CH1_MIX, waves: WAVES_L8, events: EVENTS_L9,
    prefill: prefillOne(5),
  },
  {
    id: 9, chapter: 1, type: 'normal', duration: 60,
    zones: 4, slotsPerZone: 5, spawnInterval: 1.4,
    targetScore: 6000, packageMix: CH1_MIX, waves: WAVES_L9, events: EVENTS_L9,
    prefill: prefillOne(5),
  },
  {
    id: 10, chapter: 1, type: 'boss', duration: 65,
    zones: 4, slotsPerZone: 5, spawnInterval: 1.38,
    targetScore: 7700, packageMix: { normal: 0.79, large: 0.12, fragile: 0.09 }, waves: WAVES_BOSS_CH1, events: EVENTS_L10,
    prefill: prefillOne(5),
  },
];

/**
 * 解压模式的节奏档位。
 *
 * 解压模式**不设关卡、不设解锁、不设评级**——进度与解锁本身就是压力来源，
 * 与「解压」定位矛盾。玩家进入后直接开玩，可随时在暂停菜单切换节奏档位。
 *
 * 到达间隔为「挑战基准值」，实际运行时会再乘以 RELAX_INTERVAL_RATE（1.5）。
 */
export interface RelaxTier {
  key: 'easy' | 'mild' | 'brisk';
  label: string;
  desc: string;
  /** 挑战基准到达间隔（秒），实际间隔 = 该值 × 1.5 */
  spawnInterval: number;
  zones: number;
  slotsPerZone: number;
  packageMix: Partial<Record<PackageKind, number>>;
}

export const RELAX_TIERS: RelaxTier[] = [
  {
    key: 'easy', label: '悠闲', desc: '很慢，适合放空',
    spawnInterval: 1.5, zones: 2, slotsPerZone: 3, packageMix: ALL_NORMAL,
  },
  {
    key: 'mild', label: '舒缓', desc: '节奏适中，有大件',
    spawnInterval: 1.1, zones: 3, slotsPerZone: 4, packageMix: WITH_LARGE,
  },
  {
    key: 'brisk', label: '轻快', desc: '更快，但依然不会失败',
    spawnInterval: 0.85, zones: 3, slotsPerZone: 4, packageMix: WITH_FRAGILE,
  },
];

export function getRelaxTier(key: string): RelaxTier {
  return RELAX_TIERS.find((t) => t.key === key) ?? RELAX_TIERS[0];
}

/** 把节奏档位包装成一份关卡配置，供 Game 使用。 */
export function relaxLevel(tierKey: string): LevelConfig {
  const t = getRelaxTier(tierKey);
  const sortTheme: SortThemeId =
    t.key === 'easy' ? 'region' : t.key === 'mild' ? 'promo' : 'mega';
  return {
    id: 0,
    chapter: 0,
    type: 'normal',
    // 解压模式无计时；给一个名义上限，Game 在解压模式下不会因时间结算。
    duration: 3600,
    zones: t.zones,
    slotsPerZone: t.slotsPerZone,
    spawnInterval: t.spawnInterval,
    targetScore: 0,
    packageMix: t.packageMix,
    waves: [],
    events: [],
    label: t.label,
    sortTheme,
    prefill: [{ zone: 0, kinds: new Array<PackageKind>(t.slotsPerZone - 1).fill('normal') }],
    rescueInterval: rescueIntervalFor({ spawnInterval: t.spawnInterval, waves: [] }),
  };
}

// ---------- 第 11–99 关：按公式生成，难度沿 10 章平滑递进 ----------

/** 线性插值。 */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

/**
 * P06 每章给出基础局长以及各关的出件间隔（秒）。
 * P08.1 单带后段按保护后的实际处理量标定，保留两次高峰与章末三波。
 * 第 5、8 关提速，第 6、9 关回落，章末三波压轴。终章只有 9 关，
 * 第 98 关留作最后一次缓冲。教学、扩区和换格时优先留出适应时间。
 */
const CHAPTER_PACE = [
  { seconds: 65, intervals: [1.45, 1.43, 1.42, 1.46, 1.43, 1.46, 1.42, 1.42, 1.46, 1.43] },
  { seconds: 70, intervals: [1.43, 1.41, 1.39, 1.43, 1.39, 1.43, 1.39, 1.38, 1.42, 1.41] },
  { seconds: 75, intervals: [1.37, 1.34, 1.39, 1.32, 1.28, 1.37, 1.31, 1.29, 1.35, 1.32] },
  { seconds: 80, intervals: [1.29, 1.32, 1.26, 1.23, 1.27, 1.28, 1.21, 1.25, 1.26, 1.27] },
  { seconds: 85, intervals: [1.28, 1.21, 1.18, 1.16, 1.12, 1.24, 1.15, 1.11, 1.2, 1.09] },
  { seconds: 90, intervals: [1.19, 1.15, 1.13, 1.11, 1.08, 1.17, 1.11, 1.06, 1.15, 1.065] },
  { seconds: 95, intervals: [1.15, 1.12, 1.1, 1.09, 1.04, 1.14, 1.09, 1.02, 1.13, 1.045] },
  { seconds: 100, intervals: [1.13, 1.09, 1.08, 1.06, 1.05, 1.12, 1.06, 1.045, 1.1, 1.045] },
  { seconds: 105, intervals: [1.11, 1.07, 1.05, 1.04, 1.055, 1.1, 1.045, 1.09, 1.05] },
];

function laterPace(n: number, chapter: number, inChapter: number, tutorial: boolean) {
  const { seconds, intervals } = CHAPTER_PACE[chapter - 2];
  const spawnInterval = intervals[inChapter - 1];
  const boss = n === TOTAL_LEVELS || inChapter === 10;
  const surge = inChapter === 5 || (chapter === 10 ? inChapter === 7 : inChapter === 8);
  const rest = tutorial || inChapter === 1 || inChapter === 6 || (chapter === 10 ? inChapter === 8 : inChapter === 9);
  const duration = seconds + (boss ? 10 : surge ? 5 : 0);
  const peak = Number((RUSH_WAVE_THRESHOLD + (chapter - 2) * .01).toFixed(2));
  // 首次接触新机制先走一轮平稳波次。双带教学在后段保留一次短爆单。
  const regular = Number(((rest ? 1.15 : 1.22) + (chapter - 2) * .015).toFixed(2));
  // 末两章高峰更快，缩短连续爆单时间，让积压有机会在下一波前清完。
  const recovery = chapter >= 9 ? .02 : 0;
  const rates = boss
    ? [[0, 1], [.2, 1.22], [.34, 1], [.48, RUSH_WAVE_THRESHOLD], [.62 - recovery, .96], [.8, peak]]
    : surge
    ? [[0, 1], [.26, RUSH_WAVE_THRESHOLD], [.43 - recovery, .95], [.7, peak], [.87 - recovery, 1]]
    : [[0, 1], [.3, regular - .06], [.44, .96], [.72, n === 51 ? RUSH_WAVE_THRESHOLD : regular], [.88, 1]];
  // P08.3 只提前两个高峰的起点，保留原结束时间、局长和章末预热波。
  const pressure = chapter >= 6 && (boss || surge);
  // 后三章基础间隔已经很短，过度提速会使零设施局爆仓，同时给高设施局送分。
  const multiplier = chapter <= 7 ? 1.03 : 1.01;
  const waves: Wave[] = rates.map(([at, rate]) =>
    pressure && rate >= RUSH_WAVE_THRESHOLD
      ? { at: at - 1 / duration, rate: Number((rate * multiplier).toFixed(3)) }
      : { at, rate: Number(rate.toFixed(2)) });
  return { duration, spawnInterval, waves };
}

function buildLater(n: number): Omit<LevelConfig, 'rescueInterval'> {
  const chapter = Math.ceil(n / 10);
  const inChapter = ((n - 1) % 10) + 1;
  const t = (n - 11) / 88;
  const zones = n <= 35 ? 4 : n <= 55 ? 5 : 6;
  const slotsPerZone = n <= 25 ? 4 : n <= 55 ? 5 : 6;

  const large = Number(lerp(0.11, 0.16, t).toFixed(3));
  const fragile = Number(lerp(0.08, 0.12, t).toFixed(3));
  const obscured = n >= 14 ? Number(lerp(0.09, 0.14, (n - 14) / 85).toFixed(3)) : 0;
  const overweight = n >= 24 ? Number(lerp(0.07, 0.11, (n - 24) / 75).toFixed(3)) : 0;
  const urgent = n >= 33 ? Number(lerp(0.08, 0.13, (n - 33) / 66).toFixed(3)) : 0;
  const ret = n >= 42 ? Number(lerp(0.07, 0.11, (n - 42) / 57).toFixed(3)) : 0;
  const normal = Number(
    Math.max(0.2, 1 - large - fragile - obscured - overweight - urgent - ret).toFixed(3),
  );
  const packageMix: Partial<Record<PackageKind, number>> = {
    normal,
    large,
    fragile,
    ...(obscured > 0 ? { obscured } : {}),
    ...(overweight > 0 ? { overweight } : {}),
    ...(urgent > 0 ? { urgent } : {}),
    ...(ret > 0 ? { return: ret } : {}),
  };
  const belts: 1 | 2 = n >= 51 ? 2 : 1;

  const type: LevelConfig['type'] =
    n === TOTAL_LEVELS || inChapter === 10 ? 'boss' : inChapter === 5 ? 'rush' : 'normal';

  // 事件：前 14 关无，15–30 关 1 次，31–70 关 2 次，71–99 关 3 次；终极总 Boss L99 终盘追加正面团购爆发
  const events: LevelEvent[] = [];
  if (n >= 15) {
    const kinds: EventKind[] = ['urge', 'stall', 'group'];
    events.push({ at: n >= 71 ? 0.25 : 0.3, kind: kinds[n % 3], zone: n % zones });
  }
  if (n >= 31) {
    const kinds: EventKind[] = ['stall', 'urge', 'group'];
    events.push({ at: n >= 71 ? 0.55 : 0.65, kind: kinds[(n + 1) % 3], zone: (n + 2) % zones });
  }
  if (n >= 71) {
    const kinds: EventKind[] = ['group', 'urge', 'stall'];
    events.push({ at: 0.78, kind: kinds[(n + 2) % 3], zone: (n + 4) % zones });
  }
  if (n === TOTAL_LEVELS) {
    events.push({ at: 0.86, kind: 'group', zone: 0 });
  }

  const tutorial: LevelConfig['tutorial'] =
    n === 14 ? 'obscured'
    : n === 24 ? 'overweight'
    : n === 33 ? 'urgent'
    : n === 42 ? 'return'
    : n === 51 ? 'dual_belt'
    : undefined;

  const { duration, spawnInterval, waves } = laterPace(n, chapter, inChapter, !!tutorial);

  // 终极总 Boss（L99）开局双列差 1 件满，开局 3 秒即享 DOUBLE! 双连开场高燃仪式感
  const prefill =
    n === TOTAL_LEVELS
      ? [
          { zone: 0, kinds: new Array<PackageKind>(Math.max(1, slotsPerZone - 1)).fill('normal') },
          { zone: 1, kinds: new Array<PackageKind>(Math.max(1, slotsPerZone - 1)).fill('normal') },
        ]
      : prefillOne(slotsPerZone);

  return {
    id: n,
    chapter,
    type,
    duration,
    zones,
    slotsPerZone,
    spawnInterval,
    belts,
    targetScore: 0,
    packageMix,
    waves,
    events,
    ...(tutorial ? { tutorial } : {}),
    prefill,
  };
}

/**
 * 统一装配：派生冻结时长 + 注入校准表里的目标分与通关率。
 *
 * 冻结时长在此统一派生，从构造上保证「冻结 < 峰值 beltTime」这条硬约束，
 * 避免任何手工配置遗漏。
 */
function assemble(lv: Omit<LevelConfig, 'rescueInterval'>): LevelConfig {
  const t = TUNING[lv.id];
  return {
    ...lv,
    sortTheme: lv.sortTheme ?? sortThemeForChapter(lv.chapter),
    rescueInterval: rescueIntervalFor(lv),
    targetScore: lv.chapter === 1 ? lv.targetScore : t?.targetScore ?? lv.targetScore,
    clearRate: t ? t.clearRate : lv.clearRate,
  };
}

/** 总关卡数（10 章共 99 关；第 1–9 章每章 10 关，第 10 章 9 关以 L99 为终极总 Boss）。 */
export const TOTAL_LEVELS = 99;

/** 总章节数。 */
export const CHAPTER_COUNT = 10;

/** 全关卡满星章上限（99 × 3 = 297）。 */
export const MAX_STARS = TOTAL_LEVELS * 3;

/** P08.3：保留通关和二星线。后期按章缩小三星分差，仍要求至多漏一件。 */
const S_PERCENT = [150, 130, 120, 115, 115, 110, 108, 105, 104, 104];
export const S_MAX_OVERFLOW = 1;
export function gradeTargets(level: Pick<LevelConfig, 'targetScore' | 'chapter'>) {
  const { targetScore: A, chapter } = level;
  return { B: Math.ceil(A * 60 / 100), A, S: Math.ceil(A * (S_PERCENT[chapter - 1] ?? 150) / 100) };
}

/** 全部 99 关（第 1–10 关手工配置，第 11–99 关公式生成）。 */
export const LEVELS: LevelConfig[] = [
  ...CH1_RAW,
  ...Array.from({ length: TOTAL_LEVELS - CH1_RAW.length }, (_, i) => buildLater(i + 11)),
].map(assemble);

/** 第 1 章 10 关（保留导出，供测试与文档引用）。 */
export const CHAPTER_1: LevelConfig[] = LEVELS.slice(0, 10);

/** 某章的全部关卡（第 1–9 章 10 关，第 10 章 9 关）。 */
export function chapterLevels(chapter: number): LevelConfig[] {
  return LEVELS.filter((l) => l.chapter === chapter);
}

/** 某章的 Boss 关 ID（第 1–9 章为 ch×10，第 10 章为 99）。 */
export function chapterBossLevelId(chapter: number): number {
  return Math.min(TOTAL_LEVELS, chapter * 10);
}

export function getLevel(id: number): LevelConfig | undefined {
  return LEVELS.find((l) => l.id === id);
}
