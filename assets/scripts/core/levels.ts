/**
 * 关卡配置表与数值常量（v3.0 · 打包发货）。
 *
 * packageMix / waves / events 三张表在策划案中尚未落表（审计 P1-6 / P1-7），
 * 此处数值为**占位值**，仅用于让 MVP 可运行，须在 M1 阶段按实测校准后替换。
 *
 * targetScore 由 tools/simulate.mjs 的模拟结果校准（见 README）。
 */

import { TUNING } from './tuning';
import type { EventKind, LevelConfig, LevelEvent, PackageKind, Wave } from './types';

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
export const BREATH_DURATION = 10;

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

/** 章节首通奖励好评（6 章 × 100 = 600，见 6.1）。 */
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

/** 爆单高峰期判定阈值：波次到达率 ≥ 1.35× 时进入爆单高潮。 */
export const RUSH_WAVE_THRESHOLD = 1.35;

/** 爆仓复活赠送的紧急喘息时长（秒）。 */
export const REVIVE_BREATH_DURATION = 6;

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
/** 第 1 章：易碎件首秀档（占比提升，制造明显的锁列节奏与缠泡泡纸博弈）。 */
const CH1_EASY: Partial<Record<PackageKind, number>> = { normal: 0.78, large: 0.1, fragile: 0.12 };
/** 第 1 章：中后段混合档（高密度易碎件 + 大件冲刺）。 */
const CH1_MIX: Partial<Record<PackageKind, number>> = { normal: 0.73, large: 0.12, fragile: 0.15 };
/** 解压轻快档混合包。 */
const WITH_FRAGILE: Partial<Record<PackageKind, number>> = { normal: 0.86, large: 0.09, fragile: 0.05 };

/** 第 2 关尾段轻度加速：首次建立时间压迫感。 */
const WAVES_WARMUP: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.55, rate: 1.22 },
];
/** 第 3 关中段小高峰。 */
const WAVES_L3: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.35, rate: 1.28 },
  { at: 0.75, rate: 1.05 },
];
/** 第 4 关「爆仓挑战」双高峰爆单波次：正好卡在普通玩家极限边缘，显著拉高道具救场需求。 */
const WAVES_SPIKE: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.3, rate: 1.36 },
  { at: 0.56, rate: 1.0 },
  { at: 0.74, rate: 1.42 },
];
const WAVES_STANDARD: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.3, rate: 1.36 },
  { at: 0.58, rate: 1.02 },
  { at: 0.74, rate: 1.4 },
];
const WAVES_130: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.28, rate: 1.38 },
  { at: 0.55, rate: 1.04 },
  { at: 0.72, rate: 1.44 },
];
const WAVES_145: Wave[] = [
  { at: 0, rate: 1.0 },
  { at: 0.28, rate: 1.42 },
  { at: 0.54, rate: 1.05 },
  { at: 0.72, rate: 1.48 },
];

