/**
 * 全局界面流程状态机（@ccclass('AppFlow')）：
 * 主界面 ⇄ 关卡选择 / 驿站升级 / 每日任务 / 7 日签到 / 包裹图鉴 → 局内 → 结算。
 */

import { _decorator, Component, Node } from 'cc';
import { Game } from '../core/game';
import {
  CHAPTER_CLEAR_PRAISE,
  CHAPTER_COUNT,
  RELAX_TIERS,
  chapterLevels,
  getLevel,
  getRelaxTier,
  relaxLevel,
} from '../core/levels';
import { computeStationBuffs, type DailyTaskId, type FacilityId } from '../core/meta';
import type { Mode, Settlement } from '../core/types';
import { RunAdQuota } from '../platform/ad';
import { sfx } from '../platform/sfx';
import {
  CHAPTER_STARS,
  canCheckInToday,
  claimCheckIn,
  claimDailyTask,
  grantBonusCash,
  grantChapterPraise,
  grantRunMetaRewards,
  hasClaimableDailyTask,
  isChapterUnlocked,
  isUnlocked,
  loadSave,
  recordRelax,
  recordResult,
  totalStars,
  upgradeFacility,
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
  strokeRect,
} from './style';
import { TapProxy } from './TapProxy';

const { ccclass } = _decorator;

const CHAPTER_NAMES = ['开业第一天', '小区熟了', '双十一', '年货节', '同城急送', '爆仓危机'];

