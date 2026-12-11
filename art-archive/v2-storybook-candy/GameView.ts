/**
 * 局内主视图（@ccclass('GameView')）。
 *
 * 完整实现局内闭环与卡通表现，并彻底消除旧版骨架的运行时缺陷：
 * 1. 统一设计稿坐标系（`coord.ts` + `touchToDesign`），拖拽/投放/点击热区精准对齐
 * 2. 零节点泄漏：货架招牌、状态文字、堆叠包裹、道具角标、橘猫「旺财」、HUD 均常驻复用
 * 3. 完整闭环：动态 HUD + 暂停菜单（含解压 3 档节奏）+ 道具获取弹窗 + 新手引导 + 飞箱 + 飘字 + 自动过期 Toast
 * 4. 严格锁定 70 项单测规则：`hitZone` 校验 y、`releaseToBelt` 一次性缓冲、`TOUCH_CANCEL` 只放回、拖拽状态自愈
 */

import { _decorator, Component, EventTouch, Graphics, Input, input, Node, Vec3 } from 'cc';
import { Game } from '../core/game';
import { BREATH_PRICE, PROP_LIMIT } from '../core/levels';
import { canPack, isLocked, isWrapping, occupiedSlots, packageSlots } from '../core/shelf';
import type { Mode, PropKind, Zone } from '../core/types';
import { RunAdQuota } from '../platform/ad';
import { sfx } from '../platform/sfx';
import {
  buyBreath,
  canClaimFreeBreath,
  claimFreeBreath,
  consumeBreath,
  type SaveData,
} from '../platform/storage';
import {
  buildRoom,
  createBoxNode,
  createCatWidget,
  createPackFlyNode,
  drawConveyorGraphics,
  drawFlowArrow,
  drawGlowCircle,
  drawGlowRoundRect,
  drawPropIcon,
  drawReturnBin,
  drawScaleStation,
  drawShelfFrame,
  drawSparkle,
  drawSpotlightMask,
  shelfStackMetrics,
  updateBoxOverlay,
  type CatMood,
  type CatWidget,
} from './art';
import { inRect } from './coord';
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
  beltX,
  computeLayout,
  hitZone,
  propButtons,
  zoneLabel,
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

interface ZoneViewState {
  node: Node;
  graphics: Graphics;
  itemsLayer: Node;
  statusText: LabelHandle;
  urgeText: LabelHandle;
  itemNodes: Map<number, { node: Node; wrapped: boolean }>;
  lastRenderKey: string;
}

interface PropCardState {
  key: PropKind;
  bgGraphics: Graphics;
  badgeText: LabelHandle;
  lastLeft: number;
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
  private beltGraphics: Graphics | null = null;
  private beltStatusText: LabelHandle | null = null;
  private funcLayer: Node | null = null;
  private funcSummaryText: LabelHandle | null = null;
  private scaleGraphics: Graphics | null = null;
  private scaleStatusText: LabelHandle | null = null;
  private returnGraphics: Graphics | null = null;
  private returnCountText: LabelHandle | null = null;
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
  private dragNode: Node | null = null;
  private dragPkgId = -1;

  // 交互与时序状态
  private dragging: { id: number; x: number; y: number } | null = null;
  private pickingClear: { pendingMethod: PropAcquireMethod } | null = null;
  private tutorialDone = false;
  private seenPackEvents = 0;
  private seenLogs = 0;
  private toastBorn = -999;
  private lastSummaryKey = '';
  private lastStalled = false;
  private lastInFlow = false;
  private lastRushActive = false;
  private lastOverflow = 0;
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
    this.tutorialDone = game.level.tutorial === undefined;
    this.seenPackEvents = 0;
    this.seenLogs = 0;
    this.packFlash.clear();
    this.particles = [];
    this.lastSummaryKey = '';
    this.lastStalled = false;
    this.lastInFlow = false;
    this.lastRushActive = false;
    this.lastOverflow = 0;
    this.shakeLeft = 0;
    this.shakeAmp = 0;
    this.toastBorn = -999;
    this.now = 0;
    this.beltAnimTime = 0;
    this.node.setPosition(new Vec3(0, 0, 0));

