/**
 * 对局状态机（v3.5 · 打包发货 + 7 种难度装置 + 清仓立即打包）。
 *
 * 核心循环：识别 →（必要时扫码 / 称重）→ 拖放 → 凑满整列 → 打包清空（爽点）→ 连锁加倍。
 *
 * 本类不依赖 DOM 与引擎，可直接在 Node 中驱动做单元测试与批量模拟。
 */

import {
  ALERT_AT,
  BASE_SCORE,
  BREATH_DURATION,
  CH1_RUSH_WAVE_THRESHOLD,
  FAST_PLACE_MULT,
  FAST_PLACE_PROGRESS,
  FLOW_COMBO_STEP,
  FLOW_DURATION,
  HELPER_COUNT,
  OVERFLOW_LIMIT,
  PACK_BASE,
  PACK_CHAIN_WINDOW,
  PROP_LIMIT,
  RELAX_INTERVAL_RATE,
  REVIVE_BREATH_DURATION,
  RUSH_VIP_COMBO_STEP,
  RUSH_WAVE_THRESHOLD,
  SCAN_DURATION,
  SCALE_DURATION,
  URGENT_PLACE_MULT,
  URGENT_RATIO,
  URGENT_TIMEOUT_PENALTY,
  VIP_COMBO_STEP,
  VIP_PACK_BONUS_RATE,
  VIP_PLACE_MULT,
  WRAP_DURATION,
  chainMultiplier,
  comboMultiplier,
  effectiveSpawnInterval,
  gradeTargets,
  S_MAX_OVERFLOW,
  waveRateAt,
} from './levels';
import { getSortTheme, pickZoneItem, type SortTheme } from './categories';
import { dailyWaveNumber, dailyWaveRateAt, isDailyWaveSurge } from './daily';
import { Rng } from './rng';
import { BELT_PEAK_STEP, MAX_SLOTS_CAP, NO_BUFFS, type FacilityId, type StationBuffs } from './meta';
import {
  availableSlots,
  canPack,
  canPlace,
  isLocked,
  packZone,
  packageSlots,
  push,
  startWrap,
  tickRescue,
  tickWrap,
} from './shelf';
import {
  PACKAGE_SIZE,
  type Grade,
  type LevelConfig,
  type Mode,
  type PackEvent,
  type Package,
  type PackageKind,
  type Phase,
  type PlaceResult,
  type PropKind,
  type PropResult,
  type ReturnResult,
  type ScaleSlot,
  type ScanResult,
  type Settlement,
  type WeighResult,
  type WrapResult,
  type Zone,
} from './types';

/** 放回传送带时的一次性进度缓冲（占 beltTime 的比例）。 */
const RELEASE_GRACE = 0.2;

/** 单带积压保护与设施合计最多延长原波次间隔 30%。 */
const SINGLE_BELT_INTERVAL_CAP = 1.30;

/** 抛锚：传送带停顿 3 秒。 */
const STALL_DURATION = 3;
/** 催件：指定分区的兜底出库速度 ×2，持续 10 秒。 */
const URGE_DURATION = 10;
const URGE_SPEEDUP = 2;

const ALL_KINDS: PackageKind[] = [
  'normal',
  'large',
  'fragile',
  'obscured',
  'overweight',
  'urgent',
  'return',
];

export interface GameEventLog {
  shownInHud?: true;
  urgentLoss?: number;
  time: number;
  text: string;
}

export class Game {
  readonly level: LevelConfig;
  readonly mode: Mode;
  readonly rng: Rng;
  readonly buffs: StationBuffs;
  /** 本局生效的每区货架格数（受 6 格布局硬上限约束）。 */
  readonly slotsPerZone: number;
  /** 本局溢出失败上限（3..5；不影响 S 级溢出 ≤1 判定）。 */
  readonly overflowLimit: number;
  /** 仅手动处理成功的种类可解锁图鉴。 */
  readonly manualKinds = new Set<PackageKind>();

  zones: Zone[] = [];
  belt: Package[] = [];
  /** 磅秤槽位（超重件称重中；null 表示空闲）。 */
  scaleSlot: ScaleSlot | null = null;

  time = 0;
  score = 0;
  placeScore = 0;
  packScore = 0;
  combo = 0;
  maxCombo = 0;
  overflow = 0;
  placed = 0;
  manualHandled = 0;
  wrong = 0;
  rejected = 0;
  packs = 0;
  /** 本局退货件投入异常箱次数。 */
  returnsHandled = 0;
  /** 本局各道具已使用次数。 */
  propsUsed: Record<PropKind, number> = { breath: 0, clear: 0, helper: 0 };
  /** 「帮手」剩余可自动上架件数。 */
  helperLeft = 0;
  chain = 0;
  maxChain = 0;
  phase: Phase = 'playing';
  settlement: Settlement | null = null;

  /** 本局是否已使用过「爆仓复活」（每局最多 1 次）。 */
  revived = false;
  private revivedAt = -Infinity;
  /** 本局极速精准上架次数（统计与爽感反馈）。 */
  fastPlacements = 0;
  /** 本局生成的金色 VIP 万能包裹数。 */
  vipSpawned = 0;
  /** 本局成功上架的金色 VIP 万能包裹数。 */
  vipPlaced = 0;

  /** 打包事件队列，供渲染层播放动画。 */
  packEvents: PackEvent[] = [];
  /** 事件日志，供 UI 弹窗展示。 */
  log: GameEventLog[] = [];

  // 累计实际带面位移，以整条轨道为单位。停带、跨波次时和包裹共用同一步长。
  private travel = 0;
  get beltTravel(): number { return this.travel; }

