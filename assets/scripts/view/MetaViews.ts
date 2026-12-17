import { icon, picture } from './clay';
/**
 * 局外循环界面渲染库（升级 / 每日任务 / 7 日签到 / 30 种包裹图鉴）。
 *
 * 采用与主流程一致的中式市井卡通矢量风格（`style.ts` + `art.ts`），
 * 不额外声明 `@ccclass` 组件，直接渲染到 `AppFlow` 的屏幕根节点并返回可点击热区列表。
 */

import { Graphics, Node } from 'cc';
import { MAX_STARS } from '../core/levels';
import {
  buildDailyLeaderboard,
  buildDailyLevel,
  dailyRankTier,
} from '../core/daily';
import {
  CHECK_IN_REWARDS,
  CODEX_ENTRIES,
  CODEX_REWARD_PRAISE,
  DAILY_TASKS,
  FACILITIES,
  upgradeCost,
  type CodexCategory,
  type CodexEntry,
  type DailyTaskId,
  type FacilityId,
} from '../core/meta';
import {
  canCheckInToday,
  checkInCycleDay,
  ensureDailyEndlessToday,
  ensureDailyTasks,
  isDailyTaskClaimable,
  todayKey,
  totalStars,
  type SaveData,
} from '../platform/storage';
import { buildRoom } from './art';
import type { Rect2D } from './coord';
import { DESIGN_H, DESIGN_W, type Frame } from './layout';
import {
  INK,
  OUTLINE,
  PAL,
  addGraphics,
  badge,
  drawButtonPanel,
  drawHomeBack,
  drawPager,
  drawResourceValue,
  fillRoundRect,
  makeLabel,
  makeNode,
  panel,
  popIcon,
} from './style';

export interface MetaButton {
  rect: Rect2D;
  disabled?: boolean;
  action: () => void;
}

export type CodexFilter = 'all' | CodexCategory;

// ---------- 公共顶部资源栏（钞票 / 好评 / 星章） ----------

export function drawResourceBar(root: Node, g: Graphics, save: SaveData, y = 28): void {
  const pills: Array<{ icon: string; text: string; x: number; w: number; fill: string }> = [
    { icon: 'cash', text: `${save.cash}`, x: 40, w: 320, fill: PAL.paper },
    { icon: 'heart', text: `${save.praise}`, x: 380, w: 320, fill: PAL.paper },
    { icon: 'star', text: `${totalStars(save)}/${MAX_STARS}`, x: 720, w: 320, fill: PAL.paper },
  ];
  for (const p of pills) {
    panel(g, p.x, y, p.w, 68, { fill: p.fill, shade: '#EADCC8', r: 22, lw: 5, shadow: 5 });
    icon(root, p.icon, p.x+51, y+34, 52);
    drawResourceValue(root, p.text, p.x + p.w - 20, y + 34, p.w - 106, 44);
  }
}

/** B28 菜单左侧标题，资源与读数在菜单下方。 */
export function pageTitle(root: Node, f: Frame, text: string): void {
  const x = 12*f.k, w = f.titleRight-x;
  const cy = f.top+22*f.k;
  picture(root,'common','cream',x,cy-17*f.k,w,34*f.k,'slice');
  makeLabel(root,text,x+w/2,cy-2*f.k,Math.floor(Math.min(17*f.k,(w-8*f.k)/text.length)),PAL.secondaryDark);
}

export function adaptiveResources(root: Node, save: SaveData, f: Frame): void {
  const { k,nav } = f;
  const stats = [String(save.cash),String(save.praise),totalStars(save)+'/'+MAX_STARS];
  const h = (f.compact ? 30 : 36)*k;
  const w = (DESIGN_W-32*k)/3;
  ['cash','heart','star'].forEach((key,i) => {
    const x = 10*k+i*(w+6*k);
    picture(root,'common','paper',x,nav,w,h,'slice');
    icon(root,key,x+14*k,nav+h*.46,21*k);
    drawResourceValue(root,stats[i],x+w-6*k,nav+h*.46,w-31*k,Math.round(19*k));
  });
}

