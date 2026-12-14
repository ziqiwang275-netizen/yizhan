/**
 * 全局界面流程状态机（@ccclass('AppFlow')）：
 * 主界面 ⇄ 关卡选择 / 驿站升级 / 每日任务 / 7 日签到 / 包裹图鉴 → 局内 → 结算。
 */

import { _decorator, Component, Node } from 'cc';
import { getSortTheme, sortThemeForChapter } from '../core/categories';
import { buildDailyLeaderboard, buildDailyLevel, dailyRankTier } from '../core/daily';
import { Game } from '../core/game';
import {
  CHAPTER_CLEAR_PRAISE,
  CHAPTER_COUNT,
  MAX_STARS,
  RELAX_TIERS,
  TOTAL_LEVELS,
  chapterLevels,
  getLevel,
  getRelaxTier,
  relaxLevel,
} from '../core/levels';
import { NO_BUFFS, computeStationBuffs, type DailyTaskId, type FacilityId } from '../core/meta';
import type { Mode, Settlement } from '../core/types';
import { RunAdQuota } from '../platform/ad';
import { sfx } from '../platform/sfx';
import {
  CHAPTER_STARS,
  canCheckInToday,
  claimCheckIn,
  claimDailyTask,
  ensureDailyEndlessToday,
  grantBonusCash,
  grantChapterPraise,
  grantRunMetaRewards,
  hasAffordableFacilityUpgrade,
  hasClaimableDailyTask,
  highestUnlockedLevel,
  isChapterUnlocked,
  isUnlocked,
  loadSave,
  recordDailyEndless,
  recordRelax,
  recordResult,
  todayKey,
  totalStars,
  upgradeFacility,
  writeSave,
  type DailyEndlessSummary,
  type RunMetaRewardSummary,
  type SaveData,
} from '../platform/storage';
import { buildRoom, createCatWidget, drawSparkle, type CatWidget } from './art';
import { inRect, type Rect2D } from './coord';
import { GameView } from './GameView';
import { DESIGN_H, DESIGN_W } from './layout';
import {
  buildCheckInScreen,
  buildCodexScreen,
  buildDailyBoardScreen,
  buildTasksScreen,
  buildUpgradesScreen,
  drawResourceBar,
  type CodexFilter,
} from './MetaViews';
import {
  INK,
  OUTLINE,
  PAL,
  addGraphics,
  badge,
  drawButtonPanel,
  fillCircle,
  fillRect,
  makeLabel,
  makeNode,
  panel,
  star,
} from './style';
import { TapProxy } from './TapProxy';

const { ccclass } = _decorator;

const CHAPTER_NAMES = [
  '开业第一天',
  '小区熟了',
  '双十一',
  '年货节',
  '同城急送',
  '爆仓危机',
  '星夜大促',
  '全城闪送',
  '跨年狂潮',
  '驿站之巅',
];

type Screen =
  | 'home'
  | 'levels'
  | 'dailyBoard'
  | 'game'
  | 'settle'
  | 'upgrades'
  | 'tasks'
  | 'checkin'
  | 'codex';

interface MenuButton {
  rect: Rect2D;
  disabled?: boolean;
  action: () => void;
}

@ccclass('AppFlow')
export class AppFlow extends Component {
  private appRoot: Node | null = null;
  private save: SaveData = loadSave();
  private current: Screen = 'home';
  private mode: Mode = 'challenge';
  private chapter = 1;
  private relaxTier = 'easy';
  private lastLevelId = 1;
  private lastResult: Settlement | null = null;
  private lastMetaReward: RunMetaRewardSummary | null = null;
  private lastDailySummary: DailyEndlessSummary | null = null;
  private lastSettleMode: Mode = 'challenge';
  private lastAdQuota: RunAdQuota | null = null;
  private lastDoubleClaimed = false;
  private lastNewRecord = false;
  private settleBanner: string | null = null;

  // 局外界面临时 UI 状态
  private metaToast: string | null = null;
  private codexFilter: CodexFilter = 'all';
  private codexPage = 0;
  private codexSelectedId: string | null = null;

  private screenNode: Node | null = null;
  private view: GameView | null = null;
  private homeCat: CatWidget | null = null;
  private homeTime = 0;

  begin(appRoot: Node): void {
    this.appRoot = appRoot;
    this.save = loadSave();
    this.relaxTier = this.save.relax.lastTier || 'easy';
    this.chapter = Math.min(CHAPTER_COUNT, Math.ceil(highestUnlockedLevel(this.save) / 10));
    this.showHome();
  }

  override update(dt: number): void {
    if (this.current === 'home' && this.homeCat) {
      this.homeTime += Math.min(0.05, Math.max(0, dt));
      this.homeCat.redraw('idle', this.homeTime);
    }
  }

  // ---------- 界面切换 ----------

  private clearScreen(): void {
    this.view = null;
    this.homeCat = null;
    if (this.screenNode) {
      this.screenNode.destroy();
      this.screenNode = null;
    }
  }

  private newScreen(name: string): Node {
    this.clearScreen();
    this.screenNode = makeNode(name, this.node);
    return this.screenNode;
  }

  // ---------- 1. 主界面（含资源栏 + 局外 4 入口） ----------

