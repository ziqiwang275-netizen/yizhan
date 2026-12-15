import { PACK_TIME, arrivalTime, heldCenter, remaining, shelfHint } from './clayMotion';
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

import { _decorator, Component, EventTouch, Graphics, Input, input, Node, Vec3, game as engine, Game as EngineGame, view } from 'cc';
import { zoneDisplayName, zoneSignLabel } from '../core/categories';
import { Game } from '../core/game';
import { BREATH_PRICE, PROP_LIMIT } from '../core/levels';
import { availableSlots, canPack, isLocked, isWrapping, occupiedSlots, packageSlots } from '../core/shelf';
import type { Mode, PropKind, Zone } from '../core/types';
import { RunAdQuota } from '../platform/ad';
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
  createCatWidget,
  createPackFlyNode,
  conveyor,
  drawFlowArrow,
  drawGlowCircle,
  drawGlowRoundRect,
  createHelper,
  createReturnBin,
  createScaleStation,
  drawShelfFrame,
  drawSparkle,
  drawSpotlightMask,
  shelfStackMetrics,
  updateBoxOverlay,
  type CatMood,
  type CatWidget,
} from './art';
import {
  chainCalloutFor,
  comboMilestoneFor,
  grabPopScale,
  inRect,
  propBadgeInfo,
  slamBannerCurve,
  squashStretchScale,
  stageIntroCallout,
  type ArcadeCallout,
  type Rect2D,
} from './coord';
import { HudView } from './HudView';
import {
  BELT_BOTTOM,
  DESIGN_H,
  DESIGN_W,
  FUNC_TOP,
  HUD_H,
  ICON,
  PAUSE_BUTTON_RECT,
  RETURN_BIN_RECT,
  SCALE_STATION_RECT,
  SHELF_TOP,
  beltX,
  computeLayout,
  hitZone,
  propButtons,
  type Layout,
} from './layout';
import { PauseOverlay } from './PauseOverlay';
import { PropModal, type PropAcquireMethod } from './PropModal';
import { ReviveOverlay } from './ReviveOverlay';
import {
  INK,
  OUTLINE,
  PAL,
  addGraphics,
  badge,
  col,
  fillRoundRect,
  makeLabel,
  makeNode,
  panel,
  setDesignPos,
  setNodeAlpha,
  strokeRoundRect,
  touchToDesign,
  zoneTheme,
  type LabelHandle,
} from './style';

const { ccclass } = _decorator;

export interface GameViewCallbacks {
  onFinish: (adQuota: RunAdQuota) => void;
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

interface ZoneViewState {
  node: Node;
  graphics: Graphics;
  itemsLayer: Node;
  statusText: LabelHandle;
  urgeText: LabelHandle;
  itemNodes: Map<number, ShelfItemEntry>;
  lastRenderKey: string;
}

interface PropCardState {
  key: PropKind;
  badgeGraphics: Graphics;
  body: Node;
  badgeText: LabelHandle;
  descText: LabelHandle;
  lastStateKey: string;
}

interface FloatItem {
  node: Node;
  born: number;
  startX: number;
  startY: number;
  zone?: number;
}

interface PackFlyAnim {
  node: Node;
  animate: ReturnType<typeof createPackFlyNode>['animate'];
  zone: number;
  born: number;
  startX: number;
  startY: number;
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

type ActiveTutorialStep =
  | {
      mode: 'drag';
      pkgId: number;
      targetZone: number;
      badge: string;
      title: string;
      sub: string;
    }
  | {
      mode: 'tap_shelf';
      targetZone: number;
      badge: string;
      title: string;
      sub: string;
    }
  | {
      mode: 'tap_pkg';
      pkgId: number;
      badge: string;
      title: string;
      sub: string;
    }
  | {
      mode: 'drag_station';
      pkgId: number;
      station: 'scale' | 'return_bin';
      badge: string;
      title: string;
      sub: string;
    };

const PROP_LABEL: Record<PropKind, string> = { breath: '喘息', clear: '清仓', helper: '帮手' };
const PROP_DESC: Record<PropKind, string> = {
  breath: '暂停10秒 + 得分×2',
  clear: '指定列立即打包',
  helper: '5 件自动上架',
};
const CHAIN_CALLOUTS = ['', '打包', '🔥 双倍发货！', '⚡ 三连爆单！', '💥 四连狂飙！', '👑 无敌神手！'];
const CONFETTI_PALETTE = [PAL.gold, PAL.primary, PAL.secondary, PAL.sky, PAL.flow, '#FF8FB1'];

@ccclass('GameView')
export class GameView extends Component {
  private appRoot: Node | null = null;
  private game: Game | null = null;
  private save: SaveData | null = null;
  private layout: Layout | null = null;
  private callbacks: GameViewCallbacks | null = null;
  private relaxTierLabel = '悠闲';
  private readonly adQuota = new RunAdQuota();

  // 分层节点
  private shelfLayer: Node | null = null;
  private beltLayer: Node | null = null;
  private animateBelt?: ReturnType<typeof conveyor>;
  private beltStatusText: LabelHandle | null = null;
  private funcLayer: Node | null = null;
  private funcSummaryText: LabelHandle | null = null;
  private scaleArt?: ReturnType<typeof createScaleStation>;
  private returnArt?: ReturnType<typeof createReturnBin>;
  private helperArt?: ReturnType<typeof createHelper>;
  private contact: Node | null = null;
  private confetti: Graphics | null = null;
  private animLayer: Node | null = null;
  private dragLayer: Node | null = null;
  private tutorialLayer: Node | null = null;
  private tutorialGraphics: Graphics | null = null;
  private tutorialCardLayer: Node | null = null;
  private tutorialBadgeText: LabelHandle | null = null;
  private tutorialTitleText: LabelHandle | null = null;
  private tutorialSubText: LabelHandle | null = null;
  private floatLayer: Node | null = null;
  private fxLayer: Node | null = null;
  private fxGraphics: Graphics | null = null;
  private rushBannerText: LabelHandle | null = null;
  private feverBannerText: LabelHandle | null = null;
  private rescueTagText: LabelHandle | null = null;
  // 常驻复用：街机连包大字横幅（DOUBLE / TRIPLE / QUADRA / UNSTOPPABLE）
  private chainBannerNode: Node | null = null;
  private introPlate: Node | null = null;
  private chainPlate: Node | null = null;
  private chainHeadlineText: LabelHandle | null = null;
  private chainSubText: LabelHandle | null = null;
  private activeChainBanner: { callout: ArcadeCallout; born: number; duration: number } | null = null;
  private toastNode: Node | null = null;
  private toastText: LabelHandle | null = null;

  private hud: HudView | null = null;
  private cat: CatWidget | null = null;
  private pauseOverlay: PauseOverlay | null = null;
  private propModal: PropModal | null = null;
  private reviveOverlay: ReviveOverlay | null = null;

  // 常驻复用集合
  private zoneViews: ZoneViewState[] = [];
  private propCards: PropCardState[] = [];
  private beltPkgNodes = new Map<number, { node: Node; revealed: boolean }>();
  private floats: FloatItem[] = [];
  private packFlys: PackFlyAnim[] = [];
  private particles: ConfettiParticle[] = [];
  private packFlash = new Map<number, number>();
  private zoneBounceAt = new Map<number, number>();
  private dragNode: Node | null = null;
  private dragPkgId = -1;
  private dragBorn = -1;
  private finger = -1;
  private pressed: { rect: Readonly<Rect2D>; action: () => void } | null = null;
  private returning = new Map<number, { x: number; y: number; born: number }>();
  private down = { x: 0, y: 0 };
  private original = { x: 0, y: 0 };
  private arrivals = new Map<number, { x: number; y: number; size?: number }>();
  private lastBurst = -1;

  // 交互与时序状态
  private dragging: { id: number; x: number; y: number } | null = null;
  private pickingClear: { pendingMethod: PropAcquireMethod } | null = null;
  private tutorialDone = false;
  private tutorialTrackedPkgId = -1;
  private seenPackEvents = 0;
  private seenLogs = 0;
  private toastBorn = -999;
  private lastSummaryKey = '';
  private lastStalled = false;
  private lastInFlow = false;
  private lastRushActive = false;
  private lastOverflow = 0;
  private lastCombo = 0;
  private lastVipSpawned = 0;
  private lastDailyWave = 1;
  private shakeLeft = 0;
  private shakeDur = 0.2;
  private shakeAmp = 0;
  private now = 0;
  private beltAnimTime = 0;