/** 占位事件：第 8 关起启用，每局 0–2 次。审计 P1-7 待校准。 */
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
 * 第 1 章 10 关（v3.1 · 前摇压缩 + 难度陡升）。
 *
 * 设计目标（参考《羊了个羊》的前摇控制）：
 * - 第 1 关 30 秒，**开局 2–3 秒内必须出现第一次打包**（靠 prefill 预置货架）
 * - 第 1 关不允许失败；第 2 关起引入溢出压力
 * - 装置前置：大件第 3 关、易碎件第 5 关（v2.1 分别是第 5、9 关）
 * - 第 4 关「爆仓挑战」难度明显跳升，配合通关率展示制造话题
 *
 * targetScore 由 tools/simulate.mjs 校准（熟练 bot 均分 ÷ 1.2）。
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
    id: 2, chapter: 1, type: 'normal', duration: 45,
    zones: 3, slotsPerZone: 3, spawnInterval: 1.3,
    targetScore: 0, packageMix: ALL_NORMAL, waves: WAVES_WARMUP, events: NO_EVENTS,
    tutorial: 'pack', prefill: prefillOne(3),
  },
  {
    // 引入大件 + 首次中段小高峰
    id: 3, chapter: 1, type: 'normal', duration: 55,
    zones: 3, slotsPerZone: 4, spawnInterval: 1.22,
    targetScore: 0, packageMix: WITH_LARGE, waves: WAVES_L3, events: NO_EVENTS,
    prefill: prefillOne(4),
  },
  {
    // 第 4 关「爆仓挑战」：首道高潮卡点（易碎件 12% + 双爆单高峰 1.36×/1.42×），道具价值显著拉开。
    id: 4, chapter: 1, type: 'rush', duration: 60,
    zones: 3, slotsPerZone: 4, spawnInterval: 1.18,
    targetScore: 0, packageMix: CH1_EASY, waves: WAVES_SPIKE, events: EVENTS_L4,
    tutorial: 'fragile', prefill: prefillOne(4),
  },
  {
    id: 5, chapter: 1, type: 'normal', duration: 65,
    zones: 3, slotsPerZone: 4, spawnInterval: 1.15,
    targetScore: 0, packageMix: CH1_EASY, waves: WAVES_STANDARD, events: NO_EVENTS,
    prefill: prefillOne(4),
  },
  {
    id: 6, chapter: 1, type: 'normal', duration: 70,
    zones: 4, slotsPerZone: 4, spawnInterval: 1.12,
    targetScore: 0, packageMix: CH1_EASY, waves: WAVES_130, events: NO_EVENTS,
    prefill: prefillOne(4),
  },
  {
    id: 7, chapter: 1, type: 'normal', duration: 75,
    zones: 4, slotsPerZone: 4, spawnInterval: 1.09,
    targetScore: 0, packageMix: CH1_MIX, waves: WAVES_130, events: EVENTS_L8,
    prefill: prefillOne(4),
  },
  {
    id: 8, chapter: 1, type: 'rush', duration: 80,
    zones: 4, slotsPerZone: 5, spawnInterval: 1.06,
    targetScore: 0, packageMix: CH1_MIX, waves: WAVES_130, events: EVENTS_L9,
    prefill: prefillOne(5),
  },
  {
    id: 9, chapter: 1, type: 'normal', duration: 85,
    zones: 4, slotsPerZone: 5, spawnInterval: 1.03,
    targetScore: 0, packageMix: CH1_MIX, waves: WAVES_145, events: EVENTS_L9,
    prefill: prefillOne(5),
  },
  {
    id: 10, chapter: 1, type: 'boss', duration: 90,
    zones: 4, slotsPerZone: 5, spawnInterval: 1.0,
    targetScore: 0, packageMix: CH1_MIX, waves: WAVES_145, events: EVENTS_L10,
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
    prefill: [{ zone: 0, kinds: new Array<PackageKind>(t.slotsPerZone - 1).fill('normal') }],
    rescueInterval: rescueIntervalFor({ spawnInterval: t.spawnInterval, waves: [] }),
  };
}

// ---------- 第 11–60 关：按公式生成，难度逐关提高 ----------

/** 线性插值。 */
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

/**
 * 第 11–60 关的参数公式。
 *
 * 难度沿四个维度逐关递增：
 * 1. 到达间隔：1.00 s → 0.45 s（第 21 关起按 0.985 指数衰减）
 * 2. 分区与格数：4×4 → 6×6
 * 3. 装置占比：大件 12% → 22%，易碎件 3% → 10%
 * 4. 波次峰值与事件频率：峰值 ×1.15 → ×1.45，事件 0 → 2 次
 *
 * 注：面单遮挡、超重件、急件、退货件、双传送带尚未实装，
 * 因此本表只用普通件 / 大件 / 易碎件。装置实装后需重新落表并校准。
 */
