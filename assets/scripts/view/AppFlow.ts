/**
 * 全局界面流程状态机（@ccclass('AppFlow')）：
 * 主界面 ⇄ 关卡选择 / 驿站升级 / 每日任务 / 7 日签到 / 包裹图鉴 → 局内 → 结算。
 */

import { _decorator, Component, Node, Sprite, view, game as engine, Game as EngineGame } from 'cc';
import { getSortTheme, sortThemeForChapter } from '../core/categories';
import { buildDailyLeaderboard, buildDailyLevel, dailyRankTier } from '../core/daily';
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
import { icon, loadClay, picture, releaseScenes } from './clay';
import { buildRoom, createCatWidget, type CatWidget } from './art';
import { inRect, type Rect2D } from './coord';
import { drawHome } from './HomeView';
import { GameView } from './GameView';
import { DESIGN_H, DESIGN_W, makeFrame, type Frame } from './layout';
import {
  buildCheckInScreen,
  pageTitle,
  buildCodexScreen,
  buildDailyBoardScreen,
  buildTasksScreen,
  buildUpgradesScreen,
  type CodexFilter,
} from './MetaViews';
import {
  INK,
  OUTLINE,
  PAL,
  addGraphics,
  enterPanel,
  popIcon,
  badge,
  drawButtonPanel,
  drawHomeBack,
  drawPager,
  ensureTransform,
  fillRect,
  fillRoundRect,
  makeLabel,
  makeNode,
  panel,
  col,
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
  setPressed?: (depth: number) => void;
  action: () => void;
}

// 宿主尺寸和菜单与视图使用同一窗口坐标。开发环境缺少 API 时按 B28 预留。
interface HostWindow {
  getWindowInfo?: () => { windowWidth: number; windowHeight: number; safeArea?: { top: number; bottom: number } };
  getSystemInfoSync?: HostWindow['getWindowInfo'];
  getMenuButtonBoundingClientRect?: () => { left: number; bottom: number };
}

