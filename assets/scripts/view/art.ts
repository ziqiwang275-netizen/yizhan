/**
 * v3 全新原创卡通美术库 ·「星夜急便屋」（动漫夜市手绘卡通风）。
 *
 * 彻底抛弃前两版白昼条纹/雨棚模板，从零重构整套视觉隐喻：
 * 1. 场景：暮夜靛蓝星空 + 弯月闪星 + 远景暖灯屋顶天际线 + 暖橘红发光灯笼串 + 窗棂暗纹墙面
 * 2. 传送带：复古动漫磁浮滚筒轨道（黄铜护轨 + 滚动立体发光滚轴 + 进货拱门 + 红光警报闸）
 * 3. 货架：发光复古街机分拣舱（深靛紫外壳 + 霓虹发光招牌 + 能量胶囊进度条 + 拱形柔光内龛 + 黄铜浮板）
 * 4. 包裹：贴纸插画风精品邮包（7 种独立造型：红蜡封口礼盒、红木铜边宝箱、晶透易碎玻璃箱/软绵泡泡垫、金蝴蝶结神秘礼盒、铸铁铆钉重箱、火焰尾翼火箭急件、电光回旋退货包）
 * 5. 吉祥物：全新原创店长柴犬「阿柴」（红白必胜头带 + 经典豆豆眉 + 卷尾巴 + 夜市竹编货篮）
 */

import { Graphics, Node, Vec3 } from 'cc';
import { WRAP_DURATION } from '../core/levels';
import { canPack, isLocked, occupiedSlots } from '../core/shelf';
import type { Package, PropKind, ScaleSlot, Zone } from '../core/types';
import type { Rect2D } from './coord';
import { DESIGN_H, DESIGN_W, HUD_H, ICON, zoneLabel, type Layout } from './layout';
import {
  INK,
  OUTLINE,
  PAL,
  addGraphics,
  badge,
  col,
  fillCircle,
  fillEllipse,
  fillPoly,
  fillRect,
  fillRoundRect,
  groundShadow,
  hazard,
  makeLabel,
  makeNode,
  panel,
  softGlowCircle,
  strokeCircle,
  strokeEllipse,
  strokePoly,
  strokeRect,
  strokeRoundRect,
  zoneTheme,
} from './style';

export type CatMood = 'idle' | 'happy' | 'panic';

// ---------- 1. 星夜急便屋：暮夜星空 + 屋顶天际线 + 发光灯笼串 ----------

export function buildRoom(parent: Node, mode: 'game' | 'game_dual' | 'menu' = 'game'): Node {
  const root = makeNode('room', parent);
  const g = addGraphics(root, DESIGN_W, DESIGN_H);
  const inGame = mode !== 'menu';
  const showSkyline = mode !== 'game_dual';

  // 1. 暮夜渐层星空背景（深靛蓝 → 梦幻紫蓝 → 暮色绯紫地平线）
  fillRect(g, 0, 0, DESIGN_W, 704, '#181C3B');
  fillRect(g, 0, 210, DESIGN_W, 494, '#212650', 220);
  fillRect(g, 0, 420, DESIGN_W, 284, '#2E2F63', 200);
  fillRect(g, 0, 580, DESIGN_W, 124, '#47396E', 165);

  // 闪烁小星辰与柔光星点
  const stars: Array<[number, number, number]> = [
    [96, 232, 3.5],
    [186, 268, 2.5],
    [340, 224, 4],
    [488, 250, 3],
    [624, 218, 3.5],
    [762, 260, 2.8],
    [912, 228, 4.2],
    [1010, 274, 3],
    [150, 310, 2.5],
    [830, 304, 3],
  ];
  for (const [sx, sy, sr] of stars) {
    const ry = inGame ? sy : sy - 110;
    if (ry < 16) continue;
    fillCircle(g, sx, ry, sr, '#FFF3B8', 220);
    if (sr >= 3.8) {
      fillRect(g, sx - sr * 2, ry - 1, sr * 4, 2, '#FFF3B8', 150);
      fillRect(g, sx - 1, ry - sr * 2, 2, sr * 4, '#FFF3B8', 150);
    }
  }

  // 2. 暖金弯月与柔和月晕
  const moonX = inGame ? 540 : 880;
  const moonY = inGame ? 268 : 158;
  const moonR = inGame ? 32 : 46;
  softGlowCircle(g, moonX, moonY, moonR * 2.4, '#FFE58F', 55);
  fillCircle(g, moonX, moonY, moonR, '#FFE88A');
  fillCircle(g, moonX + moonR * 0.42, moonY - moonR * 0.16, moonR * 0.86, inGame ? '#212650' : '#181C3B');

  // 3. 远景动漫社区屋顶天际线（温暖亮灯的小窗户剪影）
  if (showSkyline) {
    const baseY = inGame ? 344 : 560;
    drawNightSkyline(g, baseY);
  }

  // 4. 挂满温暖灯笼的节日灯笼装饰：局内铺满整行灯笼串，菜单页只挂左右对称双灯笼避免遮挡顶部资源栏与标题
  if (inGame) {
    drawLanternGarland(g, HUD_H + 8, 6);
  } else {
    drawSideLantern(g, 56, 134, true);
    drawSideLantern(g, DESIGN_W - 56, 134, false);
  }

  // 5. 中段深靛青窗棂护墙（低噪高对比，让奶白发光分拣舱成为视觉绝对焦点）
  fillRect(g, 0, 704, DESIGN_W, 1076, PAL.wallMint);
  // 精致柔和的菱形/窗棂暗纹格栅
  for (let x = 0; x < DESIGN_W; x += 135) {
    fillRect(g, x, 704, 4, 1076, '#323A6B', 110);
  }
  for (let y = 760; y < 1770; y += 140) {
    fillRect(g, 0, y, DESIGN_W, 3, '#323A6B', 95);
  }

  // 黄铜与朱红腰线横梁
  panel(g, -8, 684, DESIGN_W + 16, 26, {
    fill: '#3B3463',
    shade: '#262147',
    light: '#5A508C',
    r: 0,
    lw: 5,
    shadow: 6,
  });
  fillRect(g, 0, 693, DESIGN_W, 7, PAL.gold, 210);

  // 6. 底部夜市石板与暖砖地坪
  fillRect(g, 0, 1780, DESIGN_W, DESIGN_H - 1780, PAL.floor);
  for (let row = 0; row < 6; row++) {
    const ty = 1786 + row * 94;
    const offset = (row % 2) * 90;
    for (let tx = -90 + offset; tx < DESIGN_W + 90; tx += 180) {
      const cx = Math.max(0, tx);
      const cw = Math.min(DESIGN_W, tx + 168) - cx;
      if (cw <= 8) continue;
      fillRoundRect(g, cx + 4, ty + 4, cw - 8, 82, 12, PAL.floorShade, 160);
      strokeRoundRect(g, cx + 4, ty + 4, cw - 8, 82, 12, '#433863', 3, 120);
    }
  }
  fillRect(g, 0, 1776, DESIGN_W, 6, INK);

  return root;
}

function drawNightSkyline(g: Graphics, baseY: number): void {
  const buildings: Array<{ x: number; w: number; h: number; roof?: boolean }> = [
    { x: 0, w: 120, h: 68, roof: true },
    { x: 112, w: 96, h: 48 },
    { x: 200, w: 110, h: 78, roof: true },
    { x: 304, w: 88, h: 52 },
    { x: 688, w: 94, h: 56 },
    { x: 774, w: 116, h: 76, roof: true },
    { x: 882, w: 92, h: 50 },
    { x: 966, w: 114, h: 66, roof: true },
  ];
  for (const b of buildings) {
    const top = baseY - b.h;
    fillRect(g, b.x, top, b.w, b.h + 18, '#171B3B');
    if (b.roof) {
      fillPoly(
        g,
        [
          [b.x - 8, top + 2],
          [b.x + b.w / 2, top - 24],
          [b.x + b.w + 8, top + 2],
        ],
        '#1D224A',
      );
    }
    // 暖黄亮灯小窗格
    for (let wx = b.x + 18; wx < b.x + b.w - 22; wx += 28) {
      for (let wy = top + 14; wy < baseY - 12; wy += 24) {
        if ((wx + wy) % 3 === 0) continue;
        fillRoundRect(g, wx, wy, 14, 14, 3, '#FFD97A', 210);
      }
    }
  }
}

