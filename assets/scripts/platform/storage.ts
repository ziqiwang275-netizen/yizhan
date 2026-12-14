/**
 * 本地存档（对应策划案 12.4 / 5.2 / 6 / 7）。
 *
 * **本文件不依赖引擎**：存储后端通过 `setStorageBackend()` 注入。
 * Cocos 侧启动时注入 `sys.localStorage`，单元测试注入内存实现。
 */

import { CHAPTER_COUNT, TOTAL_LEVELS, chapterBossLevelId } from '../core/levels';
import {
  CHECK_IN_REWARDS,
  CODEX_ENTRIES,
  DAILY_TASKS,
  FACILITIES,
  calcRunCash,
  emptyFacilities,
  getFacilityDef,
  upgradeCost,
  type CheckInDayReward,
  type CodexEntry,
  type DailyTaskId,
  type FacilityId,
  type FacilityLevels,
} from '../core/meta';
import type { Grade, PackageKind, Settlement, TutorialKind } from '../core/types';

/** 键值存储后端。 */
export interface KVBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

let backend: KVBackend | null = null;

export function setStorageBackend(b: KVBackend | null): void {
  backend = b;
}

function kv(): KVBackend | null {
  return backend;
}

export interface LevelRecord {
  grade: Grade;
  stars: number;
  bestScore: number;
}

export interface DailyTaskState {
  date: string;
  progress: Record<DailyTaskId, number>;
  claimed: DailyTaskId[];
}

export interface CheckInState {
  /** 累计签到天数（断签不重置，按 totalDays % 7 循环 7 日奖励）。 */
  totalDays: number;
  lastDate: string;
}

export interface DailyEndlessToday {
  date: string;
  bestScore: number;
  bestDuration: number;
  bestCombo: number;
  bestPacks: number;
  attempts: number;
}

export interface DailyEndlessAllTime {
  bestScore: number;
  date: string;
  duration: number;
}

export interface DailyEndlessState {
  today: DailyEndlessToday;
  allTime: DailyEndlessAllTime;
}

export interface SaveData {
  version: 1;
  /** 挑战模式的关卡成绩（解压模式不写入）。 */
  records: Record<number, LevelRecord>;
  /** 各关卡历史通关次数（用于 6.3 重复通关第 3 次起钞票 ×0.5）。 */
  levelClears: Record<number, number>;
  /** 解压模式的累计统计（纯展示，不产生压力）。 */
  relax: {
    sessions: number;
    totalPacks: number;
    totalPlaced: number;
    lastTier: string;
  };
  /** 钞票余额（软货币，见 6.1：设施升级消耗）。 */
  cash: number;
  /** 好评余额（硬货币，见 6.1：兑换喘息消耗）。 */
  praise: number;
  /** 「喘息」道具库存（免费次数 + 好评兑换）。 */
  breathStock: number;
  /** 每日免费喘息的领取日期（YYYY-MM-DD），用于跨日重置。 */
  lastFreeDate: string;
  /** 已发放首通好评的章节（避免重复发放）。 */
  praiseChapters: number[];
  /** 驿站 6 种设施当前等级。 */
  facilities: FacilityLevels;
  /** 每日任务状态（0 点跨日刷新）。 */
  dailyTasks: DailyTaskState;
  /** 7 日循环签到状态。 */
  checkIn: CheckInState;
  /** 已解锁的图鉴 ID 列表（共 30 项，每项 +20 好评）。 */
  codexUnlocked: string[];
  /** 每日固定种子无尽爆单纪录（跨日刷新今日最佳，同时保留历史最高）。 */
  dailyEndless: DailyEndlessState;
  /** 已完成过的新手/新装置时停教学类型（避免重玩关卡反复时停打断手感）。 */
  tutorialsSeen: TutorialKind[];
}

const KEY = 'yizhan-buhuang-save-v1';

function emptyDailyTasks(date = ''): DailyTaskState {
  return {
    date,
    progress: { runs3: 0, combo15: 0, zeroOverflow: 0 },
    claimed: [],
  };
}

function emptyDailyEndlessToday(date = ''): DailyEndlessToday {
  return {
    date,
    bestScore: 0,
    bestDuration: 0,
    bestCombo: 0,
    bestPacks: 0,
    attempts: 0,
  };
}