  private spawnTimer = 0;
  private spawnedCount = 0;
  private pendingVip = 0;
  private clerkTimer = 0;
  // 只用于本局结束后的经营提示，复活时重新统计。
  private missedHidden = 0;
  private normalBacklog = false;
  private rushBacklog = false;
  private largeHandled = 0;

  upgradeNeed(): FacilityId | undefined {
    const s = this.settlement;
    if (this.mode !== 'challenge' || !s || s.cleared || !s.manualHandled) return;
    const { B } = gradeTargets(this.level);
    if (this.missedHidden >= 2) return 'scanner';
    if (s.failed && s.score >= B) return 'basket';
    if (this.normalBacklog) return 'clerk';
    if (this.rushBacklog) return 'conveyor';
    if (s.failed) return 'basket';
    if (s.score >= B * .9) return 'shelf';
    if (this.largeHandled >= 3 && this.largeHandled * 6 >= s.placed) return 'packTable';
    return;
  }
  private nextId = 1;
  private nextBelt = 0;
  private readonly itemRng: Rng;
  private readonly scannerRng: Rng;
  private readonly beltPackMultiplier: number;
  private readonly chainWindow: number;
  private readonly dualBacklogFactor: number;
  private firedEvents = new Set<number>();
  private urgeLeft = new Map<number, number>();
  private stallLeft = 0;
  private breakdownAt = -Infinity;

  /** 抛锚和喘息共用停带计时，车标只展示抛锚本身。 */
  get breakdownAge(): number | null {
    const elapsed = this.time - this.breakdownAt;
    return this.stalled && elapsed < STALL_DURATION ? elapsed : null;
  }

  urgeRemaining(zone: number): number {
    return this.urgeLeft.get(zone) ?? 0;
  }

  rescueProgress(zone: Zone): number {
    const speed = this.isUrged(zone.index) ? URGE_SPEEDUP : 1;
    return Math.min(1, zone.rescueTimer * speed / this.level.rescueInterval);
  }
  private lastPackAt = -999;
  private flowLeft = 0;

  constructor(
    level: LevelConfig,
    seed = 1,
    mode: Mode = 'challenge',
    buffs: StationBuffs = NO_BUFFS,
  ) {
    this.level = level;
    this.mode = mode;
    this.rng = new Rng(seed);
    // 独立子随机数流用于抽取单品图标：保证同种子 100% 复现，且绝不扰动原有包裹种类与分区序列
    this.itemRng = new Rng((seed ^ 0x517cc1b7) >>> 0);
    // 扫码判定不消耗出件随机数，同种子升级后仍遇到相同的包裹。
    this.scannerRng = new Rng(seed ^ 0x27d4eb2d);
    this.buffs = buffs;
    // P08.3 只补偿有高峰的闯关。双带积压保护独立按等级计算，仍为每级 6.5%。
    const beltLevel = buffs.peakReduction / BELT_PEAK_STEP;
    const compensated = mode === 'challenge' && level.waves.some(w => w.rate > 1) ? beltLevel : 0;
    this.beltPackMultiplier = 1 + .024 * compensated;
    this.chainWindow = PACK_CHAIN_WINDOW * (1 + .03 * compensated);
    this.dualBacklogFactor = 1 + .065 * beltLevel;
    this.slotsPerZone = Math.min(MAX_SLOTS_CAP, level.slotsPerZone);
    this.overflowLimit = Math.max(OVERFLOW_LIMIT, buffs.overflowLimit);

    for (let i = 0; i < level.zones; i++) {
      this.zones.push({
        index: i,
        slots: this.slotsPerZone,
        items: [],
        rescueTimer: 0,
        packCount: 0,
        lastPackAt: -999,
      });
    }

    // 首关拖放教学的首件对准预置列。
    const opening = mode === 'challenge' && level.tutorial === 'drag' ? level.prefill?.[0] : undefined;
    for (const entry of level.prefill ?? []) {
      const zone = this.zones[entry.zone];
      if (!zone) continue;
      for (const kind of entry.kinds) {
        const item = this.resolveItemDisplay(kind, entry.zone);
        push(zone, {
          id: this.nextId++,
          kind,
          zone: entry.zone,
          progress: 0,
          belt: 0,
          dragging: false,
          graced: false,
          revealed: true,
          scanningLeft: 0,
          ...(item ? { itemIcon: item.icon, itemName: item.name } : {}),
        });
      }
    }
    if (opening && this.zones[opening.zone]) {
      // 首件前置到开场，第二件仍在两个正常间隔后出现，保持整局出件量。
      this.spawn(opening.zone);
      this.spawnTimer = -this.spawnInterval;
    }
  }

  /** 本关的分拣分类主题（Ch1–2 片区，Ch3–4 品类，Ch5–10 单品归类）。 */
  get sortTheme(): SortTheme {
    return getSortTheme(this.level.sortTheme);
  }

  private resolveItemDisplay(kind: PackageKind, zone: number): { icon: string; name: string } | null {
    if (zone < 0 || kind === 'return' || kind === 'vip') return null;
    if ((this.level.sortTheme ?? 'region') === 'region') return null;
    return pickZoneItem(this.level.sortTheme, zone, this.itemRng);
  }

  /** 本关传送带数量（1 或 2）。 */
  get beltCount(): 1 | 2 {
    return this.level.belts === 2 ? 2 : 1;
  }

  /** 本关是否启用超重件（磅秤）。 */
  get hasOverweight(): boolean {
    return (this.level.packageMix.overweight ?? 0) > 0;
  }