function drawLanternGarland(g: Graphics, topY: number, count: number): void {
  // 弧形灯绳
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = t * DESIGN_W;
    const sag = Math.sin(t * Math.PI) * 26;
    pts.push([x, topY + sag]);
  }
  strokePoly(g, pts, INK, 6, false);
  strokePoly(g, pts, PAL.gold, 2.5, false, 180);

  // 逐盏绘制暖光小灯笼（珊瑚红与琥珀金交替）
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const lx = t * DESIGN_W;
    const wireH = topY + Math.sin(t * Math.PI) * 26;
    const ly = wireH + 28;
    const isCoral = i % 2 === 0;
    const bodyHex = isCoral ? '#FF5E6C' : '#FFB830';
    const glowHex = isCoral ? '#FF9472' : '#FFE484';

    // 柔和暖光晕
    softGlowCircle(g, lx, ly, 62, glowHex, 62);
    // 挂线
    strokePoly(g, [[lx, wireH], [lx, ly - 22]], INK, 4, false);
    // 灯笼主体（圆润椭圆 + 中央亮芯 + 竹骨弧线）
    fillEllipse(g, lx, ly, 24, 21, bodyHex);
    fillEllipse(g, lx - 4, ly - 4, 12, 11, '#FFF1B8', 155);
    strokeEllipse(g, lx, ly, 24, 21, INK, 4.5);
    strokeEllipse(g, lx, ly, 10, 20, INK, 2.2, 130);
    // 上下金帽 + 金色小流苏
    fillRoundRect(g, lx - 11, ly - 24, 22, 7, 3, PAL.gold);
    strokeRoundRect(g, lx - 11, ly - 24, 22, 7, 3, INK, 2.5);
    fillRoundRect(g, lx - 10, ly + 18, 20, 6, 3, PAL.gold);
    strokeRoundRect(g, lx - 10, ly + 18, 20, 6, 3, INK, 2.5);
    strokePoly(g, [[lx, ly + 24], [lx, ly + 36]], PAL.gold, 3.5, false);
  }
}

/** 菜单页左右角对称挂灯笼（避让顶部资源栏与标题文字，零重叠）。 */
function drawSideLantern(g: Graphics, lx: number, ly: number, isCoral: boolean): void {
  const bodyHex = isCoral ? '#FF5E6C' : '#FFB830';
  const glowHex = isCoral ? '#FF9472' : '#FFE484';
  softGlowCircle(g, lx, ly, 58, glowHex, 58);
  strokePoly(g, [[lx, 0], [lx, ly - 22]], INK, 4, false);
  fillEllipse(g, lx, ly, 23, 20, bodyHex);
  fillEllipse(g, lx - 4, ly - 4, 11, 10, '#FFF1B8', 155);
  strokeEllipse(g, lx, ly, 23, 20, INK, 4.5);
  strokeEllipse(g, lx, ly, 9, 19, INK, 2.2, 130);
  fillRoundRect(g, lx - 10, ly - 23, 20, 6, 3, PAL.gold);
  strokeRoundRect(g, lx - 10, ly - 23, 20, 6, 3, INK, 2.5);
  fillRoundRect(g, lx - 9, ly + 17, 18, 6, 3, PAL.gold);
  strokeRoundRect(g, lx - 9, ly + 17, 18, 6, 3, INK, 2.5);
  strokePoly(g, [[lx, ly + 23], [lx, ly + 35]], PAL.gold, 3.5, false);
}

// ---------- 2. 复古动漫磁浮滚筒发光轨道 ----------

export function drawConveyorGraphics(
  g: Graphics,
  layout: Layout,
  stalled: boolean,
  timeSec: number,
  rush = false,
): void {
  g.clear();
  const dual = layout.beltYs.length === 2;
  const h = dual ? 166 : 216;
  const x = 32;
  const w = DESIGN_W - 64;
  const inset = dual ? 18 : 22;

  for (let bi = 0; bi < layout.beltYs.length; bi++) {
    const cy = layout.beltYs[bi];
    const y = cy - h / 2;
    const bx = x + inset;
    const by = y + inset;
    const bw = w - inset * 2;
    const bh = h - inset * 2;

    // 底部柔和霓虹氛围光晕（常态赛博青，爆单炽热橙红，停顿琥珀金）
    const neonHex = stalled ? PAL.gold : rush ? '#FF5E6C' : '#32E6D2';
    fillRoundRect(g, x - 6, y + 10, w + 12, h, dual ? 30 : 36, neonHex, 55);

    // 深靛紫轨道外壳
    panel(g, x, y, w, h, {
      fill: '#343D6B',
      shade: '#20264A',
      light: '#54619E',
      r: dual ? 28 : 34,
      lw: OUTLINE,
      shadow: dual ? 7 : 9,
      hi: 0.16,
      lo: 0.2,
    });

    // 上下黄铜金属导轨条 + 霓虹细灯带
    fillRoundRect(g, x + 46, y + 6, w - 92, 11, 5, PAL.gold);
    strokeRoundRect(g, x + 46, y + 6, w - 92, 11, 5, INK, 2.5);
    fillRoundRect(g, x + 46, y + h - 17, w - 92, 11, 5, '#D9941E');
    strokeRoundRect(g, x + 46, y + h - 17, w - 92, 11, 5, INK, 2.5);
    fillRect(g, x + 60, y + 18, w - 120, 4, neonHex, 210);
    fillRect(g, x + 60, y + h - 22, w - 120, 4, neonHex, 210);

    // 轨道深槽底色
    fillRoundRect(g, bx, by, bw, bh, 14, PAL.beltDark);

    // 一排排立体滚动圆柱滚轴（彻底抛弃平铺斜条纹！）
    const step = 54;
    const speed = rush ? 140 : 84;
    const off = stalled ? 0 : (timeSec * speed + bi * 27) % step;
    const barW = 30;
    for (let rx = bx + bw - 20 - off; rx > bx + 28; rx -= step) {
      const left = Math.max(bx + 36, rx);
      const right = Math.min(bx + bw - 14, rx + barW);
      const rw = right - left;
      if (rw < 6) continue;
      // 滚轴圆柱立体光影
      fillRoundRect(g, left, by + 6, rw, bh - 12, 8, '#3B4778');
      fillRoundRect(g, left + 4, by + 10, Math.max(3, rw * 0.36), bh - 20, 4, '#6A7CC2', 180);
      // 滚轴中心脉冲光点
      fillRoundRect(g, left + rw / 2 - 3, cy - 14, 6, 28, 3, neonHex, stalled ? 95 : 175);
      strokeRoundRect(g, left, by + 6, rw, bh - 12, 8, INK, 2.5);
    }

    // 流动光波箭头提示方向
    const chevStep = 162;
    const chevOff = stalled ? 0 : (timeSec * (speed * 1.15) + bi * 81) % chevStep;
    const ch = dual ? 15 : 19;
    for (let cx = bx + bw - 60 - chevOff; cx > bx + 58; cx -= chevStep) {
      strokePoly(
        g,
        [
          [cx + ch * 0.75, cy - ch],
          [cx - ch * 0.45, cy],
          [cx + ch * 0.75, cy + ch],
        ],
        neonHex,
        6,
        false,
        stalled ? 110 : 210,
      );
    }
    strokeRoundRect(g, bx, by, bw, bh, 14, INK, 5);

    // 右端：复古黄铜「进货拱门」出件口
    const rx = x + w - 44;
    panel(g, rx, y + 10, 44, h - 20, {
      fill: PAL.gold,
      shade: PAL.goldDark,
      light: '#FFF0A8',
      r: 18,
      lw: 5,
      shadow: 0,
    });
    fillRoundRect(g, rx + 10, y + 26, 24, h - 52, 10, '#14172E');
    fillCircle(g, rx + 22, y + 20, 5, '#4AF5CF');

    // 左端：红光激光警戒闸口（溢出末端）
    const hz = dual ? 30 : 36;
    hazard(g, bx + 2, by + 4, hz, bh - 8, 16, 0);
    strokeRoundRect(g, bx + 2, by + 4, hz, bh - 8, 8, INK, 4);
    softGlowCircle(g, bx + 2 + hz / 2, cy, 24, PAL.danger, 95);
    badge(g, bx + 2 + hz / 2, cy, 10, PAL.danger, { lw: 3, shadow: 0, light: '#FFB5C2' });
  }
}