  /** 启动一局游戏（避免命名为 Component 保留钩子 `start`）。 */
  beginGame(
    appRoot: Node,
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
    this.layout = computeLayout(game.level.zones, game.slotsPerZone, game.beltCount);

    this.adQuota.reset();
    this.dragging = null;
    this.pickingClear = null;
    const tut = game.level.tutorial;
    const alreadyCleared = (save.records[game.level.id]?.stars ?? 0) >= 1;
    this.tutorialDone = !tut || hasSeenTutorial(save, tut) || alreadyCleared;
    this.tutorialTrackedPkgId = -1;
    this.seenPackEvents = 0;
    this.seenLogs = 0;
    this.packFlash.clear();
    this.zoneBounceAt.clear();
    this.arrivals.clear();
    this.returning.clear();
    this.pressed = null;
    this.lastBurst = -1;
    this.particles = [];
    this.lastSummaryKey = '';
    this.lastStalled = false;
    this.lastInFlow = false;
    this.lastRushActive = false;
    this.lastOverflow = 0;
    this.lastCombo = 0;
    this.lastVipSpawned = 0;
    this.lastDailyWave = 1;
    this.activeChainBanner = null;
    this.dragBorn = -1;
    this.shakeLeft = 0;
    this.shakeAmp = 0;
    this.toastBorn = -999;
    this.now = 0;
    this.beltAnimTime = 0;
    this.node.setPosition(new Vec3(0, 0, 0));

    this.buildLayers();
    if (game.mode === 'challenge') {
      const intro = stageIntroCallout(game.level.id, game.level.chapter, game.level.type);
      if (intro) {
        this.triggerStageIntroBanner(intro);
      } else if (game.sortTheme.id !== 'region' && this.tutorialDone) {
        const tip = game.sortTheme.subItemMode
          ? `🧠 ${game.sortTheme.title}：看清物品，拖入所属大类货架！`
          : `🎯 ${game.sortTheme.title}：按商品种类分拣打包！`;
        this.showToast(tip);
      }
    } else if (game.sortTheme.id !== 'region') {
      const tip = game.sortTheme.subItemMode
        ? `🧠 ${game.sortTheme.title}：看清物品，拖入所属大类货架！`
        : `🎯 ${game.sortTheme.title}：按商品种类分拣打包！`;
      this.showToast(tip);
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

  override onLoad(): void {
    engine.on(EngineGame.EVENT_HIDE, this.interrupt, this);
    view.on('canvas-resize', this.interrupt, this);
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  override onDestroy(): void {
    engine.off(EngineGame.EVENT_HIDE, this.interrupt, this);
    view.off('canvas-resize', this.interrupt, this);
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  override update(dt: number): void {
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout) return;
    // 弹窗期间保留底图，停止重绘货架、粒子和装置，直至手势关闭弹窗。
    if (this.pauseOverlay?.visible || this.propModal?.visible || this.reviveOverlay?.visible) return;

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
      if (!g.stalled) this.beltAnimTime += clampedDt;
      // 拖拽状态自愈：若包裹已不在传送带则清理拖拽态
      if (this.dragging && !g.belt.some((p) => p.id === this.dragging!.id)) {
        this.clearDraggingNode();
        this.dragging = null;
      }

      const weighed = g.scaleSlot?.pkg;
      g.update(clampedDt);
      if (weighed && !g.scaleSlot) {
        this.arrivals.set(weighed.id, { x: SCALE_STATION_RECT.x+90, y: SCALE_STATION_RECT.y+68, size: 86 });
      }
      this.consumePackEvents();
      this.consumeGameLogs();

      // 状态跳变音效与爽感反馈（顺手狂热 / 爆单高峰 / 溢出震屏）
      if (g.inFlow && !this.lastInFlow) {
        sfx.playFever();
        this.triggerShake(5, 0.22);
      }
      this.lastInFlow = g.inFlow;

      if (g.rushActive && !this.lastRushActive) {
        sfx.playRush();
        this.triggerShake(4, 0.2);
      }
      this.lastRushActive = g.rushActive;

      if (g.overflow > this.lastOverflow) {
        sfx.playWrong();
        this.triggerShake(8, 0.22);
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
        this.triggerShake(4.5, 0.2);
        this.pushFloat(`🔥 第 ${g.dailyWave} 波加速！`, DESIGN_W / 2, BELT_BOTTOM + 36, PAL.gold, 46);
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

    this.syncBelt();
    this.syncShelves();
    this.arrivals.clear();
    this.syncShelfSprings();
    this.syncStations();
    this.syncHudAndFunc();
    this.syncPackFlys();
    this.syncFloats(tutorialStep?.mode === 'tap_shelf' ? tutorialStep.targetZone : undefined);
    if (this.fxLayer) this.fxLayer.active = !tutorialPaused;
    this.syncFx(clampedDt, tutorialPaused);
    this.syncArcadeBanners();
    this.syncTutorial(tutorialStep);
    this.syncCat();
    this.syncToast();
  }

  // ---------- 1. 节点树搭建 ----------

  private buildLayers(): void {
    this.node.destroyAllChildren();
    this.zoneViews = [];
    this.propCards = [];
    this.beltPkgNodes.clear();
    this.floats = [];
    this.packFlys = [];
    this.dragNode = null;
    this.dragPkgId = -1;
    this.scaleArt = this.returnArt = this.helperArt = undefined;

    const g = this.game!;
    const layout = this.layout!;

    // 背景（元气暖阳卡通室内场景；双传送带关卡自动隐藏上墙小物防遮挡）
    buildRoom(this.node, g.beltCount === 2 ? 'game_dual' : 'game', g.sortTheme.id);

    // 货架层
    this.shelfLayer = makeNode('shelves', this.node);
    this.buildShelves(g, layout);

    // 传送带层（提示文字放在最下条传送带左下空旷墙面，避开墙面海报）
    this.beltLayer = makeNode('belt', this.node);
    const beltBg = makeNode('beltBg', this.beltLayer);
    this.animateBelt = conveyor(beltBg, layout);
    this.contact = picture(this.beltLayer!, 'common', 'contact', 0, 0, ICON*1.15, 34);
    this.contact.active = false;
    const lastBeltY = layout.beltYs[layout.beltYs.length - 1];
    const tipY = layout.beltYs.length === 2 ? lastBeltY + 104 : lastBeltY + 132;
    this.beltStatusText = makeLabel(this.beltLayer, '← 末端溢出', 60, tipY, 24, '#FFE599', {
      name: 'beltTip',
      align: 'left',
      lw: 5,
    });

    // 功能区与道具栏层
    this.funcLayer = makeNode('func', this.node);
    this.buildFuncArea(g);

    // 吉祥物「阿柴」（挑战模式右下角缩小避让道具栏，解压模式放大）
    const catLayer = makeNode('mascot', this.node);
    if (g.mode === 'relax') {
      this.cat = createCatWidget(catLayer, 940, FUNC_TOP + 380, 0.4);
    } else {
      this.cat = createCatWidget(catLayer, 990, DESIGN_H - 78, 0.26);
    }

    // HUD（含爆仓警报）
    this.hud = new HudView(this.node, g);

    // 飞箱动画 / 教学聚光遮罩与亮光圈 / 拖拽 / 教学文字指导卡片 / 飘字 / Toast / 弹窗
    // 教学聚光遮罩位于 dragLayer 之下，保证拖起的包裹始终 100% 透亮；文字指导卡片位于底部功能区
    this.confetti = addGraphics(makeNode('confetti', this.node), DESIGN_W, DESIGN_H);
    this.animLayer = makeNode('anim', this.node);
    this.tutorialLayer = makeNode('tutorial', this.node);
    this.tutorialGraphics = addGraphics(this.tutorialLayer, DESIGN_W, DESIGN_H);
    this.tutorialLayer.active = false;

    this.dragLayer = makeNode('drag', this.node);
    this.buildTutorialCard();

    this.floatLayer = makeNode('floats', this.node);
    this.buildFxLayer();
    this.buildToastNode();

    this.propModal = new PropModal(this.node);
    this.pauseOverlay = new PauseOverlay(this.node);
    this.reviveOverlay = new ReviveOverlay(this.node);
  }

  private buildFxLayer(): void {
    this.fxLayer = makeNode('fxLayer', this.node);
    this.fxGraphics = addGraphics(this.fxLayer, DESIGN_W, DESIGN_H);
    this.rushBannerText = makeLabel(
      this.fxLayer,
      '🔥 爆单高峰来袭！手速拉满！',
      DESIGN_W / 2,
      HUD_H + 34,
      30,
      PAL.white,
      { name: 'rushBanner', lw: 7 },
    );
    this.rushBannerText.node.active = false;

    this.feverBannerText = makeLabel(
      this.fxLayer,
      '顺手 ×2 · 加固加速',
      DESIGN_W / 2,
      HUD_H + 78,
      28,
      PAL.gold,
      { name: 'feverBanner', lw: 7 },
    );
    this.feverBannerText.node.active = false;

    this.rescueTagText = makeLabel(this.fxLayer, '救场！', 0, 0, 22, PAL.white, {
      name: 'rescueTag',
      lw: 5,
    });
    this.rescueTagText.node.active = false;

    // 挂牌固定在道具下方空带，开场、连发分别控制，不盖传送带和货架。
    this.chainBannerNode = makeNode('chainBanner', this.fxLayer, DESIGN_W/2, 2266);
    this.introPlate = makeNode('stageSign', this.chainBannerNode);
    this.chainPlate = makeNode('packSign', this.chainBannerNode);
    const level = this.game!.level;
    const material = level.type === 'rush' ? 'jade' : level.id === 99 ? 'vermilion' : 'wine';
    for (const plate of [this.introPlate, this.chainPlate]) {
      picture(plate, 'common', 'brass', -460, -80, 920, 160, 'slice');
      picture(plate, 'common', plate === this.introPlate ? material : 'teal', -448, -70, 896, 140, 'slice');
      for (const x of [-416, 416]) icon(plate, 'pin', x, 0, 32);
    }
    icon(this.introPlate, level.type === 'rush' ? 'rushBolt' : 'crVIP', -365, 0, 80);
    this.chainHeadlineText = makeLabel(this.chainBannerNode, '', 0, -28, 53, PAL.gold, {
      name: 'chainHeadline',
      lw: 18,
    });
    this.chainSubText = makeLabel(this.chainBannerNode, '', 0, 39, 30, PAL.white, {
      name: 'chainSub',
      lw: 8,
    });
    this.chainBannerNode.active = false;

  }

  private buildTutorialCard(): void {
    const cardW = DESIGN_W - 104;
    const cardH = 232;
    const cardX = 52;
    const cardY = FUNC_TOP + 136;

    this.tutorialCardLayer = makeNode('tutorialCard', this.node, cardX, cardY);
    const g = addGraphics(this.tutorialCardLayer, cardW + 24, cardH + 64);

    // 柔和外金边 + 暖白卡通指导卡
    panel(g, 0, 0, cardW, cardH, {
      fill: PAL.paper,
      shade: '#F1E2CC',
      light: PAL.white,
      r: 28,
      lw: OUTLINE,
      shadow: 10,
      hi: 0.14,
      lo: 0.16,
    });
    fillRoundRect(g, 10, 10, cardW - 20, 12, 6, PAL.gold, 190);

    // 顶部状态胶囊（时间暂停提示）
    const pillW = 480;
    const pillH = 54;
    const pillX = (cardW - pillW) / 2;
    panel(g, pillX, -28, pillW, pillH, {
      fill: PAL.primary,
      shade: PAL.primaryDark,
      light: '#FFB57A',
      r: 27,
      lw: 5,
      shadow: 5,
    });

    this.tutorialBadgeText = makeLabel(this.tutorialCardLayer, '', cardW / 2, -1, 27, PAL.white, {
      name: 'tutorialBadge',
      lw: 5,
    });
    this.tutorialTitleText = makeLabel(this.tutorialCardLayer, '', cardW / 2, 92, 36, INK, {
      name: 'tutorialTitle',
    });
    this.tutorialSubText = makeLabel(this.tutorialCardLayer, '', cardW / 2, 164, 25, PAL.inkSoft, {
      name: 'tutorialSub',
    });
    this.tutorialCardLayer.active = false;
  }

  private buildShelves(game: Game, layout: Layout): void {
    const isCategory = game.sortTheme.id !== 'region';
    const zoneCount = game.zones.length;
    const signFontSize = isCategory ? (zoneCount >= 6 ? 36 : 40) : (zoneCount >= 5 ? 34 : 46);

    // 同材质相邻，避免每一列在木框、格子、文字和商品图集间反复切换。
    const frames = makeNode('frames', this.shelfLayer!);
    const cells = makeNode('slots', this.shelfLayer!);
    const signs = makeNode('signs', this.shelfLayer!);
    const goods = makeNode('items', this.shelfLayer!);
    for (const zone of game.zones) {
      const rect = layout.zones[zone.index];
      const name = 'zone' + zone.index;
      const n = makeNode(name, signs, rect.x, rect.y);
      const gr = addGraphics(makeNode(name, frames, rect.x, rect.y), rect.w + 24, rect.h + 24);
      // 常驻招牌（匹配分区主题色，片区/品类/单品归类自动适配字号防裁切）
      const theme = zoneTheme(zone.index);
      const signText = isCategory ? game.sortTheme.zones[zone.index].name : zoneSignLabel(game.level.sortTheme, zone.index);
      makeLabel(n, signText, rect.w / 2, 52, signFontSize, theme.accentDark, { name: 'sign' });
      const statusText = makeLabel(n, '', rect.w / 2, 146, 24, PAL.white, { name: 'status', lw: 4 });
      const urgeText = makeLabel(n, '催件中', rect.w / 2, rect.h - 14, 22, PAL.gold, {
        name: 'urge',
        lw: 4,
      });
      urgeText.node.active = false;
      const wells = makeNode(name, cells, rect.x, rect.y);
      const { stackTop, rowH } = shelfStackMetrics(rect, zone.slots);
      for (let i = 0; i < zone.slots; i++) {
        picture(wells, 'common', 'well', 16, stackTop+i*rowH+6, rect.w-32, rowH-12);
      }
      const itemsLayer = makeNode(name, goods, rect.x, rect.y);

      this.zoneViews.push({
        node: n,
        graphics: gr,
        itemsLayer,
        statusText,
        urgeText,
        itemNodes: new Map(),
        lastRenderKey: '',
      });
    }
  }

  private buildFuncArea(game: Game): void {
    const bgNode = makeNode('funcBg', this.funcLayer!);
    picture(bgNode, 'common', 'teal', 0, FUNC_TOP, DESIGN_W, DESIGN_H-FUNC_TOP, 'slice');
    const hasStations = game.hasOverweight || game.hasReturn;
    if (hasStations) {
      // 有磅秤/异常箱的关卡：顶部压缩为一行摘要，腾出 FUNC_TOP+46..194 给装置投放台
      this.funcSummaryText = makeLabel(this.funcLayer!, '', DESIGN_W / 2, FUNC_TOP + 24, 23, PAL.white, {
        name: 'summary',
        lw: 5,
      });

      if (game.hasOverweight) this.scaleArt = createScaleStation(this.funcLayer!, SCALE_STATION_RECT, game.sortTheme);
      if (game.hasReturn) this.returnArt = createReturnBin(this.funcLayer!, RETURN_BIN_RECT, game.returnsHandled);
    } else {
      panel(addGraphics(makeNode('summaryPanel', this.funcLayer!), DESIGN_W, DESIGN_H), 60, FUNC_TOP + 42, DESIGN_W - 120, 82, {
        fill: PAL.paper,
        shade: '#E4DCF2',
        light: PAL.white,
        r: 24,
        lw: 5,
        shadow: 6,
        gloss: true,
      });
      this.funcSummaryText = makeLabel(this.funcLayer!, '', DESIGN_W / 2, FUNC_TOP + 83, 30, INK, {
        name: 'summary',
      });
      const hintText = game.sortTheme.subItemMode
        ? '🧠 看清包裹里的物品，拖入对应大类货架打包发货'
        : game.sortTheme.id !== 'region'
          ? '🎯 按商品种类拖入对应货架 · 凑满整列打包发货'
          : game.hasObscured
            ? '点击遮挡件扫码显形 · 凑满整列打包发货'
            : '凑满整列 → 打包发货；连续打包倍率递增';
      makeLabel(this.funcLayer!, hintText, DESIGN_W / 2, FUNC_TOP + 168, 24, '#D6DCFF', {
        name: 'hint',
        lw: 5,
      });
    }

    if (game.mode !== 'relax') {
      const tiles = makeNode('propTiles', this.funcLayer!);
      const markers = makeNode('propBadges', this.funcLayer!);
      const captions = makeNode('propTexts', this.funcLayer!);
      const clay = { breath: 'sky', clear: 'oat', helper: 'mint' };
      for (const b of propButtons()) {
        const body = makeNode(b.key, tiles, b.x, b.y);
        picture(body, 'common', clay[b.key], 0, 0, b.w, b.h, 'slice');
        if (b.key === 'helper') this.helperArt = createHelper(body, b.w/2);
        else icon(body, b.key, b.w/2, 53, 90);
        const cardNode = makeNode(b.key, captions, b.x, b.y);
        const cardG = addGraphics(makeNode(b.key, markers, b.x, b.y), b.w, b.h);
        makeLabel(cardNode, PROP_LABEL[b.key], b.w / 2, 114, 32, INK, { name: 'name' });
        const descText = makeLabel(cardNode, PROP_DESC[b.key], b.w / 2, 152, 22, PAL.inkSoft, { name: 'desc' });
        const badgeText = makeLabel(cardNode, '', b.w - 38, 34, 24, PAL.white, {
          name: 'count',
          lw: 4,
        });
        this.propCards.push({ key: b.key, body, badgeGraphics: cardG, badgeText, descText, lastStateKey: '' });
      }
    } else {
      makeLabel(
        this.funcLayer!,
        '解压模式不提供道具——没有需要救援的压力',
        DESIGN_W / 2,
        FUNC_TOP + 240,
        28,
        PAL.white,
        { name: 'relaxHint', lw: 6 },
      );
    }
  }

  private buildToastNode(): void {
    const stations = this.game!.hasOverweight || this.game!.hasReturn;
    this.toastNode = makeNode('toast', this.node, DESIGN_W/2, FUNC_TOP+(stations ? 24 : 83));
    const height = stations ? 42 : 76;
    const g = addGraphics(this.toastNode, 900, height);
    panel(g, -450, -height/2, 900, height, {
      fill: INK, shade: '#2A1A0E', r: height/3, lw: 0, shadow: stations ? 0 : 5,
    });
    this.toastText = makeLabel(this.toastNode, '', 0, 0, 31, PAL.white, { name: 'toastLabel' });
    this.toastNode.active = false;
  }

  // ---------- 2. 每帧按需同步（零泄漏） ----------

  private syncBelt(): void {
    const g = this.game!;
    const layout = this.layout!;

    // 动态斜纹传送带（教学时停期间 beltAnimTime 冻结，爆单高峰切换炽热橙金箭头）
    this.animateBelt?.(this.beltAnimTime, g.rushActive, g.stalled);
    if (this.beltStatusText && g.stalled !== this.lastStalled) {
      this.lastStalled = g.stalled;
      this.beltStatusText.label.string = g.stalled ? '传送带停顿中…' : '← 末端溢出';
    }

    const alive = new Set<number>();
    const pkgSize = layout.beltYs.length === 2 ? Math.round(ICON * 0.86) : ICON;
    for (const pkg of g.belt) {
      alive.add(pkg.id);
      if (this.dragging?.id === pkg.id) {
        const existing = this.beltPkgNodes.get(pkg.id);
        if (existing) existing.node.active = false;
        continue;
      }
      let entry = this.beltPkgNodes.get(pkg.id);
      if (!entry || entry.revealed !== pkg.revealed) {
        if (entry) entry.node.destroy();
        const node = createBoxNode(this.beltLayer!, `pkg_${pkg.id}`, pkg, g.sortTheme, pkgSize, 1);
        entry = { node, revealed: pkg.revealed };
        this.beltPkgNodes.set(pkg.id, entry);
      }
      entry.node.active = true;
      const by = layout.beltYs[pkg.belt] ?? layout.beltY;
      // 临近末端溢出（≥72%）包裹急促抖动，放大紧迫感
      const dangerJitter =
        !g.stalled && pkg.progress >= 0.72 ? Math.sin(this.now * 42 + pkg.id) * 5 : 0;
      const x = beltX(pkg.progress) + dangerJitter;
      const back = this.returning.get(pkg.id);
      if (back) {
        const r = remaining(this.now-back.born, 0.12);
        entry.node.setPosition(x+(back.x-x)*r, -by-(back.y-by)*r);
        if (!r) this.returning.delete(pkg.id);
      } else entry.node.setPosition(x, -by);
      updateBoxOverlay(entry.node, pkg, pkgSize, this.now);
    }

    for (const [id, entry] of this.beltPkgNodes) {
      if (!alive.has(id)) {
        entry.node.destroy();
        this.beltPkgNodes.delete(id);
      }
    }

    for (const id of this.returning.keys()) if (!alive.has(id)) this.returning.delete(id);
    this.syncDragged();
  }

  /** 同步磅秤称重进度与异常箱高亮/计数。 */
  private syncStations(): void {
    const g = this.game!;
    const dragPkg = this.dragging ? g.belt.find((p) => p.id === this.dragging!.id) : null;

    const hoverScale = !!this.dragging && dragPkg?.kind === 'overweight' && inRect(this.dragging, SCALE_STATION_RECT);
    const hoverReturn = !!this.dragging && dragPkg?.kind === 'return' && inRect(this.dragging, RETURN_BIN_RECT);
    this.scaleArt?.(this.now, g.scaleSlot, hoverScale,
      g.scaleSlot ? zoneDisplayName(g.level.sortTheme, g.scaleSlot.pkg.zone) : '');
    this.returnArt?.(this.now, g.returnsHandled, hoverReturn);
    this.helperArt?.(this.now, g.helperLeft > 0);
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
      setNodeAlpha(this.dragNode, 0.94);
      this.dragPkgId = pkg.id;
      this.dragBorn = this.now;
    }
    const age = this.now - this.dragBorn;
    const pop = grabPopScale(age);
    if (this.contact) {
      this.contact.active = true;
      const lifted = 1-remaining(age, 0.16);
      const size = this.layout!.beltYs.length === 2 ? ICON*0.86 : ICON;
      this.contact.setPosition(beltX(pkg.progress), -this.layout!.beltYs[pkg.belt]-size*0.39);
      this.contact.setScale(size/ICON*(0.85+0.25*lifted), 1, 1);
      setNodeAlpha(this.contact, 1-0.35*lifted);
    }
    this.dragNode.setScale(new Vec3(pop.sx, pop.sy, 1));
    const center = heldCenter(d, this.down, this.original);
    this.dragNode.setPosition(center.x, -center.y);
    updateBoxOverlay(this.dragNode, pkg, ICON, this.now);
  }

  private clearDraggingNode(): void {
    if (this.contact) this.contact.active = false;
    if (this.dragNode) {
      this.dragNode.destroy();
      this.dragNode = null;
      this.dragPkgId = -1;
    }
  }

  private syncShelves(): void {
    const g = this.game!;
    const layout = this.layout!;
    const dragPkg = this.dragging ? g.belt.find((p) => p.id === this.dragging!.id) : null;
    const draggingVip = dragPkg?.kind === 'vip';
    const hoverZone =
      this.dragging && this.dragging.y >= BELT_BOTTOM
        ? hitZone(layout, this.dragging.x, this.dragging.y)
        : -1;

    for (const zone of g.zones) {
      const zv = this.zoneViews[zone.index];
      const rect = layout.zones[zone.index];
      const flashStart = this.packFlash.get(zone.index);
      const flashT = flashStart === undefined ? 1 : (this.now - flashStart) / 0.5;
      const flashVal = flashT < 1 ? 1 - flashT : 0;
      if (flashStart !== undefined && flashT >= 1) this.packFlash.delete(zone.index);

      const urged = g.isUrged(zone.index);
      const locked = isLocked(zone);
      const used = occupiedSlots(zone);
      const ready = canPack(zone);
      const vipTargetable = draggingVip && !locked && availableSlots(zone) >= 1;
      const hint = hoverZone === zone.index && dragPkg ? shelfHint(dragPkg, zone) : '';
      const canDrop = hint === '松手入架';
      const highlight =
        this.pickingClear && zone.items.length > 0
          ? PAL.flow
          : hint
            ? (canDrop ? PAL.gold : PAL.danger)
            : vipTargetable
              ? '#FFE566'
              : undefined;

      const itemsSig = zone.items.map((it) => `${it.id}:${it.wrapped ? 1 : 0}`).join(',');
      const wrapping = isWrapping(zone);
      const top = zone.items[zone.items.length - 1];
      const wrapLeft = locked && top?.wrappingLeft ? top.wrappingLeft : 0;
      const wrapTick = wrapping ? Math.ceil(wrapLeft * 20) : 0;
      const lockedHintColor =
        !highlight && locked && !wrapping ? PAL.danger : highlight;
      // 差 1 件即可打包时呼吸预热（勾起玩家追逐打包链的爽感）
      const almostFull = !locked && !ready && zone.slots - used === 1;
      const almostPulse = almostFull ? 0.5 + 0.5 * Math.sin(this.now * 7.5 + zone.index) : 0;
      const pulseTick = almostFull ? Math.round(almostPulse * 8) : 0;
      const renderKey = `${itemsSig}|${locked ? 1 : 0}|${wrapTick}|${urged ? 1 : 0}|${Math.round(flashVal * 20)}|${lockedHintColor ?? ''}|${pulseTick}|${hint}|${this.pickingClear ? 1 : 0}`;
      if (renderKey === zv.lastRenderKey) continue;
      zv.lastRenderKey = renderKey;

      // 1. 重绘货架木框、进度点、缠泡泡纸进度条与差 1 件预热金光
      drawShelfFrame(zv.graphics, zone, rect, flashVal, lockedHintColor, almostPulse);

      // 2. 悬停时先说明实际去向，离开后立即恢复剩余格数或加固进度。
      if (this.pickingClear && zone.items.length) {
        zv.statusText.label.string = '点此清仓';
        zv.statusText.label.color = col(PAL.white);
      } else if (hint) {
        zv.statusText.label.string = hint;
        zv.statusText.label.color = col(canDrop ? PAL.gold : '#FFF4ED');
      } else if (locked) {
        if (wrapping) {
          zv.statusText.label.string = `加固 ${wrapLeft.toFixed(1)}s`;
          zv.statusText.label.color = col('#52FFE0');
        } else {
          zv.statusText.label.string = '点此加固';
          zv.statusText.label.color = col('#FF829B');
        }
      } else if (ready) {
        zv.statusText.label.string = '打包！';
        zv.statusText.label.color = col('#52FFE0');
      } else if (almostFull) {
        zv.statusText.label.string = '差1件';
        zv.statusText.label.color = col(PAL.gold);
      } else {
        zv.statusText.label.string = `还差 ${Math.max(0, zone.slots - used)} 件`;
        zv.statusText.label.color = col(PAL.white);
      }
      zv.urgeText.node.active = urged;

      // 3. 差异化同步堆叠包裹节点（只增删变化或加固状态改变的包裹）
      this.syncZoneItemNodes(zv, zone, rect);
    }
  }

  private syncZoneItemNodes(zv: ZoneViewState, zone: Zone, rect: Layout['zones'][number]): void {
    const { rowH, bottom } = shelfStackMetrics(rect, zone.slots);
    const boxSize = Math.min(194, rect.w - 44, rowH - 14);
    const alive = new Set<number>();
    let addedNew = false;

    let usedH = 0;
    for (const item of zone.items) {
      alive.add(item.id);
      const slots = packageSlots(item);
      const h = rowH * slots;
      const cy = bottom - usedH - h / 2;
      const wrapped = Boolean(item.wrapped);
      let entry = zv.itemNodes.get(item.id);
      if (!entry || entry.wrapped !== wrapped) {
        const isFirstAppearance = !entry;
        if (entry) entry.node.destroy();
        const node = createBoxNode(zv.itemsLayer, `shelfPkg_${item.id}`, item, this.game!.sortTheme, boxSize, slots);
        // 开局预置包裹（now <= 0.05）不做压扁动画；局内新落位或缠泡泡纸完成瞬间触发 Q 弹压扁回弹
        const shouldBounce = this.now > 0.05;
        entry = {
          node,
          wrapped,
          born: shouldBounce ? this.now : -1,
          baseX: rect.w / 2,
          baseY: cy,
          boxH: boxSize * slots,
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
        if (isFirstAppearance && shouldBounce) addedNew = true;
      } else {
        entry.baseX = rect.w / 2;
        entry.baseY = cy;
        entry.boxH = boxSize * slots;
      }
      if (entry.settled) {
        entry.node.setScale(new Vec3(1, 1, 1));
        setDesignPos(entry.node, entry.baseX, entry.baseY);
      }
      usedH += h;
    }

    if (addedNew) {
      this.zoneBounceAt.set(zone.index, this.now);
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
    const bounceDur = g.rushActive ? 0.13 : 0.18;
    const rippleDur = 0.2;

    for (const zone of g.zones) {
      const zv = this.zoneViews[zone.index];
      const rippleAt = this.zoneBounceAt.get(zone.index);
      const rippleActive = rippleAt !== undefined && this.now - rippleAt < rippleDur;
      if (rippleAt !== undefined && !rippleActive) {
        this.zoneBounceAt.delete(zone.index);
      }

      for (const entry of zv.itemNodes.values()) {
        if (!entry.settled && entry.born >= 0) {
          const age = this.now-entry.born;
          const a = entry.approach;
          if (a && age < 0) {
            const r = remaining(age+a.duration, a.duration);
            const scale = 1 + (a.scale-1)*r;
            entry.node.setScale(scale, scale, 1);
            entry.node.setPosition(entry.baseX+a.dx*r, -entry.baseY-a.dy*r);
            continue;
          }
          entry.approach = undefined;
          const s = squashStretchScale(age, bounceDur, 0.58);
          if (s.done) {
            entry.settled = true;
            entry.node.setScale(new Vec3(1, 1, 1));
            setDesignPos(entry.node, entry.baseX, entry.baseY);
          } else {
            // 压扁时向下贴紧层板，弹起拉长时略微腾空，增强物理果冻手感
            const yShift = (1 - s.sy) * entry.boxH * 0.34;
            entry.node.setScale(new Vec3(s.sx, s.sy, 1));
            setDesignPos(entry.node, entry.baseX, entry.baseY + yShift);
          }
        } else if (rippleActive && rippleAt !== undefined) {
          // 同列既有包裹随新件落位产生 35% 幅度共振微弹
          const s = squashStretchScale(this.now - rippleAt, rippleDur, 0.35);
          const yShift = (1 - s.sy) * entry.boxH * 0.25;
          entry.node.setScale(new Vec3(s.sx, s.sy, 1));
          setDesignPos(entry.node, entry.baseX, entry.baseY + yShift);
        } else if (entry.node.scale.x !== 1 || entry.node.scale.y !== 1) {
          entry.node.setScale(new Vec3(1, 1, 1));
          setDesignPos(entry.node, entry.baseX, entry.baseY);
        }
      }
    }
  }

  private syncHudAndFunc(): void {
    const g = this.game!;
    this.hud?.sync(g, this.now);

    const summaryKey = `${g.packs}|${g.placed}|${this.relaxTierLabel}|${g.dailyWave}`;
    if (this.funcSummaryText && summaryKey !== this.lastSummaryKey) {
      this.lastSummaryKey = summaryKey;
      this.funcSummaryText.label.string =
        g.mode === 'relax'
          ? `解压 · ${g.level.label ?? this.relaxTierLabel} · 打包 ${g.packs} 次 · 已上架 ${g.placed} 件`
          : g.mode === 'daily'
            ? `每日无尽 · 第 ${g.dailyWave} 波 · 打包 ${g.packs} 次 · 已上架 ${g.placed} 件`
            : `第 ${g.level.id} 关 · 挑战 · 打包 ${g.packs} 次 · 已上架 ${g.placed} 件`;
    }

    const save = this.save;
    const freeBreath = save ? canClaimFreeBreath(save) : false;
    const breathStock = save ? save.breathStock : 0;

    for (const card of this.propCards) {
      const left = g.propLeft(card.key);
      const info = propBadgeInfo(card.key, left, breathStock, freeBreath);
      const helping = card.key === 'helper' ? g.helperLeft : 0;
      const stateKey = `${left}|${info.mode}|${info.text}|${helping}`;
      if (stateKey === card.lastStateKey) continue;
      card.lastStateKey = stateKey;
      const usable = left > 0;
      const b = propButtons().find((item) => item.key === card.key)!;
      setNodeAlpha(card.body, usable || helping > 0 ? 1 : 0.62);
      card.badgeGraphics.clear();
      badge(card.badgeGraphics, b.w - 38, 34, 26, info.color, {
        lw: 4,
        shadow: 3,
        light: usable ? PAL.white : undefined,
      });
      card.badgeText.label.string = info.text;
      if (helping > 0) {
        card.descText.label.string = '自动分拣中 · 余' + helping + '件';
      } else if (info.mode === 'direct_free') {
        card.descText.label.string = '今日免费 · 点击直放';
      } else if (info.mode === 'direct_stock') {
        card.descText.label.string = '有库存 · 点击直放';
      } else if (info.mode === 'ad') {
        card.descText.label.string = `${PROP_DESC[card.key]}`;
      } else {
        card.descText.label.string = '本局次数已用完';
      }
    }
  }

  private consumePackEvents(drop?: { zone: number; x: number; y: number }): void {
    const g = this.game!;
    const layout = this.layout!;
    while (this.seenPackEvents < g.packEvents.length) {
      const ev = g.packEvents[this.seenPackEvents++];
      this.packFlash.set(ev.zone, this.now);
      const rect = layout.zones[ev.zone];
      const cx = rect.x + rect.w / 2;

      // 飞箱动画（连锁越高飞箱越多！）
      const origin = drop?.zone === ev.zone ? drop : undefined;
      const startY = origin ? Math.min(rect.y+rect.h-100, Math.max(rect.y+260, origin.y)) : rect.y + rect.h - 120;
      const startX = origin?.x ?? cx;
      const fly = createPackFlyNode(this.animLayer!);
      setDesignPos(fly.node, startX, startY);
      fly.animate(0);
      this.packFlys.push({ ...fly, zone: ev.zone, born: this.now, startX, startY });

      // 打包爽感三件套：彩纸星芒爆发 + 轻度弹性震屏 + 升调和弦音效
      const hasVip = Boolean(ev.vipBonus && ev.vipBonus > 0);
      const dense = this.now-this.lastBurst < 0.18;
      this.spawnParticles(cx, rect.y + rect.h * 0.48, dense ? 5 : hasVip ? 18 : 12);
      if (!dense) {
        this.triggerShake(hasVip ? 5 : 3, 0.12);
        sfx.playPack(ev.chain + (hasVip ? 1 : 0));
        this.lastBurst = this.now;
      }

      // 分级连锁爽感横幅飘字（含 VIP 黄金爆单专属呼号）
      const prefix = hasVip
        ? '👑 VIP 黄金爆单！'
        : CHAIN_CALLOUTS[Math.min(ev.chain, CHAIN_CALLOUTS.length - 1)] || '打包';
      const fontSize = hasVip || ev.chain >= 3 ? 50 : ev.chain === 2 ? 46 : 42;
      const compact = rect.w < 260;
      const text = compact ? '+' + ev.gain : prefix + ' +' + ev.gain;
      this.pushFloat(text, cx, rect.y + 258 + (ev.zone % 2) * 26, PAL.gold, compact ? 38 : fontSize, ev.zone);

      // 连包挂牌只在底栏出现。
      const callout = chainCalloutFor(ev.chain, hasVip);
      if (callout) {
        this.triggerChainBanner(callout, ev.gain);
      }
    }
  }

  /** 触发冲分关（RUSH HOUR!）或 Boss 关（BOSS STAGE! / FINAL BOSS!）开场街机砸屏。 */
  private triggerStageIntroBanner(callout: ArcadeCallout): void {
    if (!this.chainBannerNode || !this.chainHeadlineText || !this.chainSubText) return;
    this.introPlate!.active = true;
    this.chainPlate!.active = false;
    this.activeChainBanner = { callout, born: this.now, duration: 1.55 };
    this.chainHeadlineText.label.string = callout.headline;
    this.chainHeadlineText.label.color = col(callout.color);
    this.chainSubText.label.string = callout.sub.replace(/^(👑|⚡) /, '');
    this.chainBannerNode.active = true;
    sfx.playArcadeCallout(callout.tier);
    this.spawnParticles(DESIGN_W / 2, 2240, 10);
  }

  /** 打包与连击共用底栏挂牌，同帧优先保留实际发货分数。 */
  private showPackSign(callout: ArcadeCallout, sub: string): void {
    if (!this.chainBannerNode || !this.chainHeadlineText || !this.chainSubText) return;
    this.introPlate!.active = false;
    this.chainPlate!.active = true;
    this.activeChainBanner = { callout, born: this.now, duration: 1.05 };
    this.chainHeadlineText.label.string = callout.headline;
    this.chainHeadlineText.label.color = col(callout.color);
    this.chainSubText.label.string = sub;
    this.chainBannerNode.active = true;
  }

  private triggerChainBanner(callout: ArcadeCallout, gain: number): void {
    this.showPackSign(callout, callout.sub + '  +' + gain);
    sfx.playArcadeCallout(callout.tier);
    for (const x of [180, DESIGN_W-180]) this.spawnParticles(x, 2266, 5);
  }

  private triggerComboMilestone(callout: ArcadeCallout): void {
    this.hud?.triggerComboPop(this.now, true);
    if (!this.activeChainBanner) {
      this.showPackSign(callout, callout.sub);
      sfx.playComboMilestone(callout.tier);
    }
    this.triggerShake(3, 0.12);
    this.spawnParticles(440, 2266, 8);
  }

  private syncArcadeBanners(): void {
    // 限制弹起幅度，保留道具与下边缘的间距。
    if (this.activeChainBanner && this.chainBannerNode) {
      const { born, duration } = this.activeChainBanner;
      const sample = slamBannerCurve(this.now-born, duration);
      if (sample.done) {
        this.activeChainBanner = null;
        this.chainBannerNode.active = false;
      } else {
        const size = Math.min(0.82, sample.scale*0.78);
        this.chainBannerNode.setScale(size, size, 1);
        setDesignPos(this.chainBannerNode, DESIGN_W/2, 2264 + Math.min(8, Math.abs(sample.liftY)*0.12));
        setNodeAlpha(this.chainBannerNode, sample.alpha);
      }
    }

  }

  private triggerShake(amp: number, duration: number): void {
    if (amp >= this.shakeAmp || this.shakeLeft <= 0) {
      this.shakeAmp = amp;
      this.shakeDur = duration;
      this.shakeLeft = duration;
    }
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
    if (!g || g.mode === 'relax' || tutorialPaused || this.pickingClear) return null;
    const danger =
      g.overflow >= 1 ||
      g.belt.length >= 4 ||
      g.rushActive ||
      g.belt.some((p) => p.progress >= 0.68);
    if (!danger) return null;

    if (g.zones.some((z) => isLocked(z)) && g.propLeft('clear') > 0) return 'clear';
    if (!g.stalled && g.propLeft('breath') > 0 && (g.belt.length >= 4 || g.belt.some((p) => p.progress >= 0.68))) {
      return 'breath';
    }
    if (!g.helperActive && g.propLeft('helper') > 0) return 'helper';
    if (g.propLeft('clear') > 0 && g.zones.some((z) => z.items.length > 0)) return 'clear';
    if (!g.stalled && g.propLeft('breath') > 0) return 'breath';
    return null;
  }

  /** 同步全屏爽感特效：屏幕震动、打包彩纸星芒、狂热流光屏边、爆单高峰横幅、危急道具脉冲催促。 */
  private syncFx(dt: number, tutorialPaused: boolean): void {
    const g = this.game;
    if (!g || !this.fxGraphics) return;

    // 1. 弹性屏幕微震
    if (this.dragging) this.shakeLeft = 0;
    if (this.shakeLeft > 0) {
      this.shakeLeft = Math.max(0, this.shakeLeft - dt);
      const decay = this.shakeDur > 0 ? this.shakeLeft / this.shakeDur : 0;
      const amp = this.shakeAmp * decay;
      const sx = (Math.random() * 2 - 1) * amp;
      const sy = (Math.random() * 2 - 1) * amp;
      this.node.setPosition(new Vec3(sx, sy, 0));
    } else if (this.node.position.x !== 0 || this.node.position.y !== 0) {
      this.node.setPosition(new Vec3(0, 0, 0));
    }

    const gr = this.fxGraphics;
    gr.clear();

    // 2. 彩纸星芒粒子物理更新与绘制（纯 Graphics，零节点泄漏）
    const confetti = this.confetti!;
    confetti.clear();
    const nextParticles: ConfettiParticle[] = [];
    for (const pt of this.particles) {
      const age = this.now - pt.born;
      if (age >= pt.life) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 960 * dt;
      const r = pt.size * (1 - age / pt.life);
      if (r > 1.5) drawSparkle(confetti, pt.x, pt.y, r, pt.color);
      nextParticles.push(pt);
    }
    this.particles = nextParticles;

    // 3. 顺手狂热紫金呼吸光边
    if (g.inFlow && !tutorialPaused) {
      const pulse = 0.5 + 0.5 * Math.sin(this.now * 9);
      strokeRoundRect(gr, 8, 8, DESIGN_W - 16, DESIGN_H - 16, 24, PAL.flow, 14, Math.round(110 + 95 * pulse));
      strokeRoundRect(gr, 16, 16, DESIGN_W - 32, DESIGN_H - 32, 20, PAL.gold, 5, Math.round(130 + 90 * pulse));
    }

    // 4. 爆单高峰期 & 顺手狂热横幅（避开爆仓警报条）
    if (this.rushBannerText) {
      const showRush = g.rushActive && !g.alert && !tutorialPaused;
      this.rushBannerText.node.active = showRush;
      if (showRush) {
        const pulse = 0.72 + 0.28 * Math.sin(this.now * 10);
        fillRoundRect(gr, 240, HUD_H + 10, DESIGN_W - 480, 48, 24, PAL.danger, Math.round(220 * pulse));
        strokeRoundRect(gr, 240, HUD_H + 10, DESIGN_W - 480, 48, 24, PAL.gold, 4);
      }
    }
    if (this.feverBannerText) {
      const showFever = g.inFlow && !tutorialPaused;
      this.feverBannerText.node.active = showFever;
      if (showFever) {
        this.feverBannerText.label.string = '顺手 ×2 · 加固加速 · ' + Math.ceil(g.flowLeftTime) + '秒';
        // 双传送带关卡放在传送带下方、货架上方缝隙处，避免遮挡上条传送带
        const isDual = (this.layout?.beltYs.length ?? 1) === 2;
        const yOff = isDual ? SHELF_TOP - 46 : HUD_H + 70;
        setDesignPos(this.feverBannerText.node, DESIGN_W / 2, yOff + 20);
        fillRoundRect(gr, 250, yOff, DESIGN_W - 500, 40, 20, PAL.flow, 215);
        strokeRoundRect(gr, 250, yOff, DESIGN_W - 500, 40, 20, PAL.gold, 3.5);
      }
    }

    // 5. 危急局势智能高亮推荐道具（「救场！」脉冲金框）
    const rec = this.recommendedProp(tutorialPaused);
    if (this.rescueTagText) {
      if (rec) {
        const b = propButtons().find((item) => item.key === rec);
        if (b) {
          const pulse = 0.5 + 0.5 * Math.sin(this.now * 10);
          const bob = Math.sin(this.now * 10) * 5;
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
          fillRoundRect(gr, b.x + 12, b.y - 20 + bob, 98, 34, 17, PAL.danger);
          strokeRoundRect(gr, b.x + 12, b.y - 20 + bob, 98, 34, 17, INK, 3.5);
          this.rescueTagText.node.active = true;
          setDesignPos(this.rescueTagText.node, b.x + 61, b.y - 3 + bob);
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
    this.pickingClear = null;
    this.dragging = null;
    this.clearDraggingNode();
    this.node.setPosition(new Vec3(0, 0, 0));
    this.reviveOverlay.open(g.timeLeft, g.score, g.level.targetScore, {
      onRevive: () => {
        this.reviveOverlay?.close();
        const adRes = this.adQuota.consume('revive');
        if (adRes.ok && g.revive()) {
          this.lastOverflow = 0;
          sfx.playProp();
          this.spawnParticles(DESIGN_W / 2, 520, 18);
          this.pushFloat('⚡ 紧急复活！继续冲！', DESIGN_W / 2, 520, PAL.gold, 48);
        } else {
          this.callbacks?.onFinish(this.adQuota);
        }
      },
      onGiveUp: () => {
        this.reviveOverlay?.close();
        this.callbacks?.onFinish(this.adQuota);
      },
    }, g.mode === 'daily');
  }

  private consumeGameLogs(): void {
    const g = this.game!;
    if (g.log.length > this.seenLogs) {
      this.seenLogs = g.log.length;
      const latest = g.log[g.log.length - 1];
      if (latest) this.showToast(latest.text);
    }
  }

  private pushFloat(
    text: string,
    x: number,
    y: number,
    color: string,
    size: number,
    zone?: number,
  ): void {
    if (zone !== undefined) {
      this.floats = this.floats.filter((f) => {
        if (f.zone === zone) {
          f.node.destroy();
          return false;
        }
        return true;
      });
    }
    const margin = Math.min(DESIGN_W/2, size * Array.from(text).length / 2 + 12);
    x = Math.max(margin, Math.min(DESIGN_W-margin, x));
    const handle = makeLabel(this.floatLayer!, text, x, y, size, color, { lw: 8 });
    this.floats.push({ node: handle.node, born: this.now, startX: x, startY: y, zone });
  }

  private syncFloats(teachingZone?: number): void {
    const keep: FloatItem[] = [];
    for (const f of this.floats) {
      const age = this.now - f.born;
      const duration = f.zone === undefined ? 1.1 : 0.55;
      if (age > duration || (teachingZone !== undefined && f.zone === teachingZone)) {
        f.node.destroy();
        continue;
      }
      const t = age / duration;
      setDesignPos(f.node, f.startX, f.startY - t * (f.zone === undefined ? 130 : 88));
      setNodeAlpha(f.node, 1 - t * t);
      keep.push(f);
    }
    this.floats = keep;
  }

  private syncPackFlys(): void {
    const keep: PackFlyAnim[] = [];
    for (const a of this.packFlys) {
      const age = this.now - a.born;
      const target = this.layout!.zones[a.zone];
      // 一列只显示最近一次打包。补货或重新瞄准时，优先露出新落点。
      if (age >= PACK_TIME || this.packFlash.get(a.zone) !== a.born ||
          this.game!.zones[a.zone].items.length > 0 || (this.dragging &&
          hitZone(this.layout!, this.dragging.x, this.dragging.y) === a.zone)) {
        a.node.active = false;
        a.node.destroy();
        continue;
      }
      const p = a.animate(age);
      const dx = target.x + target.w/2 - a.startX;
      // 留出列头下方的计分带，盖章时手柄不会压住数字。
      const stageY = Math.max(target.y+490, a.startY);
      const rise = Math.min(395, stageY-target.y-358);
      setDesignPos(a.node, a.startX+dx*p.close, a.startY+(stageY-a.startY)*p.close-rise*p.depart);
      const size = Math.min(1.12, (target.w-18)/188)*(0.9+0.1*p.close-0.32*p.depart);
      a.node.setScale(size, size, 1);
      keep.push(a);
    }
    this.packFlys = keep;
  }

  /** 解析当前应触发的时停教学步骤（覆盖全部 9 个教学与新装置首秀关）；返回 null 表示正常游玩不时停。 */
  private resolveTutorialStep(): ActiveTutorialStep | null {
    const g = this.game;
    if (!g || g.phase !== 'playing' || this.tutorialDone || !g.level.tutorial) return null;
    const tut = g.level.tutorial;
    const draggedPkg = this.dragging ? g.belt.find((p) => p.id === this.dragging!.id) : null;

    const zName = (zi: number) => zoneDisplayName(g.level.sortTheme, zi);

    // 1) 第 1 关：基础拖拽教学
    if (tut === 'drag') {
      const pkg = draggedPkg ?? g.belt.find((p) => p.progress >= 0.16);
      if (!pkg) return null;
      return {
        mode: 'drag',
        pkgId: pkg.id,
        targetZone: pkg.zone,
        badge: '⏸ 新手教学 · 时间已暂停',
        title: `把亮圈包裹拖到「${zName(pkg.zone)}」区货架`,
        sub: '松手即可上架，放满整列就能打包发货！',
      };
    }

    // 2) 第 2 关：满列打包教学
    if (tut === 'pack') {
      const pkg = draggedPkg ?? g.belt.find((p) => p.progress >= 0.16);
      if (!pkg) return null;
      return {
        mode: 'drag',
        pkgId: pkg.id,
        targetZone: pkg.zone,
        badge: '⏸ 打包教学 · 时间已暂停',
        title: `拖到「${zName(pkg.zone)}」区，凑满整列立即打包！`,
        sub: '整列放满会自动打包清空并叠加高额连击倍率',
      };
    }

    // 3) 第 3 关：大件首秀（占 2 格，加速填充）
    if (tut === 'large') {
      const pkg =
        (draggedPkg?.kind === 'large' ? draggedPkg : null) ??
        g.belt.find((p) => p.kind === 'large' && p.progress >= 0.16);
      if (!pkg) return null;
      return {
        mode: 'drag',
        pkgId: pkg.id,
        targetZone: pkg.zone,
        badge: '⏸ 大件教学 · 时间已暂停',
        title: `把「大件」拖到「${zName(pkg.zone)}」区（1 件顶 2 格！）`,
        sub: '大件能快速凑满整列打包，哪怕剩 1 格也能直接塞满爆发',
      };
    }

    // 4) 第 4 关：易碎件两阶段教学（拖拽上架 → 点击货架缠泡泡纸）
    if (tut === 'fragile') {
      const lockedZone = g.zones.find((z) => isLocked(z) && !isWrapping(z));
      if (lockedZone) {
        return {
          mode: 'tap_shelf',
          targetZone: lockedZone.index,
          badge: '⏸ 易碎件教学 2/2 · 时间已暂停',
          title: `点击亮圈里的「${zName(lockedZone.index)}」货架缠泡泡纸！`,
          sub: '缠绕 0.4 秒加固解锁，若已满列会立刻整列打包发货',
        };
      }

      const fragilePkg =
        (draggedPkg?.kind === 'fragile' ? draggedPkg : null) ??
        g.belt.find((p) => p.kind === 'fragile' && p.progress >= 0.16);
      if (fragilePkg) {
        return {
          mode: 'drag',
          pkgId: fragilePkg.id,
          targetZone: fragilePkg.zone,
          badge: '⏸ 易碎件教学 1/2 · 时间已暂停',
          title: `先将「易碎件」拖到「${zName(fragilePkg.zone)}」货架`,
          sub: '易碎件很脆弱，上架后会暂时锁住该列货架',
        };
      }
      return null;
    }

    // 5) 第 14 关：面单遮挡 + 扫码枪两阶段教学（点击包裹扫码 0.6s → 显形后拖上货架）
    if (tut === 'obscured') {
      // 阶段二：已扫码追踪件显形完成 → 再次时停引导拖上货架
      if (this.tutorialTrackedPkgId > 0) {
        const tracked = g.belt.find((p) => p.id === this.tutorialTrackedPkgId);
        if (!tracked) {
          this.completeTutorial();
          return null;
        }
        if (tracked.revealed) {
          return {
            mode: 'drag',
            pkgId: tracked.id,
            targetZone: tracked.zone,
            badge: '⏸ 扫码枪教学 2/2 · 时间已暂停',
            title: `面单显形！把包裹拖到「${zName(tracked.zone)}」货架`,
            sub: '扫码显形后和普通件一样，凑满整列即可打包发货',
          };
        }
        // 扫码 0.6s 进行中：恢复时间流动，让激光扫完显形
        return null;
      }

      // 阶段一：未扫码遮挡件滚入传送带 → 时停引导点击扫码
      const obsPkg = g.belt.find(
        (p) => p.kind === 'obscured' && !p.revealed && p.scanningLeft <= 0 && p.progress >= 0.16,
      );
      if (obsPkg) {
        return {
          mode: 'tap_pkg',
          pkgId: obsPkg.id,
          badge: '⏸ 扫码枪教学 1/2 · 时间已暂停',
          title: '先点击亮圈里的「遮挡件」扫码显形！',
          sub: '面单被遮挡看不清分类，点击扫码 0.6 秒（传送带不暂停）即可显形',
        };
      }
      return null;
    }

    // 6) 第 24 关：超重件 + 磅秤教学（拖入左下磅秤称重 0.8s 自动上架）
    if (tut === 'overweight') {
      const heavyPkg =
        (draggedPkg?.kind === 'overweight' ? draggedPkg : null) ??
        g.belt.find((p) => p.kind === 'overweight' && p.progress >= 0.16);
      if (!heavyPkg) return null;
      return {
        mode: 'drag_station',
        pkgId: heavyPkg.id,
        station: 'scale',
        badge: '⏸ 磅秤教学 · 时间已暂停',
        title: '把「超重件」拖到左下亮圈「⚖️ 磅秤」称重！',
        sub: '超重件不能直接放货架，称重 0.8 秒后会自动飞入正确货架',
      };
    }

    // 7) 第 33 关：急件教学（优先上架 ×1.5 放置分，超时扣 50 分算溢出）
    if (tut === 'urgent') {
      const urgPkg =
        (draggedPkg?.kind === 'urgent' ? draggedPkg : null) ??
        g.belt.find((p) => p.kind === 'urgent' && p.progress >= 0.16);
      if (!urgPkg) return null;
      return {
        mode: 'drag',
        pkgId: urgPkg.id,
        targetZone: urgPkg.zone,
        badge: '⏸ 急件教学 · 时间已暂停',
        title: `优先把带倒计时的「急件」拖到「${zName(urgPkg.zone)}」货架！`,
        sub: '倒计时内上架放置分 ×1.5；超时将扣 50 分并计溢出！',
      };
    }

    // 8) 第 42 关：退货件 + 异常箱教学（不可放货架，必须拖入右下异常箱）
    if (tut === 'return') {
      const retPkg =
        (draggedPkg?.kind === 'return' ? draggedPkg : null) ??
        g.belt.find((p) => p.kind === 'return' && p.progress >= 0.16);
      if (!retPkg) return null;
      return {
        mode: 'drag_station',
        pkgId: retPkg.id,
        station: 'return_bin',
        badge: '⏸ 退货件教学 · 时间已暂停',
        title: '把「退货件」拖到右下亮圈「📦 异常箱」！',
        sub: '退货件放货架会算错清连击，投入异常箱可稳拿连击分',
      };
    }

    // 9) 第 51 关：双传送带首秀教学（上下双带交替出件）
    if (tut === 'dual_belt') {
      const lowerPkg =
        (draggedPkg && draggedPkg.belt === 1 ? draggedPkg : null) ??
        g.belt.find((p) => p.belt === 1 && p.kind === 'normal' && p.progress >= 0.16);
      if (!lowerPkg) return null;
      return {
        mode: 'drag',
        pkgId: lowerPkg.id,
        targetZone: lowerPkg.zone,
        badge: '⏸ 双传送带教学 · 时间已暂停',
        title: `双传送带开启！先拖走下带包裹到「${zName(lowerPkg.zone)}」货架`,
        sub: '上下两条带交替来件，两条带末端都会触发溢出，节奏拉满！',
      };
    }

    return null;
  }

  private syncTutorial(step: ActiveTutorialStep | null): void {
    const g = this.game!;
    const layout = this.layout!;
    if (
      !this.tutorialLayer ||
      !this.tutorialGraphics ||
      !this.tutorialCardLayer ||
      !this.tutorialBadgeText ||
      !this.tutorialTitleText ||
      !this.tutorialSubText
    ) {
      return;
    }

    if (!step) {
      this.tutorialLayer.active = false;
      this.tutorialCardLayer.active = false;
      return;
    }

    // 拖往磅秤/异常箱时卡片自动下移到台面下方（y=FUNC_TOP+248），与装置零重叠
    setDesignPos(
      this.tutorialCardLayer,
      52,
      step.mode === 'drag_station' ? FUNC_TOP + 248 : FUNC_TOP + 136,
    );

    const gr = this.tutorialGraphics;
    gr.clear();

    if (step.mode === 'drag') {
      const pkg = g.belt.find((p) => p.id === step.pkgId);
      if (!pkg) {
        this.tutorialLayer.active = false;
        this.tutorialCardLayer.active = false;
        return;
      }

      const target = layout.zones[step.targetZone];
      const shelfHole = {
        x: target.x - 10,
        y: target.y - 10,
        w: target.w + 20,
        h: target.h + 20,
      };
      const isDraggingTarget = this.dragging?.id === pkg.id;

      if (isDraggingTarget) {
        drawSpotlightMask(gr, [shelfHole], 132);
        drawGlowRoundRect(gr, target.x - 6, target.y - 6, target.w + 12, target.h + 12, 26, this.now);
        const drag = this.dragging!;
        if (hitZone(layout, drag.x, drag.y) !== step.targetZone) {
          drawFlowArrow(gr, drag.x, drag.y + 44, target.x + target.w / 2, target.y + 230, this.now);
        }
      } else {
        const px = beltX(pkg.progress);
        const py = layout.beltYs[pkg.belt] ?? layout.beltY;
        const parcelHole = { x: px - 94, y: py - 94, w: 188, h: 188 };
        drawSpotlightMask(gr, [parcelHole, shelfHole], 142);
        drawGlowCircle(gr, px, py, 86, this.now);
        drawGlowRoundRect(gr, target.x - 6, target.y - 6, target.w + 12, target.h + 12, 26, this.now);
        drawFlowArrow(gr, px, py + 80, target.x + target.w / 2, target.y + 230, this.now);
      }
    } else if (step.mode === 'tap_pkg') {
      // 点击传送带包裹（扫码枪 1/2）：单聚光窗 + 脉冲亮光圈精准套住待扫码包裹
      const pkg = g.belt.find((p) => p.id === step.pkgId);
      if (!pkg) {
        this.tutorialLayer.active = false;
        this.tutorialCardLayer.active = false;
        return;
      }
      const px = beltX(pkg.progress);
      const py = layout.beltYs[pkg.belt] ?? layout.beltY;
      const parcelHole = { x: px - 98, y: py - 98, w: 196, h: 196 };
      drawSpotlightMask(gr, [parcelHole], 148);
      drawGlowCircle(gr, px, py, 88, this.now);
    } else if (step.mode === 'drag_station') {
      // 拖到装置台（磅秤 / 异常箱）：双聚光窗（包裹 + 下方装置台）+ 亮光圈 + 流动长箭头
      const pkg = g.belt.find((p) => p.id === step.pkgId);
      if (!pkg) {
        this.tutorialLayer.active = false;
        this.tutorialCardLayer.active = false;
        return;
      }
      const st = step.station === 'scale' ? SCALE_STATION_RECT : RETURN_BIN_RECT;
      const stHole = { x: st.x - 12, y: st.y - 12, w: st.w + 24, h: st.h + 24 };
      const stCx = st.x + st.w / 2;
      const stCy = st.y + st.h / 2;
      const isDraggingTarget = this.dragging?.id === pkg.id;

      if (isDraggingTarget) {
        drawSpotlightMask(gr, [stHole], 132);
        drawGlowRoundRect(gr, st.x - 6, st.y - 6, st.w + 12, st.h + 12, 28, this.now);
        const drag = this.dragging!;
        if (!inRect(drag, st)) drawFlowArrow(gr, drag.x, drag.y + 44, stCx, stCy, this.now);
      } else {
        const px = beltX(pkg.progress);
        const py = layout.beltYs[pkg.belt] ?? layout.beltY;
        const parcelHole = { x: px - 94, y: py - 94, w: 188, h: 188 };
        drawSpotlightMask(gr, [parcelHole, stHole], 142);
        drawGlowCircle(gr, px, py, 86, this.now);
        drawGlowRoundRect(gr, st.x - 6, st.y - 6, st.w + 12, st.h + 12, 28, this.now);
        drawFlowArrow(gr, px, py + 84, stCx, st.y + 24, this.now);
      }
    } else {
      // 点击货架缠泡泡纸（易碎 2/2）：单聚光窗 + 整列金色亮框 + 精准覆盖易碎件的脉冲亮光圈
      const zone = g.zones[step.targetZone];
      const rect = layout.zones[step.targetZone];
      const shelfHole = {
        x: rect.x - 12,
        y: rect.y - 12,
        w: rect.w + 24,
        h: rect.h + 24,
      };
      drawSpotlightMask(gr, [shelfHole], 148);
      drawGlowRoundRect(gr, rect.x - 6, rect.y - 6, rect.w + 12, rect.h + 12, 26, this.now);

      const { rowH, bottom } = shelfStackMetrics(rect, zone.slots);
      const usedSlots = occupiedSlots(zone);
      const topPkg = zone.items[zone.items.length - 1];
      const topSlots = topPkg ? packageSlots(topPkg) : 1;
      const tapCx = rect.x + rect.w / 2;
      const tapCy = rect.y + bottom - Math.max(0.5, usedSlots - topSlots / 2) * rowH;
      drawGlowCircle(gr, tapCx, tapCy, 84, this.now);
    }

    this.tutorialLayer.active = true;
    this.tutorialCardLayer.active = true;
    this.tutorialBadgeText.label.string = step.badge;
    const drag = this.dragging;
    const aligned = drag && (
      (step.mode === 'drag' && hitZone(layout, drag.x, drag.y) === step.targetZone) ||
      (step.mode === 'drag_station' && inRect(drag, step.station === 'scale' ? SCALE_STATION_RECT : RETURN_BIN_RECT))
    );
    this.tutorialTitleText.label.string = aligned ? '已对准，松手放下包裹' : step.title;
    this.tutorialSubText.label.string = step.sub;
  }

  private syncCat(): void {
    const g = this.game!;
    if (!this.cat) return;
    const mood: CatMood =
      g.alert && g.mode !== 'relax'
        ? 'panic'
        : this.packFlys.length > 0
          ? 'happy'
          : 'idle';
    this.cat.node.active = !this.activeChainBanner && !this.tutorialCardLayer?.active;
    this.cat.redraw(mood, this.now);
  }

  showToast(text: string): void {
    if (!this.toastNode || !this.toastText) return;
    this.toastText.label.fontSize = Math.min(31, Math.floor(854/Math.max(1, Array.from(text).length)));
    this.toastText.label.string = text;
    this.toastBorn = this.now;
    this.toastNode.active = true;
    if (this.funcSummaryText) this.funcSummaryText.node.active = false;
    setNodeAlpha(this.toastNode, 1);
  }

  private syncToast(): void {
    if (!this.toastNode || !this.toastNode.active) return;
    const age = this.now - this.toastBorn;
    if (this.pickingClear && !this.tutorialCardLayer?.active && age >= 1.7) {
      this.toastText!.label.string = '点非空列清仓，点其他区域取消';
      setNodeAlpha(this.toastNode, 1);
      return;
    }
    if (age >= 2.2) {
      this.toastNode.active = false;
      if (this.funcSummaryText) this.funcSummaryText.node.active = true;
      return;
    }
    if (age > 1.7) {
      setNodeAlpha(this.toastNode, (2.2 - age) / 0.5);
    }
  }

  // ---------- 3. 触摸与交互 ----------

  private grab(id: number, p: { x: number; y: number }): void {
    const pkg = this.game!.belt.find(item => item.id === id)!;
    this.returning.delete(id);
    this.down = p;
    this.original = { x: beltX(pkg.progress), y: this.layout!.beltYs[pkg.belt] };
    this.dragging = { id, x: p.x, y: p.y };
    const belt = this.beltPkgNodes.get(id);
    if (belt) belt.node.active = false;
    this.syncDragged();
  }

  private onTouchStart(e: EventTouch): void {
    if (this.dragging || this.pressed) return;
    this.finger = e.getID() ?? -1;
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout) return;
    const p = touchToDesign(e, this.appRoot);

    // 顶层弹窗优先消费（复活弹窗在 phase === 'settled' 时打开，须先于 playing 校验）
    for (const modal of [this.reviveOverlay, this.pauseOverlay, this.propModal]) {
      if (!modal?.visible) continue;
      const button = modal.buttonAt(p);
      if (button) this.pressed = {
        rect: button.rect,
        action: () => { if (modal.buttonAt(p) === button) button.action(); },
      };
      return;
    }
    if (g.phase !== 'playing') return;

    // 暂停按钮（时停教学期间同样允许打开暂停）
    if (inRect(p, PAUSE_BUTTON_RECT)) {
      this.pressed = { rect: PAUSE_BUTTON_RECT, action: () => {
        if (g.phase === 'playing' && !this.reviveOverlay?.visible) this.openPause();
      } };
      return;
    }

    // 教学时停引导期间：只放行当前亮光圈指引的目标操作，避免误点道具或错抓包裹
    const tutorialStep = this.resolveTutorialStep();
    if (tutorialStep) {
      if (tutorialStep.mode === 'tap_shelf') {
        const shelfHit = hitZone(layout, p.x, p.y);
        if (shelfHit === tutorialStep.targetZone && isLocked(g.zones[shelfHit])) {
          const wr = g.wrap(shelfHit);
          const rect = layout.zones[shelfHit];
          if (wr.ok) {
            this.completeTutorial();
            sfx.playBubbleWrap();
            this.pushFloat('🫧 缠泡泡纸…', rect.x + rect.w / 2, rect.y + 200, PAL.secondary, 40);
          }
        } else {
          this.showToast(`请点击亮圈里的「${zoneDisplayName(g.level.sortTheme, tutorialStep.targetZone)}」货架缠泡泡纸`);
        }
        return;
      }

      if (tutorialStep.mode === 'tap_pkg') {
        const pkg = g.belt.find((item) => item.id === tutorialStep.pkgId);
        if (pkg) {
          const by = layout.beltYs[pkg.belt] ?? layout.beltY;
          const d = Math.hypot(p.x - beltX(pkg.progress), p.y - by);
          if (d <= ICON / 2 + 52) {
            const sr = g.scan(pkg.id);
            if (sr.ok) {
              this.tutorialTrackedPkgId = pkg.id;
              sfx.playGrab();
              this.pushFloat('📡 扫码中…', beltX(pkg.progress), by - 72, PAL.secondary, 36);
            }
            return;
          }
        }
        this.showToast('请点击亮圈里的「遮挡件」扫码显形');
        return;
      }

      const pkg = g.belt.find((item) => item.id === tutorialStep.pkgId);
      if (pkg) {
        const by = layout.beltYs[pkg.belt] ?? layout.beltY;
        const d = Math.hypot(p.x - beltX(pkg.progress), p.y - by);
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
          : `「${zoneDisplayName(g.level.sortTheme, tutorialStep.targetZone)}」货架`;
      this.showToast(`请按住亮圈里的包裹，拖到${destLabel}`);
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
    if (g.mode !== 'relax') {
      for (const b of propButtons()) {
        if (inRect(p, b)) {
          this.pressed = { rect: b, action: () => {
            if (g.phase === 'playing' && !this.resolveTutorialStep() && !this.reviveOverlay?.visible) this.onPropClick(b.key);
          } };
          return;
        }
      }
    }

    // 点击被易碎件锁住的货架 → 缠泡泡纸（0.4s）主动加固解锁
    const shelfHit = hitZone(layout, p.x, p.y);
    if (shelfHit >= 0 && isLocked(g.zones[shelfHit])) {
      const wr = g.wrap(shelfHit);
      const rect = layout.zones[shelfHit];
      if (wr.ok) {
        if (g.level.tutorial === 'fragile') this.completeTutorial();
        sfx.playBubbleWrap();
        this.pushFloat('🫧 缠泡泡纸…', rect.x + rect.w / 2, rect.y + 200, PAL.secondary, 40);
      }
      return;
    }

    // 抓起传送带上的包裹（支持双传送带 + 点击遮挡件直接触发 0.6s 扫码）
    let best: { id: number; d: number; y: number } | null = null;
    for (const pkg of g.belt) {
      const by = layout.beltYs[pkg.belt] ?? layout.beltY;
      const d = Math.hypot(p.x - beltX(pkg.progress), p.y - by);
      if (d <= ICON / 2 + 24 && (!best || d < best.d)) best = { id: pkg.id, d, y: by };
    }
    if (best) {
      const pkg = g.belt.find((item) => item.id === best!.id);
      if (pkg && pkg.kind === 'obscured' && !pkg.revealed) {
        const sr = g.scan(pkg.id);
        if (sr.ok) {
          if (g.level.tutorial === 'obscured' && !this.tutorialDone && this.tutorialTrackedPkgId < 0) {
            this.tutorialTrackedPkgId = pkg.id;
          }
          sfx.playGrab();
          this.pushFloat('扫码中…', beltX(pkg.progress), best.y - 70, PAL.secondary, 34);
        }
        return;
      }
      g.setDragging(best.id, true);
      sfx.playGrab();
      this.grab(best.id, p);
    }
  }

  private onTouchMove(e: EventTouch): void {
    if (this.finger !== (e.getID() ?? -1)) return;
    const p = touchToDesign(e, this.appRoot);
    if (this.pressed && !inRect(p, this.pressed.rect)) {
      this.pressed = null;
      if (this.pickingClear) this.showToast('未执行清仓，请重新选列');
    }
    if (!this.dragging) return;
    this.dragging.x = p.x;
    this.dragging.y = p.y;
    if (this.dragNode) {
      const center = heldCenter(p, this.down, this.original);
      this.dragNode.setPosition(center.x, -center.y);
    }
  }

  private onTouchEnd(e: EventTouch): void {
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout || this.finger !== (e.getID() ?? -1)) return;
    const p = touchToDesign(e, this.appRoot);
    if (this.pressed) {
      const pressed = this.pressed;
      this.pressed = null;
      if (inRect(p, pressed.rect)) pressed.action();
      return;
    }
    if (!this.dragging) return;
    const id = this.dragging.id;
    const released = heldCenter(p, this.down, this.original);
    this.returning.set(id, { ...released, born: this.now });
    const tutorialStep = this.resolveTutorialStep();
    this.dragging = null;
    this.clearDraggingNode();

    // 教学时停拖拽到装置台阶段（L24 磅秤 / L42 异常箱）：未命中亮圈装置台时原位放回保持时停
    if (tutorialStep?.mode === 'drag_station' && id === tutorialStep.pkgId) {
      const st = tutorialStep.station === 'scale' ? SCALE_STATION_RECT : RETURN_BIN_RECT;
      const padded = { x: st.x - 24, y: st.y - 24, w: st.w + 48, h: st.h + 48 };
      if (!inRect(p, padded)) {
        g.setDragging(id, false);
        const name = tutorialStep.station === 'scale' ? '磅秤' : '异常箱';
        this.pushFloat(`请拖到亮圈「${name}」`, st.x + st.w / 2, st.y - 24, PAL.gold, 38);
        return;
      }
      if (tutorialStep.station === 'scale') {
        const wr = g.weigh(id);
        if (wr.ok) {
          this.completeTutorial();
          sfx.playPlace(g.combo + 1, false);
        } else {
          g.setDragging(id, false);
        }
      } else {
        const rr = g.disposeReturn(id);
        if (rr.accepted) {
          this.completeTutorial();
          sfx.playPlace(g.combo, false);
          this.pushFloat(`+${rr.gain}`, st.x + st.w - 76, st.y - 4, PAL.flow, 36);
        } else {
          g.setDragging(id, false);
        }
      }
      return;
    }

    // 教学时停拖拽到货架阶段：若未投放到亮圈目标货架，原位放回传送带（不回退、不清连击、保持时停）
    if (tutorialStep?.mode === 'drag' && id === tutorialStep.pkgId) {
      if (p.y < BELT_BOTTOM) {
        g.setDragging(id, false);
        return;
      }
      const zi = hitZone(layout, p.x, p.y);
      if (zi !== tutorialStep.targetZone) {
        g.setDragging(id, false);
        const targetRect = layout.zones[tutorialStep.targetZone];
        this.pushFloat(
          `请拖到「${zoneDisplayName(g.level.sortTheme, tutorialStep.targetZone)}」货架`,
          targetRect.x + targetRect.w / 2,
          targetRect.y + 180,
          PAL.gold,
          38,
        );
        return;
      }
    }

    // 1. 投放到磅秤（L24+ 超重件）
    if (g.hasOverweight && inRect(p, SCALE_STATION_RECT)) {
      const wr = g.weigh(id);
      const sx = SCALE_STATION_RECT.x + SCALE_STATION_RECT.w / 2;
      const sy = SCALE_STATION_RECT.y + 40;
      if (wr.ok) return;
      if (wr.reason === 'scale_busy') {
        g.releaseToBelt(id);
        this.pushFloat('磅秤使用中', sx, sy, PAL.gold, 38);
      } else {
        g.releaseToBelt(id);
        this.pushFloat('仅限超重件', sx, sy, PAL.inkSoft, 36);
      }
      return;
    }

    // 2. 投放到异常箱（L42+ 退货件）
    if (g.hasReturn && inRect(p, RETURN_BIN_RECT)) {
      const rr = g.disposeReturn(id);
      const rx = RETURN_BIN_RECT.x + RETURN_BIN_RECT.w / 2;
      const ry = RETURN_BIN_RECT.y + 40;
      if (rr.accepted) {
        this.pushFloat(`+${rr.gain}`, rx+148, ry-44, PAL.flow, 36);
      } else {
        g.releaseToBelt(id);
        this.pushFloat('不是退货件', rx, ry, PAL.danger, 40);
      }
      return;
    }

    // 3. 货架区外松手 = 取消投放（含一次性进度缓冲）
    if (p.y < BELT_BOTTOM) {
      g.releaseToBelt(id);
      return;
    }
    const zi = hitZone(layout, p.x, p.y);
    if (zi < 0) {
      g.releaseToBelt(id);
      return;
    }

    const r = g.place(id, zi);
    const rect = layout.zones[zi];
    const fx = rect.x + rect.w / 2;
    if (r.accepted) {
      this.arrivals.set(id, released);
      // 仅当完成了当前时停教学目标件的上架（且非易碎二阶段等待缠泡泡纸）时才关闭教学，
      // 防止新装置首秀关第 1 件普通包裹提前关掉第 2 件新装置的时停教学！
      if (tutorialStep?.mode === 'drag' && id === tutorialStep.pkgId && g.level.tutorial !== 'fragile') {
        this.completeTutorial();
      }
      if (r.vip) {
        sfx.playVipPlace();
        this.spawnParticles(fx, rect.y + 210, 14);
        this.pushFloat(rect.w < 260 ? '+' + r.gain : 'VIP +' + r.gain, fx, rect.y + 300, PAL.gold, 38, zi);
      } else {
        sfx.playPlace(g.combo, Boolean(r.fast));
        if (r.fast) {
          this.spawnParticles(fx, rect.y + 210, 6);
          this.pushFloat(rect.w < 260 ? '+' + r.gain : '极速 +' + r.gain, fx, rect.y + 300, PAL.gold, 38, zi);
        } else {
          this.pushFloat('+' + r.gain, fx, rect.y + 300, PAL.secondary, 38, zi);
        }
      }
      this.consumePackEvents({ zone: zi, ...released });
    } else if (r.reason === 'wrong_zone') {
      sfx.playWrong();
      this.triggerShake(6, 0.16);
      this.pushFloat('放错了', fx, rect.y + 320, PAL.danger, 44);
    } else if (r.reason === 'locked') {
      sfx.playWrong();
      this.pushFloat('点货架缠泡泡纸', fx, rect.y + 320, PAL.danger, 36);
    } else if (r.reason === 'unrevealed') {
      this.pushFloat('先点击扫码', fx, rect.y + 320, PAL.gold, 40);
    } else if (r.reason === 'needs_weigh') {
      this.pushFloat('先拖到磅秤', fx, rect.y + 320, PAL.gold, 40);
    } else {
      this.pushFloat('空间不足', fx, rect.y + 320, PAL.inkSoft, 44);
    }
  }

  /** 系统取消手势：**只放回，不放置**。 */
  private onTouchCancel(e: EventTouch): void {
    if (this.finger === (e.getID() ?? -1)) this.interrupt();
  }

  private interrupt(): void {
    this.pressed = null;
    if (!this.dragging || !this.game) return;
    const id = this.dragging.id;
    this.returning.set(id, { ...heldCenter(this.dragging, this.down, this.original), born: this.now });
    const tutorialStep = this.resolveTutorialStep();
    this.dragging = null;
    this.clearDraggingNode();
    if ((tutorialStep?.mode === 'drag' || tutorialStep?.mode === 'drag_station') && id === tutorialStep.pkgId) {
      this.game.setDragging(id, false);
    } else {
      this.game.releaseToBelt(id);
    }
  }

  // ---------- 4. 暂停与道具流程 ----------

  private openPause(): void {
    const g = this.game;
    if (!g || !this.pauseOverlay) return;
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
    }
    this.pauseOverlay.open(g.mode, this.relaxTierLabel, {
      onResume: () => this.pauseOverlay?.close(),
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
    const badgeInfo = propBadgeInfo(kind, left, save.breathStock, canClaimFreeBreath(save));
    if (badgeInfo.mode === 'direct_stock') {
      this.applyPropAcquire(kind, 'stock');
      return;
    }
    if (badgeInfo.mode === 'direct_free') {
      this.applyPropAcquire(kind, 'free_daily');
      return;
    }

    this.propModal.open(kind, left, save, this.adQuota, {
      onCancel: () => this.propModal?.close(),
      onConfirm: (k, method) => {
        this.propModal?.close();
        this.applyPropAcquire(k, method);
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
      this.showToast('请点击要立即打包的非空货架');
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
          this.showToast('本局广告获取道具次数已用完');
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
      this.showToast('本局广告获取道具次数已用完');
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

    if (method === 'ad') {
      const adRes = this.adQuota.consume('prop');
      if (!adRes.ok) {
        this.showToast('本局广告获取道具次数已用完');
        return;
      }
    }

    const r = g.useProp('clear', zoneIndex);
    if (!r.ok) {
      this.showToast('清仓打包失败');
      return;
    }
    this.consumePackEvents();
    this.showToast('已清仓发货');
  }

  get mode(): Mode | null {
    return this.game?.mode ?? null;
  }
}