  /** 本关是否启用退货件（异常箱）。 */
  get hasReturn(): boolean {
    return (this.level.packageMix.return ?? 0) > 0;
  }

  /** 本关是否启用面单遮挡（扫码枪）。 */
  get hasObscured(): boolean {
    return (this.level.packageMix.obscured ?? 0) > 0;
  }

  /** 教学关不失败（仅溢出不判负，评级仍照常判定）。 */
  get noFail(): boolean {
    return this.level.type === 'tutorial';
  }

  /** 实际出件倍率。高峰提示仍使用原始波次，积压保护不参与打包分补偿。 */
  get waveRate(): number {
    if (this.mode === 'daily') {
      return dailyWaveRateAt(this.time, this.level.spawnInterval);
    }
    const rate = waveRateAt(this.level.waves, this.time, this.level.duration);
    if (this.mode !== 'challenge') return rate;
    const adjusted = rate - Math.max(0, rate - 1) * this.buffs.peakReduction;
    // 31–50 关手动处理过包裹后按实时积压保护，降至 3 件即解除。零设施也生效。
    if (this.beltCount === 1 && this.level.id >= 31 && this.level.id <= 50 &&
        this.manualHandled > 0 && this.belt.length >= 4) {
      const extra = Math.min(3, this.belt.length - 3) * 0.05;
      return Math.max(adjusted / (1 + extra), rate / SINGLE_BELT_INTERVAL_CAP);
    }
    // 双带同时积压 3 件时保留后期的减速救场。每级延长原间隔 6.5%，清掉积压立即恢复。
    if (this.beltCount === 2 && this.belt.length >= 3) {
      return Math.min(adjusted, rate / this.dualBacklogFactor);
    }
    return adjusted;
  }

  /** 每日无尽当前波次编号（从 1 开始，非无尽模式恒为 1）。 */
  get dailyWave(): number {
    return this.mode === 'daily' ? dailyWaveNumber(this.time) : 1;
  }

  /** 当前有效到达间隔（秒）。解压模式单独放慢。 */
  get spawnInterval(): number {
    const base = effectiveSpawnInterval(this.level.spawnInterval, this.waveRate);
    return this.mode === 'relax' ? base * RELAX_INTERVAL_RATE : base;
  }

  /** 当前反应窗口 beltTime（秒）= 7 × 有效到达间隔（双带亦按单带计）。 */
  get beltTime(): number {
    return 7 * this.spawnInterval;
  }

  get stallLeftTime(): number {
    return Math.max(0, this.stallLeft);
  }

  get reviveBreath(): boolean {
    return this.stalled && this.time - this.revivedAt < REVIVE_BREATH_DURATION;
  }

  get stalled(): boolean {
    return this.stallLeft > 0;
  }

  /** 剩余时间（秒）。解压与每日无尽模式无固定时长，返回 Infinity。 */
  get timeLeft(): number {
    if (this.mode !== 'challenge') return Infinity;
    return Math.max(0, this.level.duration - this.time);
  }

  /** 顺手（充能）状态剩余时间。 */
  get flowLeftTime(): number {
    return Math.max(0, this.flowLeft);
  }

  /** 触发金色 VIP 万能包裹所需的连击步长（冲分关每 6 连击，其余每 10 连击）。 */
  get vipComboStep(): number {
    return this.mode === 'challenge' && this.level.type === 'rush' ? RUSH_VIP_COMBO_STEP : VIP_COMBO_STEP;
  }

  /** 是否处于顺手狂热状态。 */
  get inFlow(): boolean {
    return this.flowLeft > 0;
  }

  /** 首章降低出件倍率后，冲分关和 Boss 仍保留原有高峰提示。 */
  get rushActive(): boolean {
    if (this.mode === 'daily') {
      return isDailyWaveSurge(this.time) || this.waveRate >= RUSH_WAVE_THRESHOLD;
    }
    const { chapter, type } = this.level;
    const introRush = chapter === 1 && (type === 'rush' || type === 'boss');
    // 高峰提示跟随关卡波次，传送带升级不应让提示消失。
    const rate = waveRateAt(this.level.waves, this.time, this.level.duration);
    return this.mode === 'challenge' && rate >= (introRush ? CH1_RUSH_WAVE_THRESHOLD : RUSH_WAVE_THRESHOLD);
  }

  /** 是否可通过看广告「爆仓复活」（挑战 / 每日无尽模式因溢出失败且尚未复活过）。 */
  get canRevive(): boolean {
    return (
      (this.mode === 'challenge' || this.mode === 'daily') &&
      this.phase === 'settled' &&
      Boolean(this.settlement?.failed) &&
      !this.revived &&
      (this.mode === 'daily' || this.time < this.level.duration)
    );
  }

  /**
   * 爆仓复活：清空传送带积压、重置溢出计数、赠送 6 秒紧急喘息并恢复对局。
   * 每局最多使用 1 次，由上层广告额度池 `RunAdQuota.consume('revive')` 守门。
   */
  revive(): boolean {
    if (!this.canRevive) return false;
    this.revived = true;
    this.revivedAt = this.time;
    this.belt = [];
    this.overflow = 0;
    this.missedHidden = 0;
    this.rushBacklog = this.normalBacklog = false;
    this.stallLeft = Math.max(this.stallLeft, REVIVE_BREATH_DURATION);
    this.phase = 'playing';
    this.settlement = null;
    this.log.push({ time: this.time, text: `⚡ 紧急复活！清空传送带并暂停 ${REVIVE_BREATH_DURATION} 秒` });
    return true;
  }