function buildLater(n: number): Omit<LevelConfig, 'rescueInterval'> {
  const chapter = Math.ceil(n / 10);
  const inChapter = ((n - 1) % 10) + 1;
  const t = (n - 11) / 49; // 0..1，跨第 11–60 关

  // 到达间隔按「高手极限可无道具通关、普通/熟练需巧用道具或驿站升级破局」精调：
  // 严格保证最慢峰值 beltTime = 7 × (0.68 / 1.44) = 3.31s ≥ 2.0s。
  const spawnInterval =
    n <= 20 ? lerp(1.06, 0.96, (n - 11) / 9)
    : n <= 30 ? lerp(0.95, 0.86, (n - 21) / 9)
    : n <= 40 ? lerp(0.85, 0.78, (n - 31) / 9)
    : n <= 50 ? lerp(0.77, 0.72, (n - 41) / 9)
    : lerp(0.71, 0.68, (n - 51) / 9);

  const zones = n <= 35 ? 4 : n <= 55 ? 5 : 6;
  const slotsPerZone = n <= 25 ? 4 : n <= 55 ? 5 : 6;
  const duration = Math.round(lerp(95, 145, t) / 5) * 5;

  const large = Number(lerp(0.11, 0.16, t).toFixed(3));
  const fragile = Number(lerp(0.08, 0.12, t).toFixed(3));
  const obscured = n >= 14 ? Number(lerp(0.09, 0.14, (n - 14) / 46).toFixed(3)) : 0;
  const overweight = n >= 24 ? Number(lerp(0.07, 0.11, (n - 24) / 36).toFixed(3)) : 0;
  const urgent = n >= 33 ? Number(lerp(0.08, 0.13, (n - 33) / 27).toFixed(3)) : 0;
  const ret = n >= 42 ? Number(lerp(0.07, 0.11, (n - 42) / 18).toFixed(3)) : 0;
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

  // 双爆单高峰波次：中段 + 终盘冲刺，制造「险象环生 → 道具救场 → 连锁翻盘」节奏。
  const peak = Number(lerp(1.36, 1.44, t).toFixed(2));
  const midPeak = Number(Math.max(1.35, peak * 0.96).toFixed(2));
  const waves: Wave[] = [
    { at: 0, rate: 1.0 },
    { at: 0.28, rate: midPeak },
    { at: 0.55, rate: 1.04 },
    { at: 0.72, rate: peak },
  ];

  // 事件：前 15 关无，之后 1 次，第 31 关起 2 次
  const events: LevelEvent[] = [];
  if (n >= 15) {
    const kinds: EventKind[] = ['urge', 'stall', 'group'];
    events.push({ at: 0.3, kind: kinds[n % 3], zone: n % zones });
  }
  if (n >= 31) {
    const kinds: EventKind[] = ['stall', 'urge', 'group'];
    events.push({ at: 0.65, kind: kinds[(n + 1) % 3], zone: (n + 2) % zones });
  }

  const type: LevelConfig['type'] =
    inChapter === 10 ? 'boss' : inChapter === 5 ? 'rush' : 'normal';

  return {
    id: n,
    chapter,
    type,
    duration,
    zones,
    slotsPerZone,
    spawnInterval: Number(spawnInterval.toFixed(3)),
    belts,
    targetScore: 0,
    packageMix,
    waves,
    events,
    prefill: prefillOne(slotsPerZone),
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
  // 教学关的目标分保持手工值：自动校准会把它抬到上千分，
  // 破坏「认真玩过必然达标」的设计意图。
  const useTuning = lv.type !== 'tutorial';
  return {
    ...lv,
    rescueInterval: rescueIntervalFor(lv),
    targetScore: useTuning && t ? t.targetScore : lv.targetScore,
    clearRate: t ? t.clearRate : lv.clearRate,
  };
}

/** 全部 60 关（第 1–10 关手工配置，第 11–60 关公式生成）。 */
export const LEVELS: LevelConfig[] = [
  ...CH1_RAW,
  ...Array.from({ length: 50 }, (_, i) => buildLater(i + 11)),
].map(assemble);

/** 第 1 章 10 关（保留导出，供测试与文档引用）。 */
export const CHAPTER_1: LevelConfig[] = LEVELS.slice(0, 10);

/** 某章的 10 关。 */
export function chapterLevels(chapter: number): LevelConfig[] {
  return LEVELS.filter((l) => l.chapter === chapter);
}

export const CHAPTER_COUNT = 6;

export function getLevel(id: number): LevelConfig | undefined {
  return LEVELS.find((l) => l.id === id);
}