function readFrame(): Frame {
  const env = globalThis as { wx?: HostWindow; tt?: HostWindow; innerWidth?: number; innerHeight?: number };
  const host = env.tt ?? env.wx;
  const size = view.getFrameSize();
  let info, menu;
  try { info = host?.getWindowInfo?.() ?? host?.getSystemInfoSync?.(); } catch { /* 低版本宿主 */ }
  try { menu = host?.getMenuButtonBoundingClientRect?.(); } catch { /* 无胶囊数据 */ }
  const w = info?.windowWidth || size.width || env.innerWidth || 390;
  const h = info?.windowHeight || size.height || env.innerHeight || 845;
  const safe = info?.safeArea;
  const valid = safe && safe.top >= 0 && safe.bottom > safe.top && safe.bottom <= h;
  const capsule = menu && menu.left > w/2 && menu.bottom > 0 && menu.bottom < h/3 ? menu : undefined;
  // 横屏预览仍按竖向内容居中。小于最短校验画幅时保住可见内容。
  const width = Math.min(w, h*0.62);
  const factor = Math.max(1, 640/h, 340/width);
  return makeFrame(width*factor, h*factor, {
    top: valid ? safe.top*factor : undefined, bottom: valid ? (h-safe.bottom)*factor : undefined,
    menuBottom: capsule && capsule.bottom*factor, menuLeft: capsule && (capsule.left-(w-width)/2)*factor,
  });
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

  private frame = makeFrame(390,845);

  override onLoad(): void {
    view.on('canvas-resize', this.queueFit, this);
    engine.on(EngineGame.EVENT_SHOW, this.queueFit, this);
  }

  override onDestroy(): void {
    view.off('canvas-resize', this.queueFit, this);
    engine.off(EngineGame.EVENT_SHOW, this.queueFit, this);
  }

  private queueFit(): void {
    this.unschedule(this.reflow);
    this.scheduleOnce(this.reflow);
  }

  private fit(name: string): void {
    const size = view.getVisibleSize();
    this.frame = readFrame();
    const adaptive = ['home', 'game', 'levels', 'upgrades', 'codex'].includes(name);
    // SHOW_ALL 的可视尺寸不含黑边，短屏需按实际窗口高度还原横向可用范围。
    const scale = adaptive ? Math.max(1, DESIGN_H / this.frame.height)
      : Math.min(size.width / DESIGN_W, size.height / DESIGN_H);
    const height = adaptive ? this.frame.height : DESIGN_H;
    this.node.setScale(scale,scale,1);
    this.node.setPosition(-DESIGN_W*scale/2, height*scale/2);
    ensureTransform(this.node).setContentSize(DESIGN_W,height);
  }

  private reflow(): void {
    if (!this.screenNode || this.pending) return;
    const old = this.frame;
    this.fit(this.screenNode.name);
    const f = this.frame;
    if (old.width === f.width && old.height === f.height && old.top === f.top && old.nav === f.nav &&
        old.titleRight === f.titleRight && old.bottom === f.bottom) return;
    switch (this.current) {
      case 'home': this.showHome(); break;
      case 'levels': this.showLevels(); break;
      case 'codex': this.renderCodex(); break;
      case 'upgrades': this.showUpgrades(); break;
      case 'game': this.view?.reflow(f); break;
    }
  }

  begin(appRoot: Node): void {
    this.appRoot = appRoot;
    this.save = loadSave();
    this.relaxTier = this.save.relax.lastTier || 'easy';
    this.chapter = Math.min(CHAPTER_COUNT, Math.ceil(highestUnlockedLevel(this.save) / 10));
    this.prepare('home', () => this.showHome());
  }

  private pending = false;
  private prepare(group: string, show: () => void): void {
    if (this.pending) return;
    this.pending = true;
    const previous = this.screenNode?.getComponent(TapProxy);
    if (previous) previous.enabled = false;
    // 只在首页实际等待进局资源时覆盖主键，失败仍走原来的重试入口。
    const start = group!=='book' ? this.screenNode?.getChildByName('start') : null;
    const status = makeNode('loading',start ?? this.node,start ? 0 : 540,start ? 0 : 1170);
    const { k, brand } = this.frame;
    const w = (DESIGN_W-(brand.short ? 62 : 51)*k)*.84;
    const h = (brand.short ? 60 : 78)*k;
    const plate = start ? addGraphics(status,w,h) : null;
    if (plate) fillRoundRect(plate,-w/2,-h/2-2*k,w,h,h/2,'#145743');
    const tip = makeLabel(status,'正在整理驿站…',0,start ? -2*k : 0,start ? Math.round(21*k) : 44,PAL.white,{lw:start ? 0 : 10});
    loadClay(group).then(() => {
      if (!this.isValid) return;
      this.pending = false;
      status.destroy();
      show();
    }, error => {
      console.error(error);
      if (!this.isValid) return;
      this.pending = false;
      if (plate) {
        plate.clear();
        fillRoundRect(plate,-w/2,-h/2-2*k,w,h,h/2,'#67554c');
        tip.label.fontSize = Math.floor(Math.min(18*k,(w-18*k)/11));
      }
      tip.label.string = '资源加载失败，请点击重试';
      const proxy = tip.node.addComponent(TapProxy);
      proxy.appRoot = this.appRoot;
      proxy.handler = point => {
        if (!point || this.pending || !this.isValid) return;
        status.destroy();
        this.prepare(group, show);
      };
    });
  }

  override update(dt: number): void {
    if (this.homeCat) {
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

  private newScreen(name: string, group = name): Node {
    const entering = name !== this.screenNode?.name;
    this.clearScreen();
    this.fit(name);
    this.screenNode = makeNode(name, this.node);
    const screen = this.screenNode;
    if (entering && name !== 'game' && name !== 'home') enterPanel(screen);
    this.scheduleOnce(() => {
      if (!this.pending && this.screenNode === screen) releaseScenes(group);
    });
    return screen;
  }

  // ---------- 1. 主界面（含资源栏 + 局外 4 入口） ----------

  private showHome(): void {
    this.current = 'home';
    this.homeTime = 0;
    this.metaToast = null;
    const root = this.newScreen('home');
    const f = this.frame;
    const latest = highestUnlockedLevel(this.save);
    const chapter = Math.ceil(latest/10);
    const home = drawHome(root, f, this.save, this.mode, chapter, CHAPTER_NAMES[chapter-1],
      getRelaxTier(this.relaxTier).label);
    this.homeCat = home.actor;
    const buttons: MenuButton[] = [];
    const entry = (rect: Rect2D, action: () => void, dot = false): void => {
      buttons.push({rect, action, setPressed:home.entry(rect, dot)});
    };
    entry(f.modes[0], () => {
      this.mode = 'challenge';
      this.chapter = Math.min(CHAPTER_COUNT, chapter);
      this.showLevels();
    });
    entry(f.modes[1], () => {
      this.mode = 'daily';
      this.showDailyBoard();
    });
    entry(f.modes[2], () => this.startRelax());
    const title = this.mode === 'daily' ? '进入今日爆单' : this.mode === 'relax' ? '开始解压分拣' :
      (latest > 1 || this.save.records[1] ? '继续第 ' : '开始第 ') + latest + ' 关';
    buttons.push({rect:f.start, setPressed:home.start(title), action:() => {
      if (this.mode === 'relax') this.startRelax();
      else if (this.mode === 'daily') this.showDailyBoard();
      else this.startLevel(latest);
    }});
    entry(f.entries[0], () => this.showUpgrades(), hasAffordableFacilityUpgrade(this.save).affordable);
    entry(f.entries[1], () => this.showCodex());
    entry(f.entries[2], () => this.showTasks(), hasClaimableDailyTask(this.save));
    entry(f.entries[3], () => this.showCheckIn(), canCheckInToday(this.save));
    this.bindMenuTap(root, buttons);
  }

  // ---------- 局外界面：升级 / 任务 / 签到 / 图鉴 ----------

  private showUpgrades(): void {
    this.current = 'upgrades';
    const root = this.newScreen('upgrades');
    const buttons = buildUpgradesScreen(
      root,
      this.frame,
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

  private showCounterDog(root: Node, y: number): void {
    this.homeTime = 0;
    picture(root, 'common', 'contact', 324, y+161, 432, 64);
    this.homeCat = createCatWidget(root, 540, y, 1.17);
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
    this.showCounterDog(root, 1716);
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
    this.showCounterDog(root, 1800);
    this.bindMenuTap(root, buttons);
  }

  private showCodex(): void {
    this.prepare('book', () => this.renderCodex());
  }

  private renderCodex(): void {
    this.current = 'codex';
    const root = this.newScreen('codex', 'book');
    const buttons = buildCodexScreen(
      root,
      this.frame,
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
    const f = this.frame;
    const { k,nav } = f;
    buildRoom(root, 'menu', 'region', f);
    const g = addGraphics(makeNode('levelsUi', root), DESIGN_W, f.height);
    const buttons: MenuButton[] = [];
    const ch = this.chapter;
    const chOpen = isChapterUnlocked(this.save, ch);
    const stars = totalStars(this.save);
    pageTitle(root, f, `第 ${ch} 章 · ${CHAPTER_NAMES[ch - 1]}`);
    const chTheme = getSortTheme(sortThemeForChapter(ch));
    makeLabel(root, `${chTheme.badge} · 星章 ${stars}`, 540, nav+24*k, Math.floor(13*k), PAL.white);
    const prevRect = f.rect(12,nav/k,85,48);
    const nextRect = f.rect(f.width-97,nav/k,85,48);
    drawPager(root, g, prevRect, 'prev', '章', ch > 1);
    buttons.push({
      rect: prevRect,
      disabled: ch <= 1,
      action: () => {
        this.chapter = ch - 1;
        this.showLevels();
      },
    });

    drawPager(root, g, nextRect, 'next', '章', ch < CHAPTER_COUNT);
    buttons.push({
      rect: nextRect,
      disabled: ch >= CHAPTER_COUNT,
      action: () => {
        this.chapter = ch + 1;
        this.showLevels();
      },
    });

    const levels = chapterLevels(ch);
    const cardW = (DESIGN_W-32*k)/2;
    const gapX = 8*k, gapY = 8*k;
    const startX = 12*k, startY = nav+56*k;
    const backRect = f.back;
    const cardH = (backRect.y-startY-5*gapY-(chOpen ? 0 : 22*k))/5;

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
        fill: unlocked ? (isFinalWide ? PAL.gold : PAL.cardboard) : '#53766D',
        shade: unlocked ? (isFinalWide ? PAL.goldDark : PAL.cardboardShade) : '#35574F',
        light: unlocked ? (isFinalWide ? '#FFF4B8' : PAL.cardboardLight) : '#72968B',
        r: 26,
        lw: OUTLINE,
        shadow: 9,
        hi: 0.22,
        lo: 0.14,
        gloss: unlocked,
      });
      // 右侧评级柔和虚线分隔
      for (let dy = y + 26; dy < y + cardH - 24; dy += 20) {
        fillRect(g, x + w - 196, dy, 4, 10, unlocked ? PAL.white : '#BEDED3', 135);
      }

      makeLabel(root, `${lv.id}`, x + 84, y + cardH*.236, Math.min(84,cardH*.31), unlocked ? PAL.white : '#D5E7DF', { lw: 12 });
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
      makeLabel(root, `${tag} · ${lv.duration}s`, x + 30, y + cardH*.528, 30, unlocked ? INK : '#E4F5EB', {
        align: 'left',
      });
      makeLabel(root, `目标 ${lv.targetScore}`, x + 30, y + cardH*.777, 30, unlocked ? INK : '#E4F5EB', {
        align: 'left',
      });

      if (rec) {
        icon(root, 'grade_' + rec.grade, x+w-98, y+cardH*.34, Math.min(136,cardH*.42));
        for (let k = 0; k < 3; k++) {
          const earned = icon(root, 'star', x+w-140+k*40, y+cardH*.73, 36);
          if (k >= rec.stars) earned.getComponent(Sprite)!.color = col('#9A8872');
        }
      } else if (!unlocked) {
        icon(root, 'lock', x+w-98, y+cardH*.34, Math.min(92,cardH*.4));
        makeLabel(root, chOpen ? '未解锁' : '章节未解锁', x+w-98, y+cardH*.71, 28, '#F4EFE1');
      } else {
        icon(root, 'clock', x+w-98, y+cardH*.35, Math.min(112,cardH*.42));
        makeLabel(root, '开始', x+w-98, y+cardH*.72, 36, INK);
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
        backRect.y - 14*k,
        30,
        PAL.danger,
        { lw: 9 },
      );
    }

    drawHomeBack(root, g, backRect);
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
    this.prepare(game.sortTheme.id, () => this.mountGame(game, levelId));
  }

  private mountGame(game: Game, levelId: number): void {
    this.current = 'game';
    const root = this.newScreen('game', game.sortTheme.id);
    const view = root.addComponent(GameView);
    this.view = view;
    const tierLabel = getRelaxTier(this.relaxTier).label;

    view.beginGame(this.appRoot!, this.frame, game, this.save, tierLabel, {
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
      popIcon(icon(root, 'grade_' + s.grade, DESIGN_W / 2, 425, 316));

      for (let k = 0; k < 3; k++) {
        const x = DESIGN_W / 2 - 110 + k * 110;
        const earned = icon(root, 'star', x, 646, 94);
        if (k < s.stars) popIcon(earned, 0.1+k*0.065);
        else earned.getComponent(Sprite)!.color = col('#756E61');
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
    if (relax) {
      popIcon(icon(root, 'grade_mild', DESIGN_W/2-204, 172, 104));
      this.showCounterDog(root, 1314);
    }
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
    badge(g, DESIGN_W / 2, 412, 114, '#245A50', { lw: 4, shadow: 0 });
    const medals: Record<string, string> = { '👑': 'legend', '💎': 'platinum', '🥇': 'gold', '🥈': 'silver', '🥉': 'bronze' };
    popIcon(icon(root, 'grade_' + (medals[tier.icon] ?? 'mild'), DESIGN_W / 2, 358, 128));
    makeLabel(root, `${s.score}`, DESIGN_W / 2, 466, 48, PAL.white, { lw: 10 });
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
    const find = (p: { x: number; y: number }) => buttons.find(b => !b.disabled && inRect(p, b.rect));
    let held: MenuButton | undefined;
    comp.inside = p => !!held && held === find(p);
    comp.press = p => {
      held = p && !this.pending ? find(p) : undefined;
      if (held?.setPressed) comp.feedback.begin(held.setPressed);
    };
    comp.handler = p => {
      const b = held;
      held = undefined;
      const valid = !!p && !!b && !this.pending && b === find(p);
      comp.feedback.release(valid);
      if (valid) b.action();
    };
  }

  get gameView(): GameView | null {
    return this.view;
  }

  get screen(): Screen {
    return this.current;
  }
}