function emptySave(): SaveData {
  return {
    version: 1,
    records: {},
    levelClears: {},
    relax: { sessions: 0, totalPacks: 0, totalPlaced: 0, lastTier: 'easy' },
    cash: 0,
    praise: 0,
    breathStock: 0,
    lastFreeDate: '',
    praiseChapters: [],
    facilities: emptyFacilities(),
    dailyTasks: emptyDailyTasks(),
    checkIn: { totalDays: 0, lastDate: '' },
    codexUnlocked: [],
    dailyEndless: {
      today: emptyDailyEndlessToday(),
      allTime: { bestScore: 0, date: '', duration: 0 },
    },
    tutorialsSeen: [],
  };
}

const GRADE_RANK: Record<Grade, number> = { S: 3, A: 2, B: 1, C: 0 };

export function loadSave(): SaveData {
  try {
    const raw = kv()?.getItem(KEY) ?? null;
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (parsed.version !== 1 || typeof parsed.records !== 'object' || parsed.records === null) {
      return emptySave();
    }
    const base = emptySave();
    return {
      ...base,
      ...parsed,
      relax: { ...base.relax, ...(parsed.relax ?? {}) },
      facilities: { ...base.facilities, ...(parsed.facilities ?? {}) },
      dailyTasks: {
        ...base.dailyTasks,
        ...(parsed.dailyTasks ?? {}),
        progress: {
          ...base.dailyTasks.progress,
          ...(parsed.dailyTasks?.progress ?? {}),
        },
        claimed: Array.isArray(parsed.dailyTasks?.claimed) ? parsed.dailyTasks.claimed : [],
      },
      checkIn: { ...base.checkIn, ...(parsed.checkIn ?? {}) },
      levelClears: { ...base.levelClears, ...(parsed.levelClears ?? {}) },
      praiseChapters: Array.isArray(parsed.praiseChapters) ? parsed.praiseChapters : [],
      codexUnlocked: Array.isArray(parsed.codexUnlocked) ? parsed.codexUnlocked : [],
      dailyEndless: {
        today: {
          ...base.dailyEndless.today,
          ...(parsed.dailyEndless?.today ?? {}),
        },
        allTime: {
          ...base.dailyEndless.allTime,
          ...(parsed.dailyEndless?.allTime ?? {}),
        },
      },
      tutorialsSeen: Array.isArray(parsed.tutorialsSeen) ? parsed.tutorialsSeen : [],
    };
  } catch {
    return emptySave();
  }
}

export function writeSave(data: SaveData): void {
  try {
    kv()?.setItem(KEY, JSON.stringify(data));
  } catch {
    // 存档失败不阻塞游戏流程（12.4：本地为辅，云端为主）。
  }
}

/** 记录一局结果，返回是否刷新了最佳成绩。 */
export function recordResult(
  data: SaveData,
  levelId: number,
  grade: Grade,
  stars: number,
  score: number,
): boolean {
  const prev = data.records[levelId];
  const better = !prev || GRADE_RANK[grade] > GRADE_RANK[prev.grade] || score > prev.bestScore;
  if (!prev) {
    data.records[levelId] = { grade, stars, bestScore: score };
  } else {
    if (GRADE_RANK[grade] > GRADE_RANK[prev.grade]) {
      prev.grade = grade;
      prev.stars = stars;
    }
    if (score > prev.bestScore) prev.bestScore = score;
  }
  writeSave(data);
  return better;
}

/** 累计星章（4.9：星章为累计值，不因解锁而扣除）。 */
export function totalStars(data: SaveData): number {
  let sum = 0;
  for (const rec of Object.values(data.records)) sum += rec.stars;
  return sum;
}

/** 章节解锁所需累计星章（10 章共 99 关，满星 297；中后期按均星 ~1.9★ 递进确保可全通）。 */
export const CHAPTER_STARS = [0, 12, 30, 50, 72, 95, 115, 135, 155, 175];

export function isChapterUnlocked(data: SaveData, chapter: number): boolean {
  const need = CHAPTER_STARS[chapter - 1] ?? 0;
  return totalStars(data) >= need;
}

export function isUnlocked(data: SaveData, levelId: number): boolean {
  if (levelId <= 1) return true;
  const chapter = Math.ceil(levelId / 10);
  if (!isChapterUnlocked(data, chapter)) return false;
  const prev = data.records[levelId - 1];
  return !!prev && prev.stars >= 1;
}