  /** 是否处于爆仓警报（距失败仅剩 1 格容错）。 */
  get alert(): boolean {
    return this.overflow >= Math.max(ALERT_AT, this.overflowLimit - 1);
  }

  isUrged(zoneIndex: number): boolean {
    return (this.urgeLeft.get(zoneIndex) ?? 0) > 0;
  }

  /** 推进对局。dt 单位为秒。 */
  update(dt: number, reserveTarget?: () => Package | undefined): void {
    if (this.phase !== 'playing') return;

    this.time += dt;
    if (this.flowLeft > 0) this.flowLeft = Math.max(0, this.flowLeft - dt);

    this.fireEvents();

    // 扫码倒计时推进（不受传送带停顿影响，扫码 0.6s 后显形）
    this.advanceScanning(dt);

    // 抛锚 / 喘息只吞掉它实际覆盖的时间，剩余时间仍需推进传送带。
    let remaining = dt;
    if (this.stallLeft > 0) {
      const used = Math.min(this.stallLeft, remaining);
      this.stallLeft -= used;
      remaining -= used;
    }
    if (remaining > 0) this.advanceBelt(remaining);

    // 磅秤称重推进：完成后自动飞入正确分区（计连击、满列即打包）
    this.advanceScale(dt);

    // 必须在出件之后选定保留件，否则店员或帮手可能在教学显示前就把它取走。
    const reserved = reserveTarget?.();
    this.autoPlaceByHelper(reserved);
    this.advanceClerk(dt, reserved);

    this.advanceRescue(dt);

    for (const [zone, left] of this.urgeLeft) {
      const next = left - dt;
      if (next <= 0) this.urgeLeft.delete(zone);
      else this.urgeLeft.set(zone, next);
    }

    if (this.mode === 'challenge' || this.mode === 'daily') {
      if (this.overflow >= this.overflowLimit && !this.noFail) {
        this.settle(true);
        return;
      }
      if (this.mode === 'challenge' && this.time >= this.level.duration) this.settle(false);
    }
  }

  /** 解压模式：玩家主动结束。 */
  end(): void {
    if (this.phase === 'playing') this.settle(false);
  }

  private advanceScanning(dt: number): void {
    for (const pkg of this.belt) {
      if (pkg.scanningLeft > 0) {
        pkg.scanningLeft = Math.max(0, pkg.scanningLeft - dt);
        if (pkg.scanningLeft === 0) {
          pkg.revealed = true;
        }
      }
    }
  }

  private advanceScale(dt: number): void {
    if (!this.scaleSlot) return;
    if (this.scaleSlot.timeLeft > 0) {
      this.scaleSlot.timeLeft = Math.max(0, this.scaleSlot.timeLeft - dt);
    }
    if (this.scaleSlot.timeLeft > 0) return;

    const pkg = this.scaleSlot.pkg;
    const zone = this.zones[pkg.zone];
    if (!zone || !canPlace(zone, PACKAGE_SIZE[pkg.kind])) {
      // 若目标列正被易碎件冻结，暂留磅秤等待解冻，绝不丢件
      return;
    }
    this.scaleSlot = null;
    this.commitShelfPlacement(pkg, zone, 'scale');
  }

  private advanceBelt(dt: number): void {
    const interval = this.spawnInterval;
    this.spawnTimer += dt;
    while (this.spawnTimer >= interval) {
      this.spawnTimer -= interval;
      this.spawn();
    }

    if (this.mode === 'challenge' && this.belt.length >= 4) {
      if (this.rushActive) this.rushBacklog = true;
      if (!this.normalBacklog) {
        let normal = 0;
        for (const p of this.belt) if (!p.dragging && p.kind === 'normal') normal++;
        this.normalBacklog = normal >= 3;
      }
    }
    const step = dt / this.beltTime;
    this.travel += step;
    const remain: Package[] = [];
    for (const pkg of this.belt) {
      // 急件倒计时推进（拖起时也持续计时，制造紧迫感；喘息/抛锚已跳过 advanceBelt）
      if (pkg.kind === 'urgent' && pkg.urgentLeft !== undefined) {
        pkg.urgentLeft = Math.max(0, pkg.urgentLeft - dt);
        if (pkg.urgentLeft <= 0) {
          // 急件超时：扣 50 分、连击清零、按溢出处理（策划案 3.5）
          const urgentLoss = Math.min(this.score, URGENT_TIMEOUT_PENALTY);
          this.score -= urgentLoss;
          this.combo = 0;
          this.overflow += 1;
          this.log.push({ time: this.time, urgentLoss, text: `急件超时！扣 ${urgentLoss} 分` });
          continue;
        }
      }

      // 被拖起的包裹暂停移动；松手被弹回后从原位继续。
      if (!pkg.dragging) {
        pkg.progress += step;
      }

      if (pkg.progress >= 1) {
        if (pkg.kind === 'obscured' && !pkg.revealed) this.missedHidden++;
        this.overflow += 1;
      } else {
        remain.push(pkg);
      }
    }
    this.belt = remain;
  }

  /** 推进易碎件主动缠泡泡纸（普通 0.4s，顺手狂热期间 ×2 加速只需 0.2s）与兜底自动加固。 */
  private advanceRescue(dt: number): void {
    const wrapDt = this.inFlow ? dt * 2 : dt;
    for (const zone of this.zones) {
      const wrappedNow = tickWrap(zone, wrapDt);
      const speedup = this.isUrged(zone.index) ? URGE_SPEEDUP : 1;
      const rescuedNow = wrappedNow ? false : tickRescue(zone, dt, this.level.rescueInterval / speedup);
      if ((wrappedNow || rescuedNow) && canPack(zone)) {
        this.doPack(zone, false);
      }
    }
  }