// ---------- 1. 驿站设施升级页面 ----------

export function buildUpgradesScreen(
  root: Node,
  f: Frame,
  save: SaveData,
  toast: string | null,
  onUpgrade: (id: FacilityId) => void,
  onBack: () => void,
): MetaButton[] {
  const { k,nav,back:backRect } = f;
  buildRoom(root, 'menu', 'region', f);
  const gNode = makeNode('upgradesUi', root);
  const g = addGraphics(gNode, DESIGN_W, f.height);
  const buttons: MetaButton[] = [];

  adaptiveResources(root,save,f);
  pageTitle(root,f,'驿站设施升级');
  if (toast) makeLabel(root, toast, DESIGN_W / 2, nav+46*k, 28, PAL.gold, { lw: 8 });
  let y = nav+62*k;
  const gap = 8*k;
  const cardH = (backRect.y-y)/FACILITIES.length-gap;

  for (const def of FACILITIES) {
    const lv = save.facilities[def.id] ?? 0;
    const cost = upgradeCost(def.id, lv);
    const maxed = cost === null;
    const canAfford = cost !== null && save.cash >= cost;

    panel(g, 48, y, DESIGN_W - 96, cardH, {
      fill: PAL.paper,
      shade: '#EADCC8',
      r: 26,
      lw: OUTLINE,
      shadow: 9,
    });

    // 图标徽章
    badge(g, 134, y + cardH / 2, 56, PAL.cream, { lw: 5, shadow: 4 });
    icon(root, def.id, 134, y + cardH / 2, 112);

    // 名称与等级
    makeLabel(root, def.name, 220, y + cardH*.21, 43, INK, { align: 'left' });
    panel(g, 470, y + cardH*.21-24, 146, 48, {
      fill: maxed ? PAL.secondary : PAL.gold,
      shade: maxed ? PAL.secondaryDark : PAL.goldDark,
      r: 14,
      lw: 4,
      shadow: 3,
    });
    makeLabel(root, `Lv.${lv}/${def.maxLevel}`, 543, y + cardH*.21, 24, maxed ? PAL.white : INK, {
      lw: maxed ? 5 : 0,
    });

    // 当前效果 + 下一级预告
    makeLabel(root, `当前：${def.effectText(lv)}`, 220, y + cardH*.49, 29, PAL.inkSoft, { align: 'left' });
    if (!maxed) {
      makeLabel(root, `下级：${def.effectText(lv + 1)}`, 220, y + cardH*.75, 29, PAL.secondaryDark, {
        align: 'left',
      });
    } else {
      makeLabel(root, '已升至满级，效果全部生效', 220, y + cardH*.75, 29, PAL.secondaryDark, {
        align: 'left',
      });
    }

    // 升级按钮
    const btnRect: Rect2D = { x: DESIGN_W-104*k, y: y+cardH/2-25*k, w: 84*k, h: 50*k };
    const variant = maxed ? 'accent' : canAfford ? 'primary' : 'disabled';
    drawButtonPanel(g, btnRect.x, btnRect.y, btnRect.w, btnRect.h, variant);

    if (maxed) {
      makeLabel(root, '已满级', btnRect.x + btnRect.w / 2, btnRect.y + 25*k, 32, PAL.white, { lw: 7 });
    } else if (canAfford) {
      makeLabel(root, '升级', btnRect.x + btnRect.w / 2, btnRect.y + 15*k, 34, PAL.white, { lw: 7 });
      makeLabel(root, `💵 ${cost}`, btnRect.x + btnRect.w / 2, btnRect.y + 32*k, 32, '#FFF4DE', {
        lw: 5,
      });
    } else {
      makeLabel(root, `💵 ${cost}`, btnRect.x + btnRect.w / 2, btnRect.y + 15*k, 36, '#8E8276');
      makeLabel(root, `差 ${cost - save.cash}`, btnRect.x + btnRect.w / 2, btnRect.y + 32*k, 32, PAL.danger);
    }

    buttons.push({
      rect: btnRect,
      disabled: maxed || !canAfford,
      action: () => onUpgrade(def.id),
    });

    y += cardH + gap;
  }

  drawHomeBack(root, g, backRect);
  buttons.push({ rect: backRect, action: onBack });

  return buttons;
}