  private showHome(): void {
    this.current = 'home';
    this.homeTime = 0;
    this.metaToast = null;
    const root = this.newScreen('home');
    buildRoom(root, 'menu');

    const gNode = makeNode('homeUi', root);
    const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
    const buttons: MenuButton[] = [];

    // 顶部资源栏：钞票 / 好评 / 星章
    drawResourceBar(root, g, this.save, 28);

    // 星夜急便屋霓虹灯笼大招牌 + 金框双星芒 + 暖金副标题丝带
    panel(g, 126, 194, DESIGN_W - 252, 186, {
      fill: PAL.primary,
      shade: PAL.primaryDark,
      light: '#FF98AD',
      r: 38,
      lw: OUTLINE,
      shadow: 12,
      gloss: true,
    });
    panel(g, 146, 212, DESIGN_W - 292, 150, {
      fill: '#FFF7E6',
      shade: '#FBE3BA',
      r: 26,
      lw: 4.5,
      shadow: 0,
    });
    drawSparkle(g, 174, 236, 19, PAL.gold);
    drawSparkle(g, DESIGN_W - 174, 242, 16, '#52E0FF');
    makeLabel(root, '驿站不慌', DESIGN_W / 2, 286, 122, PAL.primary, { lw: 18 });

    panel(g, 224, 386, DESIGN_W - 448, 62, {
      fill: PAL.gold,
      shade: PAL.goldDark,
      light: '#FFF0A8',
      r: 31,
      lw: 5,
      shadow: 5,
      gloss: true,
    });
    makeLabel(root, '星夜急便屋 · 凑满整列打包发货', DESIGN_W / 2, 417, 30, INK);

    // 吉祥物店长「阿柴」
    this.homeCat = createCatWidget(root, DESIGN_W / 2, 668, 0.88);

    makeLabel(root, '选择模式', DESIGN_W / 2, 912, 34, PAL.white, { lw: 9 });

    const todayStr = todayKey();
    const dailyBundle = buildDailyLevel(todayStr);
    const dailyRec = ensureDailyEndlessToday(this.save);
    const dailyBoard = buildDailyLeaderboard(todayStr, dailyRec.bestScore, dailyRec.bestDuration, dailyRec.bestCombo);
    const dailyBadge = dailyBoard.playerRank
      ? `今日第 ${dailyBoard.playerRank} 名`
      : `种子 ${dailyBundle.seedTag}`;
    const latestId = highestUnlockedLevel(this.save);
    const upgradeInfo = hasAffordableFacilityUpgrade(this.save);

    const modes: Array<{
      m: Mode;
      icon: string;
      label: string;
      desc: string;
      y: number;
      tag?: string;
    }> = [
      { m: 'challenge', icon: '⏱', label: '挑战模式', desc: `${CHAPTER_COUNT} 章 ${TOTAL_LEVELS} 关 · 片区+品类归类 · 7 大装置`, y: 954 },
      {
        m: 'daily',
        icon: '🔥',
        label: '每日无尽爆单',
        desc: `今日「${dailyBundle.theme.title}」· 固定种子全服同台冲榜`,
        y: 1134,
        tag: dailyBadge,
      },
      { m: 'relax', icon: '☕', label: '解压模式', desc: '无关卡 · 不计时 · 不会失败 · 3 档节奏', y: 1314 },
    ];
    for (const item of modes) {
      const rect: Rect2D = { x: 120, y: item.y, w: 840, h: 156 };
      const active = this.mode === item.m;
      const variant = item.m === 'daily' && !active ? 'accent' : active ? 'primary' : 'secondary';
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, variant);
      const isFilled = variant !== 'secondary';
      makeLabel(root, item.icon, rect.x + 74, item.y + 78, 50, isFilled ? PAL.white : INK);
      makeLabel(root, item.label, DESIGN_W / 2 + 6, item.y + 54, 40, isFilled ? PAL.white : INK, {
        lw: isFilled ? 7 : 0,
      });
      makeLabel(
        root,
        item.desc,
        DESIGN_W / 2 + 12,
        item.y + 110,
        23,
        isFilled ? '#FFF3DE' : PAL.inkSoft,
      );
      if (item.tag) {
        panel(g, rect.x + rect.w - 208, item.y + 18, 186, 40, {
          fill: PAL.gold,
          shade: PAL.goldDark,
          r: 20,
          lw: 3.5,
          shadow: 3,
        });
        makeLabel(root, item.tag, rect.x + rect.w - 115, item.y + 38, 21, INK);
      }
      buttons.push({
        rect,
        action: () => {
          if (item.m === 'relax') {
            this.startRelax();
          } else if (item.m === 'daily') {
            this.mode = 'daily';
            this.showDailyBoard();
          } else {
            this.mode = 'challenge';
            this.chapter = Math.min(CHAPTER_COUNT, Math.ceil(latestId / 10));
            this.showLevels();
          }
        },
      });
    }

    const startRect: Rect2D = { x: 240, y: 1516, w: 600, h: 120 };
    drawButtonPanel(g, startRect.x, startRect.y, startRect.w, startRect.h, 'primary');
    const startText =
      this.mode === 'relax'
        ? '☕ 开始解压分拣'
        : this.mode === 'daily'
          ? '🔥 进入今日爆单'
          : latestId > 1 || Boolean(this.save.records[1])
            ? `▶ 继续第 ${latestId} 关`
            : '▶ 开始第 1 关';
    makeLabel(root, startText, DESIGN_W / 2, startRect.y + 60, 42, PAL.white, { lw: 9 });
    buttons.push({
      rect: startRect,
      action: () => {
        if (this.mode === 'relax') this.startRelax();
        else if (this.mode === 'daily') this.showDailyBoard();
        else this.startLevel(latestId);
      },
    });