  private spawn(openingZone?: number): void {
    this.spawnedCount += 1;
    const mix = this.level.packageMix;
    const weights = ALL_KINDS.map((k) => mix[k] ?? 0);
    // 新装置首秀关教学保底：第 2 件固定刷出对应新装置包裹，确保开局数秒内即稳定触发时停教学
    let forcedKind: PackageKind | null = null;
    if (this.spawnedCount === 2) {
      const tut = this.level.tutorial;
      if (
        tut === 'large' ||
        tut === 'fragile' ||
        tut === 'obscured' ||
        tut === 'overweight' ||
        tut === 'urgent' ||
        tut === 'return'
      ) {
        forcedKind = tut;
      } else if (tut === 'dual_belt') {
        // 双传送带首秀（L51）：第 2 件自然落在下带（belt=1），固定出普通件避免扫码/称重干扰教学体验
        forcedKind = 'normal';
      }
    }
    let kind: PackageKind;
    if (forcedKind) {
      kind = forcedKind;
    } else if (this.pendingVip > 0) {
      this.pendingVip -= 1;
      kind = 'vip';
      this.vipSpawned += 1;
    } else {
      kind = ALL_KINDS[this.rng.weighted(weights)];
    }
    // 首件仍消耗原来的随机抽取，保证同种子后续分区序列不变。
    const rolledZone = kind === 'return' || kind === 'vip' ? -1 : this.rng.int(0, this.level.zones);
    const zone = openingZone ?? rolledZone;
    const belt = this.beltCount === 2 ? this.nextBelt : 0;
    if (this.beltCount === 2) this.nextBelt = 1 - this.nextBelt;

    const urgentWindow =
      kind === 'urgent' ? Number((this.beltTime * URGENT_RATIO).toFixed(3)) : undefined;
    // 扫码枪设施：遮挡件出场自动显形概率
    const autoRevealed =
      kind === 'obscured' &&
      this.buffs.autoRevealChance > 0 &&
      this.scannerRng.next() < this.buffs.autoRevealChance;

    const item = this.resolveItemDisplay(kind, zone);
    this.belt.push({
      id: this.nextId++,
      kind,
      zone,
      progress: openingZone === undefined ? 0 : 0.03,
      belt,
      dragging: false,
      graced: false,
      revealed: kind !== 'obscured' || autoRevealed,
      scanningLeft: 0,
      urgentLeft: urgentWindow,
      urgentTotal: urgentWindow,
      ...(item ? { itemIcon: item.icon, itemName: item.name } : {}),
    });
  }

  /**
   * 局外「店员」设施（策划案 5.2）：
   * - 按设施表中的间隔自动分拣最靠前的**普通件**
   * - 不处理任何特殊件；正常计连击，不计手动极速奖励
   */
  private advanceClerk(dt: number, reserved?: Package): void {
    if (this.buffs.clerkInterval <= 0) return;
    this.clerkTimer += dt;
    if (this.clerkTimer < this.buffs.clerkInterval) return;

    // 带上只有一件时，给玩家约 0.45 秒先手拖放，避免店员在出件帧抢走极速机会。
    if (this.belt.length === 1 && this.belt[0].progress * this.beltTime < 0.45) return;
    const idx = this.belt.findIndex(
      (p) => p !== reserved && p.kind === 'normal' && !p.dragging && canPlace(this.zones[p.zone], 1),
    );
    if (idx < 0) return;

    this.clerkTimer = 0;
    const pkg = this.belt[idx];
    this.place(pkg.id, pkg.zone, true);
  }

  private fireEvents(): void {
    const events = this.level.events;
    for (let i = 0; i < events.length; i++) {
      if (this.firedEvents.has(i)) continue;
      const ev = events[i];
      if (this.time < ev.at * this.level.duration) continue;
      this.firedEvents.add(i);
      this.applyEvent(ev.kind, ev.zone);
    }
  }

  private applyEvent(kind: string, zoneIndex?: number): void {
    const z = zoneIndex ?? 0;
    if (kind === 'urge') {
      this.urgeLeft.set(z, URGE_DURATION);
      this.log.push({ time: this.time, shownInHud: true, text: `${z + 1} 号区有人来催件了！` });
    } else if (kind === 'stall') {
      this.breakdownAt = this.time;
      this.stallLeft = Math.max(this.stallLeft, STALL_DURATION);
      this.log.push({ time: this.time, shownInHud: true, text: '快递车抛锚，喘口气。' });
    } else if (kind === 'group') {
      // 团购到货：立即为该列免费打包一次（正面事件）。
      const zone = this.zones[z];
      if (zone.items.length > 0 && !isLocked(zone)) {
        this.doPack(zone, true, 0, true);
        this.log.push({ time: this.time, shownInHud: true, text: `${z + 1} 号区团购到货，直接发货！` });
      }
    }
  }

  setDragging(id: number, dragging: boolean): void {
    const pkg = this.belt.find((p) => p.id === id);
    if (pkg) pkg.dragging = dragging;
  }

  /**
   * 把包裹放回传送带（玩家取消投放）。
   * 给予一次性进度缓冲（回退 20% beltTime），每件仅一次防止刷时间。
   */
  releaseToBelt(id: number): void {
    const pkg = this.belt.find((p) => p.id === id);
    if (!pkg) return;
    pkg.dragging = false;
    if (!pkg.graced) {
      pkg.graced = true;
      pkg.progress = Math.max(0, pkg.progress - RELEASE_GRACE);
    }
  }