/**
 * 返回玩家当前主线应继续推进的最新关卡（1..TOTAL_LEVELS）：
 * 优先返回已解锁的最高关（若全 99 关均已解锁通关则返回 99）。
 */
export function highestUnlockedLevel(data: SaveData, totalLevels = TOTAL_LEVELS): number {
  let latest = 1;
  for (let id = 1; id <= totalLevels; id++) {
    if (isUnlocked(data, id)) latest = id;
  }
  return latest;
}

/** 教学时停记录：避免重玩关卡或已看过教学时再次打断节奏。 */
export function hasSeenTutorial(data: SaveData, kind: TutorialKind): boolean {
  return data.tutorialsSeen.includes(kind);
}

export function markTutorialSeen(data: SaveData, kind: TutorialKind): void {
  if (data.tutorialsSeen.includes(kind)) return;
  data.tutorialsSeen.push(kind);
  writeSave(data);
}

export function resetTutorialsSeen(data: SaveData): void {
  if (data.tutorialsSeen.length === 0) return;
  data.tutorialsSeen = [];
  writeSave(data);
}

export interface AffordableUpgradeInfo {
  affordable: boolean;
  count: number;
  cheapestId: FacilityId | null;
  cheapestName: string | null;
  cheapestCost: number | null;
}

/** 检测当前钞票是否已足够升级任意未满级驿站设施（用于红点与结算快捷条）。 */
export function hasAffordableFacilityUpgrade(data: SaveData): AffordableUpgradeInfo {
  let count = 0;
  let cheapestId: FacilityId | null = null;
  let cheapestName: string | null = null;
  let cheapestCost: number | null = null;

  for (const def of FACILITIES) {
    const lv = data.facilities[def.id] ?? 0;
    const cost = upgradeCost(def.id, lv);
    if (cost === null || data.cash < cost) continue;
    count += 1;
    if (cheapestCost === null || cost < cheapestCost) {
      cheapestCost = cost;
      cheapestId = def.id;
      cheapestName = def.name;
    }
  }
  return {
    affordable: count > 0,
    count,
    cheapestId,
    cheapestName,
    cheapestCost,
  };
}

/** 发放额外钞票（例如结算看广告双倍钞票）并立即落盘。 */
export function grantBonusCash(data: SaveData, amount: number): void {
  if (amount <= 0) return;
  data.cash += amount;
  writeSave(data);
}

/** 记录一次解压模式的整理（纯统计，不影响任何解锁）。 */
export function recordRelax(data: SaveData, packs: number, placed: number, tier: string): void {
  data.relax.sessions += 1;
  data.relax.totalPacks += packs;
  data.relax.totalPlaced += placed;
  data.relax.lastTier = tier;
  writeSave(data);
}

// ---------- 道具获取与好评（策划案 5.1 / 6.1） ----------

export function todayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canClaimFreeBreath(data: SaveData, now = new Date()): boolean {
  return data.lastFreeDate !== todayKey(now);
}

export function claimFreeBreath(data: SaveData, now = new Date()): boolean {
  if (!canClaimFreeBreath(data, now)) return false;
  data.lastFreeDate = todayKey(now);
  data.breathStock += 1;
  writeSave(data);
  return true;
}

export function buyBreath(data: SaveData, price: number): boolean {
  if (data.praise < price) return false;
  data.praise -= price;
  data.breathStock += 1;
  writeSave(data);
  return true;
}

export function consumeBreath(data: SaveData): boolean {
  if (data.breathStock <= 0) return false;
  data.breathStock -= 1;
  writeSave(data);
  return true;
}

export function grantChapterPraise(data: SaveData, reward: number): number {
  let granted = 0;
  for (let ch = 1; ch <= CHAPTER_COUNT; ch++) {
    if (data.praiseChapters.includes(ch)) continue;
    const boss = data.records[chapterBossLevelId(ch)];
    if (boss && boss.stars >= 1) {
      data.praiseChapters.push(ch);
      data.praise += reward;
      granted += 1;
    }
  }
  if (granted > 0) writeSave(data);
  return granted;
}

// ---------- 驿站设施升级（策划案 5.2 / 5.3） ----------

export interface UpgradeResult {
  ok: boolean;
  reason?: 'max_level' | 'insufficient_cash';
  cost?: number;
  newLevel?: number;
}

