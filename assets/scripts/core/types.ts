/**
 * 《驿站不慌》核心类型定义（v3.5 · 打包发货 + 7 种难度装置 + 清仓立即打包）
 */

/** 局内道具（策划案 5.1）。 */
export type PropKind = 'breath' | 'clear' | 'helper';

/**
 * 包裹特性（策划案 3.5 全部 7 种装置中的 6 种包裹态 + 普通件；第 7 种为双传送带）：
 * - normal: 普通件（1 格）
 * - large: 大件（L3+，占 2 格，≥1 格可放、超出即打包）
 * - fragile: 易碎件（L4+，放入后冻结该列 rescueInterval 秒）
 * - obscured: 面单遮挡（L14+，需扫码枪扫码 0.6s 才显形；扫码期间传送带不暂停）
 * - overweight: 超重件（L24+，需先拖入磅秤 0.8s，称重完成后自动飞入正确分区）
 * - urgent: 急件（L33+，倒计时 = beltTime × 0.7；内上架放置分 ×1.5；超时 -50 分、清连击、计溢出）
 * - return: 退货件（L42+，须投入异常箱，不触发打包、不计打包链）
 */
export type PackageKind =
  | 'normal'
  | 'large'
  | 'fragile'
  | 'obscured'
  | 'overweight'
  | 'urgent'
  | 'return'
  | 'vip';

/** 包裹占格数：大件 2 格，其余可上架件均为 1 格。 */
export const PACKAGE_SIZE: Record<PackageKind, number> = {
  normal: 1,
  large: 2,
  fragile: 1,
  obscured: 1,
  overweight: 1,
  urgent: 1,
  return: 1,
  vip: 1,
};

/** 分拣主题（社区片区 / 电商大促品类 / 同城鲜活归类 / 夜市潮玩归类 / 超级云仓归类）。 */
export type SortThemeId = 'region' | 'promo' | 'fresh' | 'night' | 'mega';

/** 游戏模式：挑战闯关 / 解压自由 / 每日固定种子无尽爆单。 */
export type Mode = 'challenge' | 'relax' | 'daily';

/** 包裹。 */
export interface Package {
  id: number;
  kind: PackageKind;
  /** 目标分区索引（退货件为 -1，不属于任何货架分区）。 */
  zone: number;
  /** 在传送带上的进度 0..1（0 = 右端刚出现，1 = 左端末端）。 */
  progress: number;
  /** 所在传送带索引（0 = 上/主带，1 = 下带，仅双传送带关卡使用）。 */
  belt: number;
  dragging: boolean;
  /** 是否已用过一次「放回传送带」的缓冲（每个包裹只能用一次，防止刷）。 */
  graced: boolean;
  /** 面单是否已显形（仅 obscured 初始为 false，扫码 0.6s 后变为 true）。 */
  revealed: boolean;
  /** 扫码剩余时长（秒，0 表示未在扫码）。 */
  scanningLeft: number;
  /** 急件剩余倒计时（秒，仅 urgent 有效）。 */
  urgentLeft?: number;
  /** 急件初始总时长（秒，供 UI 渲染倒计时进度）。 */
  urgentTotal?: number;
  /** 易碎件是否已缠好泡泡纸加固（加固后不再锁列，满列立即触发打包）。 */
  wrapped?: boolean;
  /** 缠泡泡纸剩余耗时（秒，0 表示未在缠绕）。 */
  wrappingLeft?: number;
  /** 品类/单品归类主题下包裹面单展示的物品图标（如 💄 / 🎧 / 🍣）。 */
  itemIcon?: string;
  /** 品类/单品归类主题下包裹面单展示的物品简称（如 口红 / 耳机 / 寿司）。 */
  itemName?: string;
}

/** 磅秤槽位（超重件称重中）。 */
export interface ScaleSlot {
  pkg: Package;
  timeLeft: number;
  total: number;
}

/** 分区货架（一列）。items[0] 为最底部。 */
export interface Zone {
  index: number;
  slots: number;
  items: Package[];
  /** 兜底出库计时器（秒），仅在被易碎件锁住时推进。 */
  rescueTimer: number;
  /** 累计打包次数（统计用）。 */
  packCount: number;
  /** 上次打包时间（秒），用于打包链判定。 */
  lastPackAt: number;
}

/** 评级。 */
export type Grade = 'S' | 'A' | 'B' | 'C';

/** 对局阶段。 */
export type Phase = 'playing' | 'settled';

/** 弹回原因。 */
export type RejectReason =
  | 'wrong_zone' // 放错分区（含把退货件放到普通货架）：清连击
  | 'no_space' // 目标列可用空格不足
  | 'locked' // 目标列被易碎件锁住
  | 'unrevealed' // 面单遮挡件尚未扫码显形（不清连击）
  | 'needs_weigh'; // 超重件尚未称重（不清连击）

export interface PlaceResult {
  accepted: boolean;
  reason?: RejectReason;
  /** 放置得分。 */
  gain: number;
  comboBroken: boolean;
  /** 本次放置是否触发了打包。 */
  packed: boolean;
  /** 打包得分（未打包为 0）。 */
  packGain: number;
  /** 是否由自动流程（帮手 / 磅秤完成）触发。 */
  auto: boolean;
  /** 是否触发「极速手速」精准上架加分（包裹进带前 38% 迅速上架）。 */
  fast?: boolean;
  /** 是否为金色 VIP 万能包裹上架。 */
  vip?: boolean;
}