type Screen = 'home' | 'levels' | 'game' | 'settle' | 'upgrades' | 'tasks' | 'checkin' | 'codex';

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

    // 绘本风晴空糖果大招牌 + 闪光星芒 + 天蓝副标题丝带
    panel(g, 134, 198, DESIGN_W - 268, 178, {
      fill: PAL.white,
      shade: '#E4F0FB',
      light: PAL.white,
      r: 36,
      lw: OUTLINE,
      shadow: 10,
      gloss: true,
    });
    panel(g, 152, 214, DESIGN_W - 304, 146, {
      fill: '#FFF6E3',
      shade: '#FCE5BA',
      r: 26,
      lw: 4,
      shadow: 0,
    });
    drawSparkle(g, 176, 238, 18, PAL.gold);
    drawSparkle(g, DESIGN_W - 176, 244, 15, PAL.sky);
    makeLabel(root, '驿站不慌', DESIGN_W / 2, 286, 122, PAL.primary, { lw: 18 });

    panel(g, 250, 384, DESIGN_W - 500, 62, {
      fill: PAL.sky,
      shade: PAL.skyDark,
      light: '#98DAFF',
      r: 31,
      lw: 5,
      shadow: 5,
      gloss: true,
    });
    makeLabel(root, '凑满整列 · 打包发货', DESIGN_W / 2, 415, 34, PAL.white, { lw: 7 });

    // 吉祥物橘猫「旺财」
    this.homeCat = createCatWidget(root, DESIGN_W / 2, 700, 0.96);

    makeLabel(root, '选择模式', DESIGN_W / 2, 965, 36, PAL.white, { lw: 9 });

    const modes: Array<{ m: Mode; icon: string; label: string; desc: string; y: number }> = [
      { m: 'challenge', icon: '⏱', label: '挑战模式', desc: '60 关闯关 · 赚钞票升驿站 · 7 种装置', y: 1025 },
      { m: 'relax', icon: '☕', label: '解压模式', desc: '无关卡 · 不计时 · 不会失败 · 3 档节奏', y: 1215 },
    ];
    for (const item of modes) {
      const rect: Rect2D = { x: 140, y: item.y, w: 800, h: 162 };
      const active = this.mode === item.m;
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, active ? 'primary' : 'secondary');
      makeLabel(root, item.icon, rect.x + 76, item.y + 81, 52, active ? PAL.white : INK);
      makeLabel(root, item.label, DESIGN_W / 2 + 16, item.y + 56, 42, active ? PAL.white : INK, {
        lw: active ? 7 : 0,
      });
      makeLabel(root, item.desc, DESIGN_W / 2 + 16, item.y + 114, 24, active ? '#FFE9D6' : PAL.inkSoft);
      buttons.push({
        rect,
        action: () => {
          if (item.m === 'relax') {
            this.startRelax();
          } else {
            this.mode = 'challenge';
            this.showLevels();
          }
        },
      });
    }

    const startRect: Rect2D = { x: 240, y: 1435, w: 600, h: 128 };
    drawButtonPanel(g, startRect.x, startRect.y, startRect.w, startRect.h, 'primary');
    makeLabel(root, '开始分拣', DESIGN_W / 2, startRect.y + 64, 42, PAL.white, { lw: 9 });
    buttons.push({
      rect: startRect,
      action: () => {
        if (this.mode === 'relax') this.startRelax();
        else this.showLevels();
      },
    });

    // 底部局外循环导航栏（升级 / 图鉴 / 任务 / 签到）
    const dockItems: Array<{ icon: string; label: string; redDot?: boolean; act: () => void }> = [
      { icon: '🔧', label: '驿站升级', act: () => this.showUpgrades() },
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
      `累计星章 ${stars}/180 · 图鉴 ${this.save.codexUnlocked.length}/30`,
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

  // ---------- 2. 关卡选择（6 章 60 关） ----------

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

    panel(g, DESIGN_W / 2 - 150, 168, 300, 58, {
      fill: PAL.primary,
      shade: PAL.primaryDark,
      r: 22,
      lw: 5,
      shadow: 5,
    });
    makeLabel(root, `挑战模式 · 星章 ${stars}`, DESIGN_W / 2, 197, 26, PAL.white, { lw: 6 });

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
      const col2 = i % 2;
      const row = Math.floor(i / 2);
      const x = startX + col2 * (cardW + gapX);
      const y = startY + row * (cardH + gapY);
      const unlocked = chOpen && isUnlocked(this.save, lv.id);
      const rec = this.save.records[lv.id];

      panel(g, x, y, cardW, cardH, {
        fill: unlocked ? PAL.cardboard : '#D9CDBE',
        shade: unlocked ? PAL.cardboardShade : '#C4B6A5',
        light: unlocked ? PAL.cardboardLight : '#E6DCCD',
        r: 24,
        lw: OUTLINE,
        shadow: 9,
        hi: 0.22,
        lo: 0.26,
      });
      fillRect(g, x + cardW / 2 - 24, y + 6, 48, cardH - 12, unlocked ? PAL.tape : '#EDE6DC');
      strokeRect(g, x + cardW / 2 - 24, y + 6, 48, cardH - 12, INK, 4);

      makeLabel(root, `${lv.id}`, x + 56, y + 66, 72, unlocked ? PAL.white : '#B5A898', { lw: 12 });
      const tag =
        lv.type === 'tutorial' ? '教学' : lv.type === 'rush' ? '冲分' : lv.type === 'boss' ? 'Boss' : '普通';
      makeLabel(root, `${tag} · ${lv.duration}s`, x + 36, y + 138, 23, unlocked ? INK : '#7D7164', {
        align: 'left',
      });
      makeLabel(root, `目标 ${lv.targetScore}`, x + 36, y + 172, 23, unlocked ? INK : '#7D7164', {
        align: 'left',
      });

      if (rec) {
        const gFill = rec.grade === 'S' ? PAL.gold : rec.grade === 'A' ? PAL.primary : PAL.secondary;
        const gx = x + cardW - 96;
        const gy = y + 74;
        badge(g, gx, gy, 46, gFill, { lw: 5, shadow: 5, light: PAL.white });
        makeLabel(root, rec.grade, gx, gy + 2, 52, PAL.white, { lw: 9 });
        for (let k = 0; k < 3; k++) {
          star(g, x + cardW - 140 + k * 40, y + 158, 17, k < rec.stars);
        }
      } else if (!unlocked) {
        makeLabel(root, chOpen ? '未解锁' : '章节未解锁', x + cardW - 110, y + 78, 25, '#7D7164');
      }

      if (unlocked) {
        buttons.push({
          rect: { x, y, w: cardW, h: cardH },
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
        else this.startLevel(levelId);
      },
      onExitToLevels: () => this.showLevels(),
      onSwitchRelaxTier: () => {
        const idx = RELAX_TIERS.findIndex((t) => t.key === this.relaxTier);
        this.relaxTier = RELAX_TIERS[(idx + 1) % RELAX_TIERS.length].key;
        this.save.relax.lastTier = this.relaxTier;
        this.startRelax();
      },
    });
  }

  // ---------- 4. 结算（发放钞票 / 图鉴好评 / 每日任务进度 / 章节首通好评） ----------

  private finish(game: Game, levelId: number, adQuota: RunAdQuota): void {
    const s = game.settlement;
    if (!s) return;
    this.lastResult = s;
    this.lastMetaReward = null;
    this.lastAdQuota = adQuota;
    this.lastDoubleClaimed = false;
    this.settleBanner = null;
    this.lastNewRecord = false;

    if (game.mode === 'relax') {
      recordRelax(this.save, s.packs, s.placed, this.relaxTier);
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
      ['上架件数', `${s.placed}`],
      ['放错 / 弹回', `${s.wrong} / ${s.rejected}`],
      ['溢出次数', `${s.overflow}`],
      ['道具使用', `喘息 ${s.propsUsed.breath} · 清仓 ${s.propsUsed.clear} · 帮手 ${s.propsUsed.helper}`],
      ['用时', `${s.duration.toFixed(1)}s`],
    ];
    const panelY = relax ? 290 : 940;
    const rowH = 54;
    panel(g, 140, panelY, DESIGN_W - 280, rows.length * rowH + 56, {
      fill: PAL.paper,
      shade: '#EADCC8',
      r: 26,
      lw: OUTLINE,
      shadow: 10,
    });
    let y = panelY + 52;
    for (const [k, v] of rows) {
      makeLabel(root, k, 200, y, 30, PAL.inkSoft, { align: 'left' });
      makeLabel(root, v, DESIGN_W - 200, y, 30, INK, { align: 'right' });
      y += rowH;
    }

    const nextId = this.lastLevelId + 1;
    const canNext = !relax && s.cleared && !!getLevel(nextId);
    const canDouble =
      !relax &&
      Boolean(this.lastMetaReward && this.lastMetaReward.cashEarned > 0) &&
      !this.lastDoubleClaimed &&
      Boolean(this.lastAdQuota?.canUse('double'));

    const btnDefs: Array<{
      label: string;
      y: number;
      variant: 'primary' | 'secondary' | 'accent';
      h: number;
      act: () => void;
    }> = [];

    if (relax) {
      btnDefs.push({ label: '再来一次', y: 1680, variant: 'primary', h: 116, act: () => this.startRelax() });
      btnDefs.push({ label: '返回主界面', y: 1830, variant: 'secondary', h: 104, act: () => this.showHome() });
    } else {
      let btnY = 1622;
      if (canDouble && this.lastMetaReward) {
        const bonus = this.lastMetaReward.cashEarned;
        btnDefs.push({
          label: `📺 看广告钞票 ×2（再领 +${bonus} 💵）`,
          y: btnY,
          variant: 'accent',
          h: 108,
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
        btnY += 126;
      }
      if (canNext) {
        btnDefs.push({
          label: `下一关（第 ${nextId} 关）`,
          y: btnY,
          variant: 'primary',
          h: 112,
          act: () => this.startLevel(nextId),
        });
        btnY += 128;
      }
      btnDefs.push({
        label: '重玩本关',
        y: btnY,
        variant: !canNext ? 'primary' : 'secondary',
        h: 102,
        act: () => this.startLevel(this.lastLevelId),
      });
      btnY += 118;
      btnDefs.push({
        label: '返回关卡列表',
        y: btnY,
        variant: 'secondary',
        h: 96,
        act: () => this.showLevels(),
      });
    }

    for (const b of btnDefs) {
      const rect: Rect2D = { x: 200, y: b.y, w: 680, h: b.h };
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, b.variant);
      const isFilled = b.variant !== 'secondary';
      makeLabel(root, b.label, DESIGN_W / 2, rect.y + rect.h / 2, isFilled ? 35 : 34, isFilled ? PAL.white : INK, {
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