  // ---------- 装置交互：扫码枪 / 磅秤 / 异常箱（策划案 3.5） ----------

  /**
   * 缠泡泡纸加固（方案 C）：点击被易碎件锁住的货架，0.4s 后完成加固并解锁；
   * 若该列已满，加固完成瞬间在 `advanceRescue()` 自动触发整列打包。
   */
  wrap(zoneIndex: number): WrapResult {
    if (this.phase !== 'playing') return { ok: false, reason: 'not_playing' };
    const zone = this.zones[zoneIndex];
    if (!zone) return { ok: false, reason: 'no_target' };
    const r = startWrap(zone, WRAP_DURATION);
    if (r === 'ok') return { ok: true };
    return { ok: false, reason: r };
  }

  /**
   * 扫码枪：对面单遮挡件启动 0.6s 扫码显形（扫码期间传送带不暂停）。
   */
  scan(id: number): ScanResult {
    if (this.phase !== 'playing') return { ok: false, reason: 'not_playing' };
    const pkg = this.belt.find((p) => p.id === id);
    if (!pkg) return { ok: false, reason: 'not_found' };
    if (pkg.kind !== 'obscured') return { ok: false, reason: 'not_obscured' };
    if (pkg.revealed) return { ok: false, reason: 'already_revealed' };
    if (pkg.scanningLeft > 0) return { ok: false, reason: 'already_scanning' };
    pkg.scanningLeft = SCAN_DURATION;
    return { ok: true };
  }

  /**
   * 磅秤：把超重件放入磅秤称重（0.8s），完成后自动飞入正确分区并计连击。
   */
  weigh(id: number): WeighResult {
    if (this.phase !== 'playing') return { ok: false, reason: 'not_playing' };
    if (this.scaleSlot !== null) return { ok: false, reason: 'scale_busy' };
    const idx = this.belt.findIndex((p) => p.id === id);
    if (idx < 0) return { ok: false, reason: 'not_found' };
    const pkg = this.belt[idx];
    if (pkg.kind !== 'overweight') return { ok: false, reason: 'not_overweight' };
    pkg.dragging = false;
    this.belt.splice(idx, 1);
    this.scaleSlot = { pkg, timeLeft: SCALE_DURATION, total: SCALE_DURATION };
    return { ok: true };
  }

  /**
   * 异常箱：处理退货件。计放置分与连击，但**不触发打包、不计打包链**（策划案 3.5）。
   */
  disposeReturn(id: number, auto = false): ReturnResult {
    if (this.phase !== 'playing') {
      return { accepted: false, reason: 'not_playing', gain: 0, comboBroken: false };
    }
    const idx = this.belt.findIndex((p) => p.id === id);
    if (idx < 0) {
      return { accepted: false, reason: 'not_found', gain: 0, comboBroken: false };
    }
    const pkg = this.belt[idx];
    pkg.dragging = false;
    if (pkg.kind !== 'return') {
      this.combo = 0;
      this.wrong += 1;
      return { accepted: false, reason: 'not_return', gain: 0, comboBroken: true };
    }

    this.belt.splice(idx, 1);
    this.recordHandled(pkg, !auto);
    this.returnsHandled += 1;
    const gain = this.grantPlaceScore(false);
    return { accepted: true, gain, comboBroken: false };
  }

  // ---------- 局内道具（策划案 5.1 / 5.1.4 方案 B） ----------

  /** 某道具本局剩余可用次数。 */
  propLeft(kind: PropKind): number {
    return Math.max(0, PROP_LIMIT[kind] - this.propsUsed[kind]);
  }

  /** 是否处于「帮手」自动上架生效中。 */
  get helperActive(): boolean {
    return this.helperLeft > 0;
  }

  /**
   * 使用道具：
   * - **喘息**：传送带暂停 5 秒（与抛锚取较大值不累加）。
   * - **清仓（v3.5 方案 B）**：指定非空列**立即打包发货**（计分、计打包链、计打包次数、触发动画，并可立即解冻易碎列）。
   * - **帮手**：接下来 5 件自动正确处理（含遮挡自动显形、超重自动上架、退货投入异常箱）。
   */
  useProp(kind: PropKind, zoneIndex?: number): PropResult {
    if (this.phase !== 'playing') return { ok: false, reason: 'not_playing' };
    if (this.propLeft(kind) <= 0) return { ok: false, reason: 'limit' };

    if (kind === 'breath') {
      this.stallLeft = Math.max(this.stallLeft, BREATH_DURATION);
      // 喘息同时触发 6 秒顺手狂热 ×2：清空传送带绝不亏分，反手打出一波翻盘高分！
      this.flowLeft = Math.max(this.flowLeft, 6);
      this.propsUsed.breath += 1;
      this.log.push({ time: this.time, shownInHud: true, text: `⏸ 喘息救场：传送带暂停 ${BREATH_DURATION} 秒 + 6 秒得分 ×2！` });
      return { ok: true };
    }

    if (kind === 'clear') {
      const zone = zoneIndex === undefined ? undefined : this.zones[zoneIndex];
      if (!zone) return { ok: false, reason: 'no_target' };
      if (zone.items.length === 0) return { ok: false, reason: 'nothing_to_clear' };
      const packGain = this.doPack(zone, true);
      this.propsUsed.clear += 1;
      this.log.push({ time: this.time, text: `清仓打包：${zoneIndex! + 1} 号区直接发货 +${packGain}` });
      return { ok: true, zone: zoneIndex, packGain };
    }

    // helper
    this.helperLeft += HELPER_COUNT;
    this.propsUsed.helper += 1;
    this.log.push({ time: this.time, text: `帮手：接下来 ${HELPER_COUNT} 件自动处理` });
    return { ok: true };
  }