// ---------- 2. 每日任务页面 ----------

export function buildTasksScreen(
  root: Node,
  save: SaveData,
  toast: string | null,
  onClaim: (id: DailyTaskId) => void,
  onGoCheckIn: () => void,
  onBack: () => void,
): MetaButton[] {
  buildRoom(root, 'menu');
  const gNode = makeNode('tasksUi', root);
  const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
  const buttons: MetaButton[] = [];

  const state = ensureDailyTasks(save);
  drawResourceBar(root, g, save, 28);
  makeLabel(root, '每日任务', DESIGN_W / 2, 165, 58, PAL.white, { lw: 13 });
  makeLabel(root, '每日 0 点刷新 · 全部完成可领 600 钞票', DESIGN_W / 2, 232, 28, PAL.white, {
    lw: 7,
  });

  if (toast) {
    makeLabel(root, toast, DESIGN_W / 2, 286, 30, PAL.gold, { lw: 8 });
  }

  let y = 340;
  for (const def of DAILY_TASKS) {
    const cur = Math.min(def.target, state.progress[def.id] ?? 0);
    const claimed = state.claimed.includes(def.id);
    const claimable = isDailyTaskClaimable(save, def.id);
    const cardH = 310;

    panel(g, 60, y, DESIGN_W - 120, cardH, {
      fill: PAL.paper,
      shade: '#EADCC8',
      r: 28,
      lw: OUTLINE,
      shadow: 10,
    });

    makeLabel(root, def.title, 110, y + 66, 40, INK, { align: 'left' });
    makeLabel(root, def.desc, 110, y + 124, 28, PAL.inkSoft, { align: 'left' });

    // 进度条
    const barW = 540;
    const ratio = Math.max(0, Math.min(1, cur / def.target));
    panel(g, 110, y + 178, barW, 34, { fill: '#E8DAC6', r: 16, lw: 4, shadow: 0 });
    if (ratio > 0) {
      fillRoundRect(g, 114, y + 182, Math.max(20, (barW - 8) * ratio), 26, 12, PAL.secondary);
    }
    makeLabel(root, `${cur} / ${def.target}`, 110 + barW / 2, y + 195, 22, INK);
    makeLabel(root, `奖励：💵 ${def.rewardCash} 钞票`, 110, y + 250, 26, PAL.primaryDark, {
      align: 'left',
    });

    const btnRect: Rect2D = { x: DESIGN_W - 330, y: y + 96, w: 230, h: 118 };
    const variant = claimed ? 'disabled' : claimable ? 'primary' : 'secondary';
    drawButtonPanel(g, btnRect.x, btnRect.y, btnRect.w, btnRect.h, variant);
    const label = claimed ? '已领取' : claimable ? '领取' : '进行中';
    makeLabel(
      root,
      label,
      btnRect.x + btnRect.w / 2,
      btnRect.y + 59,
      34,
      claimable ? PAL.white : claimed ? '#9A8D7E' : INK,
      { lw: claimable ? 7 : 0 },
    );
    buttons.push({
      rect: btnRect,
      disabled: !claimable,
      action: () => onClaim(def.id),
    });

    y += cardH + 38;
  }

  // 快捷跳转到签到 + 返回
  const ciRect: Rect2D = { x: 160, y: DESIGN_H - 270, w: 760, h: 108 };
  drawButtonPanel(g, ciRect.x, ciRect.y, ciRect.w, ciRect.h, 'accent');
  makeLabel(root, '📅 前往 7 日循环签到', DESIGN_W / 2, ciRect.y + 54, 36, PAL.white, { lw: 8 });
  buttons.push({ rect: ciRect, action: onGoCheckIn });

  const backRect: Rect2D = { x: 320, y: DESIGN_H - 136, w: 440, h: 102 };
  drawHomeBack(root, g, backRect);
  buttons.push({ rect: backRect, action: onBack });

  return buttons;
}