// ---------- 3. 原创插画贴纸风 7 种精品邮包 ----------

export function drawBoxGraphics(
  g: Graphics,
  pkg: Package,
  cx: number,
  cy: number,
  size: number,
  heightSlots = 1,
): {
  badgeX: number;
  badgeY: number;
  badgeFontSize: number;
  badgeText: string;
  tagX: number;
  tagY: number;
  tagText: string | null;
  subNameY: number;
  subNameText: string | null;
} {
  const w = size;
  const h = size * heightSlots - (heightSlots > 1 ? 12 : 0);
  const x = cx - w / 2;
  const y = cy - h / 2;

  let fill: string = PAL.cardboard;
  let shade: string = PAL.cardboardShade;
  let light: string = PAL.cardboardLight;
  let tagText: string | null = null;
  let tagFill: string = PAL.gold;

  if (pkg.kind === 'fragile') {
    fill = pkg.wrapped ? '#6EF0C4' : PAL.fragile;
    shade = pkg.wrapped ? '#2BBF92' : PAL.fragileShade;
    light = pkg.wrapped ? '#C7FCEC' : '#B5F3FF';
    tagText = pkg.wrapped ? '已加固' : '易碎';
    tagFill = pkg.wrapped ? PAL.secondaryDark : PAL.danger;
  } else if (pkg.kind === 'large') {
    fill = PAL.large;
    shade = PAL.largeShade;
    light = '#FFA67D';
    tagText = '大件';
    tagFill = PAL.gold;
  } else if (pkg.kind === 'obscured') {
    fill = pkg.revealed ? PAL.cardboard : '#4A4373';
    shade = pkg.revealed ? PAL.cardboardShade : '#2E2852';
    light = pkg.revealed ? PAL.cardboardLight : '#766DA8';
    tagText = pkg.revealed ? '已扫' : '扫码';
    tagFill = pkg.revealed ? PAL.secondary : PAL.goldDark;
  } else if (pkg.kind === 'overweight') {
    fill = '#5D6C8A';
    shade = '#3B4661';
    light = '#95A6C7';
    tagText = '超重';
    tagFill = '#242C42';
  } else if (pkg.kind === 'urgent') {
    fill = '#FF4E6A';
    shade = '#C41F3E';
    light = '#FF99A9';
    tagText = '急件';
    tagFill = PAL.goldDark;
  } else if (pkg.kind === 'return') {
    fill = '#B36BFF';
    shade = '#7B34D6';
    light = '#DDB8FF';
    tagText = '退货';
    tagFill = '#4E1D9E';
  } else if (pkg.kind === 'vip') {
    fill = '#FFD644';
    shade = '#D98C00';
    light = '#FFF6BF';
    tagText = 'VIP';
    tagFill = '#E0286B';
  }

  // 金色 VIP 万能包裹专属：外围流金柔光 + 顶部三尖小皇冠
  if (pkg.kind === 'vip') {
    softGlowCircle(g, cx, cy, w * 0.72, '#FFE066', 92);
    const crown: Array<[number, number]> = [
      [cx - 26, y + 4],
      [cx - 32, y - 16],
      [cx - 12, y - 6],
      [cx, y - 22],
      [cx + 12, y - 6],
      [cx + 32, y - 16],
      [cx + 26, y + 4],
    ];
    fillPoly(g, crown, '#FFE055');
    strokePoly(g, crown, INK, 4, true);
    fillCircle(g, cx, y - 22, 4.5, PAL.primary);
  }

  // 急件专属：火焰火箭尾翼 + 黄金双翼
  if (pkg.kind === 'urgent') {
    for (const sx of [-1, 1]) {
      const wx = cx + sx * (w / 2 - 2);
      const wing: Array<[number, number]> = [
        [wx, cy - 16],
        [wx + sx * 22, cy - 26],
        [wx + sx * 14, cy - 4],
        [wx + sx * 22, cy + 6],
        [wx + sx * 10, cy + 16],
        [wx, cy + 12],
      ];
      fillPoly(g, wing, PAL.gold);
      strokePoly(g, wing, INK, 4, true);
    }
  }

  // 超重件专属：顶部铸铁粗环提手
  if (pkg.kind === 'overweight') {
    strokeRoundRect(g, cx - 22, y - 12, 44, 20, 10, '#95A6C7', 8);
    strokeRoundRect(g, cx - 22, y - 12, 44, 20, 10, INK, 3);
  }

  // 遮挡未扫专属：顶部金色礼盒蝴蝶结
  if (pkg.kind === 'obscured' && !pkg.revealed) {
    fillEllipse(g, cx - 16, y - 4, 16, 9, PAL.gold);
    strokeEllipse(g, cx - 16, y - 4, 16, 9, INK, 3.5);
    fillEllipse(g, cx + 16, y - 4, 16, 9, PAL.gold);
    strokeEllipse(g, cx + 16, y - 4, 16, 9, INK, 3.5);
    badge(g, cx, y - 3, 7, '#FFF2A8', { lw: 3, shadow: 0 });
  }

  // 接触柔影
  fillEllipse(g, cx, y + h + 5, w * 0.45, 9, INK, 85);

  // 已加固易碎件外圈：绵软云朵泡泡衬垫外缘！
  if (pkg.kind === 'fragile' && pkg.wrapped) {
    for (let bx = x + 10; bx <= x + w - 10; bx += 22) {
      fillCircle(g, bx, y + 2, 10, '#B9FCE4', 220);
      strokeCircle(g, bx, y + 2, 10, INK, 3);
      fillCircle(g, bx, y + h - 2, 10, '#B9FCE4', 220);
      strokeCircle(g, bx, y + h - 2, 10, INK, 3);
    }
  }

  // 圆润软弹糖果箱主体（加大圆角 r=26，更有 Q 弹动漫感）
  panel(g, x, y, w, h, {
    fill,
    shade,
    light,
    r: 26,
    lw: OUTLINE,
    shadow: 0,
    hi: 0.28,
    lo: 0.22,
    gloss: true,
  });

  // 各类型完全独立的插画构图（不再千篇一律竖胶带+右下条码！）
  if (pkg.kind === 'normal') {
    // 精品横向奶油丝带 + 右侧红色火漆蜡封章！
    const ry = cy - 4;
    fillRect(g, x + 5, ry - 11, w - 10, 22, PAL.tape, 235);
    strokeRect(g, x + 5, ry - 11, w - 10, 22, INK, 3.2);
    badge(g, x + w - 24, ry, 13, PAL.primary, { lw: 3, shadow: 2, light: '#FFA3B6' });
  } else if (pkg.kind === 'large') {
    // 红木铜边大货箱：上下双皮革束带 + 四角黄铜包角
    fillRect(g, x + 16, y + 6, 14, h - 12, '#5C2C16');
    strokeRect(g, x + 16, y + 6, 14, h - 12, INK, 3);
    fillRect(g, x + w - 30, y + 6, 14, h - 12, '#5C2C16');
    strokeRect(g, x + w - 30, y + 6, 14, h - 12, INK, 3);
    for (const [kx, ky] of [
      [x + 14, y + 14],
      [x + w - 14, y + 14],
      [x + 14, y + h - 14],
      [x + w - 14, y + h - 14],
    ]) {
      badge(g, kx, ky, 8, PAL.gold, { lw: 2.5, shadow: 0 });
    }
  } else if (pkg.kind === 'fragile' && !pkg.wrapped) {
    // 晶透冰蓝易碎箱：斜向晶体反光带 + 闪亮高脚杯标识
    fillPoly(
      g,
      [
        [x + 18, y + 8],
        [x + 42, y + 8],
        [x + 16, y + h - 16],
        [x + 8, y + h - 28],
      ],
      PAL.white,
      140,
    );
    drawSparkle(g, x + w - 24, y + 28, 11, PAL.white);
  } else if (pkg.kind === 'fragile' && pkg.wrapped) {
    // 3D 立体反光珍珠泡泡纹理
    for (let bx = x + 18; bx <= x + w - 18; bx += 24) {
      for (let by = y + 24; by <= y + h - 18; by += 24) {
        fillCircle(g, bx, by, 7.5, PAL.white, 130);
        strokeCircle(g, bx, by, 7.5, '#1D9E78', 1.8, 120);
        fillCircle(g, bx - 2.4, by - 2.4, 2.4, PAL.white, 240);
      }
    }
  } else if (pkg.kind === 'obscured' && !pkg.revealed) {
    // 暗夜神秘礼盒：十字金色绸带
    fillRect(g, cx - 9, y + 5, 18, h - 10, PAL.gold, 220);
    fillRect(g, x + 5, cy - 9, w - 10, 18, PAL.gold, 220);
    strokeRect(g, cx - 9, y + 5, 18, h - 10, INK, 2.8);
    strokeRect(g, x + 5, cy - 9, w - 10, 18, INK, 2.8);
  } else if (pkg.kind === 'overweight') {
    // 铸铁重箱：左下与右上黄黑警戒角 + 四铆钉
    fillPoly(g, [[x + 8, y + h - 8], [x + 36, y + h - 8], [x + 8, y + h - 36]], PAL.gold, 220);
    fillPoly(g, [[x + w - 8, y + 8], [x + w - 36, y + 8], [x + w - 8, y + 36]], PAL.gold, 220);
    for (const [rx, ry] of [
      [x + 18, y + 18],
      [x + w - 18, y + 18],
      [x + 18, y + h - 18],
      [x + w - 18, y + h - 18],
    ]) {
      fillCircle(g, rx, ry, 5, '#D2DDF0');
      strokeCircle(g, rx, ry, 5, INK, 2.2);
    }
  } else if (pkg.kind === 'urgent') {
    // 火箭急件：两侧斜向金光速度条
    strokePoly(g, [[x + 14, y + h - 22], [x + 30, y + h - 38]], PAL.gold, 5, false);
    strokePoly(g, [[x + w - 14, y + h - 22], [x + w - 30, y + h - 38]], PAL.gold, 5, false);
  } else if (pkg.kind === 'return') {
    // 电光紫退货包：对角浅紫条纹装饰
    fillPoly(
      g,
      [
        [x + 10, y + 34],
        [x + 34, y + 10],
        [x + 56, y + 10],
        [x + 10, y + 56],
      ],
      '#E8D0FF',
      150,
    );
  } else if (pkg.kind === 'vip') {
    // 鎏金 VIP 宝箱：斜向鎏金高光带 + 丝绒玫红横向绸带 + 四角闪烁白金星芒
    fillPoly(
      g,
      [
        [x + 14, y + 8],
        [x + 42, y + 8],
        [x + 16, y + h - 10],
        [x + 8, y + h - 22],
      ],
      PAL.white,
      160,
    );
    fillRect(g, x + 5, cy - 10, w - 10, 20, '#E0286B', 220);
    strokeRect(g, x + 5, cy - 10, w - 10, 20, INK, 3);
    drawSparkle(g, x + 18, y + 24, 11, PAL.white);
    drawSparkle(g, x + w - 18, y + h - 20, 12, PAL.white);
  }

  // 顶部居中特性贴纸胶囊（对称构图更利落！）
  const sy = y + 20;
  const sw = Math.min(w - 20, 86);
  if (tagText) {
    fillRoundRect(g, cx - sw / 2, sy - 13, sw, 26, 13, tagFill);
    fillRoundRect(g, cx - sw / 2 + 6, sy - 10, sw - 12, 6, 3, PAL.white, 95);
    strokeRoundRect(g, cx - sw / 2, sy - 13, sw, 26, 13, INK, 3.5);
  }

  // 正中偏下大号发光分区盾徽（居中超大辨识，彻底摆脱旧版偏左圆圈布局！）
  const br = Math.min(w, h) * 0.27;
  const bx = cx;
  const by = cy + (tagText ? 12 : 2);
  const isUnknown = pkg.kind === 'obscured' && !pkg.revealed;
  const badgeFill = isUnknown ? '#1E1A3B' : pkg.kind === 'vip' ? '#FFF6C4' : PAL.white;
  const ringColor =
    pkg.kind === 'vip'
      ? '#E0286B'
      : pkg.kind === 'return'
        ? PAL.flow
        : pkg.kind === 'overweight'
          ? '#2C3752'
          : isUnknown
            ? PAL.gold
            : zoneTheme(pkg.zone).accent;

  softGlowCircle(g, bx, by, br + 12, ringColor, 75);
  badge(g, bx, by, br + 5, ringColor, { lw: 4.5, shadow: 4 });
  badge(g, bx, by, br - 1.5, badgeFill, { lw: 3, shadow: 0 });

  const badgeText =
    pkg.kind === 'vip'
      ? '★'
      : pkg.kind === 'return'
        ? '退'
        : pkg.kind === 'overweight'
          ? '⚖'
          : isUnknown
            ? '?'
            : pkg.itemIcon || zoneLabel(pkg.zone);

  const showSubName =
    Boolean(pkg.itemName) &&
    pkg.kind !== 'vip' &&
    pkg.kind !== 'return' &&
    pkg.kind !== 'overweight' &&
    !isUnknown;

  if (showSubName) {
    // 底部柔和深色品名衬条，确保单品名清晰易读且不遮挡中心大图标
    const pillW = Math.min(w - 18, 84);
    fillRoundRect(g, cx - pillW / 2, y + h - 24, pillW, 20, 10, INK, 195);
  }

  return {
    badgeX: bx,
    badgeY: by,
    badgeFontSize: Math.round(br * (pkg.itemIcon && !isUnknown && pkg.kind !== 'return' && pkg.kind !== 'overweight' && pkg.kind !== 'vip' ? 1.18 : 1.28)),
    badgeText,
    tagX: cx,
    tagY: sy,
    tagText,
    subNameY: y + h - 14,
    subNameText: showSubName ? pkg.itemName! : null,
  };
}