  /**
   * 「帮手」自动处理：按序扫描传送带，自动处理第一件当前可上架（或退货）的包裹。
   * 避免因队首包裹的目标列被冻结而卡死后面可正常上架的包裹；每帧最多处理一件。
   */
  private autoPlaceByHelper(reserved?: Package): void {
    if (this.helperLeft <= 0) return;
    for (const pkg of this.belt) {
      if (pkg === reserved || pkg.dragging) continue;

      if (pkg.kind === 'return') {
        const rr = this.disposeReturn(pkg.id, true);
        if (rr.accepted) {
          this.helperLeft -= 1;
          return;
        }
        continue;
      }

      if (pkg.kind === 'vip') {
        const bestZone = this.pickBestVipZone();
        if (bestZone < 0) continue;
        const r = this.place(pkg.id, bestZone, true);
        if (r.accepted) {
          this.helperLeft -= 1;
          return;
        }
        continue;
      }

      const zone = this.zones[pkg.zone];
      if (!zone || !canPlace(zone, packageSlots(pkg))) continue;

      // 帮手自动显形遮挡件并直接上架超重件
      if (pkg.kind === 'obscured' && !pkg.revealed) {
        pkg.revealed = true;
        pkg.scanningLeft = 0;
      }
      const r = this.place(pkg.id, pkg.zone, true);
      if (r.accepted || r.reason === 'wrong_zone') {
        this.helperLeft -= 1;
        return;
      }
    }
  }

  /**
   * 尝试把包裹放入指定分区。
   * - wrong_zone（含把退货件拖到货架）：清连击；
   * - no_space / locked / unrevealed / needs_weigh：不清连击、不计错误。
   */
  place(id: number, zoneIndex: number, auto = false): PlaceResult {
    const none: PlaceResult = {
      accepted: false,
      gain: 0,
      comboBroken: false,
      packed: false,
      packGain: 0,
      auto,
    };
    if (this.phase !== 'playing') return none;
    const idx = this.belt.findIndex((p) => p.id === id);
    if (idx < 0) return none;
    const pkg = this.belt[idx];
    pkg.dragging = false;

    // 退货件不属于任何货架分区
    if (pkg.kind === 'return') {
      this.combo = 0;
      this.wrong += 1;
      return { ...none, reason: 'wrong_zone', comboBroken: true };
    }

    // 面单遮挡未扫码显形（手动拖放需先扫码）
    if (!auto && pkg.kind === 'obscured' && !pkg.revealed) {
      this.rejected += 1;
      return { ...none, reason: 'unrevealed' };
    }

    // 超重件手动拖放必须先经磅秤
    if (!auto && pkg.kind === 'overweight') {
      this.rejected += 1;
      return { ...none, reason: 'needs_weigh' };
    }

    if (pkg.kind !== 'vip' && zoneIndex !== pkg.zone) {
      this.combo = 0;
      this.wrong += 1;
      return { ...none, reason: 'wrong_zone', comboBroken: true };
    }

    const zone = this.zones[zoneIndex];
    if (!zone) return none;
    if (!canPlace(zone, packageSlots(pkg))) {
      this.rejected += 1;
      return { ...none, reason: isLocked(zone) ? 'locked' : 'no_space' };
    }

    if (pkg.kind === 'vip') {
      pkg.zone = zoneIndex;
      this.vipPlaced += 1;
    }

    this.belt.splice(idx, 1);
    return this.commitShelfPlacement(pkg, zone, auto ? 'auto' : 'manual');
  }

  /** 为 VIP 万能件挑出最优目标列：优先挑选差 1 件即可打包且未锁定的列。 */
  pickBestVipZone(): number {
    let bestIdx = -1;
    let bestNeed = Infinity;
    for (const z of this.zones) {
      if (!canPlace(z, 1)) continue;
      const need = availableSlots(z);
      if (need < bestNeed) {
        bestNeed = need;
        bestIdx = z.index;
      }
    }
    return bestIdx;
  }

  private recordHandled(pkg: Package, manual: boolean): void {
    this.placed += 1;
    if (pkg.kind === 'large') this.largeHandled++;
    if (manual) {
      this.manualHandled += 1;
      this.manualKinds.add(pkg.kind);
    }
  }

  /** 手动称重只在入列时算一件，自动飞入不享受极速奖励。 */
  private commitShelfPlacement(pkg: Package, zone: Zone, source: 'auto' | 'manual' | 'scale'): PlaceResult {
    push(zone, pkg);
    this.recordHandled(pkg, source !== 'auto');
    const auto = source !== 'manual';

    const fast = !auto && pkg.progress > 0 && pkg.progress <= FAST_PLACE_PROGRESS;
    if (fast) this.fastPlacements += 1;
    const isVip = pkg.kind === 'vip';
    const placeGain = this.grantPlaceScore(pkg.kind === 'urgent', fast, isVip);

    let packed = false;
    let packGain = 0;
    if (canPack(zone)) {
      packed = true;
      packGain = this.doPack(zone, false, placeGain);
    }

    return { accepted: true, gain: placeGain, comboBroken: false, packed, packGain, auto, fast, vip: isVip };
  }

