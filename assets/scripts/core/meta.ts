/**
 * 局外循环纯逻辑与数据表（零引擎依赖，对应策划案 5.2–7）。
 *
 * 包含：
 * 1. 驿站 6 种设施升级表、成本公式与局内增益计算（全满合计 37,337 钞票）
 * 2. 单局钞票产出与重复通关通胀控制（第 3 次起 ×0.5）
 * 3. 每日任务（3 条，0 点刷新，各 200 钞票）
 * 4. 7 日循环签到（断签不惩罚，第 7 日 +50 好评）
 * 5. 30 种包裹图鉴（普通 8 / 特殊 12 / 奇葩 10，首次解锁各 +20 好评）
 */

import { OVERFLOW_LIMIT } from './levels';
import type { Grade, PackageKind } from './types';

// ---------- 1. 局外设施升级（策划案 5.2 / 5.3） ----------

export type FacilityId = 'shelf' | 'conveyor' | 'scanner' | 'packTable' | 'clerk' | 'basket';

export type FacilityLevels = Record<FacilityId, number>;

export interface FacilityDef {
  id: FacilityId;
  icon: string;
  name: string;
  maxLevel: number;
  baseCost: number;
  costFactor: number;
  /** 描述当前等级效果。 */
  effectText: (level: number) => string;
}

export const BELT_PEAK_STEP = 0.08;
const LARGE_PACK_PERCENT = [0, 8, 16, 25] as const;
export const CLERK_INTERVALS: readonly number[] = [0, 5.0, 3.5, 2.8];
export const MAX_SLOTS_CAP = 6;
export const MAX_OVERFLOW_CAP = 5;

export const FACILITIES: readonly FacilityDef[] = [
  {
    id: 'shelf',
    icon: '🪵',
    name: '货架强化',
    maxLevel: 3,
    baseCost: 500,
    costFactor: 1.6,
    effectText: (lv) => (lv === 0 ? '标准打包分' : `打包分 +${lv * 5}%`),
  },
  {
    id: 'conveyor',
    icon: '⚙️',
    name: '传送带改造',
    maxLevel: 5,
    baseCost: 400,
    costFactor: 1.6,
    effectText: (lv) => (lv === 0 ? '标准流速' : `高峰额外速度 -${Math.round(lv * BELT_PEAK_STEP * 100)}%`),
  },
  {
    id: 'scanner',
    icon: '🔫',
    name: '扫码枪升级',
    maxLevel: 5,
    baseCost: 600,
    costFactor: 1.6,
    effectText: (lv) => (lv === 0 ? '第 14 关起手动扫码' : `第 14 关起自动扫码 ${lv * 15}%`),
  },
  {
    id: 'packTable',
    icon: '📦',
    name: '打包台',
    maxLevel: 3,
    baseCost: 800,
    costFactor: 1.6,
    effectText: (lv) => (lv === 0 ? '大件占 2 格' : `大件打包分 +${LARGE_PACK_PERCENT[lv]}%`),
  },
  {
    id: 'clerk',
    icon: '🧑‍🔧',
    name: '雇佣店员',
    maxLevel: 3,
    baseCost: 2000,
    costFactor: 1.6,
    effectText: (lv) =>
      lv === 0 ? '暂无店员' : `每 ${CLERK_INTERVALS[lv].toFixed(1)}s 上架普通件，计连击`,
  },
  {
    id: 'basket',
    icon: '🧺',
    name: '容错篮',
    maxLevel: 2,
    baseCost: 1500,
    costFactor: 2.0,
    effectText: (lv) => `溢出失败上限 ${OVERFLOW_LIMIT + lv} 次（S 级仍需 ≤1）`,
  },
];

export function emptyFacilities(): FacilityLevels {
  return { shelf: 0, conveyor: 0, scanner: 0, packTable: 0, clerk: 0, basket: 0 };
}

export function getFacilityDef(id: FacilityId): FacilityDef {
  return FACILITIES.find((f) => f.id === id)!;
}

/** 计算从 `currentLevel` 升至下一级所需钞票；已满级返回 null。 */
export function upgradeCost(id: FacilityId, currentLevel: number): number | null {
  const def = getFacilityDef(id);
  if (currentLevel >= def.maxLevel) return null;
  return Math.round(def.baseCost * Math.pow(def.costFactor, currentLevel));
}