export function createBoxNode(
  parent: Node,
  name: string,
  pkg: Package,
  size = ICON,
  heightSlots = 1,
): Node {
  const n = makeNode(name, parent, 0, 0);
  const g = addGraphics(n, size + 64, size * heightSlots + 42);
  const meta = drawBoxGraphics(g, pkg, 0, 0, size, heightSlots);
  const codeColor =
    pkg.kind === 'obscured' && !pkg.revealed
      ? PAL.gold
      : pkg.kind === 'vip'
        ? '#D96B00'
        : INK;
  makeLabel(n, meta.badgeText, meta.badgeX, meta.badgeY, meta.badgeFontSize, codeColor, {
    name: 'zoneCode',
  });
  if (meta.tagText) {
    makeLabel(n, meta.tagText, meta.tagX, meta.tagY, 19, PAL.white, {
      name: 'kindTag',
      lw: 4,
    });
  }
  if (meta.subNameText) {
    makeLabel(n, meta.subNameText, meta.tagX, meta.subNameY, 16, PAL.white, {
      name: 'itemName',
      lw: 3,
    });
  }
  if (pkg.kind === 'urgent' || pkg.kind === 'vip' || (pkg.kind === 'obscured' && !pkg.revealed)) {
    const barNode = makeNode('progressBar', n, 0, 0);
    addGraphics(barNode, size + 48, size + 56);
  }
  return n;
}