// ---------- 3. 7 日循环签到页面 ----------

export function buildCheckInScreen(
  root: Node,
  save: SaveData,
  toast: string | null,
  onClaimCheckIn: () => void,
  onBack: () => void,
): MetaButton[] {
  buildRoom(root, 'menu');
  const gNode = makeNode('checkInUi', root);
  const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
  const buttons: MetaButton[] = [];

  drawResourceBar(root, g, save, 28);
  makeLabel(root, '7 日循环签到', DESIGN_W / 2, 165, 58, PAL.white, { lw: 13 });
  makeLabel(
    root,
    `累计已签 ${save.checkIn.totalDays} 天 · 断签不重置`,
    DESIGN_W / 2,
    232,
    28,
    PAL.white,
    { lw: 7 },
  );

  if (toast) {
    makeLabel(root, toast, DESIGN_W / 2, 286, 30, PAL.gold, { lw: 8 });
  }

  const canSign = canCheckInToday(save);
  const doneInCycle = checkInCycleDay(save); // 0..7
  const nextIdx = save.checkIn.totalDays % 7; // 0..6

  // Day 1–6：3×2 网格
  const cardW = 296;
  const cardH = 300;
  const gapX = 32;
  const gapY = 34;
  const startX = (DESIGN_W - (3 * cardW + 2 * gapX)) / 2;
  const startY = 340;

  for (let i = 0; i < 6; i++) {
    const rw = CHECK_IN_REWARDS[i];
    const col2 = i % 3;
    const row = Math.floor(i / 3);
    const x = startX + col2 * (cardW + gapX);
    const y = startY + row * (cardH + gapY);
    const claimed = i < doneInCycle;
    const isToday = canSign && i === nextIdx;

    panel(g, x, y, cardW, cardH, {
      fill: isToday ? '#FFF3D6' : claimed ? '#E2F5EE' : PAL.paper,
      shade: isToday ? '#F5D693' : claimed ? '#C4E8DA' : '#EADCC8',
      stroke: isToday ? PAL.primary : INK,
      r: 24,
      lw: isToday ? 8 : OUTLINE,
      shadow: 8,
    });

    makeLabel(root, `第 ${rw.day} 天`, x + cardW / 2, y + 50, 30, INK);
    const cash = icon(root, 'cash', x + cardW / 2, y + 132, 96);
    if (isToday) popIcon(cash);
    if (claimed) icon(root, 'rtnCheck', x + cardW/2 + 45, y + 155, 43);
    makeLabel(root, rw.label, x + cardW / 2, y + 214, 30, PAL.primaryDark);
    makeLabel(
      root,
      claimed ? '✓ 已签' : isToday ? '今日可领' : '待解锁',
      x + cardW / 2,
      y + 262,
      24,
      claimed ? PAL.secondaryDark : isToday ? PAL.primary : PAL.inkSoft,
    );
  }

  // Day 7 大奖卡片
  const day7 = CHECK_IN_REWARDS[6];
  const d7Y = startY + 2 * (cardH + gapY) + 12;
  const d7Claimed = doneInCycle >= 7;
  const d7Today = canSign && nextIdx === 6;
  panel(g, startX, d7Y, 3 * cardW + 2 * gapX, 240, {
    fill: d7Today ? '#FFE9A8' : d7Claimed ? '#E2F5EE' : '#FFF7E0',
    shade: d7Today ? '#F2C75C' : d7Claimed ? '#C4E8DA' : '#EFE0B8',
    stroke: d7Today ? PAL.primary : INK,
    r: 28,
    lw: d7Today ? 8 : OUTLINE,
    shadow: 10,
  });
  const heart = icon(root, 'heart', startX + 86, d7Y + 78, 76);
  if (d7Today) popIcon(heart);
  makeLabel(root, '第 7 天大奖', startX + 250, d7Y + 78, 38, PAL.primaryDark);
  makeLabel(root, `👍 ${day7.label}（可兑换免费喘息）`, startX + 350, d7Y + 158, 30, INK);
  makeLabel(
    root,
    d7Claimed ? '✓ 本轮已领' : d7Today ? '今日可领' : '满 7 天领取',
    startX + 3 * cardW + 2 * gapX - 150,
    d7Y + 120,
    28,
    d7Claimed ? PAL.secondaryDark : PAL.primary,
  );

  // 立即签到主按钮
  const signRect: Rect2D = { x: 200, y: d7Y + 300, w: 680, h: 126 };
  drawButtonPanel(g, signRect.x, signRect.y, signRect.w, signRect.h, canSign ? 'primary' : 'disabled');
  makeLabel(
    root,
    canSign ? `立即签到（领 ${CHECK_IN_REWARDS[nextIdx].label}）` : '今日已签到，明天再来',
    DESIGN_W / 2,
    signRect.y + 63,
    36,
    canSign ? PAL.white : '#9A8D7E',
    { lw: canSign ? 8 : 0 },
  );
  buttons.push({ rect: signRect, disabled: !canSign, action: onClaimCheckIn });

  const backRect: Rect2D = { x: 320, y: DESIGN_H - 136, w: 440, h: 102 };
  drawHomeBack(root, g, backRect);
  buttons.push({ rect: backRect, action: onBack });

  return buttons;
}