/** 计算全部设施升至满级的总成本（用于数值校验，应为 37,337）。 */
export function totalMaxUpgradeCost(): number {
  let sum = 0;
  for (const def of FACILITIES) {
    for (let lv = 0; lv < def.maxLevel; lv++) {
      sum += upgradeCost(def.id, lv) ?? 0;
    }
  }
  return sum;
}

/** 传入 `Game` 构造函数的局内设施增益快照。 */
export interface StationBuffs {
  /** 每次打包的额外得分比例。 */
  packBonus: number;
  /** 削减超出基础速度的部分，最多削减 40%。 */
  peakReduction: number;
  /** 遮挡件出场即自动显形概率（0..0.75）。 */
  autoRevealChance: number;
  /** 含大件的打包额外得分比例，每包只加一次。 */
  largePackBonus: number;
  /** 店员自动分拣普通件的间隔（秒；0 表示未雇佣）。 */
  clerkInterval: number;
  /** 溢出失败阈值（3..5；不影响 S 级溢出 ≤1 判定）。 */
  overflowLimit: number;
}

export const NO_BUFFS: Readonly<StationBuffs> = {
  packBonus: 0,
  peakReduction: 0,
  autoRevealChance: 0,
  largePackBonus: 0,
  clerkInterval: 0,
  overflowLimit: OVERFLOW_LIMIT,
};

export function computeStationBuffs(levels: FacilityLevels): StationBuffs {
  const clerkLv = Math.max(0, Math.min(3, levels.clerk));
  return {
    packBonus: 0.05 * Math.max(0, Math.min(3, levels.shelf)),
    peakReduction: BELT_PEAK_STEP * Math.max(0, Math.min(5, levels.conveyor)),
    autoRevealChance: 0.15 * Math.max(0, Math.min(5, levels.scanner)),
    largePackBonus: LARGE_PACK_PERCENT[Math.max(0, Math.min(3, levels.packTable))] / 100,
    clerkInterval: CLERK_INTERVALS[clerkLv] ?? 0,
    overflowLimit: Math.min(MAX_OVERFLOW_CAP, OVERFLOW_LIMIT + Math.max(0, Math.min(2, levels.basket))),
  };
}

// ---------- 2. 单局钞票产出（策划案 6.2 / 6.3） ----------

const GRADE_CASH_MULT: Record<Exclude<Grade, 'C'>, number> = { S: 3.0, A: 2.0, B: 1.5 };

/**
 * 计算挑战模式单局钞票产出。
 * - C 级按有效手动件数发固定补贴，不参与章节倍率和重复通关折扣。
 * - 通过时基础 100 × 评级系数 × 章节系数(1 + 0.15 × (chapter - 1))
 * - 通胀控制：同一关第 3 次及以上通关（`priorClears >= 2`）钞票 ×0.5
 */
export function calcRunCash(chapter: number, grade: Grade, priorClears: number, manualHandled: number): number {
  if (manualHandled === 0) return 0;
  if (grade === 'C') {
    if (manualHandled < 3) return 0;
    if (manualHandled < 6) return 15;
    if (manualHandled < 11) return 30;
    if (manualHandled < 21) return 45;
    return 60;
  }
  const ch = Math.max(1, chapter);
  const raw = 100 * GRADE_CASH_MULT[grade] * (1 + 0.15 * (ch - 1));
  const repeatMult = priorClears >= 2 ? 0.5 : 1.0;
  return Math.round(raw * repeatMult);
}

// ---------- 3. 每日任务（策划案 6.4） ----------

export type DailyTaskId = 'runs3' | 'combo15' | 'zeroOverflow';

export interface DailyTaskDef {
  id: DailyTaskId;
  title: string;
  desc: string;
  target: number;
  rewardCash: number;
}

export const TASK_MIN_HANDLED = 5;
export const DAILY_TASKS: readonly DailyTaskDef[] = [
  { id: 'runs3', title: '勤劳分拣员', desc: `完成3局，每局手动≥${TASK_MIN_HANDLED}件`, target: 3, rewardCash: 200 },
  { id: 'combo15', title: '手速起飞', desc: '单局达成 15 连击', target: 15, rewardCash: 200 },
  { id: 'zeroOverflow', title: '零失误值班', desc: '单局零溢出通关', target: 1, rewardCash: 200 },
];

// ---------- 4. 7 日循环签到（策划案 6.5） ----------

export interface CheckInDayReward {
  day: number; // 1..7
  currency: 'cash' | 'praise';
  amount: number;
  label: string;
}