export function updateBoxOverlay(node: Node, pkg: Package, size = ICON, timeSec = 0): void {
  const barNode = node.getChildByName('progressBar');
  if (!barNode) return;
  const g = barNode.getComponent(Graphics);
  if (!g) return;
  g.clear();

  const half = size / 2;
  if (pkg.kind === 'vip') {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8.5);
    const pad = 6 + 5 * pulse;
    strokeRoundRect(
      g,
      -half - pad,
      -half - pad,
      size + pad * 2,
      size + pad * 2,
      30,
      PAL.gold,
      Math.round(5 + 3 * pulse),
      Math.round(145 + 100 * pulse),
    );
    drawSparkle(g, -half - 8, -half - 4 + Math.sin(timeSec * 7) * 5, 10 + 3 * pulse, '#FFF8B8');
    drawSparkle(g, half + 8, half - 6 + Math.cos(timeSec * 7) * 5, 9 + 3 * pulse, PAL.gold);
  } else if (pkg.kind === 'urgent' && pkg.urgentLeft !== undefined && pkg.urgentTotal && pkg.urgentTotal > 0) {
    const ratio = Math.max(0, Math.min(1, pkg.urgentLeft / pkg.urgentTotal));
    fillRoundRect(g, -half + 6, -half - 20, size - 12, 13, 6.5, INK, 225);
    if (ratio > 0) {
      const fill = ratio < 0.35 ? PAL.danger : PAL.gold;
      const bw = Math.max(8, (size - 16) * ratio);
      fillRoundRect(g, -half + 8, -half - 18, bw, 9, 4.5, fill);
      fillRoundRect(g, -half + 10, -half - 17, Math.max(4, bw - 4), 3, 1.5, PAL.white, 165);
    }
  } else if (pkg.kind === 'obscured' && pkg.scanningLeft > 0) {
    const ratio = Math.max(0, Math.min(1, 1 - pkg.scanningLeft / 0.6));
    const scanY = -half + 12 + (size - 24) * ratio;
    fillRect(g, -half + 6, scanY - 4, size - 12, 8, '#32FFE0', 235);
    fillRoundRect(g, -half + 6, -half - 20, size - 12, 13, 6.5, INK, 225);
    fillRoundRect(g, -half + 8, -half - 18, Math.max(8, (size - 16) * ratio), 9, 4.5, PAL.secondary);
  }
}

// ---------- 4b. 磅秤台与异常箱 ----------

export function drawScaleStation(
  g: Graphics,
  rect: Rect2D,
  slot: ScaleSlot | null,
  highlight: boolean,
): void {
  g.clear();
  panel(g, 0, 0, rect.w, rect.h, {
    fill: slot ? '#D0FFF0' : '#EBF7FF',
    shade: slot ? '#9BF0D4' : '#C2E2FA',
    light: PAL.white,
    r: 24,
    lw: OUTLINE,
    shadow: 7,
    gloss: true,
  });
  if (slot) {
    const ratio = Math.max(0, Math.min(1, 1 - slot.timeLeft / Math.max(0.01, slot.total)));
    fillRoundRect(g, 34, rect.h - 32, rect.w - 68, 16, 8, '#283157');
    if (ratio > 0) {
      fillRoundRect(g, 37, rect.h - 29, Math.max(12, (rect.w - 74) * ratio), 10, 5, PAL.secondary);
    }
  }
  if (highlight) {
    strokeRoundRect(g, -6, -6, rect.w + 12, rect.h + 12, 28, PAL.gold, 10);
  }
}

export function drawReturnBin(g: Graphics, rect: Rect2D, highlight: boolean): void {
  g.clear();
  panel(g, 0, 0, rect.w, rect.h, {
    fill: '#F5EBFF',
    shade: '#DAC0FC',
    light: PAL.white,
    r: 24,
    lw: OUTLINE,
    shadow: 7,
    gloss: true,
  });
  if (highlight) {
    strokeRoundRect(g, -6, -6, rect.w + 12, rect.h + 12, 28, PAL.gold, 10);
  }
}

// ---------- 4. 发光复古街机分拣舱（彻底告别传统木架！） ----------

export function shelfStackMetrics(rect: Layout['zones'][number], slots: number): {
  stackTop: number;
  rowH: number;
  bottom: number;
} {
  const stackTop = rect.stackTop - rect.y + 82;
  const stackH = rect.h - stackTop - 28;
  const rowH = Math.min(180, stackH / slots);
  const bottom = stackTop + rowH * slots;
  return { stackTop, rowH, bottom };
}

