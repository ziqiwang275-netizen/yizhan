import { uiText, english } from './localization';
import {
  collectDispatch, easeSpan, RECEIPT_LIFE, reserveReceipt, STAMP_AT, strikeOnce, type Dispatch,
  ButtonPress, LANDING_TIME, PACK_TIME, RETURN_TIME, arrivalTime, guidePath, guideRows,
  heldPose, headerLift, flightLift, landingSquash, remaining, returnPose, shelfState, type ParcelPose,
} from './clayMotion';
import { DAILY_THEMES } from '../core/daily';
import { WindowFocus } from './ambientMotion';
import { reducedMotion, watchGestureChanges } from './TapProxy';
import { icon, picture } from './clay';
/**
 * 局内主视图（@ccclass('GameView')）。
 *
 * 完整实现局内闭环与卡通表现，并彻底消除旧版骨架的运行时缺陷：
 * 1. 统一设计稿坐标系（`coord.ts` + `touchToDesign`），拖拽/投放/点击热区精准对齐
 * 2. 零节点泄漏：货架招牌、状态文字、堆叠包裹、道具角标、柴犬「阿柴」、HUD 均常驻复用
 * 3. 完整闭环：动态 HUD + 暂停菜单（含解压 3 档节奏）+ 道具获取弹窗 + 新手引导 + 飞箱 + 飘字 + 自动过期 Toast
 * 4. 沿用原有判定：`hitZone` 校验 y、`releaseToBelt` 一次性缓冲、`TOUCH_CANCEL` 只放回、拖拽状态自愈
 */

import { _decorator, Component, EventTouch, Graphics, Input, input, Node, Vec3, game as engine, Game as EngineGame, sys, view } from 'cc';
import { Game } from '../core/game';
import { tutorialStep, tutorialTarget, type ActiveTutorialStep } from './tutorial';
import { BREATH_PRICE, PROP_LIMIT } from '../core/levels';
import { isLocked, isWrapping, occupiedSlots, packageSlots } from '../core/shelf';
import type { Mode, Package, PropKind, Zone } from '../core/types';
import { VideoWait } from './Dialog';
import { videoFailure } from './resultLayout';
import { RunAdQuota, rewardedAdsEnabled } from '../platform/ad';
import type { GameAudio } from '../platform/gameAudio';
import { sfx } from '../platform/sfx';
import {
  buyBreath,
  canClaimFreeBreath,
  claimFreeBreath,
  consumeBreath,
  hasSeenTutorial,
  markTutorialSeen,
  type SaveData,
} from '../platform/storage';
import {
  buildRoom,
  createBoxNode,
  createPackFlyNode,
  createReceipt,
  conveyor,
  drawFlowArrow,
  drawGuideSlot,
  drawSpotlight,
  syncUrgent,
  scaleOrigin,
  drawSparkle,
  updateBoxOverlay,
} from './art';
import {
  comboMilestoneFor,
  inRect,
  propBadgeInfo,
  slamBannerCurve,
  stageIntroCallout,
  type ArcadeCallout,
  type Rect2D,
} from './coord';
import { announcementFrame, briefNotice, overflowState } from './hudState';
import { buildRack, drawColumn, shelfStackMetrics } from './RackView';
import { buildWorkbench, PROP_LABEL } from './WorkbenchView';
import { HudView } from './HudView';
import {
  DESIGN_W,
  ICON,
  beltX,
  computeLayout,
  guideSource,
  urgentBadges,
  workbenchFrame,
  hitZone,
  type Layout,
  type Frame,
} from './layout';
import { PauseOverlay } from './PauseOverlay';
import { PropModal, type PropAcquireMethod } from './PropModal';
import { ReviveOverlay } from './ReviveOverlay';
import {
  INK,
  PAL,
  addGraphics,
  fillCircle, fillEllipse, fillPoly, strokeCircle,
  fillRoundRect,
  ensureTransform,
  makeLabel,
  makeNode,
  setDesignPos,
  setNodeAlpha,
  strokeRoundRect,
  strokePoly,
  touchToDesign,
  type LabelHandle,
} from './style';

const { ccclass } = _decorator;

export interface GameViewCallbacks {
  player?: import('../platform/BuzzoGame').BuzzoGame;
  audio: GameAudio;
  dailyTag: string;
  onFinish: (adQuota: RunAdQuota, note?:string) => void;
  onRestart: () => void;
  onExitToLevels: () => void;
  onSwitchRelaxTier: () => void;
}

interface ShelfItemEntry {
  node: Node;
  wrapped: boolean;
  born: number;
  baseX: number;
  baseY: number;
  boxH: number;
  approach?: { dx: number; dy: number; duration: number; scale: number };
  settled: boolean;
}

type ZoneViewState = ReturnType<typeof buildRack>[number] & {
  itemNodes: Map<number, ShelfItemEntry>;
  lastRenderKey: string;
}

interface FloatItem {
  node: Node;
  born: number;
  startX: number;
  startY: number;
  score: boolean;
}

interface PackFlyAnim extends ReturnType<typeof createPackFlyNode> {
  zone: number;
  born: number;
  group: Dispatch;
  lead: boolean;
  parcels: ShelfItemEntry[];
  marked: boolean;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  born: number;
  life: number;
}

const CONFETTI_PALETTE = [PAL.gold, PAL.primary, PAL.secondary, PAL.sky, PAL.flow, '#FF8FB1'];

@ccclass('GameView')
export class GameView extends Component {
  private appRoot: Node | null = null;
  private game: Game | null = null;
  private save: SaveData | null = null;
  private layout!: Layout;
  private get frame(): Frame { return this.layout.frame; }
  private callbacks: GameViewCallbacks | null = null;
  private relaxTierLabel = '悠闲';
  private readonly video = new VideoWait();
  private readonly adQuota = new RunAdQuota();

  // 分层节点
  private shelfLayer: Node | null = null;
  private beltLayer: Node | null = null;
  private beltShadows!: Node;
  private animateBelt?: ReturnType<typeof conveyor>;
  private funcLayer: Node | null = null;
  private bench?: ReturnType<typeof buildWorkbench>;
  private contact: Node | null = null;
  private confetti: Graphics | null = null;
  private animLayer: Node | null = null;
  private dragLayer: Node | null = null;
  private tutorialLayer: Node | null = null;
  private tutorialGraphics: Graphics | null = null;
  private tutorialCardLayer: Node | null = null;
  private tutorialBadge?:LabelHandle;
  private guideHand: Node | null = null;
  private guideDot!: Node;
  private guideKey = '';
  private moveGuideDot?: (phase: number) => void;
  private tutorialTitleText: LabelHandle | null = null;
  private tutorialSubText: LabelHandle | null = null;
  private floatLayer: Node | null = null;
  private fxLayer: Node | null = null;
  private fxGraphics: Graphics | null = null;
  private rescueTagText: LabelHandle | null = null;
  // 单一公告位。操作提示和警报高于开场与连击。
  private chainBannerNode: Node | null = null;
  private introPlate: Node | null = null;
  private chainPlate: Node | null = null;
  private chainHeadlineText: LabelHandle | null = null;
  private toastMessage='';
  private activeChainBanner: { born: number; duration: number; intro:boolean; title:string } | null = null;
  private toastNode: Node | null = null;
  private toastText: LabelHandle | null = null;

  private hud: HudView | null = null;
  private pauseOverlay: PauseOverlay | null = null;
  private propModal: PropModal | null = null;
  private reviveOverlay: ReviveOverlay | null = null;

  // 常驻复用集合
  private zoneViews: ZoneViewState[] = [];
  private beltPkgNodes = new Map<number, { node: Node; shadow: Node; revealed: boolean; ghost: boolean }>();
  private floats: FloatItem[] = [];
  private packFlys: PackFlyAnim[] = [];
  private particles: ConfettiParticle[] = [];
  private packFlash = new Map<number, number>();
  private zoneBounceAt = new Map<number, number>();
  private dragCue!: Graphics;
  private dragNode: Node | null = null;
  private dragPkgId = -1;
  private dragBorn = -1;
  private finger: number | null = null;
  private pressed: { rect: Readonly<Rect2D>; action: () => void } | null = null;
  private feedback = new ButtonPress();
  private unwatch?: () => void;
  private returning = new Map<number, { node: Node; from: ParcelPose; born: number; duration: number }>();
  private toastPlate!: Graphics;
  private toastKey='';
  private lessonNote=false;
  private down = { x: 0, y: 0 };
  private original!: ParcelPose;
  private arrivals = new Map<number, { x: number; y: number; size?: number }>();
  private dispatches: Dispatch[] = [];
  private entries = new Map<number,{born:number; points:number}>();
  private receipts: ReturnType<typeof createReceipt>[] = [];
  private dispatchDust = 0;

  // 交互与时序状态
  private dragging: { id: number; x: number; y: number } | null = null;
  private pickingClear: { pendingMethod: PropAcquireMethod } | null = null;
  private tutorialDone = false;
  private tutorialTrackedPkgId = -1;
  private seenPackEvents = 0;
  private seenLogs = 0;
  private urgentNotice = '';
  private urgentUntil = 0;
  private toastBorn = -999;
  private lastInFlow = false;
  private lastRushActive = false;
  private lastOverflow = 0;
  private lastCombo = 0;
  private lastVipSpawned = 0;
  private lastDailyWave = 1;
  private impactAt = -1;
  private impactColor = '#ffffff';
  private now = 0;
  private readonly windowFocus = new WindowFocus();
  private animateWindow!: (ms:number,strength:number)=>void;

  /** 启动一局游戏（避免命名为 Component 保留钩子 `start`）。 */
  beginGame(
    appRoot: Node,
    frame: Frame,
    game: Game,
    save: SaveData,
    relaxTierLabel: string,
    callbacks: GameViewCallbacks,
  ): void {
    this.appRoot = appRoot;
    this.game = game;
    this.save = save;
    this.relaxTierLabel = relaxTierLabel;
    this.callbacks = callbacks;
    this.layout = computeLayout(game.level.zones, game.slotsPerZone, game.beltCount, workbenchFrame(frame,game.buffs.clerkInterval>0));

    this.adQuota.reset();
    this.dragging = null;
    this.pickingClear = null;
    const tut = game.level.tutorial;
    const alreadyCleared = (save.records[game.level.id]?.stars ?? 0) >= 1;
    this.tutorialDone = !tut || hasSeenTutorial(save, tut) || alreadyCleared;
    this.tutorialTrackedPkgId = -1;
    this.seenPackEvents = 0;
    this.seenLogs = 0;
    this.urgentUntil = 0;
    this.packFlash.clear();
    this.zoneBounceAt.clear();
    this.arrivals.clear();
    this.returning.clear();
    this.pressed = null;
    this.dispatches = [];
    this.entries.clear();
    this.particles = [];
    this.lastInFlow = false;
    this.lastRushActive = false;
    this.lastOverflow = 0;
    this.lastCombo = 0;
    this.lastVipSpawned = 0;
    this.lastDailyWave = 1;
    this.activeChainBanner = null;
    this.dragBorn = -1;
    this.impactAt = -1;
    this.toastBorn = -999;
    this.now = 0;
    this.node.setPosition(new Vec3(0, 0, 0));

    this.buildLayers();
    if (game.mode === 'challenge') {
      const intro = stageIntroCallout(game.level.id, game.level.chapter, game.level.type);
      if (intro) {
        this.triggerStageIntroBanner(intro);
      }
    }
  }