export function upgradeFacility(data: SaveData, id: FacilityId): UpgradeResult {
  const def = getFacilityDef(id);
  const cur = data.facilities[id] ?? 0;
  if (cur >= def.maxLevel) return { ok: false, reason: 'max_level' };
  const cost = upgradeCost(id, cur)!;
  if (data.cash < cost) return { ok: false, reason: 'insufficient_cash', cost };
  data.cash -= cost;
  data.facilities[id] = cur + 1;
  writeSave(data);
  return { ok: true, cost, newLevel: cur + 1 };
}

// ---------- 每日任务（策划案 6.4） ----------

export function ensureDailyTasks(data: SaveData, now = new Date()): DailyTaskState {
  const today = todayKey(now);
  if (data.dailyTasks.date !== today) {
    data.dailyTasks = emptyDailyTasks(today);
    writeSave(data);
  }
  return data.dailyTasks;
}

export function recordDailyTaskProgress(data: SaveData, s: Settlement, now = new Date()): void {
  const state = ensureDailyTasks(data, now);
  state.progress.runs3 = Math.min(3, state.progress.runs3 + 1);
  if (s.maxCombo > state.progress.combo15) {
    state.progress.combo15 = Math.min(15, s.maxCombo);
  }
  if (s.cleared && s.overflow === 0) {
    state.progress.zeroOverflow = 1;
  }
  writeSave(data);
}

export function isDailyTaskClaimable(data: SaveData, id: DailyTaskId, now = new Date()): boolean {
  const state = ensureDailyTasks(data, now);
  if (state.claimed.includes(id)) return false;
  const def = DAILY_TASKS.find((t) => t.id === id)!;
  return (state.progress[id] ?? 0) >= def.target;
}

export function hasClaimableDailyTask(data: SaveData, now = new Date()): boolean {
  return DAILY_TASKS.some((t) => isDailyTaskClaimable(data, t.id, now));
}

export function claimDailyTask(data: SaveData, id: DailyTaskId, now = new Date()): number {
  if (!isDailyTaskClaimable(data, id, now)) return 0;
  const def = DAILY_TASKS.find((t) => t.id === id)!;
  data.dailyTasks.claimed.push(id);
  data.cash += def.rewardCash;
  writeSave(data);
  return def.rewardCash;
}

// ---------- 7 日循环签到（策划案 6.5） ----------

export function canCheckInToday(data: SaveData, now = new Date()): boolean {
  return data.checkIn.lastDate !== todayKey(now);
}

/** 当前签到周期内已签天数（0..6；若今日刚签完第 7 天则返回 7）。 */
export function checkInCycleDay(data: SaveData, now = new Date()): number {
  const mod = data.checkIn.totalDays % 7;
  if (mod === 0 && data.checkIn.totalDays > 0 && !canCheckInToday(data, now)) return 7;
  return mod;
}

export function claimCheckIn(data: SaveData, now = new Date()): CheckInDayReward | null {
  if (!canCheckInToday(data, now)) return null;
  const reward = CHECK_IN_REWARDS[data.checkIn.totalDays % 7];
  data.checkIn.totalDays += 1;
  data.checkIn.lastDate = todayKey(now);
  if (reward.currency === 'cash') data.cash += reward.amount;
  else data.praise += reward.amount;
  writeSave(data);
  return reward;
}

// ---------- 30 种包裹图鉴解锁（策划案 7） ----------

/**
 * 按本局遇到过的包裹类型解锁新图鉴（每次最多解锁 `maxPerRun` 种以保持持续收集节奏）。
 * 每解锁 1 种自动发放 +20 好评。
 */
export function unlockCodexFromKinds(
  data: SaveData,
  encounteredKinds: Iterable<PackageKind>,
  maxPerRun = 2,
): CodexEntry[] {
  const kindSet = new Set(encounteredKinds);
  if (kindSet.size === 0) return [];
  const unlocked: CodexEntry[] = [];
  for (const entry of CODEX_ENTRIES) {
    if (unlocked.length >= maxPerRun) break;
    if (!kindSet.has(entry.kind)) continue;
    if (data.codexUnlocked.includes(entry.id)) continue;
    data.codexUnlocked.push(entry.id);
    data.praise += entry.rewardPraise;
    unlocked.push(entry);
  }
  if (unlocked.length > 0) writeSave(data);
  return unlocked;
}

export interface RunMetaRewardSummary {
  cashEarned: number;
  unlockedCodex: CodexEntry[];
  praiseFromCodex: number;
}