export function drawShelfFrame(
  g: Graphics,
  zone: Zone,
  rect: Layout['zones'][number],
  packFlash: number,
  highlightColor?: string,
  almostFullPulse = 0,
): void {
  g.clear();
  const used = occupiedSlots(zone);
  const ready = canPack(zone);
  const theme = zoneTheme(zone.index);

  // 1. 深靛紫街机外舱壳 + 底部柔光阴影
  fillRoundRect(g, 2, 10, rect.w - 4, rect.h, 30, '#0E1024', 110);
  panel(g, 0, 0, rect.w, rect.h, {
    fill: packFlash > 0 ? '#3BF2C4' : '#313766',
    shade: packFlash > 0 ? '#18B892' : '#20244A',
    light: '#4C5594',
    r: 30,
    lw: OUTLINE,
    shadow: 0,
    hi: 0.08,
    lo: 0.12,
  });

  // 2. 顶部霓虹发光招牌盒（带外溢柔光 + 左右发光角灯）
  fillRoundRect(g, 10, 10, rect.w - 20, 86, 22, theme.accent, 65);
  panel(g, 14, 12, rect.w - 28, 80, {
    fill: theme.accent,
    shade: theme.accentDark,
    light: theme.light,
    r: 20,
    lw: 5,
    shadow: 4,
    hi: 0.28,
    lo: 0.24,
    gloss: true,
  });
  fillRoundRect(g, 28, 22, rect.w - 56, 60, 14, PAL.white, 242);
  strokeRoundRect(g, 28, 22, rect.w - 56, 60, 14, theme.accentDark, 3);
  // 左右角灯珠
  fillCircle(g, 22, 52, 4.5, '#FFF5B8');
  fillCircle(g, rect.w - 22, 52, 4.5, '#FFF5B8');

  // 3. 街机胶囊能量进度格（替代旧版圆点）
  const segs = zone.slots;
  const segGap = 8;
  const maxTrackW = rect.w - 48;
  const segW = Math.min(46, (maxTrackW - (segs - 1) * segGap) / segs);
  const totalW = segs * segW + (segs - 1) * segGap;
  let sx = rect.w / 2 - totalW / 2;
  const sy = 109;
  for (let i = 0; i < segs; i++) {
    const on = i < used;
    const fill = on ? (ready ? PAL.secondary : theme.accent) : '#1D2142';
    fillRoundRect(g, sx, sy, segW, 16, 8, fill);
    if (on) fillRoundRect(g, sx + 4, sy + 3, Math.max(4, segW - 8), 4.5, 2.2, PAL.white, 180);
    strokeRoundRect(g, sx, sy, segW, 16, 8, INK, 3);
    sx += segW + segGap;
  }

  // 4. 奶白发光展示内舱（像夜市里亮着暖灯的精品展示柜，纸箱放进去极其醒目！）
  const { stackTop, rowH, bottom } = shelfStackMetrics(rect, zone.slots);
  const innerW = rect.w - 30;
  const innerH = rowH * zone.slots;
  fillRoundRect(g, 15, stackTop, innerW, innerH, 18, theme.bay);
  fillRect(g, 15, stackTop, innerW, 18, theme.bayShadow, 170);
  strokeRoundRect(g, 15, stackTop, innerW, innerH, 18, INK, 4.5);

  // 5. 每层拱形柔光小龛 + 空槽四角准星
  for (let i = 0; i < zone.slots; i++) {
    const slotBottom = bottom - rowH * i;
    const slotTop = slotBottom - rowH;
    // 拱形装饰背景龛
    const archW = Math.min(innerW - 24, 156);
    const archX = rect.w / 2 - archW / 2;
    fillRoundRect(g, archX, slotTop + 14, archW, rowH - 22, 24, theme.bayShadow, 90);

    // 空槽简约四角引导准星（轻盈科技感）
    if (i >= used) {
      const boxW = Math.min(innerW - 44, 112);
      const boxH = Math.min(rowH - 36, 98);
      const bx = rect.w / 2 - boxW / 2;
      const by = slotTop + (rowH - boxH) / 2;
      const arm = 16;
      const c = theme.accent;
      strokePoly(g, [[bx, by + arm], [bx, by], [bx + arm, by]], c, 3.5, false, 150);
      strokePoly(g, [[bx + boxW - arm, by], [bx + boxW, by], [bx + boxW, by + arm]], c, 3.5, false, 150);
      strokePoly(g, [[bx, by + boxH - arm], [bx, by + boxH], [bx + arm, by + boxH]], c, 3.5, false, 150);
      strokePoly(
        g,
        [[bx + boxW - arm, by + boxH], [bx + boxW, by + boxH], [bx + boxW, by + boxH - arm]],
        c,
        3.5,
        false,
        150,
      );
    }
  }

  // 6. 精致黄铜悬浮层板托条（轻巧利落，不再厚重压抑）
  for (let i = 0; i <= zone.slots; i++) {
    const y = bottom - rowH * i;
    fillRoundRect(g, 20, y - 6, rect.w - 40, 12, 6, PAL.gold);
    fillRoundRect(g, 26, y - 4, rect.w - 52, 4, 2, '#FFF3B5', 190);
    strokeRoundRect(g, 20, y - 6, rect.w - 40, 12, 6, INK, 3.2);
  }

  // 7. 缠泡泡纸进度条（0.4s 实时填充）
  if (isLocked(zone)) {
    const top = zone.items[zone.items.length - 1];
    const wl = top?.wrappingLeft ?? 0;
    if (wl > 0) {
      const ratio = Math.max(0, Math.min(1, 1 - wl / WRAP_DURATION));
      const bw = rect.w - 44;
      fillRoundRect(g, 22, 160, bw, 14, 7, '#1B1E3D');
      strokeRoundRect(g, 22, 160, bw, 14, 7, PAL.white, 2.5);
      fillRoundRect(g, 25, 163, Math.max(10, (bw - 6) * ratio), 8, 4, PAL.secondary);
    }
  }

  // 8. 打包闪光
  if (packFlash > 0) {
    fillRoundRect(g, 0, 0, rect.w, rect.h, 30, PAL.gold, Math.round(120 * packFlash));
    fillRoundRect(g, 0, 0, rect.w, rect.h, 30, PAL.white, Math.round(145 * packFlash));
  }

  // 9. 「差 1 件爆！」呼吸金光框
  if (almostFullPulse > 0 && !highlightColor) {
    strokeRoundRect(
      g,
      -5,
      -5,
      rect.w + 10,
      rect.h + 10,
      34,
      PAL.gold,
      Math.round(7 + 4 * almostFullPulse),
      Math.round(150 + 105 * almostFullPulse),
    );
  }

  // 10. 瞄准 / 易碎锁定 / 清仓选列高亮框
  if (highlightColor) {
    strokeRoundRect(g, -6, -6, rect.w + 12, rect.h + 12, 34, highlightColor, 10);
  }
}

// ---------- 5. 全新原创吉祥物：红头带柴犬店长「阿柴」 ----------

export interface CatWidget {
  node: Node;
  graphics: Graphics;
  redraw: (mood: CatMood, timeSec: number) => void;
}

/** 创建可复用的店长柴犬「阿柴」组件（保留导出接口名以零破坏兼容全项目）。 */
export function createCatWidget(parent: Node, x: number, y: number, scale = 1): CatWidget {
  const node = makeNode('mascotAChai', parent, x, y);
  node.setScale(new Vec3(scale, scale, 1));
  const graphics = addGraphics(node, 450, 410);
  // 精准居中对齐货篮正中的红色「阿柴」标牌（x=0, y=115）
  makeLabel(node, '阿柴', 0, 115, 32, PAL.primaryDark, { name: 'mascotName' });

  const redraw = (mood: CatMood, timeSec: number): void => {
    drawCatGraphics(graphics, mood, timeSec);
  };
  redraw('idle', 0);
  return { node, graphics, redraw };
}