// ---------- 4. 30 种包裹图鉴页面 ----------

export function buildCodexScreen(
  root: Node,
  f: Frame,
  save: SaveData,
  filter: CodexFilter,
  page: number,
  selectedId: string | null,
  onSelectFilter: (f: CodexFilter) => void,
  onPageChange: (p: number) => void,
  onSelectEntry: (id: string) => void,
  onBack: () => void,
): MetaButton[] {
  const { k,nav,back:backRect } = f;
  buildRoom(root, 'menu', 'region', f);
  const gNode = makeNode('codexUi', root);
  const g = addGraphics(gNode, DESIGN_W, f.height);
  const buttons: MetaButton[] = [];

  adaptiveResources(root,save,f);
  const unlockedCount = save.codexUnlocked.length;
  pageTitle(root,f,`包裹图鉴   ${unlockedCount} / ${CODEX_ENTRIES.length}`);
  makeLabel(root,`已领 ${unlockedCount*CODEX_REWARD_PRAISE} / 600 好评`,540,nav+46*k,Math.floor(12*k),PAL.white);

  // 分类标签（4 枚）
  const tabs: Array<{ key: CodexFilter; label: string }> = [
    { key: 'all', label: '全部 30' },
    { key: 'normal', label: '普通 8' },
    { key: 'special', label: '特殊 12' },
    { key: 'weird', label: '奇葩 10' },
  ];
  const tabW = (DESIGN_W-48*k)/4;
  const tabGap = 8*k;
  const tabStartX = (DESIGN_W - (tabs.length * tabW + (tabs.length - 1) * tabGap)) / 2;
  tabs.forEach((t, i) => {
    const rect: Rect2D = { x: tabStartX + i * (tabW + tabGap), y: nav+59*k, w: tabW, h: 44*k };
    const active = filter === t.key;
    drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, active ? 'primary' : 'secondary');
    makeLabel(root, t.label, rect.x + rect.w / 2, rect.y + rect.h/2, Math.floor(14*k), active ? PAL.white : INK, {
      lw: active ? 6 : 0,
    });
    buttons.push({ rect, action: () => onSelectFilter(t.key) });
  });

  // 筛选与分页（每页 12 格：3 列 × 4 行）
  const filtered: CodexEntry[] =
    filter === 'all' ? [...CODEX_ENTRIES] : CODEX_ENTRIES.filter((e) => e.category === filter);
  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.max(0, Math.min(page, totalPages - 1));
  const slice = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const gapX = 8*k, gapY = 8*k;
  const startX = 12*k, startY = nav+111*k;
  const boxY = backRect.y-(f.compact ? 68 : 94)*k;
  const boxH = backRect.y-boxY-gapY;
  const detailY = boxY-56*k;
  const cardW = (DESIGN_W-40*k)/3;
  const cardH = (detailY-startY)/4-gapY;
  const horizontal = cardH < 86*k;

  slice.forEach((entry, i) => {
    const col2 = i % 3;
    const row = Math.floor(i / 3);
    const x = startX + col2 * (cardW + gapX);
    const y = startY + row * (cardH + gapY);
    const unlocked = save.codexUnlocked.includes(entry.id);
    const selected = selectedId === entry.id;

    panel(g, x, y, cardW, cardH, {
      fill: unlocked ? PAL.paper : '#D8CDC0',
      shade: unlocked ? '#EADCC8' : '#C2B5A6',
      stroke: selected ? PAL.primary : INK,
      r: 22,
      lw: selected ? 8 : OUTLINE,
      shadow: 7,
    });

    const size = horizontal ? Math.min(cardH-8*k,34*k) : Math.min(cardH-39*k,52*k);
    const cx = x+(horizontal ? 20*k : cardW/2);
    const cy = y+(horizontal ? cardH*.47 : (cardH-34*k)/2);
    picture(root,'book',(unlocked ? 'card_' : 'lock_')+entry.id,cx-size/2,cy-size/2,size,size,'fit');
    const tx = x+cardW*(horizontal ? .66 : .5);
    makeLabel(root,unlocked ? entry.name : '未解锁',tx,y+(horizontal ? cardH*.3 : cardH-29*k),
      Math.floor((horizontal ? 12 : 14)*k),unlocked ? INK : '#665040');
    const trait = unlocked ? (horizontal ? entry.trait.split('·').pop()!.trim() : entry.trait) : '+20 好评';
    makeLabel(root,trait,tx,y+(horizontal ? cardH*.65 : cardH-13*k),
      Math.floor(Math.min(12*k,(cardW-(horizontal ? 42 : 6)*k)/trait.length)),PAL.secondaryDark);

    buttons.push({ rect: { x, y, w: cardW, h: cardH }, action: () => onSelectEntry(entry.id) });
  });

  // 翻页栏（多页时显示）
  if (totalPages > 1) {
    const prevRect: Rect2D = { x:12*k, y:detailY, w:95*k, h:48*k };
    const nextRect: Rect2D = { x:DESIGN_W-107*k, y:detailY, w:95*k, h:48*k };
    drawPager(root, g, prevRect, 'prev', '页', safePage > 0);
    buttons.push({ rect: prevRect, disabled: safePage <= 0, action: () => onPageChange(safePage - 1) });

    makeLabel(root, `${safePage + 1} / ${totalPages}`, DESIGN_W / 2, detailY + 24*k, 42, PAL.white, {
      lw: 7,
    });

    drawPager(root, g, nextRect, 'next', '页', safePage < totalPages - 1);
    buttons.push({
      rect: nextRect,
      disabled: safePage >= totalPages - 1,
      action: () => onPageChange(safePage + 1),
    });
  }

  // 底部详情框
  const activeEntry = CODEX_ENTRIES.find((e) => e.id === selectedId) ?? slice[0];
  panel(g, 12*k, boxY, DESIGN_W-24*k, boxH, {
    fill: PAL.cream,
    shade: '#EEDCC6',
    r: 24,
    lw: OUTLINE,
    shadow: 8,
  });
  if (activeEntry) {
    const unlocked = save.codexUnlocked.includes(activeEntry.id);
    if (unlocked) {
      makeLabel(root, `${activeEntry.icon}  ${activeEntry.name}（${activeEntry.trait}）`, DESIGN_W / 2, boxY + boxH*.29, 38, INK);
      makeLabel(root, `「${activeEntry.quip}」`, DESIGN_W / 2, boxY + boxH*.68, 30, PAL.primaryDark);
    } else {
      makeLabel(root, `❓ 尚未收集：${activeEntry.name}`, DESIGN_W / 2, boxY + boxH*.29, 38, '#7D7164');
      makeLabel(
        root,
        '在关卡中遇到对应类型包裹并完成对局即可解锁（+20 好评）',
        DESIGN_W / 2,
        boxY + boxH*.68,
        30,
        PAL.inkSoft,
      );
    }
  }

  drawHomeBack(root, g, backRect);
  buttons.push({ rect: backRect, action: onBack });

  return buttons;
}