/** 挑战模式结算统一发放局外奖励：钞票产出 + 每日任务推进 + 图鉴解锁。 */
export function grantRunMetaRewards(
  data: SaveData,
  chapter: number,
  levelId: number,
  settlement: Settlement,
  encounteredKinds: Iterable<PackageKind>,
  now = new Date(),
): RunMetaRewardSummary {
  const priorClears = data.levelClears[levelId] ?? 0;
  const cashEarned = calcRunCash(chapter, settlement.grade, priorClears);
  data.cash += cashEarned;
  if (settlement.cleared) {
    data.levelClears[levelId] = priorClears + 1;
  }

  recordDailyTaskProgress(data, settlement, now);
  const unlockedCodex = unlockCodexFromKinds(data, encounteredKinds, 2);
  const praiseFromCodex = unlockedCodex.reduce((sum, e) => sum + e.rewardPraise, 0);
  writeSave(data);
  return { cashEarned, unlockedCodex, praiseFromCodex };
}

// ---------- 每日固定种子无尽爆单榜存档 ----------

/** 获取今日无尽爆单纪录（跨日自动清空今日数据，保留历史最高）。 */
export function ensureDailyEndlessToday(data: SaveData, now = new Date()): DailyEndlessToday {
  const today = todayKey(now);
  if (data.dailyEndless.today.date !== today) {
    data.dailyEndless.today = emptyDailyEndlessToday(today);
    writeSave(data);
  }
  return data.dailyEndless.today;
}

/** 每日无尽爆单单局钞票产出（按得分分段，当日第 3 次起衰减 ×0.5 防刷，刷新今日纪录额外 +80）。 */
export function calcDailyEndlessCash(
  score: number,
  priorAttemptsToday: number,
  isNewDailyBest: boolean,
): number {
  const base = Math.min(420, 80 + Math.floor(Math.max(0, score) / 40));
  const repeatMult = priorAttemptsToday >= 2 ? 0.5 : 1.0;
  const recordBonus = isNewDailyBest && priorAttemptsToday > 0 ? 80 : 0;
  return Math.round(base * repeatMult) + recordBonus;
}

export interface DailyEndlessSummary {
  dateKey: string;
  isNewDailyBest: boolean;
  isNewAllTimeBest: boolean;
  cashEarned: number;
  todayBest: number;
  allTimeBest: number;
  attemptsToday: number;
  unlockedCodex: CodexEntry[];
  praiseFromCodex: number;
}

/** 记录一局每日无尽爆单成绩，同步更新今日最佳、历史最佳、每日任务与图鉴。 */
export function recordDailyEndless(
  data: SaveData,
  settlement: Settlement,
  encounteredKinds: Iterable<PackageKind>,
  now = new Date(),
): DailyEndlessSummary {
  const today = ensureDailyEndlessToday(data, now);
  const priorAttempts = today.attempts;
  today.attempts += 1;

  const isNewDailyBest = settlement.score > today.bestScore;
  if (isNewDailyBest) {
    today.bestScore = settlement.score;
    today.bestDuration = settlement.duration;
    today.bestCombo = settlement.maxCombo;
    today.bestPacks = settlement.packs;
  } else {
    if (settlement.duration > today.bestDuration) today.bestDuration = settlement.duration;
    if (settlement.maxCombo > today.bestCombo) today.bestCombo = settlement.maxCombo;
    if (settlement.packs > today.bestPacks) today.bestPacks = settlement.packs;
  }

  const isNewAllTimeBest = settlement.score > data.dailyEndless.allTime.bestScore;
  if (isNewAllTimeBest) {
    data.dailyEndless.allTime = {
      bestScore: settlement.score,
      date: today.date,
      duration: settlement.duration,
    };
  }

  const cashEarned = calcDailyEndlessCash(settlement.score, priorAttempts, isNewDailyBest);
  data.cash += cashEarned;

  recordDailyTaskProgress(data, settlement, now);
  const unlockedCodex = unlockCodexFromKinds(data, encounteredKinds, 2);
  const praiseFromCodex = unlockedCodex.reduce((sum, e) => sum + e.rewardPraise, 0);
  writeSave(data);

  return {
    dateKey: today.date,
    isNewDailyBest,
    isNewAllTimeBest,
    cashEarned,
    todayBest: today.bestScore,
    allTimeBest: data.dailyEndless.allTime.bestScore,
    attemptsToday: today.attempts,
    unlockedCodex,
    praiseFromCodex,
  };
}