export function drawCatGraphics(g: Graphics, mood: CatMood, timeSec: number): void {
  g.clear();
  const bob =
    mood === 'happy'
      ? Math.sin(timeSec * 12) * 9
      : mood === 'panic'
        ? Math.sin(timeSec * 28) * 5
        : Math.sin(timeSec * 2.8) * 2.5;
  const tailWag = Math.sin(timeSec * (mood === 'happy' ? 12 : 4)) * 12;

  groundShadow(g, 0, 162, 162, 28);

  // 标志性蓬松卷卷柴犬尾（甜甜圈状）
  badge(g, 128 + tailWag * 0.4, 30 + bob * 0.4, 42, '#F29D3E', { lw: OUTLINE, shadow: 0, light: '#FFD18C' });
  badge(g, 134 + tailWag * 0.4, 32 + bob * 0.4, 17, '#FFF2D8', { lw: 4, shadow: 0 });

  // 柴犬圆滚滚身体 + 奶白胸毛
  fillEllipse(g, 0, 42 + bob, 112, 92, '#F29D3E');
  strokeEllipse(g, 0, 42 + bob, 112, 92, INK, OUTLINE);
  fillEllipse(g, 0, 58 + bob, 66, 56, '#FFF4E0');

  // 夜市红金围巾 + 金色铃铛
  fillPoly(
    g,
    [
      [-66, 22 + bob],
      [66, 22 + bob],
      [34, 54 + bob],
      [-34, 54 + bob],
    ],
    PAL.primary,
  );
  strokePoly(
    g,
    [
      [-66, 22 + bob],
      [66, 22 + bob],
      [34, 54 + bob],
      [-34, 54 + bob],
    ],
    INK,
    5,
    true,
  );
  badge(g, 0, 48 + bob, 14, PAL.gold, { lw: 4, shadow: 2, light: PAL.white });

  // 柴犬直立尖三角双耳（带耳廓立体暗面）
  for (const sx of [-1, 1]) {
    const outer: Array<[number, number]> = [
      [sx * 40, -82 + bob],
      [sx * 94, -148 + bob],
      [sx * 102, -52 + bob],
    ];
    fillPoly(g, outer, '#F29D3E');
    strokePoly(g, outer, INK, OUTLINE, true);
    fillPoly(
      g,
      [
        [sx * 56, -82 + bob],
        [sx * 86, -124 + bob],
        [sx * 88, -62 + bob],
      ],
      '#FFE0BE',
    );
  }

  // 柴犬胖脸颊头型（经典奶白下脸颊 + 暖橘上额）
  fillEllipse(g, 0, -34 + bob, 112, 88, '#F29D3E');
  strokeEllipse(g, 0, -34 + bob, 112, 88, INK, OUTLINE);
  // 柴犬标志性大面积奶白下颊与嘴套
  fillEllipse(g, -46, -2 + bob, 56, 36, '#FFF5E4');
  fillEllipse(g, 46, -2 + bob, 56, 36, '#FFF5E4');
  fillEllipse(g, 0, 2 + bob, 62, 42, '#FFF5E4');

  // 经典柴犬奶白「豆豆眉」（まろ眉）！
  fillEllipse(g, -38, -64 + bob, 15, 9, '#FFF5E4');
  fillEllipse(g, 38, -64 + bob, 15, 9, '#FFF5E4');

  // 节日红白「必胜头带」+ 右侧飘扬结带
  fillRoundRect(g, -92, -98 + bob, 184, 24, 12, PAL.white);
  fillRoundRect(g, -88, -90 + bob, 176, 8, 4, PAL.primary);
  strokeRoundRect(g, -92, -98 + bob, 184, 24, 12, INK, 4.5);
  // 头带正面金色圆章
  badge(g, 0, -86 + bob, 15, PAL.primary, { lw: 3.5, shadow: 0, light: '#FFA3B6' });
  fillCircle(g, 0, -86 + bob, 6, PAL.gold);
  // 侧边飘带尾
  const tailFlag: Array<[number, number]> = [
    [90, -88 + bob],
    [136, -104 + bob + tailWag * 0.3],
    [126, -78 + bob + tailWag * 0.3],
  ];
  fillPoly(g, tailFlag, PAL.white);
  strokePoly(g, tailFlag, INK, 4, true);

  // 粉红元气腮红
  fillEllipse(g, -68, -6 + bob, 18, 10, '#FF7D9A', 170);
  fillEllipse(g, 68, -6 + bob, 18, 10, '#FF7D9A', 170);

  // 眼睛（随情绪切换）
  for (const sx of [-1, 1]) {
    if (mood === 'happy') {
      strokePoly(
        g,
        [
          [sx * 42 - 18, -32 + bob],
          [sx * 42 - 6, -45 + bob],
          [sx * 42 + 6, -45 + bob],
          [sx * 42 + 18, -32 + bob],
        ],
        INK,
        7.5,
        false,
      );
    } else if (mood === 'panic') {
      badge(g, sx * 42, -36 + bob, 22, PAL.white, { lw: 5, shadow: 0 });
      strokeCircle(g, sx * 42, -36 + bob, 11, INK, 4);
      fillCircle(g, sx * 42, -36 + bob, 4, INK);
    } else {
      badge(g, sx * 42, -36 + bob, 18, INK, { lw: 0, shadow: 0 });
      fillCircle(g, sx * 42 + 5, -42 + bob, 6, PAL.white);
      fillCircle(g, sx * 42 - 4, -30 + bob, 2.8, PAL.white);
    }
  }

  // 柴犬圆润小黑鼻
  fillEllipse(g, 0, -14 + bob, 13, 9, INK);
  fillEllipse(g, -3, -17 + bob, 4, 2.2, PAL.white, 200);

  // 柴犬笑脸（开心时吐出可爱小粉舌！）
  if (mood === 'panic') {
    fillEllipse(g, 0, 14 + bob, 15, 16, '#8F2D46');
    strokeEllipse(g, 0, 14 + bob, 15, 16, INK, 4);
    // 额头大冷汗
    fillPoly(g, [[84, -64 + bob], [96, -38 + bob], [84, -28 + bob], [72, -38 + bob]], '#52E0FF');
    strokePoly(g, [[84, -64 + bob], [96, -38 + bob], [84, -28 + bob], [72, -38 + bob]], INK, 3.5, true);
  } else {
    if (mood === 'happy') {
      fillEllipse(g, 0, 14 + bob, 13, 15, '#FF6E91');
      strokeEllipse(g, 0, 14 + bob, 13, 15, INK, 4);
      drawSparkle(g, -118, -88 + bob, 15, PAL.gold);
      drawSparkle(g, 118, -84 + bob, 13, '#52E0FF');
    }
    g.lineWidth = 5;
    g.strokeColor = col(INK);
    g.moveTo(-18, -(4 + bob));
    g.quadraticCurveTo(-9, -(18 + bob), 0, -(4 + bob));
    g.quadraticCurveTo(9, -(18 + bob), 18, -(4 + bob));
    g.stroke();
  }

  // 夜市暖金竹编急便货篮（彻底替换旧版棕色纸箱！）
  panel(g, -154, 62, 308, 112, {
    fill: '#FFD479',
    shade: '#DE9F3A',
    light: '#FFF0B8',
    r: 22,
    lw: OUTLINE,
    shadow: 8,
    hi: 0.22,
    lo: 0.24,
    gloss: true,
  });
  // 竹编交错纹路 + 红色「急便」标牌
  for (let bx = -126; bx <= 126; bx += 36) {
    fillRect(g, bx, 68, 5, 100, '#BA7B22', 110);
  }
  fillRect(g, -148, 114, 296, 5, '#BA7B22', 110);
  panel(g, -54, 82, 108, 66, {
    fill: PAL.primary,
    shade: PAL.primaryDark,
    r: 14,
    lw: 4,
    shadow: 3,
  });
  fillRoundRect(g, -44, 92, 88, 46, 9, PAL.cream);

  // 搭在货篮边沿的两只胖乎乎柴犬白爪
  for (const sx of [-1, 1]) {
    fillEllipse(g, sx * 84, 64 + bob * 0.4, 25, 17, '#FFF4E0');
    strokeEllipse(g, sx * 84, 64 + bob * 0.4, 25, 17, INK, 5);
  }
}

// ---------- 6. 打包飞出货箱 & 全新 v3 道具矢量图标 ----------

export function createPackFlyNode(parent: Node): Node {
  const n = makeNode('packFly', parent, 0, 0);
  const g = addGraphics(n, 230, 190);
  softGlowCircle(g, 0, 0, 96, PAL.gold, 70);
  panel(g, -88, -64, 176, 128, {
    fill: PAL.gold,
    shade: PAL.goldDark,
    light: '#FFF0A8',
    r: 26,
    lw: 6,
    shadow: 6,
    gloss: true,
  });
  fillRect(g, -82, -16, 164, 32, PAL.primary);
  strokeRect(g, -82, -16, 164, 32, INK, 4);
  drawSparkle(g, -98, -48, 16, PAL.white);
  drawSparkle(g, 98, -40, 14, '#52E0FF');
  makeLabel(n, '发货', 0, 2, 38, PAL.white, { name: 'flyText', lw: 8 });
  return n;
}

export function drawSparkle(g: Graphics, cx: number, cy: number, r: number, hex: string): void {
  const inner = r * 0.32;
  const pts: Array<[number, number]> = [
    [cx, cy - r],
    [cx + inner, cy - inner],
    [cx + r, cy],
    [cx + inner, cy + inner],
    [cx, cy + r],
    [cx - inner, cy + inner],
    [cx - r, cy],
    [cx - inner, cy - inner],
  ];
  fillPoly(g, pts, hex);
  strokePoly(g, pts, INK, 2.5, true);
}