  /** 标记本关教学完成并持久化，避免重玩时反复时停打断。 */
  private completeTutorial(): void {
    this.tutorialDone = true;
    const tut = this.game?.level.tutorial;
    if (tut && this.save) {
      markTutorialSeen(this.save, tut);
    }
  }

  // 浏览器失焦后不让玩家在后台漏件。教学、兑换等已时停的界面保留原状。
  private leaveWindow = () => {
    this.interrupt();
    if (this.callbacks?.player || !sys.isBrowser || this.game?.phase !== 'playing' || this.video.busy ||
        this.pauseOverlay?.visible || this.propModal?.visible || this.reviveOverlay?.visible ||
        this.resolveTutorialStep()) return;
    this.openPause();
  };

  override onEnable(): void {
    this.unwatch = watchGestureChanges(() => this.interrupt(), this.leaveWindow);
    engine.on(EngineGame.EVENT_HIDE, this.leaveWindow, this);
    view.on('canvas-resize', this.interrupt, this);
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  override onDisable(): void {
    this.unwatch?.();
    engine.off(EngineGame.EVENT_HIDE, this.leaveWindow, this);
    view.off('canvas-resize', this.interrupt, this);
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  get musicPaused(): boolean {
    return Boolean(this.pauseOverlay?.visible || this.reviveOverlay?.visible);
  }

  override update(dt: number): void {
    if (this.callbacks?.player?.held) return;
    this.feedback.update(dt);
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout) return;
    if (this.video.busy) {
      this.video.update(dt);
      return;
    }
    // 弹窗期间保留底图，停止重绘货架、粒子和装置，直至手势关闭弹窗。
    if (this.pauseOverlay?.visible || this.propModal?.visible || this.reviveOverlay?.visible) {
      this.bench?.actor?.motion.interrupt();
      for (const modal of [this.pauseOverlay,this.propModal,this.reviveOverlay]) modal?.advance(dt);
      return;
    }

    const clampedDt = Math.min(0.05, Math.max(0, dt));
    const tutorialStep = this.resolveTutorialStep();
    const tutorialPaused = tutorialStep !== null;

    // 教学时停保护：若进入教学瞬间玩家手上正拖着非本步引导目标包裹，安全原位放回避免拖拽态冲突
    if (tutorialStep && this.dragging) {
      const matchesTarget =
        (tutorialStep.mode === 'drag' || tutorialStep.mode === 'drag_station') &&
        this.dragging.id === tutorialStep.pkgId;
      if (!matchesTarget) {
        g.setDragging(this.dragging.id, false);
        this.dragging = null;
        this.clearDraggingNode();
      }
    }

    // 教学时停期间仍然推进引导动效。
    this.now += clampedDt;
    if (!tutorialPaused) {
      // 拖拽状态自愈：若包裹已不在传送带则清理拖拽态
      if (this.dragging && !g.belt.some((p) => p.id === this.dragging!.id)) {
        this.clearDraggingNode();
        this.dragging = null;
      }

      const scanning = g.belt.find(pkg => pkg.scanningLeft > 0 && pkg.scanningLeft <= clampedDt);
      const weighed = g.scaleSlot?.pkg;
      g.update(clampedDt, this.tutorialDone ? undefined : this.findTutorialTarget);
      if (scanning?.revealed) sfx.cue('D02');
      if (weighed && !g.scaleSlot) {
        sfx.cue('D04');
        this.arrivals.set(weighed.id, scaleOrigin(this.frame.station,this.frame.k));
      }
      this.consumePackEvents();
      this.consumeGameLogs();

      // 状态变化只强调读数，保持触点与画面稳定
      if (g.inFlow && !this.lastInFlow) {
        sfx.playFever();
        this.markHud('#ffc634');
      }
      this.lastInFlow = g.inFlow;

      if (g.rushActive && !this.lastRushActive && !g.stalled && !g.alert) {
        sfx.playRush();
        this.markHud('#d96030');
      }
      this.lastRushActive = g.rushActive;

      if (g.mode !== 'relax' && !g.noFail && g.overflow > this.lastOverflow) {
        sfx.cue('S08');
        this.markHud('#ae271e');
      }
      this.lastOverflow = g.overflow;

      if (g.combo > this.lastCombo) {
        let hitMilestone: ArcadeCallout | null = null;
        for (let c = this.lastCombo + 1; c <= g.combo; c++) {
          const m = comboMilestoneFor(c);
          if (m) hitMilestone = m;
        }
        if (hitMilestone) {
          this.triggerComboMilestone(hitMilestone);
        } else {
          this.hud?.triggerComboPop(this.now, false);
        }
      }
      this.lastCombo = g.combo;

      if (g.vipSpawned > this.lastVipSpawned) {
        this.lastVipSpawned = g.vipSpawned;
        sfx.playVipSpawn();
        this.spawnParticles(920, layout.beltY, 12);
      }

      if (g.mode === 'daily' && g.dailyWave > this.lastDailyWave) {
        this.lastDailyWave = g.dailyWave;
        sfx.playRush();
        if (!g.stalled && !g.alert) this.markHud('#d96030');
      }

      if (g.phase === 'settled') {
        if (g.canRevive && this.adQuota.canUse('revive') && this.reviveOverlay) {
          this.syncBelt();
          this.syncHudAndFunc();
          this.openReviveModal();
          return;
        }
        this.node.setPosition(new Vec3(0, 0, 0));
        this.callbacks?.onFinish(this.adQuota);
        return;
      }
    }

    this.redraw(clampedDt,tutorialStep);
  }

  /** 只重排视图，不重建对局、重置广告额度或重新发奖。 */
  reflow(frame: Frame): void {
    const g = this.game;
    if (!g) return;
    this.interrupt();
    const paused = this.pauseOverlay?.visible;
    const revive = this.reviveOverlay?.visible;
    const prop = this.propModal?.visible ? this.propModal.kind : undefined;
    this.layout = computeLayout(g.level.zones,g.slotsPerZone,g.beltCount,workbenchFrame(frame,g.buffs.clerkInterval>0));
    this.zoneBounceAt.clear();
    this.returning.clear();
    this.arrivals.clear();
    this.particles = [];
    this.buildLayers();
    this.redraw(0,this.resolveTutorialStep());
    if (this.video.busy) this.video.draw(this.node,this.frame);
    else if (paused) this.openPause();
    else if (revive) this.openReviveModal();
    else if (prop) this.openPropModal(prop);
    // 调整窗口只重排已有弹窗，不重播弹出动画。
    for (const modal of [this.pauseOverlay,this.propModal,this.reviveOverlay]) modal?.advance(1);
  }

  private redraw(clampedDt: number, tutorialStep: ActiveTutorialStep | null): void {
    const tutorialPaused = tutorialStep !== null;
    const g=this.game!,ms=this.now*1000;
    const stop=reducedMotion()||g.stalled||tutorialPaused||g.phase!=='playing'||(g.mode!=='relax'&&
      (g.overflow>=g.overflowLimit-1||(g.mode==='challenge'&&Math.ceil(g.timeLeft)<=10)));
    this.animateWindow(ms,this.windowFocus.strength(ms,stop,g.belt.some(p=>p.kind==='urgent')));
    const timer = this.syncBelt(tutorialStep && 'pkgId' in tutorialStep ? tutorialStep.pkgId : undefined);
    this.syncShelves(tutorialPaused);
    this.arrivals.clear();
    this.syncShelfSprings();
    this.syncStations();
    this.syncHudAndFunc();
    this.confetti!.clear();
    this.syncPackFlys(tutorialStep);
    this.syncFloats();
    if (this.fxLayer) this.fxLayer.active = !tutorialPaused;
    this.syncFx(clampedDt, tutorialPaused);
    this.syncTutorial(tutorialStep,timer);
    this.syncToast();
    this.syncArcadeBanners();
    this.syncCat(tutorialPaused);
  }

  // ---------- 1. 节点树搭建 ----------

  private buildLayers(): void {
    this.feedback.clear();
    this.node.destroyAllChildren();
    this.zoneViews = [];
    this.beltPkgNodes.clear();
    this.floats = [];
    this.packFlys = [];
    this.dragNode = null;
    this.dragPkgId = -1;

    const g = this.game!;
    const layout = this.layout!;

    const evening=g.mode==='daily' && DAILY_THEMES.some(t=>t.title===g.level.label &&
      (t.id==='night_rush'||t.id==='dual_turbo'));
    this.animateWindow = buildRoom(this.node,g.sortTheme.id,this.frame,layout.shelfTop,evening);

    // 货架层
    this.shelfLayer = makeNode('shelves', this.node);
    this.buildShelves(g, layout);

    // 传送带与包裹层
    this.beltLayer = makeNode('belt', this.node);
    const beltBg = makeNode('beltBg', this.beltLayer);
    this.animateBelt = conveyor(beltBg, layout);
    // 贴带阴影与轨道共用图集，集中绘制，避免在急件的箱体和秒牌之间切换材质。
    this.beltShadows = makeNode('beltShadows',this.beltLayer);
    this.contact = picture(this.beltLayer!, 'common', 'contact', 0, 0, ICON*1.15, 34);
    this.contact.active = false;
    // 功能区与道具栏层
    this.funcLayer = makeNode('func', this.node);
    this.bench = buildWorkbench(this.funcLayer,layout,g,this.callbacks?.dailyTag);

    // HUD（含爆仓警报）
    this.hud = new HudView(this.node, g, this.frame);

    // 飞箱动画 / 教学落格与手势 / 拖拽 / 教学文字指导卡片 / 飘字 / Toast / 弹窗
    // 教学落格标记位于 dragLayer 之下，保证拖起的包裹始终 100% 透亮；文字指导卡片位于底部功能区
    this.confetti = addGraphics(makeNode('confetti', this.node), DESIGN_W, this.frame.height);
    this.animLayer = makeNode('anim', this.node);
    this.receipts = [createReceipt(this.animLayer,this.frame.k),createReceipt(this.animLayer,this.frame.k)];
    this.tutorialLayer = makeNode('tutorial', this.node);
    this.tutorialGraphics = addGraphics(this.tutorialLayer, DESIGN_W, this.frame.height);
    this.tutorialLayer.active = false;
    this.guideKey = '';
    this.moveGuideDot = undefined;
    this.guideDot = makeNode('guideDot', this.tutorialLayer);
    const dot = addGraphics(this.guideDot, 10*this.frame.k, 10*this.frame.k);
    fillCircle(dot,0,0,5*this.frame.k,'#955923');
    fillCircle(dot,0,0,3.6*this.frame.k,'#fffde9');
    this.guideDot.active = false;

    this.buildTutorialCard();
    this.dragLayer = makeNode('drag', this.node);
    this.dragCue = addGraphics(makeNode('dragCue',this.dragLayer),DESIGN_W,this.frame.height);

    this.floatLayer = makeNode('floats', this.node);
    this.buildFxLayer();
    this.buildToastNode();

    this.propModal = new PropModal(this.node, this.frame);
    this.pauseOverlay = new PauseOverlay(this.node, this.frame);
    this.reviveOverlay = new ReviveOverlay(this.node, this.frame);
  }

  private buildFxLayer(): void {
    this.fxLayer = makeNode('fxLayer', this.node);
    this.fxGraphics = addGraphics(this.fxLayer, DESIGN_W, this.frame.height);
    this.rescueTagText = makeLabel(this.fxLayer, '救场', 0, 0, Math.round(12*this.frame.k), PAL.white, {
      name: 'rescueTag',
    });
    this.rescueTagText.node.active = false;

    // 公告只占顶栏的安全宽度，坐标和缩放在 syncArcadeBanners 统一计算。
    this.chainBannerNode = makeNode('chainBanner', this.fxLayer);
    this.introPlate = makeNode('stageSign', this.chainBannerNode);
    this.chainPlate = makeNode('packSign', this.chainBannerNode);
    const level = this.game!.level;
    const material = level.type === 'rush' ? 'jade' : level.id === 99 ? 'vermilion' : 'wine';
    for (const plate of [this.introPlate, this.chainPlate]) {
      picture(plate,'common','brass',-460,-80,920,160,'slice');
      picture(plate,'common',plate===this.introPlate?material:'teal',-451,-71,902,142,'slice');
      icon(plate,plate===this.chainPlate?'flame':level.type==='rush'?'rushBolt':'crVIP',-376,0,109);
    }
    this.chainHeadlineText=makeLabel(this.chainBannerNode,'',50,-3,64,PAL.white,{name:'chainHeadline'});
    this.chainBannerNode.active = false;

  }

  private buildTutorialCard(): void {
    const {k,props,compact} = this.frame;
    const w = DESIGN_W-16*k, h = props[0].h;
    const card = makeNode('tutorialCard',this.node,8*k,props[0].y);
    this.tutorialCardLayer = card;
    picture(card,'common','cream',0,0,w,h,'slice');
    const g = addGraphics(makeNode('pauseTag',card),w,h);
    fillRoundRect(g,8*k,6*k,58*k,h-15*k,12*k,'#145743');
    makeLabel(card,'教学',37*k,h*.296,Math.round(13*k),'#ffe7a5',{name:'tutorialMode'});
    this.tutorialBadge=makeLabel(card,'按住',37*k,h*.643,Math.round(17*k),PAL.white,{name:'tutorialBadge'});
    const cx = w/2+32*k;
    this.tutorialTitleText = makeLabel(card,'',cx,h*.294,Math.round((compact ? 16 : 18)*k),INK,{name:'tutorialTitle'});
    this.tutorialSubText = makeLabel(card,'',cx,h*.675,Math.round((compact||english() ? 13 : 15)*k),'#634634',{name:'tutorialSub'});
    // 教学目标在变化时只切换文案，时间继续由原逻辑控制。
    this.guideHand = icon(this.tutorialLayer!,'pkg_hand',0,0,(compact ? 32 : 40)*k);
    card.active = false;
  }

  private buildShelves(game: Game, layout: Layout): void {
    this.zoneViews = buildRack(this.shelfLayer!,layout,game.zones,game.sortTheme).map(column => ({
      ...column, itemNodes:new Map(), lastRenderKey:'',
    }));
  }

  private buildToastNode(): void {
    this.toastNode=makeNode('toast',this.node);
    this.toastKey='';
    this.toastPlate=addGraphics(this.toastNode,DESIGN_W,34*this.frame.k);
    this.toastText=makeLabel(this.toastNode,'',0,0,38,PAL.white,{name:'toastLabel'});
    this.toastNode.active=false;
  }

  // ---------- 2. 每帧按需同步（零泄漏） ----------

  private syncBelt(guideId?: number): Rect2D | undefined {
    const g = this.game!;
    const layout = this.layout!;

    const critical=overflowState(g)==='critical';
    this.animateBelt?.(reducedMotion()?0:g.beltTravel,g.rushActive&&!critical&&!g.stalled,g.stalled,critical);

    const alive = new Set<number>();
    const pkgSize = layout.beltParcelSize;
    const clocks: {node:Node; pkg:Package; x:number; y:number; size:number; lane:number; lesson:boolean}[] = [];
    for (const pkg of g.belt) {
      alive.add(pkg.id);
      let entry = this.beltPkgNodes.get(pkg.id);
      if (!entry || entry.revealed !== pkg.revealed) {
        if (entry) entry.node.destroy();
        const node = createBoxNode(this.beltLayer!, `pkg_${pkg.id}`, pkg, g.sortTheme, pkgSize, 1);
        const shadow = entry?.shadow ?? picture(this.beltShadows,'common','rack_shadow',0,0,pkgSize*1.06,pkgSize*.14);
        entry = { node, shadow, revealed: pkg.revealed, ghost: false };
        this.beltPkgNodes.set(pkg.id, entry);
      }
      const by = layout.beltYs[pkg.belt] ?? layout.beltY;
      const jitter = !reducedMotion() && !g.stalled && pkg.progress>=.72 ? Math.sin(this.now*42+pkg.id)*5 : 0;
      const x = beltX(pkg.progress)+jitter;
      entry.node.setPosition(x,-by);
      entry.shadow.setPosition(x,-by-pkgSize*.43);
      const back = this.returning.get(pkg.id);
      if (back) {
        const age = this.now-back.born;
        if (age>=back.duration || reducedMotion()) this.endReturn(pkg.id);
        else {
          const dest = { x, y: by, size: pkgSize, angle: 0, sy: 1 };
          this.poseNode(back.node,returnPose(back.from,dest,age,back.duration,this.frame.k));
          updateBoxOverlay(back.node,pkg,ICON,this.now,g,layout);
        }
      }
      const ghost = this.dragging?.id===pkg.id || this.returning.has(pkg.id);
      entry.shadow.active = !ghost;
      if (entry.ghost!==ghost) {
        entry.ghost = ghost;
        setNodeAlpha(entry.node,ghost ? .24 : 1);
        const badge = entry.node.getChildByName('urgentBadge');
        if (badge) badge.active = !ghost;
      }
      if (ghost) continue;
      if (pkg.kind==='urgent') {
        clocks.push({node:entry.node,pkg,x,y:by,size:pkgSize,lane:pkg.belt,lesson:pkg.id===guideId});
      } else updateBoxOverlay(entry.node, pkg, pkgSize, this.now, g, layout);
    }
    let timer: Rect2D | undefined;
    if (clocks.length) for (const {item,rect} of urgentBadges(layout.frame,clocks,g.stalled)) {
      syncUrgent(item.node,item.pkg,rect,layout.frame.k,g.stalled,item.lesson);
      if (item.lesson) timer = rect;
    }
    for (const [id, entry] of this.beltPkgNodes) {
      if (!alive.has(id)) {
        entry.node.destroy();
        entry.shadow.destroy();
        this.beltPkgNodes.delete(id);
      }
    }
    for (const id of this.returning.keys()) if (!alive.has(id)) this.endReturn(id);
    this.syncDragged();
    return timer;
  }

  /** 同步磅秤称重进度与异常箱高亮/计数。 */
  private syncStations(): void {
    const g = this.game!;
    const dragPkg = this.dragging ? g.belt.find((p) => p.id === this.dragging!.id) : null;

    const hoverScale = !!this.dragging && dragPkg?.kind === 'overweight' && inRect(this.dragging, this.frame.station);
    const hoverReturn = !!this.dragging && dragPkg?.kind === 'return' && inRect(this.dragging, this.frame.bin);
    this.bench?.scale?.(this.now,g.scaleSlot,hoverScale);
    this.bench?.returns?.(this.now,g.returnsHandled,hoverReturn);
  }

  private endReturn(id: number): void {
    this.returning.get(id)?.node.destroy();
    this.returning.delete(id);
  }

  private visiblePose(pkg: Package): ParcelPose {
    const air = this.returning.get(pkg.id)?.node;
    const node = air ?? this.beltPkgNodes.get(pkg.id)?.node;
    const size = this.layout.beltParcelSize;
    return {
      x: node?.position.x ?? beltX(pkg.progress), y: node ? -node.position.y : this.layout.beltYs[pkg.belt],
      size: air ? ICON*air.scale.x : size, angle: air?.angle ?? 0, sy: air ? air.scale.y/air.scale.x : 1,
    };
  }

  private poseNode(node: Node, pose: ParcelPose): void {
    const scale = pose.size/ICON;
    node.setScale(scale,scale*pose.sy,1);
    node.angle = pose.angle;
    setDesignPos(node,pose.x,pose.y);
  }

  private heldAt(p: { x: number; y: number }): ParcelPose {
    return heldPose(p,this.down,this.original,this.now-this.dragBorn,this.layout,reducedMotion(),sys.isBrowser);
  }

  private syncDragged(): void {
    const g = this.game!;
    const d = this.dragging;
    if (!d) {
      this.clearDraggingNode();
      return;
    }
    const pkg = g.belt.find((p) => p.id === d.id);
    if (!pkg) {
      this.dragging = null;
      this.clearDraggingNode();
      return;
    }
    if (!this.dragNode || this.dragPkgId !== pkg.id) {
      this.clearDraggingNode();
      this.dragNode = createBoxNode(this.dragLayer!, 'dragPkg', pkg, g.sortTheme, ICON, 1);
      this.dragPkgId = pkg.id;
      this.dragBorn = this.now;
    }
    const age = this.now - this.dragBorn;
    if (this.contact) {
      this.contact.active = true;
      const lifted = 1-remaining(age, 0.16);
      const size = this.layout.beltParcelSize;
      this.contact.setPosition(beltX(pkg.progress), -this.layout!.beltYs[pkg.belt]-size*0.39);
      this.contact.setScale(size/ICON*(0.85+0.25*lifted), 1, 1);
      setNodeAlpha(this.contact, 1-0.35*lifted);
    }
    const pose = this.heldAt(d);
    this.poseNode(this.dragNode,pose);
    // 方向尖和触点只描述手指位置，不读取包裹分类。
    const cue = this.dragCue, {k} = this.frame, r = this.layout.zones[0];
    cue.clear();
    const bottom = pose.y+pose.size*.451*pose.sy;
    fillEllipse(cue,pose.x,bottom-k,pose.size*.42,4*k,'#452000',85);
    const u = bottom<=r.y-8*k ? headerLift(d.y,this.layout) : 0;
    if (u>.05) {
      const tip: Array<[number,number]> = [[pose.x-6*k,bottom],[pose.x,bottom+6*k],[pose.x+6*k,bottom]];
      strokePoly(cue,tip,'#70421f',2*k,true,Math.round(255*u));
      fillPoly(cue,tip,'#ffedbd',Math.round(255*u));
    }
    if (d.y>r.stackTop+9*k && hitZone(this.layout,d.x,d.y)>=0) {
      strokeCircle(cue,d.x,d.y,6*k,'#47301a',3*k,136);
      strokeCircle(cue,d.x,d.y,6*k,'#fff7da',1.6*k);
    }
    updateBoxOverlay(this.dragNode, pkg, ICON, this.now, g, this.layout!);
  }

  private clearDraggingNode(): void {
    if(!this.dragging)this.windowFocus.release(this.now*1000,180);
    if (this.contact) this.contact.active = false;
    this.dragCue?.clear();
    if (this.dragNode) {
      this.dragNode.destroy();
      this.dragNode = null;
      this.dragPkgId = -1;
    }
  }

  private syncShelves(teaching: boolean): void {
    const g = this.game!;
    const layout = this.layout!;
    const dragPkg = this.dragging ? g.belt.find((p) => p.id === this.dragging!.id) : null;
    const critical = overflowState(g) === 'critical';
    const hoverZone =
      this.dragging && this.dragging.y >= this.layout.shelfTop
        ? hitZone(layout, this.dragging.x, this.dragging.y)
        : -1;

    for (const zone of g.zones) {
      const zv = this.zoneViews[zone.index];
      const rect = layout.zones[zone.index];
      if (zone.items.length || hoverZone===zone.index) this.packFlash.delete(zone.index);
      const flashStart = this.packFlash.get(zone.index);
      const flashT = flashStart === undefined ? 1 : (this.now - flashStart) / 0.5;
      const flashVal = flashT < 1 && !reducedMotion() ? .35*(1-flashT) : 0;
      if (flashStart !== undefined && flashT >= 1) this.packFlash.delete(zone.index);

      const urged = g.isUrged(zone.index);
      const state = shelfState(zone,dragPkg ?? null,hoverZone === zone.index,
        critical,!!this.pickingClear,teaching,flashVal>0);
      const wrap = isWrapping(zone) ? zone.items[zone.items.length-1].wrappingLeft ?? 0 : 0;
      const rescue=urged && state.locked && !wrap ? g.rescueProgress(zone) : 0;
      const imprint=reducedMotion() && flashT<.86;
      zv.ring(g.urgeRemaining(zone.index),state.locked,zone.slots-occupiedSlots(zone),reducedMotion());
      const items = zone.items.map(it => it.id+':'+Number(!!it.wrapped)).join(',');
      const key = [items,state.status,state.tone,state.crown,state.landing,urged,imprint,Math.round(rescue*80),
        Math.ceil(wrap*30),Math.round(flashVal*20)].join('|');
      if (key === zv.lastRenderKey) continue;
      zv.lastRenderKey = key;
      drawColumn(zv,layout,zone,state,flashVal,wrap,urged,rescue,imprint);
      this.syncZoneItemNodes(zv, zone, rect);
    }
  }

  private syncZoneItemNodes(zv: ZoneViewState, zone: Zone, rect: Layout['zones'][number]): void {
    const { rowH, bottom } = shelfStackMetrics(rect, zone.slots);
    const k = this.frame.k;
    const bar = (this.layout.zones.length<=3 ? 8 : 5)*k;
    const alive = new Set<number>();

    let usedH = 0;
    for (const item of zone.items) {
      alive.add(item.id);
      const slots = packageSlots(item);
      const h = rowH * slots;
      const aspect = slots===2 ? 2 : .891;
      const boxSize = Math.min(rect.w-6*k,(h-bar*.8-k)/aspect);
      const boxH = boxSize*aspect;
      const cy = bottom-usedH-bar*.65-boxH/2;
      const wrapped = Boolean(item.wrapped);
      let entry = zv.itemNodes.get(item.id);
      if (!entry || entry.wrapped !== wrapped) {
        const isFirstAppearance = !entry;
        if (entry) entry.node.destroy();
        const node = createBoxNode(zv.itemsLayer, `shelfPkg_${item.id}`, item, this.game!.sortTheme, boxSize, slots);
        // 开局预置包裹（now <= 0.05）不做压扁动画；局内新落位或缠泡泡纸完成瞬间触发 Q 弹压扁回弹
        const shouldBounce = !reducedMotion() && (this.arrivals.has(item.id) || this.now > .05);
        entry = {
          node,
          wrapped,
          born: shouldBounce ? this.now : -1,
          baseX: rect.w / 2,
          baseY: cy,
          boxH,
          settled: !shouldBounce,
        };
        const start = this.arrivals.get(item.id);
        if (start && shouldBounce) {
          const dx = start.x - rect.x - entry.baseX;
          const dy = start.y - rect.y - entry.baseY;
          const duration = arrivalTime(Math.hypot(dx, dy), this.game!.rushActive);
          entry.approach = { dx, dy, duration, scale: (start.size ?? ICON*1.07)/boxSize };
          entry.born += duration;
        }
        zv.itemNodes.set(item.id, entry);
        if (isFirstAppearance && shouldBounce) this.zoneBounceAt.set(zone.index,entry.born);
      } else {
        entry.baseX = rect.w / 2;
        entry.baseY = cy;
        entry.boxH = boxH;
      }
      if (entry.settled) {
        entry.node.setScale(1,1,1);
        setDesignPos(entry.node, entry.baseX, entry.baseY);
      }
      usedH += h;
    }

    for (const [id, entry] of zv.itemNodes) {
      if (!alive.has(id)) {
        entry.node.destroy();
        zv.itemNodes.delete(id);
      }
    }
  }

  /** 每帧驱动货架包裹的 Q 弹压扁回弹与同列共振轻弹（纯数学驱动，零节点分配）。 */
  private syncShelfSprings(): void {
    const g = this.game;
    if (!g) return;
    const reduced = reducedMotion();
    for (const zone of g.zones) {
      const zv = this.zoneViews[zone.index];
      const impact = this.zoneBounceAt.get(zone.index);
      const ripple = impact===undefined || reduced ? 0 : .3*landingSquash(this.now-impact);
      if (impact!==undefined && (reduced || this.now-impact>=LANDING_TIME)) this.zoneBounceAt.delete(zone.index);
      for (const entry of zv.itemNodes.values()) {
        if (entry.settled && !ripple && entry.node.scale.y===1) continue;
        let squash = ripple;
        if (!entry.settled) {
          const age = this.now-entry.born;
          const a = entry.approach;
          if (a && age < 0 && !reduced) {
            const r = remaining(age+a.duration, a.duration);
            const scale = 1 + (a.scale-1)*r;
            entry.node.setScale(scale, scale, 1);
            entry.node.setPosition(entry.baseX+a.dx*r, -entry.baseY-a.dy*r);
            continue;
          }
          entry.approach = undefined;
          entry.settled = reduced || age>=LANDING_TIME;
          if (!entry.settled) squash = landingSquash(age);
        }
        // 下沿贴住层板，回弹只影响视觉，不占用下一次落格。
        entry.node.setScale(1+squash*.5,1-squash,1);
        setDesignPos(entry.node,entry.baseX,entry.baseY+squash*entry.boxH*.5);
      }
    }
  }

  private syncHudAndFunc(): void {
    const g = this.game!;
    // 单带空隙可容纳一行扣分说明。新急件出现时让出箱顶秒牌的位置。
    if (this.now < this.urgentUntil && g.belt.some(p => p.kind === 'urgent')) {
      this.showToast('急件超时  '+this.urgentNotice);
      this.urgentUntil = 0;
    }
    this.hud?.sync(g, this.now, this.now < this.urgentUntil ? this.urgentNotice : '');

    this.bench?.sync(this.now,this.save,!!this.pickingClear);
  }

  private consumePackEvents(): void {
    const g = this.game!;
    while (this.seenPackEvents < g.packEvents.length) {
      const ev = g.packEvents[this.seenPackEvents++];
      const prev = this.dispatches[this.dispatches.length-1];
      const group = collectDispatch(this.dispatches,ev,this.now);
      this.bench?.actor?.motion.receive(group,group!==prev);
      const zone = ev.zone;
      this.packFlash.set(zone,this.now);
      this.entries.delete(zone);
      this.zoneBounceAt.delete(zone);

      // 使用腾格前的真实货架节点做 68 ms 收拢，不取走补入的货物。
      const stack = this.zoneViews[zone].itemNodes;
      // Creator 3.8 的展开运算符会将 Map 迭代器当成单个对象。
      const parcels = Array.from(stack.values());
      stack.clear();
      const fly = createPackFlyNode(this.animLayer!);
      fly.node.active = false;
      this.packFlys.push({...fly,zone,born:this.now,group,lead:group!==prev,parcels,marked:false});
    }
  }

  private triggerStageIntroBanner(callout: ArcadeCallout): void {
    const level=this.game!.level;
    const title=level.id===99?'终章 · 双列开场':level.type==='rush'?'冲分 · 6 连击送 VIP':'第 '+level.chapter+' 章 · 三波高峰';
    this.activeChainBanner={born:this.now,duration:1.55,intro:true,title};
    sfx.playArcadeCallout(callout.tier);
  }

  private triggerComboMilestone(callout: ArcadeCallout): void {
    this.hud?.triggerComboPop(this.now,true);
    if(this.dispatches.length||this.activeChainBanner)return;
    this.activeChainBanner={born:this.now,duration:1.05,intro:false,title:this.game!.combo+' 连击！'};
    sfx.playComboMilestone(callout.tier);
  }

  private syncArcadeBanners(): void {
    const b=this.activeChainBanner,node=this.chainBannerNode!,g=this.game!;
    const sample=b&&slamBannerCurve(this.now-b.born,b.duration);
    if(sample?.done)this.activeChainBanner=null;
    const risk=overflowState(g);
    node.active=false;
    if(!b||!sample||sample.done||this.tutorialLayer?.active||this.toastNode?.active||
      risk==='critical'||risk==='failed'||g.stalled||g.inFlow||g.belt.some(p=>p.kind==='urgent')||
      this.now<this.urgentUntil||g.zones.some(z=>g.isUrged(z.index)))return;
    const f=this.frame,k=f.k,dock=announcementFrame(f.width,f.titleRight/k,f.top/k);
    const age=this.now-b.born;
    const zoom=reducedMotion()?1:.90+.10*easeSpan(age,0,.13)+.018*Math.sin(Math.PI*easeSpan(age,.11,.22));
    node.active=true;
    this.introPlate!.active=b.intro;
    this.chainPlate!.active=!b.intro;
    this.chainHeadlineText!.label.string=uiText(b.title);
    node.setScale(dock.w*k/920*zoom,dock.h*k/160*zoom,1);
    setDesignPos(node,dock.x*k,dock.y*k);
    setNodeAlpha(node,reducedMotion()?1:sample.alpha);
    this.hud!.header.active=false;
  }

  /** 风险和加速只提示表盘。画面和手指下的包裹不随警报移动。 */
  private markHud(color:string):void {
    this.impactAt=this.now;
    this.impactColor=color;
  }

  private spawnParticles(cx: number, cy: number, count: number): void {
    count = Math.min(count, 36-this.particles.length);
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 240 + Math.random() * 440;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 210,
        size: 10 + Math.random() * 10,
        color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length],
        born: this.now,
        life: 0.55 + Math.random() * 0.25,
      });
    }
  }

  /** 智能推荐最救命的道具卡（爆单/拥堵/锁列时自动高亮，大幅拉升道具使用率）。 */
  private recommendedProp(tutorialPaused: boolean): PropKind | null {
    const g = this.game;
    if (!g || g.mode === 'relax' || g.noFail || tutorialPaused || this.pickingClear) return null;
    const danger =
      g.overflow >= 1 ||
      g.belt.length >= 4 ||
      g.rushActive ||
      g.belt.some((p) => p.progress >= 0.68);
    if (!danger) return null;

    if (!rewardedAdsEnabled()) {
      const save = this.save;
      return !g.stalled && g.propLeft('breath') > 0 && save &&
        (save.breathStock > 0 || save.praise >= BREATH_PRICE || canClaimFreeBreath(save)) ? 'breath' : null;
    }
    if (g.zones.some((z) => isLocked(z)) && g.propLeft('clear') > 0) return 'clear';
    if (!g.stalled && g.propLeft('breath') > 0 && (g.belt.length >= 4 || g.belt.some((p) => p.progress >= 0.68))) {
      return 'breath';
    }
    if (!g.helperActive && g.propLeft('helper') > 0) return 'helper';
    if (g.propLeft('clear') > 0 && g.zones.some((z) => z.items.length > 0)) return 'clear';
    if (!g.stalled && g.propLeft('breath') > 0) return 'breath';
    return null;
  }

  /** 预警、加倍和救场提示在对应区域绘制。 */
  private syncFx(dt: number, tutorialPaused: boolean): void {
    const g = this.game;
    if (!g || !this.fxGraphics) return;

    const gr=this.fxGraphics;
    gr.clear();
    const age=this.now-this.impactAt;
    if(age<.3&&!tutorialPaused){
      const {k,pause,hud}=this.frame;
      const life=reducedMotion()?1:1-easeSpan(age,.07,.3);
      strokeRoundRect(gr,5*k,pause.y+pause.h/2-hud/2+2*k,DESIGN_W-10*k,hud-4*k,
        12*k,this.impactColor,2.5*k,Math.round(238*life));
    }

    // 彩纸与星芒共用粒子上限。
    const confetti = this.confetti!;
    if (reducedMotion()) this.particles.length = 0;
    const nextParticles: ConfettiParticle[] = [];
    for (const pt of this.particles) {
      const age = this.now - pt.born;
      if (age >= pt.life || nextParticles.length+this.dispatchDust>=36) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 960 * dt;
      const r = pt.size * (1 - age / pt.life);
      if (r > 1.5) drawSparkle(confetti, pt.x, pt.y, r, pt.color);
      nextParticles.push(pt);
    }
    this.particles = nextParticles;

    // 加倍限于顶栏边缘。高风险、教学、拖动期间先保读数。
    if(g.inFlow&&!tutorialPaused&&!this.dragging&&overflowState(g)!=='critical'){
      const {k,pause,hud}=this.frame;
      const pulse=reducedMotion()?1:.65+.35*Math.sin(this.now*5);
      strokeRoundRect(gr,5*k,pause.y+pause.h/2-hud/2+2*k,DESIGN_W-10*k,hud-4*k,
        12*k,'#d98819',2*k,Math.round(210*pulse));
    }

    // 靠左显示推荐，不挡右侧费用角标。
    const rec = this.dragging ? null : this.recommendedProp(tutorialPaused);
    if (this.rescueTagText) {
      if (rec) {
        const b = this.frame.props.find((item) => item.key === rec);
        if (b) {
          const pulse = reducedMotion() ? .5 : 0.5 + 0.5 * Math.sin(this.now * 10);
          const bob = reducedMotion() ? 0 : Math.sin(this.now * 10) * 5;
          strokeRoundRect(
            gr,
            b.x - 6 - 3 * pulse,
            b.y - 6 - 3 * pulse,
            b.w + 12 + 6 * pulse,
            b.h + 12 + 6 * pulse,
            32,
            PAL.gold,
            Math.round(8 + 4 * pulse),
            Math.round(180 + 75 * pulse),
          );
          const k=this.frame.k;
          fillRoundRect(gr,b.x-k,b.y-k+bob,34*k,18*k,8*k,'#9f261c');
          this.rescueTagText.node.active = true;
          setDesignPos(this.rescueTagText.node,b.x+16*k,b.y+8*k+bob);
        }
      } else {
        this.rescueTagText.node.active = false;
      }
    }
  }

  private openReviveModal(): void {
    const g = this.game;
    if (!g || !this.reviveOverlay) return;
    this.pressed = null;
    this.feedback.clear();
    this.pickingClear = null;
    this.dragging = null;
    this.clearDraggingNode();
    this.node.setPosition(new Vec3(0, 0, 0));
    this.reviveOverlay.open(g, {
      onRevive: () => {
        this.reviveOverlay?.close();
        this.video.start(this.node,this.frame,()=>{
          const adRes = this.adQuota.consume('revive');
          if (adRes.ok && g.revive()) {
            this.lastOverflow = 0;
            sfx.playProp();
            this.spawnParticles(DESIGN_W / 2, 520, 18);
          } else {
            this.callbacks?.onFinish(this.adQuota,videoFailure(adRes.reason));
          }
        });
      },
      onGiveUp: () => {
        this.reviveOverlay?.close();
        this.callbacks?.onFinish(this.adQuota);
      },
    });
  }

  private consumeGameLogs(): void {
    const g = this.game!;
    if (g.log.length > this.seenLogs) {
      let count = 0, loss = 0;
      for (; this.seenLogs < g.log.length; this.seenLogs++) {
        const amount = g.log[this.seenLogs].urgentLoss;
        if (amount !== undefined) {
          count++;
          loss += amount;
        }
      }
      if (!count) {
        const last=g.log[g.log.length-1];
        // 加倍、救场、清仓和帮手都有常驻读数或独立回执，不用原始日志重复挤占提示位。
        if(!last.shownInHud&&last.text.includes('VIP'))this.showToast('VIP 万能件 · 可选一列');
      }
      else {
        this.urgentNotice = `扣 ${loss} 分  ·  连击清零  ·  溢出 +${count}`;
        if (g.beltCount === 1) this.urgentUntil = this.now+2.2;
        else this.showToast('急件超时  '+this.urgentNotice);
      }
    }
  }

  private wrapFeedback(zone: number): void {
    sfx.playBubbleWrap();
    const rect = this.layout.zones[zone];
    this.pushFloat('缠泡泡纸…', rect.x + rect.w / 2, rect.y + 200, PAL.secondary, 40, 'wrapBubbles');
  }

  private pushFloat(
    text: string,
    x: number,
    y: number,
    color: string,
    size: number,
    symbol?: 'wrapBubbles',
  ): void {
    const score = text.startsWith('+');
    // 退货得分与加固提示分别只留最近一条。
    this.floats = this.floats.filter(f=>{
      if (f.score!==score) return true;
      f.node.active = false;
      f.node.destroy();
      return false;
    });
    const group = symbol ? makeNode('wrapFeedback', this.floatLayer!, 0, 0) : null;
    const handle = makeLabel(group ?? this.floatLayer!, text, 0, 0, size, color, { lw: 8 });
    let width = size * Array.from(text).length;
    if (group && symbol) {
      // 依译后字宽整体居中，首尾列仍保留边距，图标随文字淡出。
      handle.label.updateRenderData(true);
      const diameter = 64, gap = 6;
      width = diameter + gap + ensureTransform(handle.node).width;
      icon(group, symbol, (diameter-width)/2, 0, diameter);
      setDesignPos(handle.node, (diameter+gap)/2, 0);
    }
    const margin = Math.min(DESIGN_W/2, width/2 + 12);
    x = Math.max(margin, Math.min(DESIGN_W-margin, x));
    const node = group ?? handle.node;
    setDesignPos(node, x, y);
    this.floats.push({ node, born: this.now, startX: x, startY: y, score });
  }

  private syncFloats(): void {
    const keep: FloatItem[] = [];
    for (const f of this.floats) {
      const age = this.now - f.born;
      const duration = f.score ? .48 : 1.1;
      if (age >= duration || (f.score && this.receipts.every(r=>r.node.active))) {
        f.node.active = false;
        f.node.destroy();
        continue;
      }
      const t = age/duration;
      setDesignPos(f.node,f.startX,f.startY-(reducedMotion() ? 0 : t*(f.score ? 64 : 130)));
      setNodeAlpha(f.node,1-t*t);
      keep.push(f);
    }
    this.floats = keep;
  }

  private syncPackFlys(step: ActiveTutorialStep | null): void {
    this.dispatchDust = 0;
    if (!this.dispatches.length && !this.entries.size && !this.packFlys.length) return;
    const low = reducedMotion();
    const g = this.game!;
    const aim = this.dragging ? hitZone(this.layout,this.dragging.x,this.dragging.y) : -1;
    const guide = step && 'targetZone' in step ? step.targetZone : -1;
    const protectedZone = (i: number) => i===aim || i===guide || !!this.pickingClear;
    const cols = this.layout.zones;
    const k = this.frame.k;
    const keep: PackFlyAnim[] = [];
    for (const a of this.packFlys) {
      const age = this.now-a.born;
      const r = cols[a.zone];
      const stop = age>=PACK_TIME-1e-9 || this.packFlash.get(a.zone) !== a.born ||
        g.zones[a.zone].items.length>0 || protectedZone(a.zone);
      const foot = r.rowH*g.zones[a.zone].slots+r.stackTop-5*k;
      if (a.parcels.length) {
        if (stop || low || age>=.068) {
          for (const e of a.parcels) { e.node.active = false; e.node.destroy(); }
          a.parcels.length = 0;
        } else {
          const t = easeSpan(age,0,.068);
          for (const e of a.parcels) {
            setDesignPos(e.node,e.baseX,e.baseY+(foot-r.y-r.rowH*.55-e.baseY)*t);
            e.node.setScale(1-.5*t,1-.5*t,1);
            setNodeAlpha(e.node,1-t);
          }
        }
      }
      if (stop) {
        a.node.active = false;
        a.node.destroy();
        continue;
      }
      // 首次跨过接触时刻强制采样压实帧，后续仍按原时钟飞离。
      const strike = !a.marked && age>=STAMP_AT-1e-9;
      a.marked ||= strike;
      a.node.active = !low || (a.marked && age<.405);
      const p = a.animate(low ? .265 : strike ? STAMP_AT : age,a.lead,low);
      const width = Math.min(r.w*.82,r.rowH*1.36);
      const x = r.x+r.w/2;
      const reserved = a.group.receiptZone===a.zone ? (a.group.alert ? 82 : 65)*k : 0;
      const lift = flightLift(p.depart,r.rowH,foot-r.stackTop-reserved-width*.65);
      setDesignPos(a.node,x,foot-width/2-lift);
      a.node.setScale(width/100,width/100,1);
      if (!low) this.drawShipment(x,foot,width,lift,age,p.alpha,a.lead,a.group.vip || a.group.chain>1);
      keep.push(a);
    }
    this.packFlys = keep;
    const active = this.dispatches.filter(b=>this.now-b.born < STAMP_AT+RECEIPT_LIFE-1e-9);
    this.dispatches = active;
    for (const b of active) {
      if (strikeOnce(b,this.now)) {
        sfx.playPack(b.chain,b.vip,b.alert);
        if (b.chain >= 2) sfx.playArcadeCallout(b.chain - 1);
        this.hud?.triggerComboPop(this.now,b.chain>1);
      }
    }
    let shown = 0;
    const free = cols.map((r,i)=>!protectedZone(i) && !isLocked(g.zones[i]) &&
      (g.zones[i].slots-occupiedSlots(g.zones[i]))*r.rowH>=31*k);
    const display = (zone: number, points: number, age: number, group?: Dispatch) => {
      if (shown>=2 || (!group && this.floats.some(f=>f.score) && shown>=1)) return;
      const order=group?.orderZone!==undefined && !group.vip && !group.alert && group.chain===1;
      const inset = group?.vip ? 15 : 7;
      const height = (order ? 49 : group ? group.alert ? 63 : 46 : 23)+inset+8;
      const fits = free.map((ok,i)=>ok && (g.zones[i].slots-occupiedSlots(g.zones[i]))*cols[i].rowH>=height*k);
      // 发货回执只占锁定的一列。正瞄准、教学占用或补货后空间不足时暂时让位。
      const col = group ? (fits[zone] && (!order || !g.zones[zone].items.length) ? zone : -1)
        : reserveReceipt(fits,zone,1);
      if (col<0) return;
      free[col] = false;
      const r = cols[col], ticket = this.receipts[shown++];
      const fade = easeSpan(age,group ? .461 : .37,group ? RECEIPT_LIFE : .48);
      const lift = low ? 0 : 5*(1-easeSpan(age,0,.09))-4*fade;
      ticket.show(r.x+r.w/2,r.stackTop+(inset+lift)*k,r.w-4*k,points,group);
      const scale = low ? 1 : .84+.196*easeSpan(age,0,.062)-.036*easeSpan(age,.062,.122);
      ticket.node.setScale(scale,scale,1);
      setNodeAlpha(ticket.node,1-fade);
    };
    for (const b of active) {
      if (!b.struck) continue;
      const age = this.now-b.born-STAMP_AT;
      display(b.receiptZone ?? b.zone,b.points,age,b);
    }
    for (const [zone,e] of Array.from(this.entries).reverse()) {
      const age = this.now-e.born;
      if (age>=.48) { this.entries.delete(zone); continue; }
      if (protectedZone(zone)) continue;
      display(zone,e.points,age);
      if (!low && age<.17) this.drawEntryBurst(zone,age);
    }
    for (;shown<2;shown++) this.receipts[shown].node.active = false;
  }

  /** 尾迹与星屑都使用已有特效层，随本列旧箱一起退场。 */
  private drawShipment(x: number, foot: number, width: number, lift: number, age: number,
    alpha: number, lead: boolean, strong: boolean): void {
    const g = this.confetti!, k = this.frame.k;
    if (lift>k) {
      for (let i=-1; i<=1; i++) {
        const h = lift*(i ? 1 : .7);
        for (let j=0; j<5; j++) {
          fillRoundRect(g,x+width*.26*i-1.5*k,foot-lift+h*j/5,3*k,h/5,0,
            '#ffdc78',Math.round(alpha*(190-38*j)));
        }
      }
    }
    const u = (age-.182)/.26;
    if (u<=0 || u>=1) return;
    const count = lead ? strong ? 8 : 6 : 3;
    for (let i=0; i<count && this.dispatchDust<36; i++) {
      const side = i%2 ? 1 : -1, j = Math.floor(i/2);
      const dx = (.14+.105*j+.105*Math.sin(u*Math.PI))*width*side;
      const dy = width*(.73+(1.34-.298*j)*Math.sqrt(u)+.09*side);
      const radius = (i%3===1 ? 3.3 : 5)*k*Math.sin(Math.PI*Math.sqrt(u))*alpha;
      drawSparkle(g,x+dx,foot-dy,radius,i%2 ? '#fff8d8' : '#ffd056');
      this.dispatchDust++;
    }
  }

  private drawEntryBurst(zone: number, age: number): void {
    const r = this.layout.zones[zone], col = this.game!.zones[zone];
    const row = r.rowH, k = this.frame.k;
    const floor = r.stackTop+col.slots*row;
    const y = floor-(occupiedSlots(col)-.4)*row;
    const colors = ['#ffdb54','#fff6d2','#8df1c2'];
    const p = Math.max(0,age/.17);
    for (let i=0; i<3 && this.dispatchDust<36; i++) {
      const a = (i/3*2-.9)*Math.PI;
      const x = r.x+r.w/2+.33*r.w*Math.sin(a)*(.8+.19*(2*p-p*p));
      const top = Math.max(r.stackTop+6*k,Math.min(floor-6*k,y-row*(.6+Math.cos(a)*.68)*(.75+2*p-p*p)+row*.8*p*p));
      const size = (i===0 ? 6.6 : 3.5)*k*.8*(1-.56*p);
      if (i===0) drawSparkle(this.confetti!,x,top,size,colors[i]);
      else fillRoundRect(this.confetti!,x-size/2,top-size,size,2*size,.35*size,colors[i],Math.round(255*(1-p*p)));
      this.dispatchDust++;
    }
  }

  private readonly findTutorialTarget = () =>
    tutorialTarget(this.game!, this.tutorialTrackedPkgId, this.dragging?.id);

  private resolveTutorialStep(): ActiveTutorialStep | null {
    if (!this.game || this.tutorialDone) return null;
    return tutorialStep(this.game, this.findTutorialTarget());
  }

  private syncTutorial(step: ActiveTutorialStep | null, timer?: Rect2D): void {
    const game = this.game!, layout = this.layout;
    const card = this.tutorialCardLayer, layer = this.tutorialLayer, gr = this.tutorialGraphics;
    const hand = this.guideHand;
    if (!card || !layer || !gr || !hand || !this.bench) return;
    const pkg = step && 'pkgId' in step ? game.belt.find(p=>p.id===step.pkgId) : undefined;
    const visible = !!step && (step.mode==='tap_shelf' || !!pkg);
    card.active = layer.active = visible;
    // 首件进场至首次拖放结束都保留预置列，避免聚光出现前误用清仓。
    this.bench.tiles.active = !visible && (game.level.tutorial !== 'drag' || this.tutorialDone);
    if (!step || !visible) { this.guideKey = ''; return; }

    const {k,station,bin,compact} = this.frame;
    const drag = this.dragging;
    let aligned = false;
    const returning = pkg && this.returning.has(pkg.id);
    hand.active = !drag && !returning;
    const source = pkg && !drag && !returning ? this.visiblePose(pkg) : undefined;
    const {x:px=0,y:py=0,size:d=0} = source ?? {};
    const pulse = reducedMotion()||drag||returning ? 0 : Math.sin(this.now*Math.PI/1.15)**2;
    const spot = source && guideSource(this.frame,source,timer);
    const target = step.mode==='tap_pkg' ? undefined : step.mode==='drag_station'
      ? (step.station==='scale' ? station : bin) : layout.zones[step.targetZone];
    if (spot) {
      const handSize = (compact?32:40)*k;
      const right = spot.x+spot.w+handSize*.60 <= DESIGN_W;
      const offset = handSize*.095 - pulse*2*k;
      setDesignPos(hand,right ? spot.x+spot.w+offset : spot.x-offset,py+d*.29+pulse*3*k);
    }
    // 遮挡件尚未揭面时只显示问号和手势，不查询目标列。
    // 教学时停时目标静止。拖动、回弹、换目标和重排布局都必须重新生成遮罩与连线。
    const phase = reducedMotion() ? 0 : this.now%1.15/1.15;
    const key = spot && step.mode==='drag' && pkg
      ? [step.pkgId,step.targetZone,px,py,d,spot.x,spot.y,spot.w,spot.h,
         occupiedSlots(game.zones[step.targetZone]),step.title,step.sub].join('|') : '';
    if (key && key === this.guideKey) {
      // 缓存的引导线仍需恢复被临时纠错消息替换的说明。
      if (!this.toastNode?.active) this.fitTutorialLabel(this.tutorialSubText!.label, uiText(step.sub));
      this.moveGuideDot?.(phase);
      return;
    }
    this.guideKey = key;
    this.guideDot.active = false;
    this.moveGuideDot = undefined;
    gr.clear();
    drawSpotlight(gr,this.frame,spot,target);
    if (spot) {
      for (const [color,line] of [['#713909',4.8],['#ffda53',3.1],['#fff7c7',1]] as const) {
        strokeRoundRect(gr,spot.x,spot.y,spot.w,spot.h,11*k,color,line*k);
      }
    }
    let targetX = 0, targetY = 0;
    if (step.mode==='drag_station') {
      const rect = step.station==='scale' ? station : bin;
      const {x,y,w,h} = rect;
      aligned = !!drag && inRect(drag,rect);
      strokeRoundRect(gr,x-k,y-k,w+2*k,h,14*k,'#89451b',5*k);
      strokeRoundRect(gr,x-k,y-k,w+2*k,h,14*k,'#ffdf66',3*k);
      targetX = x+w*.45;
      targetY = y-4*k;
    } else if (step.mode!=='tap_pkg') {
      const index = step.targetZone;
      const {x,y,w,h,stackTop,rowH} = layout.zones[index];
      aligned = !!drag && hitZone(layout,drag.x,drag.y)===index;
      strokeRoundRect(gr,x+1.3*k,y+1.2*k,w-2.6*k,h-2.4*k,9*k,'#105847',4.2*k);
      strokeRoundRect(gr,x+1.3*k,y+1.2*k,w-2.6*k,h-2.4*k,9*k,'#fff4b2',1.65*k);
      const {first,count} = guideRows(game.zones[index],pkg);
      const top = stackTop+first*rowH;
      if (count) drawGuideSlot(gr,x+5*k,top+2*k,w-10*k,rowH*count-6*k,k);
      targetX = x+w/2;
      targetY = top+rowH*count/2;
      if (!pkg) setDesignPos(hand,targetX+(17-pulse*3)*k,targetY+(18-pulse*3)*k);
    }
    if (pkg && !returning && targetY && !aligned) {
      // 拖拽层在引导线上方，从箱体中心起笔，露出的部分始终贴合箱体边缘。
      const held = drag && this.heldAt(drag);
      const path = guidePath(layout,held?.x ?? px,held?.y ?? (spot!.y+spot!.h),targetX,targetY);
      this.moveGuideDot = drawFlowArrow(gr,path,k,this.guideDot);
      this.moveGuideDot?.(phase);
    }
    const title = aligned ? '已对准，松手放下包裹' : step.title;
    const badge = this.tutorialBadge!.label;
    badge.string=uiText(aligned?'松手':step.mode==='tap_pkg'||step.mode==='tap_shelf'?'点击':drag?'拖动':'按住');
    const label = this.tutorialTitleText!.label;
    this.fitTutorialLabel(label, uiText(title));
    const extra=aligned?'':uiText(step.sub);
    this.fitTutorialLabel(this.tutorialSubText!.label, extra);
    const cardHeight=this.tutorialSubText!.node.position.y/-.675;
    label.node.setPosition(label.node.position.x,-cardHeight*(extra ? .294 : .48));
    if(aligned&&targetY) {
      const radius=9*k;
      fillCircle(gr,targetX,targetY,radius,'#12624f');
      strokePoly(gr,[[targetX-5*k,targetY],[targetX-k,targetY+4*k],[targetX+5*k,targetY-4*k]],PAL.white,2.5*k,false);
    }
  }

  private fitTutorialLabel(label: LabelHandle['label'], text: string): void {
    if (label.string === text) return;
    label.string = text;
    if (!text) return;
    label.updateRenderData(true);
    const available = DESIGN_W - 101 * this.frame.k;
    const scale = Math.min(1, available / Math.max(1, ensureTransform(label.node).width));
    label.node.setScale(scale, scale, 1);
  }

  private syncCat(lesson: boolean): void {
    const actor = this.bench?.actor;
    if (!actor) return;
    const g = this.game!;
    actor.node.active = !lesson && !this.pickingClear;
    if (!actor.node.active) { actor.motion.interrupt(); return; }
    const incoming = g.belt.find(p=>!p.dragging);
    const x = this.dragging?.x ?? (incoming ? beltX(incoming.progress) : null);
    const look = x===null ? null : Math.max(-1,Math.min(1,x*2/DESIGN_W-1));
    actor.redraw(this.now,overflowState(g)==='critical',look,!!this.dragging);
  }

  showToast(text: string): void {
    if (!this.toastNode || !this.toastText) return;
    this.toastMessage=text.replace(/\s+/g,' ');
    this.lessonNote=!!this.tutorialLayer?.active;
    this.toastBorn=this.now;
    this.toastNode.active=true;
    this.syncToast();
  }

  private syncToast(): void {
    const node=this.toastNode, hud=this.hud;
    if(!node||!hud||!this.toastText)return;
    hud.header.active=true;
    hud.title.active=true;
    if(!node.active)return;
    if(this.lessonNote&&!this.tutorialLayer?.active){node.active=false;return;}
    const age=this.now-this.toastBorn;
    const message=this.pickingClear&&age>=1.5?'点非空列清仓，点其他区域取消':this.toastMessage;
    if(!this.pickingClear&&age>=1.75){node.active=false;return;}
    // 教学只留一处动作说明，误触原因就地写入副行。
    if(this.tutorialLayer?.active){
      this.fitTutorialLabel(this.tutorialSubText!.label, uiText(message));
      setNodeAlpha(node,0);
      return;
    }
    const g=this.game!,risk=overflowState(g),f=this.frame,k=f.k;
    const busy=g.stalled||g.inFlow;
    const narrow=busy||risk==='critical'||risk==='failed'||this.now<this.urgentUntil||
      g.belt.some(p=>p.kind==='urgent')||g.zones.some(z=>g.isUrged(z.index));
    const compact=busy&&g.breakdownAge===null&&!(g.stalled&&g.mode==='daily');
    const w=narrow?(compact?65:91):f.titleRight/k-9;
    const dock=announcementFrame(f.width,f.titleRight/k,f.top/k);
    hud.header.active=narrow;hud.title.active=false;
    setDesignPos(node,(9+w/2)*k,dock.y*k);
    setNodeAlpha(node,1);
    const key=message+'|'+w;
    if(this.toastKey===key)return;
    this.toastKey=key;
    const label=this.toastText.label;
    const brief=briefNotice(message);
    const copy=uiText(narrow&&(!english()||brief.includes('\n')&&brief.replace('\n','')!==message)?brief:message);
    const lines=copy.split('\n');
    const chars=Math.max(...lines.map(line=>Array.from(line).reduce((n,c)=>n+(/[ -~]/.test(c)?.6:1),0)));
    const size=Math.min(lines.length>1?13:15,(w-5)/Math.max(1,chars));
    const plate=this.toastPlate;
    plate.clear();
    const problem=/超时|放错|不足|未扣|已用完|加固|先拖/.test(message);
    fillRoundRect(plate,-w*k/2,-17*k,w*k,34*k,10*k,problem?'#932823':'#124f44');
    label.fontSize=Math.floor(size*k);
    label.lineHeight=Math.floor(15*k);
    label.string=copy;
  }

  // ---------- 3. 触摸与交互 ----------

  private grab(id: number, p: { x: number; y: number }): void {
    const pkg = this.game!.belt.find(item => item.id === id)!;
    this.windowFocus.press(this.now*1000);
    this.original = this.visiblePose(pkg);
    this.endReturn(id);
    if(this.toastNode&&!this.toastMessage.includes('超时'))this.toastNode.active=false;
    this.down = p;
    this.dragging = { id, x: p.x, y: p.y };
    this.syncDragged();
  }

  private pressKey(rect: Rect2D, tile?: Node, label?: Node): void {
    const { k } = this.frame;
    if (tile && !reducedMotion()) {
      this.feedback.begin(depth => {
        const dip = 2*k*depth;
        setDesignPos(tile,rect.x,rect.y+dip);
        tile.setScale(1,1-dip/rect.h,1);
        if (label) {
          label.setPosition(tile.position);
          label.setScale(tile.scale);
        }
      });
    } else {
      const edge = makeNode('pressed',this.node,rect.x,rect.y);
      const gr = addGraphics(edge,rect.w,rect.h);
      strokeRoundRect(gr,2*k,2*k,rect.w-4*k,rect.h-4*k,12*k,'#ffdd71',2*k);
      this.feedback.begin(depth => {
        if (!depth) edge.destroy();
        else if (!reducedMotion()) setNodeAlpha(edge,.45+.55*depth);
      });
    }
  }

  private onTouchStart(e: EventTouch): void {
    if (this.callbacks?.player?.held) return;
    if (this.video.busy || this.finger !== null || this.dragging || this.pressed) return;
    this.finger = e.getID() ?? -1;
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout) return;
    const p = touchToDesign(e, this.appRoot);

    // 顶层弹窗优先消费（复活弹窗在 phase === 'settled' 时打开，须先于 playing 校验）
    for (const modal of [this.reviveOverlay, this.pauseOverlay, this.propModal]) {
      if (!modal?.visible) continue;
      const button = modal.buttonAt(p);
      if (!button) return;
      this.feedback.begin(button.setPressed);
      this.pressed = {
        rect: button.rect,
        action: () => { if (modal.buttonAt(p) === button) button.action(); },
      };
      return;
    }
    if (g.phase !== 'playing') return;

    // 暂停按钮（时停教学期间同样允许打开暂停）
    if (inRect(p, this.frame.pause)) {
      this.pressKey(this.frame.pause);
      this.pressed = { rect: this.frame.pause, action: () => {
        if (g.phase === 'playing' && !this.reviveOverlay?.visible) this.openPause();
      } };
      return;
    }

    // 教学时停引导期间：只放行当前亮光圈指引的目标操作，避免误点道具或错抓包裹
    const tutorialStep = this.resolveTutorialStep();
    if (tutorialStep) {
      // 重试与首轮教学共用货架名称，避免插入字体不支持的装饰图标。
      const targetName=(zone:number)=>g.sortTheme.zones[zone].name+(g.sortTheme.id==='region'?'区':'');
      if (tutorialStep.mode === 'tap_shelf') {
        const shelfHit = hitZone(layout, p.x, p.y);
        if (shelfHit === tutorialStep.targetZone && isLocked(g.zones[shelfHit])) {
          const wr = g.wrap(shelfHit);
          if (wr.ok) {
            // 只有易碎教学在点击加固时完成。其它教学还需放好原来的目标件。
            if (g.level.tutorial === 'fragile') this.completeTutorial();
            this.wrapFeedback(shelfHit);
          }
        } else {
          this.showToast(`请点击亮框里的「${targetName(tutorialStep.targetZone)}」货架缠泡泡纸`);
        }
        return;
      }

      if (tutorialStep.mode === 'tap_pkg') {
        const pkg = g.belt.find((item) => item.id === tutorialStep.pkgId);
        if (pkg) {
          const {x,y} = this.visiblePose(pkg);
          const d = Math.hypot(p.x-x,p.y-y);
          if (d <= ICON / 2 + 52) {
            const sr = g.scan(pkg.id);
            if (sr.ok) {
              if(this.toastNode)this.toastNode.active=false;
              this.tutorialTrackedPkgId = pkg.id;
              sfx.cue('D01');
            }
            return;
          }
        }
        this.showToast('请点击亮框里的「遮挡件」扫码显形');
        return;
      }

      const pkg = g.belt.find((item) => item.id === tutorialStep.pkgId);
      if (pkg) {
        const {x,y} = this.visiblePose(pkg);
        const d = Math.hypot(p.x-x,p.y-y);
        if (d <= ICON / 2 + 48) {
          g.setDragging(pkg.id, true);
          sfx.playGrab();
          this.grab(pkg.id, p);
          return;
        }
      }
      const destLabel =
        tutorialStep.mode === 'drag_station'
          ? tutorialStep.station === 'scale'
            ? '左下「磅秤」'
            : '右下「异常箱」'
          : `「${targetName(tutorialStep.targetZone)}」货架`;
      this.showToast(`请按住亮框里的包裹，拖到${destLabel}`);
      return;
    }

    // 清仓选列模式
    if (this.pickingClear) {
      const zi = hitZone(layout, p.x, p.y);
      const pending = this.pickingClear;
      if (zi < 0) {
        this.pickingClear = null;
        this.showToast('已取消清仓');
        return;
      }
      this.pressed = {
        rect: layout.zones[zi],
        action: () => {
          if (g.phase !== 'playing' || this.pickingClear !== pending || this.resolveTutorialStep()) return;
          this.pickingClear = null;
          this.executeClearProp(zi, pending.pendingMethod);
        },
      };
      return;
    }

    // 道具栏（仅挑战模式）
    if (g.mode !== 'relax' && this.bench?.tiles.active) {
      for (const b of this.frame.props) {
        if (inRect(p, b)) {
          if (g.propLeft(b.key)>0) {
            const part=(layer:string)=>this.bench?.tiles.getChildByName(layer)?.getChildByName(b.key) ?? undefined;
            this.pressKey(b,part('faces'),part('labels'));
          }
          this.pressed = { rect: b, action: () => {
            if (g.phase === 'playing' && !this.resolveTutorialStep() && !this.reviveOverlay?.visible) this.onPropClick(b.key);
          } };
          return;
        }
      }
    }

    // 抓起传送带上的包裹（支持双传送带 + 点击遮挡件直接触发 0.6s 扫码）
    let best: { id: number; d: number } | null = null;
    for (const pkg of g.belt) {
      const {x,y} = this.visiblePose(pkg);
      const d = Math.hypot(p.x-x,p.y-y);
      if (d<=ICON/2+24 && (!best || d<best.d)) best = { id: pkg.id, d };
    }
    if (best) {
      const pkg = g.belt.find((item) => item.id === best!.id);
      if (pkg && pkg.kind === 'obscured' && !pkg.revealed) {
        const sr = g.scan(pkg.id);
        if (sr.ok) {
          if (g.level.tutorial === 'obscured' && !this.tutorialDone && !g.belt.some(p => p.id === this.tutorialTrackedPkgId)) {
            this.tutorialTrackedPkgId = pkg.id;
          }
          sfx.cue('D01');
        }
        return;
      }
      g.setDragging(best.id, true);
      sfx.playGrab();
      this.grab(best.id, p);
      return;
    }

    // 点击被易碎件锁住的货架 → 缠泡泡纸（0.4s）主动加固解锁
    const shelfHit = hitZone(layout, p.x, p.y);
    if (shelfHit >= 0 && isLocked(g.zones[shelfHit])) {
      const wr = g.wrap(shelfHit);
      if (wr.ok) {
        if (g.level.tutorial === 'fragile') this.completeTutorial();
        this.wrapFeedback(shelfHit);
      }
      return;
    }
  }

  private onTouchMove(e: EventTouch): void {
    if (this.finger !== (e.getID() ?? -1)) return;
    const p = touchToDesign(e, this.appRoot);
    if (this.pressed && !inRect(p, this.pressed.rect)) {
      this.pressed = null;
      this.feedback.release(false);
      if (this.pickingClear) this.showToast('未执行清仓，请重新选列');
    }
    if (!this.dragging) return;
    this.dragging.x = p.x;
    this.dragging.y = p.y;
    this.syncDragged();
  }

  /** 退回沿用手上的节点，逻辑是否回退仍由 Game 决定。 */
  private startReturn(id: number, from: ParcelPose, reason: keyof typeof RETURN_TIME, message: string): void {
    this.windowFocus.release(this.now*1000,reason==='wrong'?660:180);
    if (this.dragNode && !reducedMotion()) {
      this.poseNode(this.dragNode,from);
      this.returning.set(id,{node:this.dragNode,from,born:this.now,duration:RETURN_TIME[reason]});
      this.dragNode = null;
      this.dragPkgId = -1;
    }
    this.clearDraggingNode();
    this.showToast(message);
  }

  private onTouchEnd(e: EventTouch): void {
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout || this.finger !== (e.getID() ?? -1)) return;
    this.finger = null;
    const p = touchToDesign(e, this.appRoot);
    if (this.pressed) {
      const pressed = this.pressed;
      this.pressed = null;
      const valid = inRect(p,pressed.rect);
      this.feedback.release(valid);
      if (valid) pressed.action();
      return;
    }
    if (!this.dragging) return;
    const id = this.dragging.id;
    const released = this.heldAt(p);
    const tutorialStep = this.resolveTutorialStep();
    this.dragging = null;
    const pkg = g.belt.find(item=>item.id===id);
    if (!pkg) return this.clearDraggingNode();
    const back = (reason: keyof typeof RETURN_TIME, text: string) => this.startReturn(id,released,reason,text);
    const teaching = (tutorialStep?.mode==='drag_station' || tutorialStep?.mode==='drag') && id===tutorialStep.pkgId;
    const zi = hitZone(layout,p.x,p.y);

    // 教学放偏保持时停，不消耗一次性缓冲，也不触发其他设备。
    if (teaching) {
      const station = tutorialStep.mode==='drag_station' ? tutorialStep.station : null;
      const missed = tutorialStep.mode==='drag' ? zi!==tutorialStep.targetZone
        : !inRect(p,station==='scale' ? this.frame.station : this.frame.bin);
      if (missed) {
        g.setDragging(id,false);
        return back('retry',station ? (station==='scale' ? '请拖到磅秤' : '请拖到异常箱') : '请拖到亮框货架');
      }
    }

    if (g.hasOverweight && inRect(p,this.frame.station)) {
      const wr = g.weigh(id);
      if (!wr.ok) {
        if (teaching) g.setDragging(id,false);
        else g.releaseToBelt(id);
        return back('reject',wr.reason==='scale_busy' ? '磅秤使用中' : '仅限超重件');
      }
      if (teaching) this.completeTutorial();
      sfx.cue('D03');
      return this.clearDraggingNode();
    }
    if (g.hasReturn && inRect(p,this.frame.bin)) {
      const rr = g.disposeReturn(id);
      if (!rr.accepted) {
        if (teaching) g.setDragging(id,false);
        else g.releaseToBelt(id);
        return back('reject','不是退货件');
      }
      if (teaching) this.completeTutorial();
      sfx.cue('D05');
      const {x,y,w} = this.frame.bin;
      this.pushFloat('+'+rr.gain,x+w-76,y-4,PAL.flow,36);
      return this.clearDraggingNode();
    }
    if (zi<0) {
      g.releaseToBelt(id);
      return back('cancel','已取消');
    }

    const r = g.place(id, zi);
    if (r.accepted) {
      this.windowFocus.release(this.now*1000,r.packed?620:360);
      this.clearDraggingNode();
      this.arrivals.set(id, released);
      // 仅当完成了当前时停教学目标件的上架（且非易碎二阶段等待缠泡泡纸）时才关闭教学，
      // 防止新装置首秀关第 1 件普通包裹提前关掉第 2 件新装置的时停教学！
      if (tutorialStep?.mode === 'drag' && id === tutorialStep.pkgId && g.level.tutorial !== 'fragile') {
        this.completeTutorial();
      }
      if (r.vip) sfx.playVipPlace();
      else sfx.playPlace(g.combo,Boolean(r.fast));
      if (!r.packed) {
        this.entries.delete(zi);
        this.entries.set(zi,{born:this.now,points:r.gain});
      }
      this.consumePackEvents();
    } else if (r.reason === 'wrong_zone') {
      sfx.playWrong();
      this.markHud('#ae271e');
      const target = pkg.kind==='return' ? '异常箱' : g.sortTheme.zones[pkg.zone].name+(g.sortTheme.id==='region'?'区':'');
      back('wrong','放错了 · 应放'+target);
    } else {
      if (r.reason==='locked') sfx.playWrong();
      back('reject',r.reason==='locked' ? '点货架缠泡泡纸' : r.reason==='unrevealed' ? '先点击扫码'
        : r.reason==='needs_weigh' ? '先拖到磅秤' : '空间不足');
    }
  }

  /** 系统取消手势：**只放回，不放置**。 */
  private onTouchCancel(e: EventTouch): void {
    if (this.finger === (e.getID() ?? -1)) this.interrupt();
  }

  interrupt(): void {
    this.finger = null;
    this.pressed = null;
    this.feedback.clear();
    if (!this.dragging || !this.game) return;
    const id = this.dragging.id;
    const from = this.heldAt(this.dragging);
    const step = this.resolveTutorialStep();
    this.dragging = null;
    const teaching = (step?.mode==='drag' || step?.mode==='drag_station') && id===step.pkgId;
    if (teaching) this.game.setDragging(id,false);
    else this.game.releaseToBelt(id);
    this.startReturn(id,from,teaching ? 'retry' : 'cancel','已取消');
  }

  // ---------- 4. 暂停与道具流程 ----------

  private openPause(): void {
    const g = this.game;
    if (!g || !this.pauseOverlay || !this.callbacks) return;
    // 打开暂停时如正在拖拽，先安全放回（教学时停期间原位放回不回退）
    if (this.dragging) {
      const tutorialStep = this.resolveTutorialStep();
      if (
        (tutorialStep?.mode === 'drag' || tutorialStep?.mode === 'drag_station') &&
        this.dragging.id === tutorialStep.pkgId
      ) {
        g.setDragging(this.dragging.id, false);
      } else {
        g.releaseToBelt(this.dragging.id);
      }
      this.dragging = null;
      this.clearDraggingNode();
      this.syncBelt();
    }
    this.syncTutorial(null);
    this.callbacks.player?.pauseDialog(true);
    this.pauseOverlay.open(g, this.relaxTierLabel, this.callbacks?.dailyTag ?? '', {
      audio: this.callbacks.audio,
      onResume: () => { this.pauseOverlay?.close(); this.callbacks?.player?.pauseDialog(false); },
      onRestart: () => {
        this.pauseOverlay?.close();
        this.callbacks?.onRestart();
      },
      onExit: () => {
        this.pauseOverlay?.close();
        this.callbacks?.onExitToLevels();
      },
      onSwitchRelaxTier: () => {
        this.pauseOverlay?.close();
        this.callbacks?.onSwitchRelaxTier();
      },
      onEndRelax: () => {
        this.pauseOverlay?.close();
        this.callbacks?.player?.pauseDialog(false);
        g.end();
      },
    });
  }

  private onPropClick(kind: PropKind): void {
    const g = this.game;
    const save = this.save;
    if (!g || !save || !this.propModal) return;

    const left = g.propLeft(kind);
    if (left <= 0) {
      this.showToast(`${PROP_LABEL[kind]}本局次数已用完（上限 ${PROP_LIMIT[kind]}）`);
      return;
    }

    if (kind === 'clear' && !g.zones.some((z) => z.items.length > 0)) {
      this.showToast('当前没有可打包的非空货架');
      return;
    }

    // 道具一键直放：有库存或今日免费时点击直接发动，无需二次弹窗确认
    const badgeInfo = propBadgeInfo(kind, left, save.breathStock, canClaimFreeBreath(save), rewardedAdsEnabled());
    if (badgeInfo.mode === 'empty') return;
    if (badgeInfo.mode === 'direct_stock') {
      this.applyPropAcquire(kind, 'stock');
      return;
    }
    if (badgeInfo.mode === 'direct_free') {
      this.applyPropAcquire(kind, 'free_daily');
      return;
    }

    this.openPropModal(kind);
  }

  private openPropModal(kind: PropKind): void {
    if (!this.game || !this.save || !this.propModal) return;
    this.propModal.open(kind, this.game.propLeft(kind), this.save, this.adQuota, {
      onCancel: () => this.propModal?.close(),
      onConfirm: (k, method) => {
        this.propModal?.close();
        const apply=()=>this.applyPropAcquire(k,method);
        if(method==='ad' && k!=='clear') this.video.start(this.node,this.frame,apply);
        else apply();
      },
    });
  }

  private applyPropAcquire(kind: PropKind, method: PropAcquireMethod): void {
    const g = this.game;
    const save = this.save;
    if (!g || !save) return;

    // 清仓需先选择目标非空货架，选中后再扣广告额度，避免误点空列浪费广告
    if (kind === 'clear') {
      if (method === 'ad' && !this.adQuota.canUse('prop')) {
        this.showToast('本局广告获取道具次数已用完');
        return;
      }
      this.pickingClear = { pendingMethod: method };
      this.showToast('点击非空列，开始清仓');
      return;
    }

    if (kind === 'breath') {
      if (method === 'stock') {
        if (!consumeBreath(save)) return;
      } else if (method === 'free_daily') {
        if (!canClaimFreeBreath(save) || !claimFreeBreath(save) || !consumeBreath(save)) return;
        this.showToast('已领取今日免费喘息');
      } else if (method === 'praise') {
        if (!buyBreath(save, BREATH_PRICE) || !consumeBreath(save)) {
          this.showToast('好评不足');
          return;
        }
        this.showToast(`已消耗 ${BREATH_PRICE} 好评使用喘息`);
      } else {
        const adRes = this.adQuota.consume('prop');
        if (!adRes.ok) {
          this.showToast(videoFailure(adRes.reason));
          return;
        }
        this.showToast(adRes.mock ? '喘息已生效（模拟广告）' : '喘息已生效');
      }
      g.useProp('breath');
      this.lastInFlow = g.inFlow;
      sfx.playProp();
      return;
    }

    // 帮手
    const adRes = this.adQuota.consume('prop');
    if (!adRes.ok) {
      this.showToast(videoFailure(adRes.reason));
      return;
    }
    const r = g.useProp('helper');
    if (r.ok) {
      sfx.playProp();
      this.showToast(adRes.mock ? '帮手已生效（模拟广告）' : '帮手已生效');
    }
  }

  private executeClearProp(zoneIndex: number, method: PropAcquireMethod): void {
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout) return;

    const target = g.zones[zoneIndex];
    if (!target || target.items.length === 0) {
      this.showToast('这一列已经是空的');
      return;
    }

    const pack=()=>{
      const r = g.useProp('clear', zoneIndex);
      if (!r.ok) {
        this.showToast('清仓打包失败');
        return;
      }
      this.consumePackEvents();
      this.showToast('已清仓发货');
    };
    if (method !== 'ad') return pack();
    this.video.start(this.node,this.frame,()=>{
      const adRes = this.adQuota.consume('prop');
      if (!adRes.ok) this.showToast(videoFailure(adRes.reason));
      else pack();
    });
  }

  get mode(): Mode | null {
    return this.game?.mode ?? null;
  }
}