  /** 累加连击、顺手充能与高连击 VIP 惊喜预约，并返回放置得分（急件 ×1.5，VIP ×2.0，极速手速 ×1.25）。 */
  private grantPlaceScore(isUrgent: boolean, isFast = false, isVip = false): number {
    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    if (this.combo % this.vipComboStep === 0) {
      const hasVipOnBelt = this.belt.some((p) => p.kind === 'vip');
      if (!hasVipOnBelt && this.pendingVip < 1) {
        this.pendingVip += 1;
        this.log.push({ time: this.time, text: '👑 高连击惊喜！金色 VIP 万能包裹来袭！' });
      }
    }
    if (this.combo % FLOW_COMBO_STEP === 0) {
      this.flowLeft = FLOW_DURATION;
      this.log.push({ time: this.time, text: '🔥 顺手狂热！得分 ×2 · 泡泡纸加速 ×2' });
    }
    const flowMult = this.inFlow ? 2 : 1;
    const urgentMult = isUrgent ? URGENT_PLACE_MULT : 1;
    const vipMult = isVip ? VIP_PLACE_MULT : 1;
    const fastMult = isFast ? FAST_PLACE_MULT : 1;
    const placeGain = Math.round(
      BASE_SCORE * urgentMult * vipMult * fastMult * comboMultiplier(this.combo) * flowMult,
    );
    this.score += placeGain;
    this.placeScore += placeGain;
    return placeGain;
  }

  /**
   * 执行打包：整列清空并计分。
   * free 为 true 表示事件（团购）或清仓道具触发的立即打包（同样计分、计打包链）。
   */
  private doPack(zone: Zone, free: boolean, placeGain = 0, groupOrder = false): number {
    const chainWindow = this.chainWindow;
    const chain = this.time - this.lastPackAt <= chainWindow ? this.chain + 1 : 1;
    this.chain = chain;
    if (chain > this.maxChain) this.maxChain = chain;
    this.lastPackAt = this.time;
    zone.lastPackAt = this.time;

    const chainMult = chainMultiplier(chain);
    const comboMult = comboMultiplier(this.combo);
    const flowMult = this.inFlow ? 2 : 1;
    // 容错篮只推迟爆仓与红色预警，不推迟原有的两次溢出打包加倍。
    const alertMult = this.overflow >= ALERT_AT ? 2 : 1;
    const sizeMult = zone.slots / 3;
    const hasLarge = zone.items.some(item => item.kind === 'large');
    const packMult = 1 + this.buffs.packBonus + (hasLarge ? this.buffs.largePackBonus : 0);
    const baseGain = Math.round(
      PACK_BASE * sizeMult * packMult * this.beltPackMultiplier * chainMult * comboMult * flowMult * alertMult,
    );
    const hasVip = zone.items.some((item) => item.kind === 'vip');
    const vipBonus = hasVip ? Math.round(baseGain * VIP_PACK_BONUS_RATE) : 0;
    const gain = baseGain + vipBonus;

    const count = packZone(zone);
    this.packs += 1;
    this.score += gain;
    this.packScore += gain;
    this.packEvents.push({
      ...(groupOrder ? { groupOrder: true as const } : {}),
      placeGain,
      zone: zone.index,
      at: this.time,
      gain,
      chain,
      count,
      multipliers: { chain: chainMult, combo: comboMult, flow: flowMult, alert: alertMult },
      ...(vipBonus > 0 ? { vipBonus } : {}),
    });
    void free;
    return gain;
  }

  private settle(failed: boolean): void {
    this.phase = 'settled';
    if (this.mode === 'relax' || this.mode === 'daily') {
      this.settlement = {
        score: this.score,
        grade: 'C',
        stars: 0,
        cleared: false,
        failed: this.mode === 'daily' ? failed : false,
        maxCombo: this.maxCombo,
        overflow: this.overflow,
        placed: this.placed,
        manualHandled: this.manualHandled,
        wrong: this.wrong,
        rejected: this.rejected,
        packs: this.packs,
        maxChain: this.maxChain,
        placeScore: this.placeScore,
        packScore: this.packScore,
        duration: this.time,
        propsUsed: { ...this.propsUsed },
        shortfall: 0,
        packsNeeded: 0,
        vipPlaced: this.vipPlaced,
      };
      return;
    }

    const { grade, stars } = failed || this.manualHandled === 0 ? { grade: 'C' as Grade, stars: 0 } : this.evaluate();
    const cleared = !failed && grade !== 'C';

    const bLine = gradeTargets(this.level).B;
    const shortfall = cleared ? 0 : Math.max(0, Math.ceil(bLine - this.score));
    const avgPack = this.packs > 0 ? this.packScore / this.packs : PACK_BASE * (this.level.slotsPerZone / 3);
    const packsNeeded = shortfall > 0 ? Math.max(1, Math.ceil(shortfall / Math.max(1, avgPack))) : 0;

    this.settlement = {
      score: this.score,
      grade,
      stars,
      cleared,
      failed,
      maxCombo: this.maxCombo,
      overflow: this.overflow,
      placed: this.placed,
      manualHandled: this.manualHandled,
      wrong: this.wrong,
      rejected: this.rejected,
      packs: this.packs,
      maxChain: this.maxChain,
      placeScore: this.placeScore,
      packScore: this.packScore,
      duration: this.time,
      propsUsed: { ...this.propsUsed },
      shortfall,
      packsNeeded,
      vipPlaced: this.vipPlaced,
    };
  }

  private evaluate(): { grade: Grade; stars: number } {
    const { B, A, S } = gradeTargets(this.level);
    if (this.score >= S && this.overflow <= S_MAX_OVERFLOW) return { grade: 'S', stars: 3 };
    if (this.score >= A) return { grade: 'A', stars: 2 };
    if (this.score >= B) return { grade: 'B', stars: 1 };
    return { grade: 'C', stars: 0 };
  }
}