    // 底部局外循环导航栏（升级 / 图鉴 / 任务 / 签到）
    const dockItems: Array<{ icon: string; label: string; redDot?: boolean; act: () => void }> = [
      { icon: '🔧', label: '驿站升级', redDot: upgradeInfo.affordable, act: () => this.showUpgrades() },
      { icon: '📖', label: '包裹图鉴', act: () => this.showCodex() },
      { icon: '📋', label: '每日任务', redDot: hasClaimableDailyTask(this.save), act: () => this.showTasks() },
      { icon: '📅', label: '每日签到', redDot: canCheckInToday(this.save), act: () => this.showCheckIn() },
    ];
    const dockW = 228;
    const dockH = 166;
    const dockGap = 24;
    const dockStartX = (DESIGN_W - (dockItems.length * dockW + (dockItems.length - 1) * dockGap)) / 2;
    const dockY = 1890;

    dockItems.forEach((d, i) => {
      const rect: Rect2D = { x: dockStartX + i * (dockW + dockGap), y: dockY, w: dockW, h: dockH };
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, 'secondary');
      makeLabel(root, d.icon, rect.x + dockW / 2, dockY + 62, 56, INK);
      makeLabel(root, d.label, rect.x + dockW / 2, dockY + 128, 28, INK);
      if (d.redDot) {
        fillCircle(g, rect.x + dockW - 26, dockY + 26, 14, PAL.danger);
      }
      buttons.push({ rect, action: d.act });
    });

    const stars = totalStars(this.save);
    makeLabel(
      root,
      `累计星章 ${stars}/${MAX_STARS} · 图鉴 ${this.save.codexUnlocked.length}/30`,
      DESIGN_W / 2,
      2130,
      28,
      PAL.white,
      { lw: 8 },
    );

    this.bindMenuTap(root, buttons);
  }

  // ---------- 局外界面：升级 / 任务 / 签到 / 图鉴 ----------

  private showUpgrades(): void {
    this.current = 'upgrades';
    const root = this.newScreen('upgrades');
    const buttons = buildUpgradesScreen(
      root,
      this.save,
      this.metaToast,
      (id: FacilityId) => {
        const res = upgradeFacility(this.save, id);
        this.metaToast = res.ok
          ? `升级成功！已升至 Lv.${res.newLevel}（消耗 ${res.cost} 钞票）`
          : res.reason === 'max_level'
            ? '该设施已升至满级'
            : '钞票不足，多玩几局或领每日任务吧！';
        this.showUpgrades();
      },
      () => this.showHome(),
    );
    this.bindMenuTap(root, buttons);
  }

  private showTasks(): void {
    this.current = 'tasks';
    const root = this.newScreen('tasks');
    const buttons = buildTasksScreen(
      root,
      this.save,
      this.metaToast,
      (id: DailyTaskId) => {
        const reward = claimDailyTask(this.save, id);
        if (reward > 0) this.metaToast = `领取成功！钞票 +${reward}`;
        this.showTasks();
      },
      () => {
        this.metaToast = null;
        this.showCheckIn();
      },
      () => this.showHome(),
    );
    this.bindMenuTap(root, buttons);
  }

  private showCheckIn(): void {
    this.current = 'checkin';
    const root = this.newScreen('checkin');
    const buttons = buildCheckInScreen(
      root,
      this.save,
      this.metaToast,
      () => {
        const rw = claimCheckIn(this.save);
        if (rw) this.metaToast = `签到成功！获得 ${rw.label}`;
        this.showCheckIn();
      },
      () => this.showHome(),
    );
    this.bindMenuTap(root, buttons);
  }

  private showCodex(): void {
    this.current = 'codex';
    const root = this.newScreen('codex');
    const buttons = buildCodexScreen(
      root,
      this.save,
      this.codexFilter,
      this.codexPage,
      this.codexSelectedId,
      (f) => {
        this.codexFilter = f;
        this.codexPage = 0;
        this.codexSelectedId = null;
        this.showCodex();
      },
      (p) => {
        this.codexPage = p;
        this.codexSelectedId = null;
        this.showCodex();
      },
      (id) => {
        this.codexSelectedId = id;
        this.showCodex();
      },
      () => this.showHome(),
    );
    this.bindMenuTap(root, buttons);
  }

  private showDailyBoard(): void {
    this.current = 'dailyBoard';
    const root = this.newScreen('dailyBoard');
    const buttons = buildDailyBoardScreen(
      root,
      this.save,
      () => this.startDaily(),
      () => this.showHome(),
    );
    this.bindMenuTap(root, buttons);
  }

  // ---------- 2. 关卡选择（10 章 99 关） ----------

  private showLevels(): void {
    this.current = 'levels';
    const root = this.newScreen('levels');
    buildRoom(root, 'menu');

    const gNode = makeNode('levelsUi', root);
    const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
    const buttons: MenuButton[] = [];

    const ch = this.chapter;
    const chOpen = isChapterUnlocked(this.save, ch);
    const stars = totalStars(this.save);

    makeLabel(root, `第 ${ch} 章 · ${CHAPTER_NAMES[ch - 1]}`, DESIGN_W / 2, 108, 52, PAL.white, {
      lw: 12,
    });

    const chTheme = getSortTheme(sortThemeForChapter(ch));
    panel(g, DESIGN_W / 2 - 205, 168, 410, 58, {
      fill: chTheme.subItemMode ? PAL.flow : chTheme.id === 'promo' ? PAL.secondaryDark : PAL.primary,
      shade: chTheme.subItemMode ? PAL.flowDark : chTheme.id === 'promo' ? '#0B7A60' : PAL.primaryDark,
      r: 22,
      lw: 5,
      shadow: 5,
    });
    makeLabel(root, `${chTheme.badge} · 星章 ${stars}`, DESIGN_W / 2, 197, 25, PAL.white, { lw: 6 });

    const prevRect: Rect2D = { x: 40, y: 168, w: 140, h: 58 };
    const nextRect: Rect2D = { x: DESIGN_W - 180, y: 168, w: 140, h: 58 };
    drawButtonPanel(g, prevRect.x, prevRect.y, prevRect.w, prevRect.h, ch > 1 ? 'secondary' : 'disabled');
    makeLabel(root, '‹ 上章', prevRect.x + 70, prevRect.y + 29, 26, ch > 1 ? INK : '#A79C90');
    buttons.push({
      rect: prevRect,
      disabled: ch <= 1,
      action: () => {
        this.chapter = ch - 1;
        this.showLevels();
      },
    });

    drawButtonPanel(
      g,
      nextRect.x,
      nextRect.y,
      nextRect.w,
      nextRect.h,
      ch < CHAPTER_COUNT ? 'secondary' : 'disabled',
    );
    makeLabel(root, '下章 ›', nextRect.x + 70, nextRect.y + 29, 26, ch < CHAPTER_COUNT ? INK : '#A79C90');
    buttons.push({
      rect: nextRect,
      disabled: ch >= CHAPTER_COUNT,
      action: () => {
        this.chapter = ch + 1;
        this.showLevels();
      },
    });

    const levels = chapterLevels(ch);
    const cardW = 460;
    const cardH = 200;
    const gapX = 60;
    const gapY = 30;
    const startX = (DESIGN_W - (2 * cardW + gapX)) / 2;
    const startY = 266;

    levels.forEach((lv, i) => {
      // 第 10 章共 9 关：最后 1 关（第 99 关终极总 Boss）横跨双列居中展示，突出终章仪式感
      const isFinalWide = i === levels.length - 1 && levels.length % 2 === 1;
      const col2 = i % 2;
      const row = Math.floor(i / 2);
      const x = isFinalWide ? startX : startX + col2 * (cardW + gapX);
      const y = startY + row * (cardH + gapY);
      const w = isFinalWide ? 2 * cardW + gapX : cardW;
      const unlocked = chOpen && isUnlocked(this.save, lv.id);
      const rec = this.save.records[lv.id];

      panel(g, x, y, w, cardH, {
        fill: unlocked ? (isFinalWide ? PAL.gold : PAL.cardboard) : '#383E6B',
        shade: unlocked ? (isFinalWide ? PAL.goldDark : PAL.cardboardShade) : '#272C52',
        light: unlocked ? (isFinalWide ? '#FFF4B8' : PAL.cardboardLight) : '#4F578F',
        r: 26,
        lw: OUTLINE,
        shadow: 9,
        hi: 0.22,
        lo: 0.14,
        gloss: unlocked,
      });
      // 右侧评级柔和虚线分隔
      for (let dy = y + 26; dy < y + cardH - 24; dy += 20) {
        fillRect(g, x + w - 196, dy, 4, 10, unlocked ? PAL.white : '#6C73A8', 135);
      }

      makeLabel(root, `${lv.id}`, x + 56, y + 66, 72, unlocked ? PAL.white : '#8F96C4', { lw: 12 });
      const tag =
        isFinalWide
          ? '👑 终极总 Boss'
          : lv.type === 'tutorial'
            ? '教学'
            : lv.type === 'rush'
              ? '冲分'
              : lv.type === 'boss'
                ? 'Boss'
                : '普通';
      makeLabel(root, `${tag} · ${lv.duration}s`, x + 36, y + 138, 23, unlocked ? INK : '#B6BDE6', {
        align: 'left',
      });
      makeLabel(root, `目标 ${lv.targetScore}`, x + 36, y + 172, 23, unlocked ? INK : '#B6BDE6', {
        align: 'left',
      });

      if (rec) {
        const gFill = rec.grade === 'S' ? PAL.gold : rec.grade === 'A' ? PAL.primary : PAL.secondary;
        const gx = x + w - 96;
        const gy = y + 74;
        badge(g, gx, gy, 46, gFill, { lw: 5, shadow: 5, light: PAL.white });
        makeLabel(root, rec.grade, gx, gy + 2, 52, PAL.white, { lw: 9 });
        for (let k = 0; k < 3; k++) {
          star(g, x + w - 140 + k * 40, y + 158, 17, k < rec.stars);
        }
      } else if (!unlocked) {
        makeLabel(root, chOpen ? '未解锁' : '章节未解锁', x + w - 110, y + 78, 25, '#B6BDE6');
      }

      if (unlocked) {
        buttons.push({
          rect: { x, y, w, h: cardH },
          action: () => this.startLevel(lv.id),
        });
      }
    });

    if (!chOpen) {
      makeLabel(
        root,
        `需累计 ${CHAPTER_STARS[ch - 1]} 星章解锁本章（当前 ${stars}）`,
        DESIGN_W / 2,
        DESIGN_H - 190,
        30,
        PAL.danger,
        { lw: 9 },
      );
    }

    const backRect: Rect2D = { x: 340, y: DESIGN_H - 130, w: 400, h: 100 };
    drawButtonPanel(g, backRect.x, backRect.y, backRect.w, backRect.h, 'secondary');
    makeLabel(root, '返回主界面', DESIGN_W / 2, backRect.y + 50, 36, INK);
    buttons.push({ rect: backRect, action: () => this.showHome() });

    this.bindMenuTap(root, buttons);
  }

  // ---------- 3. 局内（注入驿站设施增益） ----------

  private startLevel(id: number): void {
    const level = getLevel(id);
    if (!level) return;
    this.mode = 'challenge';
    this.lastLevelId = id;
    this.chapter = level.chapter;
    const buffs = computeStationBuffs(this.save.facilities);
    this.beginGame(new Game(level, (Date.now() % 100000) + id + 1, 'challenge', buffs), id);
  }

  private startRelax(): void {
    this.mode = 'relax';
    this.relaxTier = this.save.relax.lastTier || 'easy';
    this.beginGame(new Game(relaxLevel(this.relaxTier), Date.now() % 100000, 'relax'), 0);
  }

  private startDaily(): void {
    this.mode = 'daily';
    const bundle = buildDailyLevel(todayKey());
    // 每日无尽爆单榜采用公平竞技（NO_BUFFS + 当日固定种子）
    this.beginGame(new Game(bundle.level, bundle.seed, 'daily', NO_BUFFS), bundle.level.id);
  }

  private beginGame(game: Game, levelId: number): void {
    this.current = 'game';
    const root = this.newScreen('game');
    const view = root.addComponent(GameView);
    this.view = view;
    const tierLabel = getRelaxTier(this.relaxTier).label;

    view.beginGame(this.appRoot!, game, this.save, tierLabel, {
      onFinish: (adQuota) => this.finish(game, levelId, adQuota),
      onRestart: () => {
        if (game.mode === 'relax') this.startRelax();
        else if (game.mode === 'daily') this.startDaily();
        else this.startLevel(levelId);
      },
      onExitToLevels: () => {
        if (game.mode === 'daily') this.showDailyBoard();
        else this.showLevels();
      },
      onSwitchRelaxTier: () => {
        const idx = RELAX_TIERS.findIndex((t) => t.key === this.relaxTier);
        this.relaxTier = RELAX_TIERS[(idx + 1) % RELAX_TIERS.length].key;
        this.save.relax.lastTier = this.relaxTier;
        writeSave(this.save);
        this.startRelax();
      },
    });
  }

  // ---------- 4. 结算（发放钞票 / 图鉴好评 / 每日任务进度 / 章节首通好评 / 每日无尽榜） ----------

  private finish(game: Game, levelId: number, adQuota: RunAdQuota): void {
    const s = game.settlement;
    if (!s) return;
    this.lastResult = s;
    this.lastMetaReward = null;
    this.lastDailySummary = null;
    this.lastSettleMode = game.mode;
    this.lastAdQuota = adQuota;
    this.lastDoubleClaimed = false;
    this.settleBanner = null;
    this.lastNewRecord = false;

    if (game.mode === 'relax') {
      recordRelax(this.save, s.packs, s.placed, this.relaxTier);
    } else if (game.mode === 'daily') {
      const ds = recordDailyEndless(this.save, s, game.encounteredKinds);
      this.lastDailySummary = ds;
      this.lastNewRecord = ds.isNewDailyBest;
      const banners: string[] = [];
      if (ds.isNewAllTimeBest) banners.push('👑 刷新个人历史最高分！');
      else if (ds.isNewDailyBest) banners.push('🏆 刷新今日无尽爆单最佳！');
      if (ds.unlockedCodex.length > 0) {
        const names = ds.unlockedCodex.map((e) => e.name).join('、');
        banners.push(`新图鉴「${names}」好评 +${ds.praiseFromCodex}`);
      }
      if (banners.length > 0) this.settleBanner = banners.join(' · ');
    } else {
      if (s.cleared) {
        this.lastNewRecord = recordResult(this.save, levelId, s.grade, s.stars, s.score);
      }
      const ch = getLevel(levelId)?.chapter ?? 1;
      const metaRw = grantRunMetaRewards(this.save, ch, levelId, s, game.encounteredKinds);
      this.lastMetaReward = metaRw;

      const banners: string[] = [];
      const granted = grantChapterPraise(this.save, CHAPTER_CLEAR_PRAISE);
      if (granted > 0) banners.push(`章节首通好评 +${granted * CHAPTER_CLEAR_PRAISE}`);
      if (metaRw.unlockedCodex.length > 0) {
        const names = metaRw.unlockedCodex.map((e) => e.name).join('、');
        banners.push(`新图鉴「${names}」好评 +${metaRw.praiseFromCodex}`);
      }
      if (banners.length > 0) this.settleBanner = banners.join(' · ');
    }
    this.showSettle(game.mode === 'relax');
  }

  private showSettle(relax: boolean): void {
    if (this.lastSettleMode === 'daily') {
      this.showDailySettle();
      return;
    }
    this.current = 'settle';
    const s = this.lastResult;
    if (!s) return;
    const root = this.newScreen('settle');
    buildRoom(root, 'menu');

    const gNode = makeNode('settleUi', root);
    const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
    const buttons: MenuButton[] = [];

    if (this.settleBanner) {
      makeLabel(root, this.settleBanner, DESIGN_W / 2, 92, 28, PAL.gold, { lw: 8 });
    }

    makeLabel(
      root,
      relax ? '整理完成' : s.failed ? '爆仓了' : '本关结束',
      DESIGN_W / 2,
      176,
      70,
      s.failed ? PAL.danger : PAL.white,
      { lw: 14 },
    );

    if (!relax) {
      const gFill =
        s.grade === 'S' ? PAL.gold : s.grade === 'A' ? PAL.primary : s.grade === 'B' ? PAL.secondary : '#B8ADA2';
      badge(g, DESIGN_W / 2, 425, 155, gFill, { lw: 10, shadow: 12, light: PAL.white });
      makeLabel(root, s.grade, DESIGN_W / 2, 432, 206, PAL.white, { lw: 18 });

      for (let k = 0; k < 3; k++) {
        star(g, DESIGN_W / 2 - 110 + k * 110, 646, 42, k < s.stars);
      }

      const verdict = s.cleared ? '通关' : s.failed ? '溢出满格，未通关' : '未达 B 线，未通关';
      makeLabel(root, verdict, DESIGN_W / 2, 734, 40, s.cleared ? PAL.secondary : PAL.danger, { lw: 10 });

      if (this.lastMetaReward) {
        makeLabel(
          root,
          `获得 💵 ${this.lastMetaReward.cashEarned} 钞票（总计 ${this.save.cash}）`,
          DESIGN_W / 2,
          792,
          32,
          PAL.gold,
          { lw: 8 },
        );
      }

      if (this.lastNewRecord) {
        makeLabel(root, '刷新最佳成绩！', DESIGN_W / 2, 846, 30, PAL.white, { lw: 8 });
      } else if (!s.cleared) {
        let hint: string;
        if (s.failed) {
          const remain = Math.max(1, Math.ceil((getLevel(this.lastLevelId)?.duration ?? 60) - s.duration));
          hint = `再坚持 ${remain} 秒就能通关`;
        } else if (s.packsNeeded > 0) {
          hint = `再打包 ${s.packsNeeded} 次即可通关`;
        } else {
          hint = `还差 ${s.shortfall} 分`;
        }
        makeLabel(root, hint, DESIGN_W / 2, 848, 32, PAL.gold, { lw: 8 });
      }

      const rate = getLevel(this.lastLevelId)?.clearRate;
      if (rate !== undefined) {
        const pct = Math.round(rate * 100);
        makeLabel(
          root,
          `本关通关率 ${pct}%`,
          DESIGN_W / 2,
          898,
          28,
          pct <= 40 ? PAL.danger : pct <= 70 ? PAL.gold : PAL.secondary,
          { lw: 8 },
        );
      }
    }

    const rows: Array<[string, string]> = [
      ['得分', `${s.score}`],
      ['打包得分', `${s.packScore}`],
      ['放置得分', `${s.placeScore}`],
      ['打包次数', `${s.packs}`],
      ['最高打包链', `${s.maxChain}`],
      ['最高连击', `${s.maxCombo}`],
      ['上架 / VIP', `${s.placed} 件 · 👑 ${s.vipPlaced ?? 0}`],
      ['放错 / 弹回', `${s.wrong} / ${s.rejected}`],
      ['溢出次数', `${s.overflow}`],
      ['道具使用', `喘息 ${s.propsUsed.breath} · 清仓 ${s.propsUsed.clear} · 帮手 ${s.propsUsed.helper}`],
      ['用时', `${s.duration.toFixed(1)}s`],
    ];
    const upgradeInfo = !relax ? hasAffordableFacilityUpgrade(this.save) : null;
    const compactSettle = Boolean(upgradeInfo?.affordable);
    const panelY = relax ? 290 : compactSettle ? 936 : 940;
    const rowH = compactSettle ? 46 : 54;
    const panelPad = compactSettle ? 44 : 56;
    panel(g, 140, panelY, DESIGN_W - 280, rows.length * rowH + panelPad, {
      fill: PAL.paper,
      shade: '#F0E8FA',
      r: 26,
      lw: OUTLINE,
      shadow: 10,
      lo: 0.05,
    });
    let y = panelY + (compactSettle ? 42 : 52);
    const rowFont = compactSettle ? 28 : 30;
    for (const [k, v] of rows) {
      makeLabel(root, k, 200, y, rowFont, PAL.inkSoft, { align: 'left' });
      makeLabel(root, v, DESIGN_W - 200, y, rowFont, INK, { align: 'right' });
      y += rowH;
    }

    const nextId = this.lastLevelId + 1;
    const nextLevel = getLevel(nextId);
    const canNext = !relax && s.cleared && !!nextLevel && isUnlocked(this.save, nextId);
    const nextChapterLocked = !relax && s.cleared && !!nextLevel && !isUnlocked(this.save, nextId);
    const finishedAllCampaign = !relax && s.cleared && !nextLevel;
    const canDouble =
      !relax &&
      Boolean(this.lastMetaReward && this.lastMetaReward.cashEarned > 0) &&
      !this.lastDoubleClaimed &&
      Boolean(this.lastAdQuota?.canUse('double'));

    const hintY = compactSettle ? 1516 : 1598;
    if (nextChapterLocked && nextLevel) {
      const needStars = CHAPTER_STARS[nextLevel.chapter - 1] ?? 0;
      const gapStars = Math.max(1, needStars - totalStars(this.save));
      makeLabel(
        root,
        `⭐ 再攒 ${gapStars} 颗星章即可解锁第 ${nextLevel.chapter} 章！`,
        DESIGN_W / 2,
        hintY,
        25,
        PAL.gold,
        { lw: 7 },
      );
    } else if (finishedAllCampaign) {
      makeLabel(
        root,
        '🎉 恭喜通关全部 99 关！去每日无尽爆单榜冲击巅峰吧！',
        DESIGN_W / 2,
        hintY,
        25,
        PAL.gold,
        { lw: 7 },
      );
    }

    const btnDefs: Array<{
      label: string;
      y: number;
      variant: 'primary' | 'secondary' | 'accent';
      h: number;
      fontSize?: number;
      act: () => void;
    }> = [];

    if (relax) {
      btnDefs.push({ label: '再来一次', y: 1680, variant: 'primary', h: 116, act: () => this.startRelax() });
      btnDefs.push({ label: '返回主界面', y: 1830, variant: 'secondary', h: 104, act: () => this.showHome() });
    } else {
      let btnY = compactSettle ? 1546 : 1624;
      const gap = compactSettle ? 14 : 16;
      if (canDouble && this.lastMetaReward) {
        const bonus = this.lastMetaReward.cashEarned;
        const h = compactSettle ? 96 : 108;
        btnDefs.push({
          label: `📺 看广告钞票 ×2（再领 +${bonus} 💵）`,
          y: btnY,
          variant: 'accent',
          h,
          fontSize: 31,
          act: () => {
            const adRes = this.lastAdQuota?.consume('double');
            if (adRes?.ok) {
              grantBonusCash(this.save, bonus);
              this.lastDoubleClaimed = true;
              sfx.playProp();
              this.settleBanner = `📺 双倍钞票已到账！额外获得 +${bonus} 钞票`;
              this.showSettle(false);
            }
          },
        });
        btnY += h + gap;
      }
      if (canNext) {
        const h = compactSettle ? 98 : 112;
        btnDefs.push({
          label: `下一关（第 ${nextId} 关）`,
          y: btnY,
          variant: 'primary',
          h,
          act: () => this.startLevel(nextId),
        });
        btnY += h + gap;
      } else if (finishedAllCampaign) {
        const h = compactSettle ? 98 : 112;
        btnDefs.push({
          label: '🔥 前往每日无尽爆单榜',
          y: btnY,
          variant: 'primary',
          h,
          act: () => this.showDailyBoard(),
        });
        btnY += h + gap;
      }
      if (upgradeInfo?.affordable && upgradeInfo.cheapestName) {
        const h = 92;
        btnDefs.push({
          label: `🔧 够升「${upgradeInfo.cheapestName}」💵${upgradeInfo.cheapestCost} · 去强化 ›`,
          y: btnY,
          variant: 'accent',
          h,
          fontSize: 29,
          act: () => {
            this.metaToast = null;
            this.showUpgrades();
          },
        });
        btnY += h + gap;
      }
      const replayH = compactSettle ? 88 : 102;
      btnDefs.push({
        label: '重玩本关',
        y: btnY,
        variant: !canNext && !finishedAllCampaign ? 'primary' : 'secondary',
        h: replayH,
        act: () => this.startLevel(this.lastLevelId),
      });
      btnY += replayH + gap;
      btnDefs.push({
        label: '返回关卡列表',
        y: btnY,
        variant: 'secondary',
        h: compactSettle ? 84 : 96,
        act: () => this.showLevels(),
      });
    }

    for (const b of btnDefs) {
      const rect: Rect2D = { x: 200, y: b.y, w: 680, h: b.h };
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, b.variant);
      const isFilled = b.variant !== 'secondary';
      const fs = b.fontSize ?? (isFilled ? 35 : 34);
      makeLabel(root, b.label, DESIGN_W / 2, rect.y + rect.h / 2, fs, isFilled ? PAL.white : INK, {
        lw: isFilled ? 8 : 0,
      });
      buttons.push({ rect, action: b.act });
    }

    if (relax) {
      makeLabel(
        root,
        `累计整理 ${this.save.relax.totalPacks} 次打包 · 共 ${this.save.relax.sessions} 次进入`,
        DESIGN_W / 2,
        DESIGN_H - 120,
        28,
        PAL.white,
        { lw: 8 },
      );
    } else {
      const level = getLevel(this.lastLevelId);
      if (level) {
        makeLabel(
          root,
          `目标分 ${level.targetScore} · S 线 ${Math.round(level.targetScore * 1.5)} · B 线 ${Math.round(level.targetScore * 0.6)}`,
          DESIGN_W / 2,
          DESIGN_H - 110,
          26,
          PAL.white,
          { lw: 8 },
        );
      }
    }

    this.bindMenuTap(root, buttons);
  }

  /** 每日固定种子无尽爆单专属结算页（段位徽章 + 今日实时排名 + 冲榜分差 + 看广告双倍钞票）。 */
  private showDailySettle(): void {
    this.current = 'settle';
    const s = this.lastResult;
    const ds = this.lastDailySummary;
    if (!s || !ds) return;

    const root = this.newScreen('dailySettle');
    buildRoom(root, 'menu');
    const gNode = makeNode('dailySettleUi', root);
    const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
    const buttons: MenuButton[] = [];

    const todayRec = ensureDailyEndlessToday(this.save);
    const board = buildDailyLeaderboard(ds.dateKey, todayRec.bestScore, todayRec.bestDuration, todayRec.bestCombo);
    const tier = dailyRankTier(s.score);

    if (this.settleBanner) {
      makeLabel(root, this.settleBanner, DESIGN_W / 2, 86, 28, PAL.gold, { lw: 8 });
    }

    makeLabel(root, '🔥 每日爆单结算', DESIGN_W / 2, 166, 66, PAL.gold, { lw: 14 });
    makeLabel(
      root,
      `${ds.dateKey} · 种子 ${board.seedTag} · 存活 ${s.duration.toFixed(1)}s`,
      DESIGN_W / 2,
      236,
      26,
      PAL.white,
      { lw: 7 },
    );

    // 居中段位与分数大勋章
    badge(g, DESIGN_W / 2, 412, 134, PAL.primary, { lw: 10, shadow: 12, light: '#FF9AB0' });
    badge(g, DESIGN_W / 2, 412, 114, '#232852', { lw: 4, shadow: 0 });
    makeLabel(root, tier.icon, DESIGN_W / 2, 368, 72, PAL.gold);
    makeLabel(root, `${s.score}`, DESIGN_W / 2, 446, 56, PAL.white, { lw: 10 });
    makeLabel(root, tier.name, DESIGN_W / 2, 578, 38, tier.color, { lw: 9 });

    // 今日实时排名与冲榜差值钩子
    const rankLine = board.playerRank
      ? `🏆 今日榜第 ${board.playerRank} 名 · 超越 ${board.beatPercent}% 店长`
      : '继续加油，冲击今日前十！';
    makeLabel(root, rankLine, DESIGN_W / 2, 642, 34, PAL.white, { lw: 8 });

    const gapLine =
      board.playerRank === 1
        ? '👑 你已登顶今日星夜急便屋榜首！'
        : board.nextRankName
          ? `距离前一名「${board.nextRankName}」仅差 ${board.gapToNext} 分！`
          : `今日最佳：${ds.todayBest} 分`;
    makeLabel(root, gapLine, DESIGN_W / 2, 696, 28, PAL.gold, { lw: 7 });

    makeLabel(
      root,
      `获得 💵 ${ds.cashEarned} 钞票（总计 ${this.save.cash}）`,
      DESIGN_W / 2,
      752,
      30,
      PAL.secondary,
      { lw: 8 },
    );

    // 详细战绩面板
    const rows: Array<[string, string]> = [
      ['本局得分', `${s.score}`],
      ['今日最佳', `${ds.todayBest}`],
      ['个人历史最高', `${ds.allTimeBest}`],
      ['打包次数 / 最高链', `${s.packs} 次 · ×${s.maxChain}`],
      ['最高连击', `${s.maxCombo}`],
      ['上架 / VIP 万能件', `${s.placed} 件 · 👑 ${s.vipPlaced ?? 0}`],
      ['存活时长', `${s.duration.toFixed(1)}s`],
      ['今日挑战次数', `第 ${ds.attemptsToday} 次`],
    ];
    const panelY = 804;
    const rowH = 56;
    panel(g, 120, panelY, DESIGN_W - 240, rows.length * rowH + 56, {
      fill: PAL.paper,
      shade: '#F0E8FA',
      r: 26,
      lw: OUTLINE,
      shadow: 10,
      lo: 0.05,
    });
    let y = panelY + 52;
    for (const [k, v] of rows) {
      makeLabel(root, k, 180, y, 30, PAL.inkSoft, { align: 'left' });
      makeLabel(root, v, DESIGN_W - 180, y, 30, INK, { align: 'right' });
      y += rowH;
    }

    const canDouble =
      ds.cashEarned > 0 && !this.lastDoubleClaimed && Boolean(this.lastAdQuota?.canUse('double'));
    const upgradeInfo = hasAffordableFacilityUpgrade(this.save);
    const compactDaily = upgradeInfo.affordable;
    const btnDefs: Array<{
      label: string;
      y: number;
      variant: 'primary' | 'secondary' | 'accent';
      h: number;
      fontSize?: number;
      act: () => void;
    }> = [];

    let btnY = compactDaily ? 1344 : 1360;
    const gap = compactDaily ? 16 : 20;
    if (canDouble) {
      const bonus = ds.cashEarned;
      const h = compactDaily ? 104 : 112;
      btnDefs.push({
        label: `📺 看广告钞票 ×2（再领 +${bonus} 💵）`,
        y: btnY,
        variant: 'accent',
        h,
        fontSize: 32,
        act: () => {
          const adRes = this.lastAdQuota?.consume('double');
          if (adRes?.ok) {
            grantBonusCash(this.save, bonus);
            this.lastDoubleClaimed = true;
            sfx.playProp();
            this.settleBanner = `📺 双倍钞票已到账！额外获得 +${bonus} 钞票`;
            this.showDailySettle();
          }
        },
      });
      btnY += h + gap;
    }

    const againH = compactDaily ? 110 : 120;
    btnDefs.push({
      label: '🔥 再战今日（同种子冲榜）',
      y: btnY,
      variant: 'primary',
      h: againH,
      act: () => this.startDaily(),
    });
    btnY += againH + gap;

    if (upgradeInfo.affordable && upgradeInfo.cheapestName) {
      const h = 96;
      btnDefs.push({
        label: `🔧 够升「${upgradeInfo.cheapestName}」💵${upgradeInfo.cheapestCost} · 去强化 ›`,
        y: btnY,
        variant: 'accent',
        h,
        fontSize: 30,
        act: () => {
          this.metaToast = null;
          this.showUpgrades();
        },
      });
      btnY += h + gap;
    }

    const boardH = compactDaily ? 98 : 108;
    btnDefs.push({
      label: '🏆 查看今日完整爆单榜',
      y: btnY,
      variant: 'secondary',
      h: boardH,
      act: () => this.showDailyBoard(),
    });
    btnY += boardH + gap;

    btnDefs.push({
      label: '返回主界面',
      y: btnY,
      variant: 'secondary',
      h: compactDaily ? 94 : 102,
      act: () => this.showHome(),
    });

    for (const b of btnDefs) {
      const rect: Rect2D = { x: 180, y: b.y, w: 720, h: b.h };
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, b.variant);
      const isFilled = b.variant !== 'secondary';
      const fs = b.fontSize ?? (isFilled ? 36 : 34);
      makeLabel(root, b.label, DESIGN_W / 2, rect.y + rect.h / 2, fs, isFilled ? PAL.white : INK, {
        lw: isFilled ? 8 : 0,
      });
      buttons.push({ rect, action: b.act });
    }

    this.bindMenuTap(root, buttons);
  }

  // ---------- 触摸代理 ----------

  private bindMenuTap(root: Node, buttons: MenuButton[]): void {
    const comp = root.getComponent(TapProxy) ?? root.addComponent(TapProxy);
    comp.appRoot = this.appRoot;
    comp.handler = (p) => {
      for (const b of buttons) {
        if (b.disabled) continue;
        if (inRect(p, b.rect)) {
          b.action();
          return;
        }
      }
    };
  }

  get gameView(): GameView | null {
    return this.view;
  }

  get screen(): Screen {
    return this.current;
  }
}