/** v3 原创街机萌系道具矢量图标：冰晶沙漏 / 火箭爆单箱 / 柴犬无人机。 */
export function drawPropIcon(g: Graphics, kind: PropKind, cx: number, cy: number, enabled: boolean): void {
  if (kind === 'breath') {
    // 喘息：发光赛博青冰晶沙漏
    const glass = enabled ? '#52E0FF' : '#9CA6BA';
    const sand = enabled ? PAL.gold : '#C2C8D6';
    fillRoundRect(g, cx - 24, cy - 32, 48, 9, 4.5, enabled ? PAL.gold : '#A6AEBF');
    strokeRoundRect(g, cx - 24, cy - 32, 48, 9, 4.5, INK, 3.5);
    fillRoundRect(g, cx - 24, cy + 25, 48, 9, 4.5, enabled ? PAL.gold : '#A6AEBF');
    strokeRoundRect(g, cx - 24, cy + 25, 48, 9, 4.5, INK, 3.5);
    fillPoly(g, [[cx - 19, cy - 23], [cx + 19, cy - 23], [cx + 4, cy + 1], [cx - 4, cy + 1]], glass);
    fillPoly(g, [[cx - 4, cy + 1], [cx + 4, cy + 1], [cx + 19, cy + 25], [cx - 19, cy + 25]], sand);
    strokePoly(g, [[cx - 19, cy - 23], [cx + 19, cy - 23], [cx + 4, cy + 1], [cx + 19, cy + 25], [cx - 19, cy + 25], [cx - 4, cy + 1]], INK, 4, true);
    if (enabled) drawSparkle(g, cx + 26, cy - 12, 9, PAL.white);
  } else if (kind === 'clear') {
    // 清仓：火焰助推金色火箭包裹箱
    const boxFill = enabled ? PAL.gold : '#B5B2C4';
    const boxShade = enabled ? PAL.goldDark : '#8F8CA0';
    if (enabled) {
      fillPoly(g, [[cx - 14, cy + 18], [cx + 14, cy + 18], [cx, cy + 38]], PAL.primary);
      strokePoly(g, [[cx - 14, cy + 18], [cx + 14, cy + 18], [cx, cy + 38]], INK, 3, true);
    }
    panel(g, cx - 26, cy - 24, 52, 44, {
      fill: boxFill,
      shade: boxShade,
      light: enabled ? '#FFF2B2' : undefined,
      r: 14,
      lw: 4.5,
      shadow: 2,
      gloss: enabled,
    });
    fillRect(g, cx - 22, cy - 5, 44, 10, enabled ? PAL.primary : '#9490A6');
    strokeRect(g, cx - 22, cy - 5, 44, 10, INK, 2.5);
    if (enabled) {
      drawSparkle(g, cx + 30, cy - 22, 11, PAL.white);
      drawSparkle(g, cx - 30, cy - 12, 8, '#52E0FF');
    }
  } else {
    // 帮手：可爱悬浮螺旋桨快递小无人机
    const body = enabled ? PAL.flow : '#9EA5B8';
    const light = enabled ? '#CFB2FF' : '#C4CAD8';
    // 顶部螺旋桨
    strokePoly(g, [[cx, cy - 20], [cx, cy - 32]], INK, 4, false);
    fillRoundRect(g, cx - 28, cy - 36, 56, 8, 4, enabled ? '#52E0FF' : '#BDC3D1');
    strokeRoundRect(g, cx - 28, cy - 36, 56, 8, 4, INK, 3);
    // 圆萌机身 + 亮屏笑眼
    panel(g, cx - 29, cy - 20, 58, 44, {
      fill: body,
      shade: enabled ? PAL.flowDark : '#7C8396',
      light,
      r: 18,
      lw: 4.5,
      shadow: 3,
      gloss: enabled,
    });
    fillRoundRect(g, cx - 19, cy - 10, 38, 24, 9, '#1A1C38');
    fillCircle(g, cx - 8, cy, 4.5, enabled ? '#52FFE0' : '#94A3B8');
    fillCircle(g, cx + 8, cy, 4.5, enabled ? '#52FFE0' : '#94A3B8');
  }
}

// ---------- 7. 教学时停：聚光遮罩、亮光圈与流动箭头 ----------

const MASK_HEX = '#0E1024';

export function drawSpotlightMask(g: Graphics, holes: Rect2D[], alpha = 152): void {
  if (holes.length === 0) {
    fillRect(g, 0, 0, DESIGN_W, DESIGN_H, MASK_HEX, alpha);
    return;
  }

  const clamped = holes
    .map((h) => {
      const x1 = Math.max(0, Math.min(DESIGN_W, h.x));
      const y1 = Math.max(0, Math.min(DESIGN_H, h.y));
      const x2 = Math.max(x1, Math.min(DESIGN_W, h.x + h.w));
      const y2 = Math.max(y1, Math.min(DESIGN_H, h.y + h.h));
      return { x1, y1, x2, y2 };
    })
    .sort((a, b) => a.y1 - b.y1);

  let cursorY = 0;
  for (const h of clamped) {
    const top = Math.max(cursorY, h.y1);
    if (top > cursorY) {
      fillRect(g, 0, cursorY, DESIGN_W, top - cursorY, MASK_HEX, alpha);
    }
    const bh = h.y2 - top;
    if (bh > 0) {
      if (h.x1 > 0) fillRect(g, 0, top, h.x1, bh, MASK_HEX, alpha);
      if (h.x2 < DESIGN_W) fillRect(g, h.x2, top, DESIGN_W - h.x2, bh, MASK_HEX, alpha);
      cursorY = h.y2;
    }
  }
  if (cursorY < DESIGN_H) {
    fillRect(g, 0, cursorY, DESIGN_W, DESIGN_H - cursorY, MASK_HEX, alpha);
  }
}

export function drawGlowCircle(
  g: Graphics,
  cx: number,
  cy: number,
  baseR: number,
  now: number,
): void {
  const pulse = 0.5 + 0.5 * Math.sin(now * 6.5);
  const rippleT = (now * 1.15) % 1;
  const rippleR = baseR + rippleT * 46;
  const rippleAlpha = Math.round((1 - rippleT) * 195);

  if (rippleAlpha > 6) {
    strokeCircle(g, cx, cy, rippleR, '#FFE57A', 7, rippleAlpha);
  }
  strokeCircle(g, cx, cy, baseR + 10 + 4 * pulse, '#FFD84D', 24, Math.round(70 + 40 * pulse));
  strokeCircle(g, cx, cy, baseR + 2 * pulse, PAL.gold, 11, 250);
  strokeCircle(g, cx, cy, Math.max(8, baseR - 5 + 2 * pulse), PAL.white, 4, 235);
}

export function drawGlowRoundRect(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  now: number,
): void {
  const pulse = 0.5 + 0.5 * Math.sin(now * 6.5);
  const pad = 6 + 4 * pulse;

  strokeRoundRect(
    g,
    x - pad,
    y - pad,
    w + pad * 2,
    h + pad * 2,
    radius + pad,
    '#FFD84D',
    22,
    Math.round(74 + 44 * pulse),
  );
  strokeRoundRect(g, x - 2, y - 2, w + 4, h + 4, radius + 2, PAL.gold, 10, 255);
  strokeRoundRect(g, x + 2, y + 2, w - 4, h - 4, Math.max(4, radius - 2), PAL.white, 4, 225);
}

export function drawFlowArrow(
  g: Graphics,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  now: number,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 36) return;

  const ux = dx / len;
  const uy = dy / len;
  const step = 46;
  const dash = 22;
  const offset = (now * 140) % step;

  for (let d = offset; d < len - 34; d += step) {
    const end = Math.min(d + dash, len - 30);
    const sx = x0 + ux * d;
    const sy = y0 + uy * d;
    const ex = x0 + ux * end;
    const ey = y0 + uy * end;
    strokePoly(g, [[sx, sy], [ex, ey]], INK, 17, false, 225);
    strokePoly(g, [[sx, sy], [ex, ey]], PAL.gold, 10, false, 255);
    strokePoly(g, [[sx, sy], [ex, ey]], PAL.white, 3, false, 210);
  }

  const px = -uy;
  const py = ux;
  const tipX = x1;
  const tipY = y1;
  const baseX = x1 - ux * 32;
  const baseY = y1 - uy * 32;
  const tri: Array<[number, number]> = [
    [tipX, tipY],
    [baseX + px * 22, baseY + py * 22],
    [baseX - px * 22, baseY - py * 22],
  ];
  fillPoly(g, tri, PAL.gold, 255);
  strokePoly(g, tri, INK, 6, true, 255);
}