// ---------- 5. 每日固定种子无尽爆单榜页面 ----------

export function buildDailyBoardScreen(
  root: Node,
  save: SaveData,
  onStartDaily: () => void,
  onBack: () => void,
): MetaButton[] {
  buildRoom(root, 'menu');
  const gNode = makeNode('dailyBoardUi', root);
  const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
  const buttons: MetaButton[] = [];

  const dateKey = todayKey();
  const bundle = buildDailyLevel(dateKey);
  const today = ensureDailyEndlessToday(save);
  const board = buildDailyLeaderboard(dateKey, today.bestScore, today.bestDuration, today.bestCombo);
  const tier = dailyRankTier(today.bestScore);

  drawResourceBar(root, g, save, 28);
  makeLabel(root, '🔥 每日无尽爆单榜', DESIGN_W / 2, 148, 54, PAL.gold, { lw: 13 });
  makeLabel(
    root,
    `${dateKey} · 固定种子 ${bundle.seedTag} · 公平竞技（无设施加成）`,
    DESIGN_W / 2,
    206,
    24,
    PAL.white,
    { lw: 7 },
  );

  // 今日主题与我的战绩卡
  panel(g, 48, 240, DESIGN_W - 96, 224, {
    fill: PAL.paper,
    shade: '#EAE0F5',
    light: PAL.white,
    r: 28,
    lw: OUTLINE,
    shadow: 9,
    gloss: true,
  });
  makeLabel(root, `🎯 今日主题：${bundle.theme.title}`, 84, 286, 34, PAL.primaryDark, { align: 'left' });
  makeLabel(root, bundle.theme.desc, 84, 332, 23, PAL.inkSoft, { align: 'left' });

  // 三枚迷你战绩胶囊
  const statY = 368;
  const statW = 294;
  const statGap = 18;
  const statStartX = 80;
  const rankText = board.playerRank ? `第 ${board.playerRank} 名 · ${tier.icon}${tier.name}` : '未上榜 · 待挑战';
  const statItems: Array<{ label: string; value: string; accent: string }> = [
    { label: '今日最佳', value: today.bestScore > 0 ? `${today.bestScore} 分` : '暂未出战', accent: PAL.primary },
    { label: '今日排名', value: rankText, accent: PAL.secondaryDark },
    {
      label: '历史最高',
      value: save.dailyEndless.allTime.bestScore > 0 ? `${save.dailyEndless.allTime.bestScore} 分` : '--',
      accent: PAL.flowDark,
    },
  ];
  statItems.forEach((st, idx) => {
    const sx = statStartX + idx * (statW + statGap);
    panel(g, sx, statY, statW, 76, {
      fill: '#FFF7EA',
      shade: '#F0DEC2',
      r: 16,
      lw: 3.5,
      shadow: 3,
    });
    makeLabel(root, st.label, sx + statW / 2, statY + 23, 20, PAL.inkSoft);
    makeLabel(root, st.value, sx + statW / 2, statY + 53, 22, st.accent);
  });

  // Top 10 排行榜面板
  const listX = 48;
  const listY = 488;
  const listW = DESIGN_W - 96;
  const listH = 1368;
  panel(g, listX, listY, listW, listH, {
    fill: '#254F47',
    shade: '#143932',
    light: '#367364',
    r: 28,
    lw: OUTLINE,
    shadow: 10,
    hi: 0.05,
    lo: 0.08,
  });

  // 表头
  const headerY = listY + 38;
  makeLabel(root, '名次', listX + 76, headerY, 24, '#EBFAEC');
  makeLabel(root, '驿站店长', listX + 200, headerY, 24, '#EBFAEC', { align: 'left' });
  makeLabel(root, '存活', listX + 610, headerY, 24, '#EBFAEC');
  makeLabel(root, '连击', listX + 735, headerY, 24, '#EBFAEC');
  makeLabel(root, '得分', listX + listW - 56, headerY, 24, PAL.gold, { align: 'right' });

  const rowStartY = listY + 72;
  const rowH = 114;
  const rowGap = 12;
  for (let i = 0; i < board.rows.length; i++) {
    const row = board.rows[i];
    const ry = rowStartY + i * (rowH + rowGap);
    const isTop3 = row.rank <= 3;
    const fill = row.isPlayer ? '#FFF3C4' : isTop3 ? '#387767' : '#2E6156';
    const shade = row.isPlayer ? '#F5D67B' : isTop3 ? '#265D50' : '#234D43';
    panel(g, listX + 22, ry, listW - 44, rowH, {
      fill,
      shade,
      stroke: row.isPlayer ? PAL.primary : isTop3 ? PAL.gold : '#4B8676',
      r: 20,
      lw: row.isPlayer ? 6 : 3.5,
      shadow: 4,
    });

    const badgeFill =
      row.rank === 1 ? PAL.gold : row.rank === 2 ? '#CBD6EB' : row.rank === 3 ? '#E59A64' : '#4B8676';
    badge(g, listX + 76, ry + rowH / 2, 30, badgeFill, { lw: 3.5, shadow: 3 });
    makeLabel(
      root,
      row.rank === 1 ? '👑' : `${row.rank}`,
      listX + 76,
      ry + rowH / 2 + 1,
      row.rank === 1 ? 32 : 28,
      row.rank <= 3 ? INK : PAL.white,
      { lw: row.rank <= 3 ? 0 : 4 },
    );

    const textCol = row.isPlayer ? INK : PAL.white;
    const subCol = row.isPlayer ? PAL.primaryDark : '#EBFAEC';
    makeLabel(root, row.name, listX + 136, ry + rowH / 2, 30, textCol, { align: 'left' });
    makeLabel(root, `${row.duration}s`, listX + 610, ry + rowH / 2, 26, subCol);
    makeLabel(root, `${row.maxCombo}`, listX + 735, ry + rowH / 2, 26, subCol);
    makeLabel(
      root,
      `${row.score}`,
      listX + listW - 56,
      ry + rowH / 2,
      34,
      row.isPlayer ? PAL.primaryDark : PAL.gold,
      { align: 'right', lw: row.isPlayer ? 0 : 5 },
    );
  }

  // 底部行动按钮：立即冲榜 + 返回主界面
  const playRect: Rect2D = { x: 180, y: 1894, w: 720, h: 132 };
  drawButtonPanel(g, playRect.x, playRect.y, playRect.w, playRect.h, 'primary');
  const playLabel = today.attempts > 0 ? '🔥 再战今日爆单（同种子冲榜）' : '🔥 立即开始今日无尽爆单';
  makeLabel(root, playLabel, DESIGN_W / 2, playRect.y + 66, 38, PAL.white, { lw: 9 });
  buttons.push({ rect: playRect, action: onStartDaily });

  const backRect: Rect2D = { x: 320, y: 2060, w: 440, h: 102 };
  drawHomeBack(root, g, backRect);
  buttons.push({ rect: backRect, action: onBack });

  return buttons;
}
