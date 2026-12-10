/**
 * 局外循环界面渲染库（升级 / 每日任务 / 7 日签到 / 30 种包裹图鉴）。
 *
 * 采用与主流程一致的中式市井卡通矢量风格（`style.ts` + `art.ts`），
 * 不额外声明 `@ccclass` 组件，直接渲染到 `AppFlow` 的屏幕根节点并返回可点击热区列表。
 */

import { Graphics, Node } from 'cc';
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
  ensureDailyTasks,
  isDailyTaskClaimable,
  totalStars,
  type SaveData,
} from '../platform/storage';
import { buildRoom } from './art';
import type { Rect2D } from './coord';
import { DESIGN_H, DESIGN_W } from './layout';
import {
  INK,
  OUTLINE,
  PAL,
  addGraphics,
  badge,
  drawButtonPanel,
  fillRoundRect,
  makeLabel,
  makeNode,
  panel,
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
    { icon: '💵', text: `${save.cash}`, x: 40, w: 320, fill: PAL.paper },
    { icon: '👍', text: `${save.praise}`, x: 380, w: 320, fill: PAL.paper },
    { icon: '⭐', text: `${totalStars(save)}/180`, x: 720, w: 320, fill: PAL.paper },
  ];
  for (const p of pills) {
    panel(g, p.x, y, p.w, 68, { fill: p.fill, shade: '#EADCC8', r: 22, lw: 5, shadow: 5 });
    makeLabel(root, `${p.icon} ${p.text}`, p.x + p.w / 2, y + 34, 30, INK);
  }
}

// ---------- 1. 驿站设施升级页面 ----------

export function buildUpgradesScreen(
  root: Node,
  save: SaveData,
  toast: string | null,
  onUpgrade: (id: FacilityId) => void,
  onBack: () => void,
): MetaButton[] {
  buildRoom(root, 'menu');
  const gNode = makeNode('upgradesUi', root);
  const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
  const buttons: MetaButton[] = [];

  drawResourceBar(root, g, save, 28);
  makeLabel(root, '驿站设施升级', DESIGN_W / 2, 152, 54, PAL.white, { lw: 12 });

  if (toast) {
    makeLabel(root, toast, DESIGN_W / 2, 206, 28, PAL.gold, { lw: 8 });
  }

  let y = 242;
  const cardH = 266;
  const gap = 22;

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
    makeLabel(root, def.icon, 134, y + cardH / 2, 56, INK);

    // 名称与等级
    makeLabel(root, def.name, 220, y + 66, 38, INK, { align: 'left' });
    panel(g, 470, y + 40, 146, 48, {
      fill: maxed ? PAL.secondary : PAL.gold,
      shade: maxed ? PAL.secondaryDark : PAL.goldDark,
      r: 14,
      lw: 4,
      shadow: 3,
    });
    makeLabel(root, `Lv.${lv}/${def.maxLevel}`, 543, y + 64, 24, maxed ? PAL.white : INK, {
      lw: maxed ? 5 : 0,
    });

    // 当前效果 + 下一级预告
    makeLabel(root, `当前：${def.effectText(lv)}`, 220, y + 134, 25, PAL.inkSoft, { align: 'left' });
    if (!maxed) {
      makeLabel(root, `下级：${def.effectText(lv + 1)}`, 220, y + 184, 25, PAL.secondaryDark, {
        align: 'left',
      });
    } else {
      makeLabel(root, '已升至满级，效果全部生效', 220, y + 184, 25, PAL.secondaryDark, {
        align: 'left',
      });
    }

    // 升级按钮
    const btnRect: Rect2D = { x: DESIGN_W - 320, y: y + 72, w: 236, h: 120 };
    const variant = maxed ? 'accent' : canAfford ? 'primary' : 'disabled';
    drawButtonPanel(g, btnRect.x, btnRect.y, btnRect.w, btnRect.h, variant);

    if (maxed) {
      makeLabel(root, '已满级', btnRect.x + btnRect.w / 2, btnRect.y + 60, 32, PAL.white, { lw: 7 });
    } else if (canAfford) {
      makeLabel(root, '升级', btnRect.x + btnRect.w / 2, btnRect.y + 42, 34, PAL.white, { lw: 7 });
      makeLabel(root, `💵 ${cost}`, btnRect.x + btnRect.w / 2, btnRect.y + 84, 26, '#FFF4DE', {
        lw: 5,
      });
    } else {
      makeLabel(root, `💵 ${cost}`, btnRect.x + btnRect.w / 2, btnRect.y + 42, 28, '#8E8276');
      makeLabel(root, `差 ${cost - save.cash}`, btnRect.x + btnRect.w / 2, btnRect.y + 84, 24, PAL.danger);
    }

    buttons.push({
      rect: btnRect,
      disabled: maxed || !canAfford,
      action: () => onUpgrade(def.id),
    });

    y += cardH + gap;
  }

  const backRect: Rect2D = { x: 320, y: DESIGN_H - 136, w: 440, h: 102 };
  drawButtonPanel(g, backRect.x, backRect.y, backRect.w, backRect.h, 'secondary');
  makeLabel(root, '返回主界面', DESIGN_W / 2, backRect.y + 51, 36, INK);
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
  drawButtonPanel(g, backRect.x, backRect.y, backRect.w, backRect.h, 'secondary');
  makeLabel(root, '返回主界面', DESIGN_W / 2, backRect.y + 51, 36, INK);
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
    makeLabel(root, '💵', x + cardW / 2, y + 132, 68, INK);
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
  makeLabel(root, '🏆 第 7 天大奖', startX + 210, d7Y + 78, 38, PAL.primaryDark);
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
  drawButtonPanel(g, backRect.x, backRect.y, backRect.w, backRect.h, 'secondary');
  makeLabel(root, '返回主界面', DESIGN_W / 2, backRect.y + 51, 36, INK);
  buttons.push({ rect: backRect, action: onBack });

  return buttons;
}