    this.buildLayers();
  }

  override onLoad(): void {
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  override onDestroy(): void {
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }

  override update(dt: number): void {
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout) return;

    const clampedDt = Math.min(0.05, Math.max(0, dt));
    const modalFrozen =
      (this.pauseOverlay?.visible ?? false) ||
      (this.propModal?.visible ?? false) ||
      (this.reviveOverlay?.visible ?? false);
    const tutorialStep = modalFrozen ? null : this.resolveTutorialStep();
    const tutorialPaused = tutorialStep !== null;

    if (!modalFrozen) {
      // 动画时钟在教学时停期间照常推进，让亮光圈脉冲与引导箭头保持流畅
      this.now += clampedDt;
    }

    if (!modalFrozen && !tutorialPaused) {
      if (!g.stalled) this.beltAnimTime += clampedDt;
      // 拖拽状态自愈：若包裹已不在传送带则清理拖拽态
      if (this.dragging && !g.belt.some((p) => p.id === this.dragging!.id)) {
        this.clearDraggingNode();
        this.dragging = null;
      }

      g.update(clampedDt);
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

      if (g.phase === 'settled') {
        if (g.canRevive && this.adQuota.canUse('revive') && this.reviveOverlay) {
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
    this.syncStations();
    this.syncHudAndFunc();
    this.syncPackFlys();
    this.syncFloats();
    this.syncFx(clampedDt, tutorialPaused);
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
    this.scaleGraphics = null;
    this.scaleStatusText = null;
    this.returnGraphics = null;
    this.returnCountText = null;

    const g = this.game!;
    const layout = this.layout!;

    // 背景（元气暖阳卡通室内场景；双传送带关卡自动隐藏上墙小物防遮挡）
    buildRoom(this.node, g.beltCount === 2 ? 'game_dual' : 'game');

    // 货架层
    this.shelfLayer = makeNode('shelves', this.node);
    this.buildShelves(g, layout);

    // 传送带层（提示文字放在最下条传送带左下空旷墙面，避开墙面海报）
    this.beltLayer = makeNode('belt', this.node);
    const beltBg = makeNode('beltBg', this.beltLayer);
    this.beltGraphics = addGraphics(beltBg, DESIGN_W, 560);
    drawConveyorGraphics(this.beltGraphics, layout, false, 0);
    const lastBeltY = layout.beltYs[layout.beltYs.length - 1];
    const tipY = layout.beltYs.length === 2 ? lastBeltY + 104 : lastBeltY + 132;
    this.beltStatusText = makeLabel(this.beltLayer, '← 末端溢出', 60, tipY, 24, INK, {
      name: 'beltTip',
      align: 'left',
    });

    // 功能区与道具栏层
    this.funcLayer = makeNode('func', this.node);
    this.buildFuncArea(g);

    // 吉祥物「旺财」（挑战模式右下角缩小避让道具栏，解压模式放大）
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
      '⚡ 顺手狂热 ×2 · 泡泡纸加速 ×2',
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
    for (const zone of game.zones) {
      const rect = layout.zones[zone.index];
      const n = makeNode(`zone${zone.index}`, this.shelfLayer!, rect.x, rect.y);
      const gr = addGraphics(n, rect.w + 24, rect.h + 24);
      // 常驻招牌（匹配分区主题色）、状态文字、催件标签与包裹子容器
      const theme = zoneTheme(zone.index);
      makeLabel(n, `${zoneLabel(zone.index)} 区`, rect.w / 2, 54, 46, theme.accentDark, { name: 'sign' });
      const statusText = makeLabel(n, '', rect.w / 2, 146, 24, INK, { name: 'status' });
      const urgeText = makeLabel(n, '催件中', rect.w / 2, rect.h - 14, 22, PAL.secondaryDark, {
        name: 'urge',
      });
      urgeText.node.active = false;
      const itemsLayer = makeNode('items', n, 0, 0);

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
    const gr = addGraphics(bgNode, DESIGN_W, DESIGN_H - FUNC_TOP + 20);
    // 清爽白桦木 × 晴空蓝饰边服务柜台
    panel(gr, 0, FUNC_TOP, DESIGN_W, DESIGN_H - FUNC_TOP, {
      fill: '#F5E8D5',
      shade: '#E0CBAF',
      light: '#FFF9F0',
      r: 0,
      lw: 0,
      shadow: 0,
      hi: 0.08,
      lo: 0.24,
    });
    // 纯白台面沿口 + 晴空细饰线
    fillRoundRect(gr, 0, FUNC_TOP, DESIGN_W, 24, 0, PAL.white);
    fillRoundRect(gr, 0, FUNC_TOP + 16, DESIGN_W, 6, 0, PAL.sky, 170);
    fillRoundRect(gr, 0, FUNC_TOP + 24, DESIGN_W, 10, 0, INK, 34);
    fillRoundRect(gr, 0, FUNC_TOP - 3, DESIGN_W, 6, 0, INK);
    fillRoundRect(gr, 0, FUNC_TOP + 23, DESIGN_W, 4, 0, INK, 165);

    const hasStations = game.hasOverweight || game.hasReturn;
    if (hasStations) {
      // 有磅秤/异常箱的关卡：顶部压缩为一行摘要，腾出 FUNC_TOP+46..194 给装置投放台
      this.funcSummaryText = makeLabel(this.funcLayer!, '', DESIGN_W / 2, FUNC_TOP + 24, 23, INK, {
        name: 'summary',
      });

      if (game.hasOverweight) {
        const sNode = makeNode('scaleStation', this.funcLayer!, SCALE_STATION_RECT.x, SCALE_STATION_RECT.y);
        this.scaleGraphics = addGraphics(sNode, SCALE_STATION_RECT.w + 16, SCALE_STATION_RECT.h + 16);
        makeLabel(sNode, '⚖️ 磅秤', SCALE_STATION_RECT.w / 2, 42, 34, INK, { name: 'scaleTitle' });
        this.scaleStatusText = makeLabel(sNode, '拖入超重件称重（0.8s）', SCALE_STATION_RECT.w / 2, 86, 23, PAL.inkSoft, {
          name: 'scaleStatus',
        });
        drawScaleStation(this.scaleGraphics, SCALE_STATION_RECT, null, false);
      }

      if (game.hasReturn) {
        const rNode = makeNode('returnBin', this.funcLayer!, RETURN_BIN_RECT.x, RETURN_BIN_RECT.y);
        this.returnGraphics = addGraphics(rNode, RETURN_BIN_RECT.w + 16, RETURN_BIN_RECT.h + 16);
        makeLabel(rNode, '📦 异常箱', RETURN_BIN_RECT.w / 2, 42, 34, INK, { name: 'returnTitle' });
        this.returnCountText = makeLabel(rNode, '拖入退货件（已处理 0）', RETURN_BIN_RECT.w / 2, 88, 23, PAL.inkSoft, {
          name: 'returnCount',
        });
        drawReturnBin(this.returnGraphics, RETURN_BIN_RECT, false);
      }
    } else {
      panel(gr, 60, FUNC_TOP + 42, DESIGN_W - 120, 82, {
        fill: PAL.white,
        shade: '#E6EFF7',
        light: PAL.white,
        r: 24,
        lw: 5,
        shadow: 5,
        gloss: true,
      });
      this.funcSummaryText = makeLabel(this.funcLayer!, '', DESIGN_W / 2, FUNC_TOP + 83, 30, INK, {
        name: 'summary',
      });
      const hintText = game.hasObscured
        ? '点击遮挡件扫码显形 · 凑满整列打包发货'
        : '凑满整列 → 打包发货；连续打包倍率递增';
      makeLabel(this.funcLayer!, hintText, DESIGN_W / 2, FUNC_TOP + 168, 24, PAL.inkSoft, {
        name: 'hint',
      });
    }

    if (game.mode !== 'relax') {
      for (const b of propButtons()) {
        const cardNode = makeNode(`prop_${b.key}`, this.funcLayer!, b.x, b.y);
        const cardG = addGraphics(cardNode, b.w + 16, b.h + 16);
        makeLabel(cardNode, PROP_LABEL[b.key], b.w / 2, 114, 32, INK, { name: 'name' });
        makeLabel(cardNode, PROP_DESC[b.key], b.w / 2, 152, 22, PAL.inkSoft, { name: 'desc' });
        const badgeText = makeLabel(cardNode, '', b.w - 38, 34, 26, PAL.white, {
          name: 'count',
          lw: 4,
        });
        this.propCards.push({ key: b.key, bgGraphics: cardG, badgeText, lastLeft: -1 });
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
    this.toastNode = makeNode('toast', this.node, DESIGN_W / 2, BELT_BOTTOM + 60);
    const g = addGraphics(this.toastNode, 760, 88);
    panel(g, -360, -38, 720, 76, { fill: INK, shade: '#2A1A0E', r: 24, lw: 0, shadow: 6 });
    this.toastText = makeLabel(this.toastNode, '', 0, 0, 30, PAL.white, { name: 'toastLabel' });
    this.toastNode.active = false;
  }

  // ---------- 2. 每帧按需同步（零泄漏） ----------

  private syncBelt(): void {
    const g = this.game!;
    const layout = this.layout!;

    // 动态斜纹传送带（教学时停期间 beltAnimTime 冻结，爆单高峰切换炽热橙金箭头）
    if (this.beltGraphics) {
      drawConveyorGraphics(this.beltGraphics, layout, g.stalled, this.beltAnimTime, g.rushActive);
    }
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
        const node = createBoxNode(this.beltLayer!, `pkg_${pkg.id}`, pkg, pkgSize, 1);
        entry = { node, revealed: pkg.revealed };
        this.beltPkgNodes.set(pkg.id, entry);
      }
      entry.node.active = true;
      const by = layout.beltYs[pkg.belt] ?? layout.beltY;
      // 临近末端溢出（≥72%）包裹急促抖动，放大紧迫感
      const dangerJitter =
        !g.stalled && pkg.progress >= 0.72 ? Math.sin(this.now * 42 + pkg.id) * 5 : 0;
      setDesignPos(entry.node, beltX(pkg.progress) + dangerJitter, by);
      updateBoxOverlay(entry.node, pkg, pkgSize);
    }

    for (const [id, entry] of this.beltPkgNodes) {
      if (!alive.has(id)) {
        entry.node.destroy();
        this.beltPkgNodes.delete(id);
      }
    }

    this.syncDragged();
  }

  /** 同步磅秤称重进度与异常箱高亮/计数。 */
  private syncStations(): void {
    const g = this.game!;
    const dragPkg = this.dragging ? g.belt.find((p) => p.id === this.dragging!.id) : null;

    if (this.scaleGraphics && this.scaleStatusText) {
      const hoverScale =
        this.dragging !== null &&
        dragPkg?.kind === 'overweight' &&
        inRect({ x: this.dragging.x, y: this.dragging.y }, SCALE_STATION_RECT);
      drawScaleStation(this.scaleGraphics, SCALE_STATION_RECT, g.scaleSlot, hoverScale);
      if (g.scaleSlot) {
        const targetName = zoneLabel(g.scaleSlot.pkg.zone);
        this.scaleStatusText.label.string =
          g.scaleSlot.timeLeft > 0
            ? `称重中… ${g.scaleSlot.timeLeft.toFixed(1)}s`
            : `等待「${targetName}」区解锁`;
        this.scaleStatusText.label.color = col(PAL.secondaryDark);
      } else {
        this.scaleStatusText.label.string = '拖入超重件称重（0.8s）';
        this.scaleStatusText.label.color = col(PAL.inkSoft);
      }
    }

    if (this.returnGraphics && this.returnCountText) {
      const hoverRet =
        this.dragging !== null &&
        dragPkg?.kind === 'return' &&
        inRect({ x: this.dragging.x, y: this.dragging.y }, RETURN_BIN_RECT);
      drawReturnBin(this.returnGraphics, RETURN_BIN_RECT, hoverRet);
      this.returnCountText.label.string = `拖入退货件（已处理 ${g.returnsHandled}）`;
    }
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
      this.dragNode = createBoxNode(this.dragLayer!, 'dragPkg', pkg, ICON, 1);
      setNodeAlpha(this.dragNode, 0.94);
      this.dragPkgId = pkg.id;
    }
    setDesignPos(this.dragNode, d.x, d.y);
    updateBoxOverlay(this.dragNode, pkg, ICON);
  }

  private clearDraggingNode(): void {
    if (this.dragNode) {
      this.dragNode.destroy();
      this.dragNode = null;
      this.dragPkgId = -1;
    }
  }

  private syncShelves(): void {
    const g = this.game!;
    const layout = this.layout!;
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
      const highlight =
        this.pickingClear && zone.items.length > 0
          ? PAL.flow
          : hoverZone === zone.index
            ? PAL.gold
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
      const renderKey = `${itemsSig}|${locked ? 1 : 0}|${wrapTick}|${urged ? 1 : 0}|${Math.round(flashVal * 20)}|${lockedHintColor ?? ''}|${pulseTick}`;
      if (renderKey === zv.lastRenderKey) continue;
      zv.lastRenderKey = renderKey;

      // 1. 重绘货架木框、进度点、缠泡泡纸进度条与差 1 件预热金光
      drawShelfFrame(zv.graphics, zone, rect, flashVal, lockedHintColor, almostPulse);

      // 2. 更新常驻状态文字
      if (locked) {
        if (wrapping) {
          zv.statusText.label.string = `缠泡泡纸… ${wrapLeft.toFixed(1)}s`;
          zv.statusText.label.color = col(PAL.secondaryDark);
        } else {
          zv.statusText.label.string = '易碎 · 点此缠泡泡纸';
          zv.statusText.label.color = col(PAL.danger);
        }
      } else if (ready) {
        zv.statusText.label.string = '打包！';
        zv.statusText.label.color = col(PAL.secondaryDark);
      } else if (almostFull) {
        zv.statusText.label.string = '✨ 差 1 件爆！';
        zv.statusText.label.color = col(PAL.primaryDark);
      } else {
        zv.statusText.label.string = `还差 ${Math.max(0, zone.slots - used)} 件`;
        zv.statusText.label.color = col(INK);
      }
      zv.urgeText.node.active = urged;

      // 3. 差异化同步堆叠包裹节点（只增删变化或加固状态改变的包裹）
      this.syncZoneItemNodes(zv, zone, rect);
    }
  }

  private syncZoneItemNodes(zv: ZoneViewState, zone: Zone, rect: Layout['zones'][number]): void {
    const { rowH, bottom } = shelfStackMetrics(rect, zone.slots);
    const boxSize = Math.min(ICON, rect.w - 56, rowH - 12);
    const alive = new Set<number>();

    let usedH = 0;
    for (const item of zone.items) {
      alive.add(item.id);
      const slots = packageSlots(item);
      const h = rowH * slots;
      const cy = bottom - usedH - h / 2;
      const wrapped = Boolean(item.wrapped);
      let entry = zv.itemNodes.get(item.id);
      if (!entry || entry.wrapped !== wrapped) {
        if (entry) entry.node.destroy();
        const node = createBoxNode(zv.itemsLayer, `shelfPkg_${item.id}`, item, boxSize, slots);
        entry = { node, wrapped };
        zv.itemNodes.set(item.id, entry);
      }
      setDesignPos(entry.node, rect.w / 2, cy);
      usedH += h;
    }

    for (const [id, entry] of zv.itemNodes) {
      if (!alive.has(id)) {
        entry.node.destroy();
        zv.itemNodes.delete(id);
      }
    }
  }

  private syncHudAndFunc(): void {
    const g = this.game!;
    this.hud?.sync(g, this.now);

    const summaryKey = `${g.packs}|${g.placed}|${this.relaxTierLabel}`;
    if (this.funcSummaryText && summaryKey !== this.lastSummaryKey) {
      this.lastSummaryKey = summaryKey;
      this.funcSummaryText.label.string =
        g.mode === 'relax'
          ? `解压 · ${g.level.label ?? this.relaxTierLabel} · 打包 ${g.packs} 次 · 已上架 ${g.placed} 件`
          : `第 ${g.level.id} 关 · 挑战 · 打包 ${g.packs} 次 · 已上架 ${g.placed} 件`;
    }

    for (const card of this.propCards) {
      const left = g.propLeft(card.key);
      if (left === card.lastLeft) continue;
      card.lastLeft = left;
      const usable = left > 0;
      const b = propButtons().find((item) => item.key === card.key)!;
      card.bgGraphics.clear();
      const tint =
        card.key === 'breath'
          ? { fill: '#EBFBF6', shade: '#CBEFE4', badge: PAL.secondary }
          : card.key === 'clear'
            ? { fill: '#FFF9E8', shade: '#F4E2B6', badge: PAL.primary }
            : { fill: '#EDF6FF', shade: '#CCE3FA', badge: PAL.sky };
      panel(card.bgGraphics, 0, 0, b.w, b.h, {
        fill: usable ? tint.fill : '#E3DCD4',
        shade: usable ? tint.shade : '#CEC5BA',
        light: usable ? PAL.white : undefined,
        r: 28,
        lw: OUTLINE,
        shadow: 8,
        gloss: usable,
      });
      drawPropIcon(card.bgGraphics, card.key, b.w / 2, 56, usable);
      badge(card.bgGraphics, b.w - 38, 34, 25, usable ? tint.badge : '#B5A898', {
        lw: 4,
        shadow: 3,
        light: usable ? PAL.white : undefined,
      });
      card.badgeText.label.string = `${left}`;
    }
  }

  private consumePackEvents(): void {
    const g = this.game!;
    const layout = this.layout!;
    while (this.seenPackEvents < g.packEvents.length) {
      const ev = g.packEvents[this.seenPackEvents++];
      this.packFlash.set(ev.zone, this.now);
      const rect = layout.zones[ev.zone];
      const cx = rect.x + rect.w / 2;

      // 飞箱动画（连锁越高飞箱越多！）
      const startY = rect.y + rect.h - 120;
      const flyNode = createPackFlyNode(this.animLayer!);
      setDesignPos(flyNode, cx, startY);
      this.packFlys.push({ node: flyNode, zone: ev.zone, born: this.now, startX: cx, startY });

      // 打包爽感三件套：彩纸星芒爆发 + 轻度弹性震屏 + 升调和弦音效
      this.spawnParticles(cx, rect.y + rect.h * 0.48, 12 + Math.min(ev.chain, 5) * 3);
      this.triggerShake(4 + Math.min(ev.chain, 4) * 1.8, 0.22);
      sfx.playPack(ev.chain);

      // 分级连锁爽感横幅飘字
      const prefix = CHAIN_CALLOUTS[Math.min(ev.chain, CHAIN_CALLOUTS.length - 1)] || '打包';
      const fontSize = ev.chain >= 3 ? 50 : ev.chain === 2 ? 46 : 42;
      this.pushFloat(`${prefix} +${ev.gain}`, cx, rect.y + 240 + (ev.zone % 2) * 76, PAL.gold, fontSize, ev.zone);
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
    if (!g || g.mode !== 'challenge' || tutorialPaused || this.pickingClear) return null;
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
    const nextParticles: ConfettiParticle[] = [];
    for (const pt of this.particles) {
      const age = this.now - pt.born;
      if (age >= pt.life) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 960 * dt;
      const r = pt.size * (1 - age / pt.life);
      if (r > 1.5) drawSparkle(gr, pt.x, pt.y, r, pt.color);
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
        const yOff = g.alert ? HUD_H + 92 : HUD_H + 62;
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
    if (this.dragging) {
      this.dragging = null;
      this.clearDraggingNode();
    }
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
    });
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
    const handle = makeLabel(this.floatLayer!, text, x, y, size, color, { lw: 8 });
    this.floats.push({ node: handle.node, born: this.now, startX: x, startY: y, zone });
  }

  private syncFloats(): void {
    const keep: FloatItem[] = [];
    for (const f of this.floats) {
      const age = this.now - f.born;
      if (age > 1.1) {
        f.node.destroy();
        continue;
      }
      const t = age / 1.1;
      setDesignPos(f.node, f.startX, f.startY - t * 130);
      setNodeAlpha(f.node, 1 - t * t);
      keep.push(f);
    }
    this.floats = keep;
  }

  private syncPackFlys(): void {
    const keep: PackFlyAnim[] = [];
    for (const a of this.packFlys) {
      const age = this.now - a.born;
      if (age >= 0.7) {
        a.node.destroy();
        continue;
      }
      const t = age / 0.7;
      setDesignPos(a.node, a.startX, a.startY - t * 520);
      const s = 1 + t * 0.3;
      a.node.setScale(new Vec3(s, s, 1));
      setNodeAlpha(a.node, 1 - t);
      keep.push(a);
    }
    this.packFlys = keep;
  }

  /** 解析当前应触发的时停教学步骤；返回 null 表示正常游玩不时停。 */
  private resolveTutorialStep(): ActiveTutorialStep | null {
    const g = this.game;
    if (!g || g.phase !== 'playing' || this.tutorialDone || !g.level.tutorial) return null;

    // 1) 第 1 关拖拽教学：首件包裹滚动进带后时停
    if (g.level.tutorial === 'drag') {
      const pkg =
        (this.dragging ? g.belt.find((p) => p.id === this.dragging!.id) : null) ??
        g.belt.find((p) => p.progress >= 0.16);
      if (!pkg) return null;
      const zName = zoneLabel(pkg.zone);
      return {
        mode: 'drag',
        pkgId: pkg.id,
        targetZone: pkg.zone,
        badge: '⏸ 新手教学 · 时间已暂停',
        title: `把亮圈包裹拖到「${zName}」区货架`,
        sub: '松手即可上架，放满整列就能打包发货！',
      };
    }

    // 2) 第 2 关打包教学：首件包裹进带后时停
    if (g.level.tutorial === 'pack') {
      const pkg =
        (this.dragging ? g.belt.find((p) => p.id === this.dragging!.id) : null) ??
        g.belt.find((p) => p.progress >= 0.16);
      if (!pkg) return null;
      const zName = zoneLabel(pkg.zone);
      return {
        mode: 'drag',
        pkgId: pkg.id,
        targetZone: pkg.zone,
        badge: '⏸ 打包教学 · 时间已暂停',
        title: `拖到「${zName}」区，凑满整列立即打包！`,
        sub: '整列放满会自动打包清空并叠加高额连击倍率',
      };
    }

    // 3) 第 4 关易碎件两阶段时停教学
    if (g.level.tutorial === 'fragile') {
      // 阶段二（优先）：货架已被易碎件锁住且尚未缠泡泡纸 → 时停高亮货架引导点击
      const lockedZone = g.zones.find((z) => isLocked(z) && !isWrapping(z));
      if (lockedZone) {
        const zName = zoneLabel(lockedZone.index);
        return {
          mode: 'tap_shelf',
          targetZone: lockedZone.index,
          badge: '⏸ 易碎件教学 2/2 · 时间已暂停',
          title: `点击亮圈里的「${zName}」区货架缠泡泡纸！`,
          sub: '缠绕 0.4 秒加固解锁，若已满列会立刻整列打包发货',
        };
      }

      // 阶段一：易碎件滚动进带（或已被抓起）→ 时停引导拖上对应货架
      const fragilePkg =
        (this.dragging
          ? g.belt.find((p) => p.id === this.dragging!.id && p.kind === 'fragile')
          : null) ?? g.belt.find((p) => p.kind === 'fragile' && p.progress >= 0.16);
      if (fragilePkg) {
        const zName = zoneLabel(fragilePkg.zone);
        return {
          mode: 'drag',
          pkgId: fragilePkg.id,
          targetZone: fragilePkg.zone,
          badge: '⏸ 易碎件教学 1/2 · 时间已暂停',
          title: `先将「易碎件」拖到「${zName}」区货架`,
          sub: '易碎件很脆弱，上架后会暂时锁住该列货架',
        };
      }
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
        // 拖拽中：保留目标货架聚光窗与流动箭头，拖起包裹在 dragLayer 上保持 100% 透亮
        drawSpotlightMask(gr, [shelfHole], 132);
        drawGlowRoundRect(gr, target.x - 6, target.y - 6, target.w + 12, target.h + 12, 26, this.now);
        drawFlowArrow(
          gr,
          this.dragging!.x,
          this.dragging!.y + 44,
          target.x + target.w / 2,
          target.y + 230,
          this.now,
        );
      } else {
        // 待抓起：双聚光窗（亮圈包裹 + 目标货架）+ 脉冲亮光圈 + 流动引导箭头
        const px = beltX(pkg.progress);
        const py = layout.beltYs[pkg.belt] ?? layout.beltY;
        const parcelHole = { x: px - 94, y: py - 94, w: 188, h: 188 };
        drawSpotlightMask(gr, [parcelHole, shelfHole], 142);
        drawGlowCircle(gr, px, py, 86, this.now);
        drawGlowRoundRect(gr, target.x - 6, target.y - 6, target.w + 12, target.h + 12, 26, this.now);
        drawFlowArrow(gr, px, py + 80, target.x + target.w / 2, target.y + 230, this.now);
      }
    } else {
      // 点击货架缠泡泡纸：单聚光窗 + 整列金色亮框 + 精准覆盖易碎件的脉冲亮光圈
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
    this.tutorialTitleText.label.string = step.title;
    this.tutorialSubText.label.string = step.sub;
  }

  private syncCat(): void {
    const g = this.game!;
    if (!this.cat) return;
    const mood: CatMood =
      g.alert && g.mode === 'challenge'
        ? 'panic'
        : this.packFlys.length > 0
          ? 'happy'
          : 'idle';
    this.cat.redraw(mood, this.now);
  }

  showToast(text: string): void {
    if (!this.toastNode || !this.toastText) return;
    this.toastText.label.string = text;
    this.toastBorn = this.now;
    this.toastNode.active = true;
    setNodeAlpha(this.toastNode, 1);
  }

  private syncToast(): void {
    if (!this.toastNode || !this.toastNode.active) return;
    const age = this.now - this.toastBorn;
    if (age >= 2.2) {
      this.toastNode.active = false;
      return;
    }
    if (age > 1.7) {
      setNodeAlpha(this.toastNode, (2.2 - age) / 0.5);
    }
  }

  // ---------- 3. 触摸与交互 ----------

  private onTouchStart(e: EventTouch): void {
    const g = this.game;
    const layout = this.layout;
    if (!g || !layout) return;
    const p = touchToDesign(e, this.appRoot);

    // 顶层弹窗优先消费（复活弹窗在 phase === 'settled' 时打开，须先于 playing 校验）
    if (this.reviveOverlay?.handleTap(p)) return;
    if (this.pauseOverlay?.handleTap(p)) return;
    if (this.propModal?.handleTap(p)) return;
    if (g.phase !== 'playing') return;

    // 暂停按钮（时停教学期间同样允许打开暂停）
    if (inRect(p, PAUSE_BUTTON_RECT)) {
      this.openPause();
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
            this.tutorialDone = true;
            sfx.playBubbleWrap();
            this.pushFloat('🫧 缠泡泡纸…', rect.x + rect.w / 2, rect.y + 200, PAL.secondary, 40);
          }
        } else {
          this.showToast(`请点击亮圈里的「${zoneLabel(tutorialStep.targetZone)}」区货架缠泡泡纸`);
        }
        return;
      }

      const pkg = g.belt.find((item) => item.id === tutorialStep.pkgId);
      if (pkg) {
        const by = layout.beltYs[pkg.belt] ?? layout.beltY;
        const d = Math.hypot(p.x - beltX(pkg.progress), p.y - by);
        if (d <= ICON / 2 + 48) {
          g.setDragging(pkg.id, true);
          sfx.playGrab();
          this.dragging = { id: pkg.id, x: p.x, y: p.y };
          return;
        }
      }
      this.showToast(`请按住亮圈里的包裹，拖到「${zoneLabel(tutorialStep.targetZone)}」区`);
      return;
    }

    // 清仓选列模式
    if (this.pickingClear) {
      const zi = hitZone(layout, p.x, p.y);
      const pending = this.pickingClear;
      this.pickingClear = null;
      if (zi >= 0) {
        this.executeClearProp(zi, pending.pendingMethod);
      } else {
        this.showToast('已取消清仓');
      }
      return;
    }

    // 道具栏（仅挑战模式）
    if (g.mode !== 'relax') {
      for (const b of propButtons()) {
        if (inRect(p, b)) {
          this.onPropClick(b.key);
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
        if (g.level.tutorial === 'fragile') this.tutorialDone = true;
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
          sfx.playGrab();
          this.pushFloat('扫码中…', beltX(pkg.progress), best.y - 70, PAL.secondary, 34);
        }
        return;
      }
      g.setDragging(best.id, true);
      sfx.playGrab();
      this.dragging = { id: best.id, x: p.x, y: p.y };
    }
  }

  private onTouchMove(e: EventTouch): void {
    if (!this.dragging) return;
    const p = touchToDesign(e, this.appRoot);
    this.dragging.x = p.x;
    this.dragging.y = p.y;
  }

  private onTouchEnd(e: EventTouch): void {
    const g = this.game;
    const layout = this.layout;
    if (!this.dragging || !g || !layout) return;
    const p = touchToDesign(e, this.appRoot);
    const id = this.dragging.id;
    const tutorialStep = this.resolveTutorialStep();
    this.dragging = null;
    this.clearDraggingNode();

    // 教学时停拖拽阶段：若未投放到亮圈目标货架，原位放回传送带（不回退、不清连击、保持时停）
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
          `请拖到「${zoneLabel(tutorialStep.targetZone)}」区`,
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
      if (wr.ok) {
        this.pushFloat('称重中…', sx, sy, PAL.secondary, 40);
      } else if (wr.reason === 'scale_busy') {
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
        this.pushFloat(`退货 +${rr.gain}`, rx, ry, PAL.flow, 42);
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
      if (g.level.tutorial !== 'fragile') this.tutorialDone = true;
      sfx.playPlace(g.combo, Boolean(r.fast));
      if (r.fast) {
        this.spawnParticles(fx, rect.y + 150, 6);
        this.pushFloat(`⚡ 极速 +${r.gain}`, fx, rect.y + 120, PAL.gold, 44);
      } else {
        this.pushFloat(`+${r.gain}`, fx, rect.y + 120, PAL.secondary, 42);
      }
      this.consumePackEvents();
    } else if (r.reason === 'wrong_zone') {
      sfx.playWrong();
      this.triggerShake(6, 0.16);
      this.pushFloat('放错了', fx, rect.y + 120, PAL.danger, 44);
    } else if (r.reason === 'locked') {
      sfx.playWrong();
      this.pushFloat('点货架缠泡泡纸', fx, rect.y + 120, PAL.danger, 36);
    } else if (r.reason === 'unrevealed') {
      this.pushFloat('先点击扫码', fx, rect.y + 120, PAL.gold, 40);
    } else if (r.reason === 'needs_weigh') {
      this.pushFloat('先拖到磅秤', fx, rect.y + 120, PAL.gold, 40);
    } else {
      this.pushFloat('空间不足', fx, rect.y + 120, PAL.inkSoft, 44);
    }
  }

  /** 系统取消手势：**只放回，不放置**。 */
  private onTouchCancel(): void {
    if (!this.dragging || !this.game) return;
    const id = this.dragging.id;
    const tutorialStep = this.resolveTutorialStep();
    this.dragging = null;
    this.clearDraggingNode();
    if (tutorialStep?.mode === 'drag' && id === tutorialStep.pkgId) {
      this.game.setDragging(id, false);
    } else {
      this.game.releaseToBelt(id);
    }
  }

  // ---------- 4. 暂停与道具流程 ----------

  private openPause(): void {
    const g = this.game;
    if (!g || !this.pauseOverlay) return;
    // 打开暂停时如正在拖拽，先安全放回
    if (this.dragging) {
      g.releaseToBelt(this.dragging.id);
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
  }

  get mode(): Mode | null {
    return this.game?.mode ?? null;
  }
}