/** 缠泡泡纸操作结果。 */
export interface WrapResult {
  ok: boolean;
  reason?: 'not_playing' | 'no_target' | 'not_locked' | 'already_wrapping';
}

/** 扫码操作结果。 */
export interface ScanResult {
  ok: boolean;
  reason?: 'not_playing' | 'not_found' | 'not_obscured' | 'already_revealed' | 'already_scanning';
}

/** 磅秤投放结果。 */
export interface WeighResult {
  ok: boolean;
  reason?: 'not_playing' | 'not_found' | 'not_overweight' | 'scale_busy';
}

/** 异常箱（退货件）投放结果。 */
export interface ReturnResult {
  accepted: boolean;
  reason?: 'not_playing' | 'not_found' | 'not_return';
  gain: number;
  comboBroken: boolean;
}

/** 道具使用结果。 */
export interface PropResult {
  ok: boolean;
  /** 失败原因。 */
  reason?: 'limit' | 'not_playing' | 'no_target' | 'locked' | 'nothing_to_clear';
  /** 实际生效的列（清仓用）。 */
  zone?: number;
  /** 清仓改版为立即打包后的打包得分。 */
  packGain?: number;
}

/** 一次打包事件，供渲染层播放动画。 */
export interface PackEvent {
  /** 仅在团购确实发货时标注，清仓与自动打包不带此标记。 */
  groupOrder?: true;
  /** 本次入架与打包同时发生时，供分签展示的上架分，已计入总分。 */
  placeGain?: number;
  zone: number;
  at: number;
  gain: number;
  chain: number;
  count: number;
  multipliers: { chain: number; combo: number; flow: number; alert: number };
  /** 若本列包含金色 VIP 万能包裹，记录额外黄金打包加成。 */
  vipBonus?: number;
}

/** 结算数据。 */
export interface Settlement {
  score: number;
  grade: Grade;
  stars: number;
  /** 是否通关（评级 ≥ B）。解压模式恒为 false。 */
  cleared: boolean;
  /** 是否因溢出满格而失败。 */
  failed: boolean;
  maxCombo: number;
  overflow: number;
  /** 成功处理总数，含店员及帮手。 */
  placed: number;
  /** 有效手动件数，含手动称重后入列及退货。 */
  manualHandled: number;
  wrong: number;
  rejected: number;
  packs: number;
  maxChain: number;
  /** 放置得分合计。 */
  placeScore: number;
  /** 打包得分合计。 */
  packScore: number;
  duration: number;
  /** 本局各道具使用次数。 */
  propsUsed: Record<PropKind, number>;
  /** 距 B 线还差多少分（已达标为 0）。 */
  shortfall: number;
  /** 还需要打包多少次才能达到 B 线（已达标为 0）。 */
  packsNeeded: number;
  /** 本局成功上架的金色 VIP 万能包裹数量。 */
  vipPlaced?: number;
}

/** 波次：到达率倍率。 */
export interface Wave {
  at: number;
  rate: number;
}

/** 局内事件。 */
export type EventKind = 'urge' | 'stall' | 'group';

export interface LevelEvent {
  at: number;
  kind: EventKind;
  zone?: number;
}

/** 时停亮光圈教学类型（覆盖全部新手引导与 7 种装置首秀）。 */
export type TutorialKind =
  | 'drag'
  | 'combo'
  | 'overflow'
  | 'pack'
  | 'large'
  | 'fragile'
  | 'obscured'
  | 'overweight'
  | 'urgent'
  | 'return'
  | 'dual_belt';

/** 关卡配置。 */
export interface LevelConfig {
  id: number;
  chapter: number;
  type: 'tutorial' | 'normal' | 'rush' | 'boss';
  /** 时长（秒）。挑战模式计时；解压模式忽略。 */
  duration: number;
  zones: number;
  slotsPerZone: number;
  spawnInterval: number;
  /** 传送带数量（1 = 单带，2 = 双传送带，第 51 关起启用）。 */
  belts?: 1 | 2;
  /**
   * 兜底出库间隔（秒），仅对被易碎件锁住的列生效。
   * 由 `assemble()` 按「波次峰值时的最小 beltTime × RESCUE_RATIO」统一派生。
   */
  rescueInterval: number;
  targetScore: number;
  packageMix: Partial<Record<PackageKind, number>>;
  waves: Wave[];
  events: LevelEvent[];
  tutorial?: TutorialKind;
  /** 解压模式的节奏档位名称（仅解压模式使用）。 */
  label?: string;
  /** 开局预置的货架内容（把首次打包压到开局 2–3 秒内）。 */
  prefill?: Array<{ zone: number; kinds: PackageKind[] }>;
  /** 预期通关率（0–1），由校准脚本按混合人群模拟回填。 */
  clearRate?: number;
  /** 本关的分拣分类主题（默认 'region' 社区片区；Ch3+ 切换商品品类与单品归类）。 */
  sortTheme?: SortThemeId;
}
