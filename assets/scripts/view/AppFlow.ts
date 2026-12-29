/**
 * 全局界面流程状态机（@ccclass('AppFlow')）：
 * 主界面 ⇄ 关卡选择 / 驿站升级 / 每日任务 / 7 日签到 / 包裹图鉴 → 局内 → 结算。
 */

import { BuzzoGame } from '../platform/BuzzoGame';
import { english, languageKey, setLanguage, uiText } from './localization';
import { _decorator, sys, Component, Node, director, Director, view, game as engine, Game as EngineGame } from 'cc';
import { sortThemeForChapter } from '../core/categories';
import { buildDailyLevel } from '../core/daily';
import { Game } from '../core/game';
import {
  CHAPTER_CLEAR_PRAISE,
  CHAPTER_COUNT,
  RELAX_TIERS,
  getLevel,
  getRelaxTier,
  relaxLevel,
} from '../core/levels';
import { NO_BUFFS, computeStationBuffs, type DailyTaskId, type FacilityId } from '../core/meta';
import type { Mode, Settlement } from '../core/types';
import { miniGameHost, reportTapHomeReady, tapHost } from '../platform/miniGameHost';
import { RunAdQuota } from '../platform/ad';
import { GameAudio } from '../platform/gameAudio';
import { sfx } from '../platform/sfx';
import {
  campaignGoal,
  canCheckInToday,
  claimCheckIn,
  claimDailyTask,
  grantBonusCash,
  grantChapterPraise,
  grantRunMetaRewards,
  hasAffordableFacilityUpgrade,
  hasClaimableDailyTask,
  highestUnlockedLevel,
  readPreference,
  writePreference,
  flushSave,
  loadSave,
  recordDailyEndless,
  recordRelax,
  recordResult,
  todayKey,
  upgradeFacility,
  writeSave,
  type DailyEndlessSummary,
  type RunMetaRewardSummary,
  type SaveData,
} from '../platform/storage';
import { loadClay, menuReady, releaseScenes, restoreTapImages, warmTapLevel } from './clay';
import type { CatWidget } from './art';
import { drawResult } from './ResultView';
import { VideoWait } from './Dialog';
import { videoFailure } from './resultLayout';
import { inRect, type Rect2D } from './coord';
import { drawHome } from './HomeView';
import { GameView } from './GameView';
import { DESIGN_H, DESIGN_W, makeFrame, type Frame } from './layout';
import {
  buildCheckInScreen,
  buildLevelsScreen,
  buildCodexScreen,
  buildDailyBoardScreen,
  buildTasksScreen,
  buildUpgradesScreen,
  type CodexFilter,
} from './MetaViews';
import { PAL, addGraphics, enterPanel, ensureTransform, fillRoundRect, makeLabel, makeNode } from './style';
import { releaseMenuText } from './MetaSurface';
import { TapProxy, reducedMotion, watchGestureChanges } from './TapProxy';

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
  const env = globalThis as { tt?: HostWindow; innerWidth?: number; innerHeight?: number };
  const host = env.tt ?? (miniGameHost() as HostWindow | undefined);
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
  private audio!: GameAudio;
  private appRoot: Node | null = null;
  private save!: SaveData;
  private player?: BuzzoGame;
  private current: Screen = 'home';
  private mode: Mode = 'challenge';
  private chapter = 1;
  private relaxTier = 'easy';
  private lastLevelId = 1;
  private upgradeNeed?: FacilityId;
  private lastResult: Settlement | null = null;
  private lastMetaReward: RunMetaRewardSummary | null = null;
  private lastDailySummary: DailyEndlessSummary | null = null;
  private lastSettleMode: Mode = 'challenge';
  private lastAdQuota: RunAdQuota | null = null;
  private lastDoubleClaimed = false;
  private resultDetail = false;
  private lastNewRecord = false;
  private chapterPraise=0;
  private discounted=false;
  private resultNote='';
  private dailyStarted?:Date;
  private dailyTag='';
  private stamps?: (ms:number)=>void;
  private readonly video=new VideoWait();

  // 局外界面临时 UI 状态
  private metaToast: string | null = null;
  private codexFilter: CodexFilter = 'all';
  private codexPage = 0;
  private codexSelectedId: string | null = null;

  private screenNode: Node | null = null;
  private unwatch?: ()=>void;
  private finishEntry = () => {
    if (this.screenNode && this.screenNode.isValid) {
      if (this.entry) {
        this.entry.stop();
        this.entry=undefined;
        this.screenNode.setPosition(0,0,0);
      }
      this.stamps?.(330);
      if (this.stamps) this.homeTime=Math.max(.33,this.homeTime);
    }
  };
  private entry?: ReturnType<typeof enterPanel>;
  private view: GameView | null = null;
  private homeCat: CatWidget | null = null;
  private homeTime = 0;

  private frame = makeFrame(390,845);

  override onLoad(): void {
    this.audio = new GameAudio(this.node);
    engine.on(EngineGame.EVENT_HIDE,flushSave,this);
    if (sys.isBrowser) (globalThis as {addEventListener?:(type:string,fn:()=>void)=>void}).addEventListener?.('pagehide',flushSave);
    this.unwatch=watchGestureChanges(this.finishEntry);
    engine.on(EngineGame.EVENT_HIDE,this.finishEntry,this);
    view.on('canvas-resize', this.queueFit, this);
    engine.on(EngineGame.EVENT_SHOW, this.queueFit, this);
  }

  override onDestroy(): void {
    flushSave();
    engine.off(EngineGame.EVENT_HIDE,flushSave,this);
    if (sys.isBrowser) (globalThis as {removeEventListener?:(type:string,fn:()=>void)=>void}).removeEventListener?.('pagehide',flushSave);
    this.player?.dispose(false);
    this.audio.dispose();
    this.unwatch?.();
    engine.off(EngineGame.EVENT_HIDE,this.finishEntry,this);
    view.off('canvas-resize', this.queueFit, this);
    engine.off(EngineGame.EVENT_SHOW, this.queueFit, this);
  }

  private queueFit(): void {
    // Web 的 canvas-resize 已应用新分辨率。绘制前同步热区，避免旧布局在窄窗中被裁切。
    if (sys.isBrowser) return this.reflow();
    this.unschedule(this.reflow);
    this.scheduleOnce(this.reflow);
  }

  private fit(): void {
    this.frame = readFrame();
    // 所有页面包括结算均按 B28 的实际窗口重排。
    const scale = Math.max(1, DESIGN_H / this.frame.height);
    const height = this.frame.height;
    this.node.setScale(scale,scale,1);
    this.node.setPosition(-DESIGN_W*scale/2, height*scale/2);
    ensureTransform(this.node).setContentSize(DESIGN_W,height);
  }

  private reflow(): void {
    if (!this.screenNode || this.pending) return;
    const old = this.frame;
    this.fit();
    const f = this.frame;
    if (old.width === f.width && old.height === f.height && old.top === f.top && old.nav === f.nav &&
        old.titleRight === f.titleRight && old.bottom === f.bottom) return;
    switch (this.current) {
      case 'home': this.showHome(); break;
      case 'levels': this.showLevels(); break;
      case 'codex': this.renderCodex(); break;
      case 'upgrades': this.showUpgrades(); break;
      case 'tasks': this.showTasks(); break;
      case 'checkin': this.showCheckIn(); break;
      case 'dailyBoard': this.showDailyBoard(); break;
      case 'settle': this.showSettle(); break;
      case 'game': this.view?.reflow(f); break;
    }
  }

  begin(appRoot: Node): void {
    this.appRoot = appRoot;
    if (sys.isBrowser) this.player = BuzzoGame.connect({
      start: language => this.startHome(language),
      cancel: () => {
        this.view?.interrupt();
        this.screenNode?.getComponent(TapProxy)?.interrupt();
      },
      sync: (held, silent) => { if (held) flushSave(); this.audio.setPlatformMuted(silent); },
      destroy: () => {
        this.audio.setPlatformMuted(true);
        this.node.active = false;
        this.audio.dispose();
        this.node.destroy();
        engine.pause();
      },
    });
    if (!this.player) this.startHome('zh');
  }

  private startHome(fallback: 'en' | 'zh') {
    const saved = readPreference(languageKey);
    setLanguage(saved === 'en' || saved === 'zh' ? saved : fallback);
    this.save = loadSave();
    this.relaxTier = this.save.relax.lastTier || 'easy';
    this.chapter = Math.min(CHAPTER_COUNT, Math.ceil(highestUnlockedLevel(this.save) / 10));
    this.prepare('home', () => {
      this.showHome();
      if (this.player) director.once(Director.EVENT_AFTER_DRAW, () => this.player?.playable());
      if (!tapHost()) return;
      // 首屏纹理就绪、触摸已绑定，等这帧绘制完成再上报。
      const home = this.screenNode;
      director.once(Director.EVENT_AFTER_DRAW, () => {
        if (!this.isValid || this.screenNode !== home) return;
        reportTapHomeReady();
        const level = getLevel(campaignGoal(this.save).recommended);
        if (level) warmTapLevel(level.sortTheme ?? sortThemeForChapter(level.chapter));
        // 首次触摸前不能播放，避免首页音乐与 starter 同时占用下载带宽。
        this.audio.select('M01', false);
      });
    });
    return english() ? 'en' as const : 'zh' as const;
  }

  private pending = false;
  private prepare(group: string, show: () => void): void {
    if (this.pending) return;
    this.pending = true;
    const previous = this.screenNode?.getComponent(TapProxy);
    if (previous) previous.enabled = false;
    // 重开、换档和返回列表时，旧局不能在加载或等待重试期间继续收件、计时或发奖。
    if (this.view) this.view.enabled = false;
    // 只在首页实际等待进局资源时覆盖主键，失败仍走原来的重试入口。
    const start = group!=='book' && group!=='menu' ? this.screenNode?.getChildByName('start') : null;
    const status = makeNode('loading',start ?? this.node,start ? 0 : DESIGN_W/2,start ? 0 : this.frame.height/2);
    const { k, brand } = this.frame;
    const w = (DESIGN_W-(brand.short ? 62 : 51)*k)*.84;
    const h = (brand.short ? 60 : 78)*k;
    const plate = addGraphics(status,w,h);
    const height=start?h:52*k;
    fillRoundRect(plate,-w/2,-height/2-2*k,w,height,height/2,'#145743');
    const tip = makeLabel(status,'正在整理驿站…',0,start ? -2*k : 0,Math.round((start?21:17)*k),PAL.white);
    loadClay(group).then(() => {
      if (!this.isValid) return;
      this.pending = false;
      status.destroy();
      show();
      if (group !== 'home' && tapHost()) director.once(Director.EVENT_AFTER_DRAW, restoreTapImages);
    }, error => {
      if (group === 'home') this.player?.failed();
      console.error(error);
      if (!this.isValid) return;
      this.pending = false;
      plate.clear();
      fillRoundRect(plate,-w/2,-height/2-2*k,w,height,height/2,'#893623');
      tip.label.fontSize = Math.floor(Math.min(18*k,(w-18*k)/11));
      tip.label.string = uiText('资源加载失败，请点击重试');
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
    this.audio.setPaused(Boolean(this.view?.musicPaused));
    this.audio.update(dt);
    this.video.update(dt);
    if (this.homeCat) {
      this.homeTime += Math.min(0.05, Math.max(0, dt));
      this.homeCat.redraw('idle', this.homeTime);
      this.stamps?.(this.homeTime*1000);
    }
  }

  // ---------- 界面切换 ----------

  private clearScreen(): void {
    this.entry?.stop();
    this.entry=undefined;
    if (this.view) this.view.enabled = false;
    this.view = null;
    this.homeCat = null;
    this.stamps=undefined;
    if (this.screenNode) {
      releaseMenuText(this.screenNode);
      this.screenNode.destroy();
      this.screenNode = null;
    }
  }

  private newScreen(name: string, group = name): Node {
    const firstTapHome = name === 'home' && !this.screenNode && tapHost();
    if (!firstTapHome && !['game','settle','dailySettle'].includes(name)) this.audio.select('M01');
    if ((this.screenNode?.name === 'settle' || this.screenNode?.name === 'dailySettle') &&
        this.screenNode.name !== name) this.audio.silence();
    const entering = name !== this.screenNode?.name;
    this.clearScreen();
    this.fit();
    this.screenNode = makeNode(name, this.node);
    const screen = this.screenNode;
    if (entering && !reducedMotion() && !['game','home','settle','dailySettle'].includes(name))
      this.entry=enterPanel(screen);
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
    const {recommended:latest,replay,finished} = campaignGoal(this.save);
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
      replay?'补星 · 第 '+replay+' 关':finished?'满星 · 重玩终章':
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
    buttons.push({...home.language,action:()=>{
      const next=english()?'zh':'en';
      setLanguage(next);
      writePreference(languageKey,next);
      this.showHome();
    }});
    this.bindMenuTap(root, buttons);
  }

  // ---------- 局外界面：升级 / 任务 / 签到 / 图鉴 ----------

  // 热路径保持同步切页，冷路径沿用已有加载锁、取消触摸与失败重试。
  private waitForMenu(show: () => void): boolean {
    if (menuReady()) return false;
    this.prepare('menu', () => show.call(this));
    return true;
  }

  private showUpgrades(): void {
    if (this.waitForMenu(this.showUpgrades)) return;
    this.current = 'upgrades';
    const root = this.newScreen('upgrades');
    const buttons = buildUpgradesScreen(
      root,
      this.frame,
      this.save,
      this.metaToast,
      (id: FacilityId) => {
        const res = upgradeFacility(this.save, id);
        if (res.ok) { this.upgradeNeed = undefined; sfx.cue('J07'); }
        this.metaToast = res.ok
          ? `升级成功！已升至 Lv.${res.newLevel}（消耗 ${res.cost} 钞票）`
          : res.reason === 'max_level'
            ? '该设施已升至满级'
            : '钞票不足，多玩几局或领每日任务吧！';
        this.showUpgrades();
      },
      () => this.showHome(),
      this.upgradeNeed,
    );
    this.bindMenuTap(root, buttons);
  }

  private showTasks(): void {
    if (this.waitForMenu(this.showTasks)) return;
    this.current = 'tasks';
    const root = this.newScreen('tasks');
    const buttons = buildTasksScreen(
      root,
      this.frame,
      this.save,
      this.metaToast,
      (id: DailyTaskId) => {
        const reward = claimDailyTask(this.save, id);
        if (reward > 0) sfx.cue('J05');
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
    if (this.waitForMenu(this.showCheckIn)) return;
    this.current = 'checkin';
    const root = this.newScreen('checkin');
    const buttons = buildCheckInScreen(
      root,
      this.frame,
      this.save,
      this.metaToast,
      () => {
        const rw = claimCheckIn(this.save);
        if (rw) sfx.cue(rw.currency === 'cash' ? 'J05' : 'J06');
        if (rw) this.metaToast = `签到成功！获得 ${rw.label}`;
        this.showCheckIn();
      },
      () => this.showHome(),
    );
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
    if (this.waitForMenu(this.showDailyBoard)) return;
    this.current = 'dailyBoard';
    const root = this.newScreen('dailyBoard');
    const buttons = buildDailyBoardScreen(
      root,
      this.frame,
      this.save,
      () => this.startDaily(),
      () => this.showHome(),
    );
    this.bindMenuTap(root, buttons);
  }

  // ---------- 2. 关卡选择（10 章 99 关） ----------

  private showLevels(): void {
    if (this.waitForMenu(this.showLevels)) return;
    this.current = 'levels';
    const root = this.newScreen('levels');
    const buttons = buildLevelsScreen(root,this.frame,this.save,this.chapter,CHAPTER_NAMES[this.chapter-1],
      ch => { this.chapter=ch; this.showLevels(); },
      id => this.startLevel(id), () => this.showHome());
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
    // 跨午夜仍按开局日的题目结算，重开时再切换种子。
    this.dailyStarted=new Date();
    const bundle = buildDailyLevel(todayKey(this.dailyStarted));
    this.dailyTag=bundle.seedTag;
    // 每日无尽爆单榜采用公平竞技（NO_BUFFS + 当日固定种子）
    this.beginGame(new Game(bundle.level, bundle.seed, 'daily', NO_BUFFS), bundle.level.id);
  }

  private beginGame(game: Game, levelId: number): void {
    this.prepare(game.sortTheme.id, () => this.mountGame(game, levelId));
  }

  private mountGame(game: Game, levelId: number): void {
    this.current = 'game';
    const root = this.newScreen('game', game.sortTheme.id);
    this.audio.silence();
    this.audio.prepareSamples();
    const theme = game.sortTheme.id;
    this.audio.select(game.mode === 'relax' ? 'M04'
      : game.mode === 'daily' || game.level.type === 'rush' || game.level.type === 'boss' ? 'M03'
      : theme === 'promo' || theme === 'mega' ? 'M05' : 'M02');
    const view = root.addComponent(GameView);
    this.view = view;
    const tierLabel = getRelaxTier(this.relaxTier).label;

    view.beginGame(this.appRoot!, this.frame, game, this.save, tierLabel, {
      player:this.player, audio:this.audio, dailyTag:this.dailyTag,
      onFinish: (adQuota,note) => this.finish(game, levelId, adQuota,note),
      onRestart: () => {
        this.player?.end('abandoned');
        if (game.mode === 'relax') this.startRelax();
        else if (game.mode === 'daily') this.startDaily();
        else this.startLevel(levelId);
      },
      onExitToLevels: () => {
        this.player?.end('abandoned');
        if (game.mode === 'daily') this.showDailyBoard();
        else this.showLevels();
      },
      onSwitchRelaxTier: () => {
        this.player?.end('abandoned');
        const idx = RELAX_TIERS.findIndex((t) => t.key === this.relaxTier);
        this.relaxTier = RELAX_TIERS[(idx + 1) % RELAX_TIERS.length].key;
        this.save.relax.lastTier = this.relaxTier;
        writeSave(this.save);
        this.startRelax();
      },
    });
    this.player?.begin();
  }

  // ---------- 4. 结算（发放钞票 / 图鉴好评 / 每日任务进度 / 章节首通好评 / 每日无尽榜） ----------

  private finish(game: Game, levelId: number, adQuota: RunAdQuota,note=''): void {
    const s = game.settlement;
    if (!s) return;
    this.player?.end(game.mode === 'challenge' ? (s.cleared ? 'win' : 'lose') : 'completed');
    this.audio.select(null);
    this.audio.silence();
    this.lastResult = s;
    this.upgradeNeed = game.upgradeNeed();
    this.lastMetaReward = null;
    this.lastDailySummary = null;
    this.lastSettleMode = game.mode;
    this.lastAdQuota = adQuota;
    this.lastDoubleClaimed = false;
    this.resultDetail = false;
    this.resultNote=note;
    this.chapterPraise=0;
    this.discounted=false;
    this.lastNewRecord = false;

    if (game.mode === 'relax') {
      recordRelax(this.save, s.packs, s.placed, this.relaxTier);
    } else if (game.mode === 'daily') {
      const ds = recordDailyEndless(this.save, s, game.manualKinds, this.dailyStarted);
      this.lastDailySummary = ds;
      this.lastNewRecord = ds.isNewDailyBest;
    } else {
      this.discounted=s.cleared&&(this.save.levelClears[levelId]??0)>=2;
      if (s.cleared) {
        this.lastNewRecord = recordResult(this.save, levelId, s.grade, s.stars, s.score);
      }
      const ch = getLevel(levelId)?.chapter ?? 1;
      const metaRw = grantRunMetaRewards(this.save, ch, levelId, s, game.manualKinds);
      this.lastMetaReward = metaRw;

      if (s.cleared) this.chapterPraise=grantChapterPraise(this.save,CHAPTER_CLEAR_PRAISE)*CHAPTER_CLEAR_PRAISE;
    }
    // 只在实际结算时发声，明细切换与画幅重排不会重复播报。
    if (game.mode === 'relax') sfx.cue('J10');
    else if (game.mode === 'daily') sfx.cue('J09');
    else if (!s.cleared) sfx.cue(s.failed ? 'J03' : 'J02');
    else {
      sfx.cue('J01');
      (['J04','J11','J12'] as const).slice(0,s.stars).forEach((id,i)=>sfx.cue(id,i*.09));
    }
    const reward = this.lastDailySummary ?? this.lastMetaReward;
    if (reward?.cashEarned) sfx.cue('J05', .65);
    if (reward?.unlockedCodex.length) sfx.cue('J08', 1.05);
    else if (this.chapterPraise) sfx.cue('J06', 1.05);
    this.homeTime=0;
    this.showSettle();
  }

  private showSettle(): void {
    const s=this.lastResult;
    if(!s)return;
    this.current='settle';
    const mode=this.lastSettleMode, id=this.lastLevelId;
    const goal=campaignGoal(this.save);
    const root=this.newScreen(mode==='daily'?'dailySettle':'settle');
    const cash=(this.lastDailySummary??this.lastMetaReward)?.cashEarned??0;
    const ui=drawResult(root,this.frame,{
      mode,levelId:id,tier:getRelaxTier(this.relaxTier).label,save:this.save,s,
      reward:this.lastMetaReward,daily:this.lastDailySummary,goal,chapterPraise:this.chapterPraise,
      detail:this.resultDetail, need:this.upgradeNeed,
      toggle:()=>{ this.resultDetail=!this.resultDetail; this.showSettle(); },
      record:this.lastNewRecord,discounted:this.discounted,doubled:this.lastDoubleClaimed,
      available:cash>0&&!!this.lastAdQuota?.canUse('double'),note:this.resultNote,
    },{
      home:()=>this.showHome(),levels:()=>{
        if(goal.gap||goal.finished)this.chapter=Math.ceil(goal.recommended/10);
        this.showLevels();
      },board:()=>this.showDailyBoard(),
      again:()=>mode==='daily'?this.startDaily():mode==='relax'?this.startRelax():this.startLevel(id),
      next:()=>this.startLevel(goal.recommended),
      up:()=>{this.metaToast=null;this.showUpgrades();},
      video:()=>this.video.start(root,this.frame,()=>{
        if(this.current!=='settle'||this.lastResult!==s||this.lastDoubleClaimed)return;
        const res=this.lastAdQuota?.consume('double');
        if(res?.ok) {
          grantBonusCash(this.save,cash);
          this.lastDoubleClaimed=true;
          this.resultNote='';
          sfx.playProp();
        } else this.resultNote=videoFailure(res?.reason);
        this.showSettle();
      }),
    });
    this.homeCat=ui.actor;
    this.stamps=ui.animate;
    this.stamps(this.homeTime*1000);
    this.homeCat.redraw('idle',this.homeTime);
    this.video.draw(root,this.frame);
    this.bindMenuTap(root,ui.buttons);
  }

  // ---------- 触摸代理 ----------

  private bindMenuTap(root: Node, buttons: MenuButton[]): void {
    const comp = root.getComponent(TapProxy) ?? root.addComponent(TapProxy);
    comp.appRoot = this.appRoot;
    const find = (p: { x: number; y: number }) => buttons.find(b => !b.disabled && inRect(p, b.rect));
    let held: MenuButton | undefined;
    comp.inside = p => !!held && held === find(p);
    comp.press = p => {
      this.finishEntry();
      held = p && !this.pending && !this.video.busy ? find(p) : undefined;
      if (held?.setPressed) comp.feedback.begin(held.setPressed);
    };
    comp.handler = p => {
      const b = held;
      held = undefined;
      const valid = !!p && !!b && !this.pending && b === find(p);
      comp.feedback.release(valid);
      if (valid) {
        sfx.cue('S04');
        b.action();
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