// ---------- 4. 30 种包裹图鉴页面 ----------

export function buildCodexScreen(
  root: Node,
  save: SaveData,
  filter: CodexFilter,
  page: number,
  selectedId: string | null,
  onSelectFilter: (f: CodexFilter) => void,
  onPageChange: (p: number) => void,
  onSelectEntry: (id: string) => void,
  onBack: () => void,
): MetaButton[] {
  buildRoom(root, 'menu');
  const gNode = makeNode('codexUi', root);
  const g = addGraphics(gNode, DESIGN_W, DESIGN_H);
  const buttons: MetaButton[] = [];

  drawResourceBar(root, g, save, 28);
  const unlockedCount = save.codexUnlocked.length;
  makeLabel(root, '包裹图鉴', DESIGN_W / 2, 148, 54, PAL.white, { lw: 12 });
  makeLabel(
    root,
    `已收集 ${unlockedCount} / ${CODEX_ENTRIES.length} · 已领 ${unlockedCount * CODEX_REWARD_PRAISE} / 600 好评`,
    DESIGN_W / 2,
    208,
    26,
    PAL.white,
    { lw: 7 },
  );

  // 分类标签（4 枚）
  const tabs: Array<{ key: CodexFilter; label: string }> = [
    { key: 'all', label: '全部 30' },
    { key: 'normal', label: '普通 8' },
    { key: 'special', label: '特殊 12' },
    { key: 'weird', label: '奇葩 10' },
  ];
  const tabW = 228;
  const tabGap = 20;
  const tabStartX = (DESIGN_W - (tabs.length * tabW + (tabs.length - 1) * tabGap)) / 2;
  tabs.forEach((t, i) => {
    const rect: Rect2D = { x: tabStartX + i * (tabW + tabGap), y: 244, w: tabW, h: 66 };
    const active = filter === t.key;
    drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, active ? 'primary' : 'secondary');
    makeLabel(root, t.label, rect.x + rect.w / 2, rect.y + 33, 26, active ? PAL.white : INK, {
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

  const cardW = 304;
  const cardH = 264;
  const gapX = 28;
  const gapY = 24;
  const startX = (DESIGN_W - (3 * cardW + 2 * gapX)) / 2;
  const startY = 340;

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

    makeLabel(root, unlocked ? entry.icon : '❓', x + cardW / 2, y + 84, 68, INK);
    makeLabel(
      root,
      unlocked ? entry.name : '未解锁',
      x + cardW / 2,
      y + 168,
      28,
      unlocked ? INK : '#7D7164',
    );
    makeLabel(
      root,
      unlocked ? entry.trait : '+20 好评',
      x + cardW / 2,
      y + 216,
      21,
      unlocked ? PAL.secondaryDark : PAL.inkSoft,
    );

    buttons.push({ rect: { x, y, w: cardW, h: cardH }, action: () => onSelectEntry(entry.id) });
  });

  // 翻页栏（多页时显示）
  const detailY = startY + 4 * (cardH + gapY) + 16;
  if (totalPages > 1) {
    const prevRect: Rect2D = { x: 160, y: detailY - 12, w: 180, h: 62 };
    const nextRect: Rect2D = { x: DESIGN_W - 340, y: detailY - 12, w: 180, h: 62 };
    drawButtonPanel(g, prevRect.x, prevRect.y, prevRect.w, prevRect.h, safePage > 0 ? 'secondary' : 'disabled');
    makeLabel(root, '‹ 上页', prevRect.x + 90, prevRect.y + 31, 26, safePage > 0 ? INK : '#A79C90');
    buttons.push({ rect: prevRect, disabled: safePage <= 0, action: () => onPageChange(safePage - 1) });

    makeLabel(root, `${safePage + 1} / ${totalPages}`, DESIGN_W / 2, detailY + 19, 28, PAL.white, {
      lw: 7,
    });

    drawButtonPanel(
      g,
      nextRect.x,
      nextRect.y,
      nextRect.w,
      nextRect.h,
      safePage < totalPages - 1 ? 'secondary' : 'disabled',
    );
    makeLabel(
      root,
      '下页 ›',
      nextRect.x + 90,
      nextRect.y + 31,
      26,
      safePage < totalPages - 1 ? INK : '#A79C90',
    );
    buttons.push({
      rect: nextRect,
      disabled: safePage >= totalPages - 1,
      action: () => onPageChange(safePage + 1),
    });
  }

  // 底部详情框
  const boxY = totalPages > 1 ? detailY + 70 : detailY;
  const activeEntry = CODEX_ENTRIES.find((e) => e.id === selectedId) ?? slice[0];
  panel(g, 56, boxY, DESIGN_W - 112, 210, {
    fill: PAL.cream,
    shade: '#EEDCC6',
    r: 24,
    lw: OUTLINE,
    shadow: 8,
  });
  if (activeEntry) {
    const unlocked = save.codexUnlocked.includes(activeEntry.id);
    if (unlocked) {
      makeLabel(root, `${activeEntry.icon}  ${activeEntry.name}（${activeEntry.trait}）`, DESIGN_W / 2, boxY + 62, 32, INK);
      makeLabel(root, `「${activeEntry.quip}」`, DESIGN_W / 2, boxY + 136, 26, PAL.primaryDark);
    } else {
      makeLabel(root, `❓ 尚未收集：${activeEntry.name}`, DESIGN_W / 2, boxY + 66, 32, '#7D7164');
      makeLabel(
        root,
        '在关卡中遇到对应类型包裹并完成对局即可解锁（+20 好评）',
        DESIGN_W / 2,
        boxY + 136,
        24,
        PAL.inkSoft,
      );
    }
  }

  const backRect: Rect2D = { x: 320, y: DESIGN_H - 136, w: 440, h: 102 };
  drawButtonPanel(g, backRect.x, backRect.y, backRect.w, backRect.h, 'secondary');
  makeLabel(root, '返回主界面', DESIGN_W / 2, backRect.y + 51, 36, INK);
  buttons.push({ rect: backRect, action: onBack });

  return buttons;
}