export const CHECK_IN_REWARDS: readonly CheckInDayReward[] = [
  { day: 1, currency: 'cash', amount: 100, label: '100 钞票' },
  { day: 2, currency: 'cash', amount: 150, label: '150 钞票' },
  { day: 3, currency: 'cash', amount: 200, label: '200 钞票' },
  { day: 4, currency: 'cash', amount: 250, label: '250 钞票' },
  { day: 5, currency: 'cash', amount: 300, label: '300 钞票' },
  { day: 6, currency: 'cash', amount: 400, label: '400 钞票' },
  { day: 7, currency: 'praise', amount: 50, label: '50 好评' },
];

// ---------- 5. 30 种包裹图鉴（策划案 7） ----------

export type CodexCategory = 'normal' | 'special' | 'weird';

export interface CodexEntry {
  id: string;
  name: string;
  category: CodexCategory;
  icon: string;
  /** 对应局内遇到的包裹类型（用于对局结束时自动触发图鉴解锁）。 */
  kind: PackageKind;
  trait: string;
  quip: string;
  rewardPraise: number;
}

export const CODEX_REWARD_PRAISE = 20;

export const CODEX_ENTRIES: readonly CodexEntry[] = [
  // 普通件（8 种）
  { id: 'n_box', name: '标准纸箱', category: 'normal', icon: '📦', kind: 'normal', trait: '普通件 · 占 1 格', quip: '驿站最忠实的老朋友，胶带缠了三圈。', rewardPraise: 20 },
  { id: 'n_doc', name: '文件袋', category: 'normal', icon: '✉️', kind: 'normal', trait: '普通件 · 占 1 格', quip: '上面写着「重要合同」，希望别塞进缝里。', rewardPraise: 20 },
  { id: 'n_soft', name: '快递软包', category: 'normal', icon: '🛍️', kind: 'normal', trait: '普通件 · 占 1 格', quip: '一捏软绵绵，八成又是刚买的卫衣。', rewardPraise: 20 },
  { id: 'n_shoe', name: '限量鞋盒', category: 'normal', icon: '👟', kind: 'normal', trait: '普通件 · 占 1 格', quip: '八角尖尖强迫症的命根子。', rewardPraise: 20 },
  { id: 'n_gift', name: '精美礼盒', category: 'normal', icon: '🎁', kind: 'normal', trait: '普通件 · 占 1 格', quip: '系着丝带，送礼人的小心思藏不住。', rewardPraise: 20 },
  { id: 'n_book', name: '一箱书', category: 'normal', icon: '📚', kind: 'normal', trait: '普通件 · 占 1 格', quip: '买书如山倒，读书如抽丝。', rewardPraise: 20 },
  { id: 'n_cloth', name: '换季衣物袋', category: 'normal', icon: '🧥', kind: 'normal', trait: '普通件 · 占 1 格', quip: '双十一的羽绒服，寄到时刚好降温。', rewardPraise: 20 },
  { id: 'n_misc', name: '日用杂物箱', category: 'normal', icon: '🧻', kind: 'normal', trait: '普通件 · 占 1 格', quip: '抽纸洗衣液大礼包，小区阿姨最爱。', rewardPraise: 20 },

  // 特殊件（12 种）
  { id: 's_furniture', name: '大件家具', category: 'special', icon: '🛋️', kind: 'large', trait: '大件 · 占 2 格', quip: '半个人高的纸箱，但能瞬间帮你凑满货架！', rewardPraise: 20 },
  { id: 's_fresh', name: '生鲜冷链', category: 'special', icon: '🧊', kind: 'urgent', trait: '急件 · 倒计时', quip: '冰袋正在融化，晚一秒大虾就不蹦了。', rewardPraise: 20 },
  { id: 's_china', name: '易碎瓷器', category: 'special', icon: '🏺', kind: 'fragile', trait: '易碎 · 勿压锁列', quip: '贴了五张红标，放上去千万别再压重货。', rewardPraise: 20 },
  { id: 's_pet', name: '会动的盲盒箱', category: 'special', icon: '🐢', kind: 'fragile', trait: '易碎 · 轻拿轻放', quip: '箱子突然自己挪了两厘米，吓旺财一跳。', rewardPraise: 20 },
  { id: 's_cod', name: '污损面单件', category: 'special', icon: '🔍', kind: 'obscured', trait: '遮挡 · 需扫码', quip: '雨淋糊了取件码，快拿扫码枪嘀一下。', rewardPraise: 20 },
  { id: 's_express', name: '同城急件', category: 'special', icon: '⚡', kind: 'urgent', trait: '急件 · 放置 ×1.5', quip: '闪送小哥在门口按喇叭，限时送达双倍好评。', rewardPraise: 20 },
  { id: 's_return', name: '七天退货件', category: 'special', icon: '↩️', kind: 'return', trait: '退货 · 投异常箱', quip: '买家秀与卖家秀差距过大，火速送回异常箱。', rewardPraise: 20 },
  { id: 's_heavy', name: '超重工业件', category: 'special', icon: '⚖️', kind: 'overweight', trait: '超重 · 需称重', quip: '面单上没写分区，必须先上磅秤验明正身。', rewardPraise: 20 },
  { id: 's_blind', name: '潮玩盲盒', category: 'special', icon: '🎲', kind: 'obscured', trait: '遮挡 · 需扫码', quip: '拆之前谁也不知道是不是隐藏款。', rewardPraise: 20 },
  { id: 's_med', name: '同城急药', category: 'special', icon: '💊', kind: 'urgent', trait: '急件 · 优先处理', quip: '救命药耽误不得，第一时间安排上架！', rewardPraise: 20 },
  { id: 's_cake', name: '生日蛋糕', category: 'special', icon: '🎂', kind: 'fragile', trait: '易碎 · 勿压', quip: '奶油要是蹭到盖子上，今晚派对就尴尬了。', rewardPraise: 20 },
  { id: 's_luggage', name: '大号行李箱', category: 'special', icon: '🧳', kind: 'large', trait: '大件 · 占 2 格', quip: '大学城寄回家的行李，比衣柜还占地方。', rewardPraise: 20 },

  // 奇葩件（10 种）
  { id: 'w_litter', name: '巨重猫砂', category: 'weird', icon: '🐱', kind: 'overweight', trait: '奇葩 · 超重件', quip: '铲屎官一次囤十袋，搬完直接练出麒麟臂。', rewardPraise: 20 },
  { id: 'w_bacon', name: '渗油腊肉', category: 'weird', icon: '🥓', kind: 'obscured', trait: '奇葩 · 面单糊了', quip: '爷爷寄的年货，油把条码都浸透了，真香！', rewardPraise: 20 },
  { id: 'w_fish', name: '活蹦乱跳鱼', category: 'weird', icon: '🐟', kind: 'urgent', trait: '奇葩 · 急件', quip: '水袋咕噜咕噜响，再不取就得借个鱼缸了。', rewardPraise: 20 },
  { id: 'w_dumbbell', name: '一对哑铃', category: 'weird', icon: '🏋️', kind: 'overweight', trait: '奇葩 · 超重件', quip: '箱子巴掌大，提起来以为粘在地板上了。', rewardPraise: 20 },
  { id: 'w_keyboard', name: '客制化键盘', category: 'weird', icon: '⌨️', kind: 'fragile', trait: '奇葩 · 易碎', quip: '程序员的命，比瓷器还金贵，绝对不能压！', rewardPraise: 20 },
  { id: 'w_durian', name: '开口金枕榴莲', category: 'weird', icon: '🍈', kind: 'urgent', trait: '奇葩 · 急件', quip: '还没拆箱，整条街都知道 3 号楼买榴莲了。', rewardPraise: 20 },
  { id: 'w_icecream', name: '一箱雪糕', category: 'weird', icon: '🍦', kind: 'urgent', trait: '奇葩 · 急件', quip: '三伏天寄雪糕，主打一个极限竞速。', rewardPraise: 20 },
  { id: 'w_letter', name: '手写情书', category: 'weird', icon: '💌', kind: 'normal', trait: '奇葩 · 轻件', quip: '信封上画了三颗爱心，老板说轻点拿。', rewardPraise: 20 },
  { id: 'w_boss', name: '老板的快递', category: 'weird', icon: '👑', kind: 'fragile', trait: '奇葩 · 易碎', quip: '收件人写着陈默，摔坏了本月奖金就没了。', rewardPraise: 20 },
  { id: 'w_mystery', name: '神秘退回古董', category: 'weird', icon: '🗿', kind: 'return', trait: '奇葩 · 退货件', quip: '寄件人说买错了型号，看着像块千年砖头。', rewardPraise: 20 },
];
