/**
 * 卡通美术元素库（Cocos Creator Graphics + 常驻 Label，纯代码矢量绘制）。
 *
 * 对应原型 `game/src/render/art.ts`，全部坐标均为设计稿坐标系（左上原点，+Y 向下），
 * 并严格遵循「Graphics 按需重绘、Label 常驻复用」原则，避免每帧创建节点造成泄漏。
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
  strokeCircle,
  strokeEllipse,
  strokePoly,
  strokeRect,
  strokeRoundRect,
  zoneTheme,
} from './style';

export type CatMood = 'idle' | 'happy' | 'panic';

// ---------- 1. 驿站室内背景（元气暖阳卡通小店） ----------

/** 构建静态室内背景节点（暖阳条纹壁纸、精致波浪雨棚、挂钟/绿植软木板、薄荷墙裙、木地板）。 */
export function buildRoom(parent: Node, mode: 'game' | 'game_dual' | 'menu' = 'game'): Node {
  const inGame = mode !== 'menu';
  const showWallProps = mode === 'game';
  const root = makeNode('room', parent);
  const g = addGraphics(root, DESIGN_W, DESIGN_H);

  // 1. 上半部暖奶油壁纸 + 柔和竖条纹
  fillRect(g, 0, 0, DESIGN_W, 704, PAL.wall);
  for (let x = 0; x < DESIGN_W; x += 90) {
    fillRect(g, x, 0, 44, 704, PAL.wallShade, 145);
  }

  // 斜向暖阳窗光束（营造温馨通透感）
  fillPoly(
    g,
    [
      [130, 180],
      [350, 180],
      [210, 700],
      [0, 700],
    ],
    '#FFF8D2',
    95,
  );
  fillPoly(
    g,
    [
      [680, 180],
      [940, 180],
      [780, 700],
      [540, 700],
    ],
    '#FFF8D2',
    85,
  );

  // 2. 中段薄荷绿护墙板（与暖木货架、暖色纸箱形成高对比度冷暖层次）
  fillRect(g, 0, 704, DESIGN_W, 1076, PAL.wallMint);
  for (let x = 0; x < DESIGN_W; x += 108) {
    fillRect(g, x, 704, 54, 1076, PAL.wallMintShade, 120);
  }
  // 护墙板木质腰线
  panel(g, -8, 686, DESIGN_W + 16, 26, {
    fill: PAL.woodLight,
    shade: PAL.wood,
    light: '#FFE2B5',
    r: 0,
    lw: 5,
    shadow: 5,
  });

  // 3. 顶部商店波浪小雨棚（局内紧贴 HUD 下沿，菜单界面置顶做店招顶篷）
  const awningTop = inGame ? HUD_H - 4 : 0;
  const awningH = inGame ? 22 : 14;
  const stripeCount = 15;
  const stripeW = DESIGN_W / stripeCount;
  const scallopR = stripeW / 2;
  for (let i = 0; i < stripeCount; i++) {
    const sx = i * stripeW;
    const isCoral = i % 2 === 0;
    const fill = isCoral ? PAL.primary : PAL.cream;
    const shade = isCoral ? PAL.primaryDark : '#EDDDC7';
    fillCircle(g, sx + scallopR, awningTop + awningH + 4, scallopR, INK, 48);
    fillRect(g, sx, awningTop, stripeW + 1, awningH, fill);
    fillCircle(g, sx + scallopR, awningTop + awningH - 1, scallopR, fill);
    fillCircle(g, sx + scallopR, awningTop + awningH + 2, scallopR - 5, shade, 95);
    strokeCircle(g, sx + scallopR, awningTop + awningH - 1, scallopR, INK, 4);
  }
  for (let i = 0; i < stripeCount; i++) {
    const sx = i * stripeW;
    const isCoral = i % 2 === 0;
    fillRect(g, sx + 1, awningTop, stripeW - 1, awningH - 1, isCoral ? PAL.primary : PAL.cream);
    fillRect(g, sx + 6, awningTop + 4, stripeW - 12, 6, PAL.white, isCoral ? 85 : 150);
  }
  fillRect(g, 0, awningTop, DESIGN_W, 5, INK);

  // 4. 店内墙面小物（仅在局内单带关卡显示，避免遮挡主界面大招牌或双传送带）
  if (showWallProps) {
    // 顶部暖光吊灯（柔和光锥 + 圆润灯罩 + 亮灯泡）
    for (const lx of [305, 775]) {
      fillPoly(
        g,
        [
          [lx - 26, 268],
          [lx + 26, 268],
          [lx + 166, 686],
          [lx - 166, 686],
        ],
        '#FFE79E',
        56,
      );
      strokePoly(g, [[lx, awningTop + 18], [lx, 246]], INK, 5, false);
      fillCircle(g, lx, 272, 13, '#FFF6C4');
      strokeCircle(g, lx, 272, 13, INK, 4);
      panel(g, lx - 40, 244, 80, 26, {
        fill: PAL.gold,
        shade: PAL.goldDark,
        light: '#FFE78A',
        r: 13,
        lw: 5,
        shadow: 3,
        gloss: true,
      });
    }

    // 墙面左侧：精致卡通挂钟（严格位于单带上方 y=248..324）
    drawWallClock(g, 108, 288, 36);

    // 墙面右侧：迷你绿植盆栽 + 彩色便利贴小软木板（严格位于单带上方 y=248..324）
    drawWallDecorRight(g, 906, 248);
  }

  // 7. 地面暖木地板（严格裁切在 [0, DESIGN_W]）
  fillRect(g, 0, 1780, DESIGN_W, DESIGN_H - 1780, PAL.floor);
  const floorTop = 1780;
  const floorH = DESIGN_H - floorTop;
  const clipX = (x0: number, x1: number, bound: number): number =>
    floorTop + ((bound - x0) / (x1 - x0)) * floorH;
  for (let x = 0; x < DESIGN_W + 160; x += 200) {
    const tl = x;
    const tr = x + 60;
    const br = x + 20;
    const bl = x - 120;
    const poly: Array<[number, number]> = [];
    if (tl >= 0 && bl >= 0) {
      poly.push([tl, floorTop]);
    } else if (tl > 0 && bl < 0) {
      poly.push([tl, floorTop], [0, clipX(tl, bl, 0)], [0, DESIGN_H]);
    } else {
      poly.push([0, floorTop], [0, DESIGN_H]);
    }
    if (tr <= DESIGN_W && br <= DESIGN_W) {
      if (bl >= 0) poly.push([bl, DESIGN_H]);
      poly.push([br, DESIGN_H], [tr, floorTop]);
    } else if (tr > DESIGN_W && br < DESIGN_W) {
      if (bl >= 0) poly.push([bl, DESIGN_H]);
      poly.push([br, DESIGN_H], [DESIGN_W, clipX(tr, br, DESIGN_W)], [DESIGN_W, floorTop]);
    } else if (br >= DESIGN_W) {
      if (bl >= 0 && bl < DESIGN_W) poly.push([bl, DESIGN_H], [DESIGN_W, DESIGN_H], [DESIGN_W, floorTop]);
      else continue;
    }
    if (poly.length >= 3) fillPoly(g, poly, PAL.floorShade);
  }
  fillRect(g, 0, 1776, DESIGN_W, 6, INK);

  return root;
}

function drawWallClock(g: Graphics, cx: number, cy: number, r: number): void {
  // 顶耳铃铛
  badge(g, cx, cy - r - 6, 10, PAL.gold, { lw: 4, shadow: 0 });
  // 外框 + 表盘
  badge(g, cx, cy, r, PAL.secondary, { lw: 5, shadow: 5, light: '#7BE8CE' });
  badge(g, cx, cy, r - 10, PAL.paper, { lw: 4, shadow: 0 });
  // 四个整点刻度
  for (const [dx, dy] of [
    [0, -(r - 17)],
    [0, r - 17],
    [-(r - 17), 0],
    [r - 17, 0],
  ]) {
    fillCircle(g, cx + dx, cy + dy, 3, PAL.inkSoft);
  }
  // 时针与分针
  strokePoly(g, [[cx, cy], [cx - 12, cy - 12]], INK, 5, false);
  strokePoly(g, [[cx, cy], [cx + 16, cy - 16]], PAL.primary, 4, false);
  fillCircle(g, cx, cy, 5, INK);
}

function drawWallDecorRight(g: Graphics, x: number, y: number): void {
  // 迷你软木留言板
  panel(g, x, y, 126, 76, {
    fill: '#D8A068',
    shade: '#BA804B',
    light: '#EBC090',
    r: 12,
    lw: 5,
    shadow: 4,
  });
  // 两张彩色小便利贴
  fillRoundRect(g, x + 14, y + 14, 42, 42, 5, '#FFF28A');
  strokeRoundRect(g, x + 14, y + 14, 42, 42, 5, INK, 3);
  fillCircle(g, x + 35, y + 16, 4.5, PAL.danger);

  fillRoundRect(g, x + 68, y + 18, 42, 42, 5, '#A7F3DF');
  strokeRoundRect(g, x + 68, y + 18, 42, 42, 5, INK, 3);
  fillCircle(g, x + 89, y + 20, 4.5, PAL.primary);

  // 左侧迷你多肉绿植盆栽
  const px = x - 32;
  const py = y + 54;
  fillEllipse(g, px - 11, py - 12, 9, 14, '#48C46D');
  strokeEllipse(g, px - 11, py - 12, 9, 14, INK, 3);
  fillEllipse(g, px + 11, py - 12, 9, 14, '#48C46D');
  strokeEllipse(g, px + 11, py - 12, 9, 14, INK, 3);
  fillEllipse(g, px, py - 18, 10, 18, '#6EE08E');
  strokeEllipse(g, px, py - 18, 10, 18, INK, 3);
  fillPoly(
    g,
    [
      [px - 18, py - 4],
      [px + 18, py - 4],
      [px + 13, py + 20],
      [px - 13, py + 20],
    ],
    PAL.primary,
  );
  strokePoly(
    g,
    [
      [px - 18, py - 4],
      [px + 18, py - 4],
      [px + 13, py + 20],
      [px - 13, py + 20],
    ],
    INK,
    4,
    true,
  );
  fillRoundRect(g, px - 21, py - 8, 42, 9, 4, '#FF9E6B');
  strokeRoundRect(g, px - 21, py - 8, 42, 9, 4, INK, 3.5);
}

// ---------- 2. 动态传送带（深石板蓝皮带 + 拉丝金属导轨 + 荧光方向箭头） ----------

/** 重绘单条或双条传送带（金属护栏铆钉、深色高对比皮带、发光方向箭头、旋转辐条滚筒、警示灯）。 */
export function drawConveyorGraphics(
  g: Graphics,
  layout: Layout,
  stalled: boolean,
  timeSec: number,
): void {
  g.clear();
  const dual = layout.beltYs.length === 2;
  const h = dual ? 164 : 214;
  const x = 36;
  const w = DESIGN_W - 72;
  const inset = dual ? 18 : 22;

  for (let bi = 0; bi < layout.beltYs.length; bi++) {
    const cy = layout.beltYs[bi];
    const y = cy - h / 2;
    const bx = x + inset;
    const by = y + inset;
    const bw = w - inset * 2;
    const bh = h - inset * 2;

    // 金属护栏外壳
    panel(g, x, y, w, h, {
      fill: '#7F8FA3',
      shade: '#536073',
      light: '#CBD5E1',
      r: dual ? 26 : 32,
      lw: OUTLINE,
      shadow: dual ? 7 : 9,
      hi: 0.22,
      lo: 0.24,
    });

    // 护栏顶部与底部小铆钉
    for (let rx = x + 110; rx <= x + w - 110; rx += 160) {
      fillCircle(g, rx, y + 10, 4.5, '#E2E8F0');
      strokeCircle(g, rx, y + 10, 4.5, INK, 2);
      fillCircle(g, rx, y + h - 10, 4.5, '#94A3B8');
      strokeCircle(g, rx, y + h - 10, 4.5, INK, 2);
    }

    // 深石板蓝橡胶皮带底色（让所有明亮卡通包裹强烈跳出）
    fillRoundRect(g, bx, by, bw, bh, 14, PAL.belt);
    // 皮带顶部反光带
    fillRect(g, bx + 8, by + 6, bw - 16, 12, '#64748B', 110);

    // 滚动橡胶防滑斜纹
    const step = 112;
    const off = stalled ? 0 : (timeSec * 78 + bi * 56) % step;
    const tilt = dual ? 30 : 38;
    const stripeW = 36;
    for (let sx = bx + bw - off; sx > bx - step - tilt; sx -= step) {
      const bl = Math.max(bx, Math.min(bx + bw, sx));
      const br = Math.max(bx, Math.min(bx + bw, sx + stripeW));
      const tr = Math.max(bx, Math.min(bx + bw, sx + stripeW + tilt));
      const tl = Math.max(bx, Math.min(bx + bw, sx + tilt));
      if (br <= bx && tr <= bx) continue;
      if (bl >= bx + bw && tl >= bx + bw) continue;
      fillPoly(
        g,
        [
          [bl, by + bh],
          [br, by + bh],
          [tr, by],
          [tl, by],
        ],
        PAL.beltDark,
      );
    }

    // 皮带中心发光方向箭头（◄ ◄ ◄），停顿变暖琥珀
    const chevColor = stalled ? PAL.gold : '#6EF2D0';
    const chevStep = 148;
    const chevOff = stalled ? 0 : (timeSec * 78 + bi * 74) % chevStep;
    const ch = dual ? 16 : 20;
    for (let cx = bx + bw - 50 - chevOff; cx > bx + 54; cx -= chevStep) {
      strokePoly(
        g,
        [
          [cx + ch * 0.8, cy - ch],
          [cx - ch * 0.4, cy],
          [cx + ch * 0.8, cy + ch],
        ],
        chevColor,
        5,
        false,
        stalled ? 130 : 155,
      );
    }

    strokeRoundRect(g, bx, by, bw, bh, 14, INK, 5);

    // 左右两端旋转辐条金属滚筒
    const rollerR = dual ? 24 : 30;
    const rot = stalled ? 0 : -timeSec * 2.8;
    for (const rx of [x + 34, x + w - 34]) {
      badge(g, rx, cy, rollerR, PAL.roller, { lw: 5, shadow: 0, light: PAL.white });
      for (let k = 0; k < 3; k++) {
        const a = rot + (k * Math.PI) / 3;
        const dx = Math.cos(a) * (rollerR - 7);
        const dy = Math.sin(a) * (rollerR - 7);
        strokePoly(
          g,
          [
            [rx - dx, cy - dy],
            [rx + dx, cy + dy],
          ],
          '#64748B',
          4,
          false,
        );
      }
      badge(g, rx, cy, 9, PAL.gold, { lw: 3, shadow: 0 });
    }

    // 左侧溢出警戒条 + 红灯指示珠
    const hz = dual ? 28 : 34;
    hazard(g, bx + 4, by + 4, hz, bh - 8, 16, 0);
    strokeRoundRect(g, bx + 4, by + 4, hz, bh - 8, 8, INK, 4);
    fillCircle(g, bx + 4 + hz / 2, by + 16, 6, PAL.danger);
    strokeCircle(g, bx + 4 + hz / 2, by + 16, 6, INK, 2);
  }
}

// ---------- 3. 2.5D 立体卡通纸箱包裹 ----------

/** 绘制单个 2.5D 卡通纸箱的矢量图形（支持全部 7 种包裹态 + 分区主题色徽章环）。 */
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
} {
  const w = size;
  const h = size * heightSlots - (heightSlots > 1 ? 12 : 0);
  const x = cx - w / 2;
  const y = cy - h / 2;

  let fill: string = PAL.cardboard;
  let shade: string = PAL.cardboardShade;
  let light: string = PAL.cardboardLight;
  let lidFill = '#FFD99E';
  let tagText: string | null = null;
  let tagFill: string = PAL.gold;

  if (pkg.kind === 'fragile') {
    fill = pkg.wrapped ? '#8BE5C9' : PAL.fragile;
    shade = pkg.wrapped ? '#54BE9E' : PAL.fragileShade;
    light = pkg.wrapped ? '#CFF9EB' : '#B8EAFA';
    lidFill = pkg.wrapped ? '#B4F3DF' : '#A4E2FA';
    tagText = pkg.wrapped ? '已加固' : '易碎';
    tagFill = pkg.wrapped ? PAL.secondaryDark : PAL.danger;
  } else if (pkg.kind === 'large') {
    fill = PAL.large;
    shade = PAL.largeShade;
    light = '#FFC094';
    lidFill = '#FFA974';
    tagText = '大件';
    tagFill = PAL.gold;
  } else if (pkg.kind === 'obscured') {
    fill = pkg.revealed ? PAL.cardboard : '#BFC6D1';
    shade = pkg.revealed ? PAL.cardboardShade : '#8F9AA9';
    light = pkg.revealed ? PAL.cardboardLight : '#E2E7EE';
    lidFill = pkg.revealed ? '#FFD99E' : '#D5DCE5';
    tagText = pkg.revealed ? '已扫' : '扫码';
    tagFill = pkg.revealed ? PAL.secondary : '#4C566A';
  } else if (pkg.kind === 'overweight') {
    fill = '#8AA6C4';
    shade = '#5C7796';
    light = '#BCD2E8';
    lidFill = '#A6BEDA';
    tagText = '超重';
    tagFill = '#354D69';
  } else if (pkg.kind === 'urgent') {
    fill = '#FF6F7D';
    shade = '#D63D4E';
    light = '#FFB0B8';
    lidFill = '#FF96A1';
    tagText = '急件';
    tagFill = PAL.goldDark;
  } else if (pkg.kind === 'return') {
    fill = '#B992FF';
    shade = '#875BD6';
    light = '#DEC9FF';
    lidFill = '#CFB2FF';
    tagText = '退货';
    tagFill = PAL.flowDark;
  }

  // 箱体主体（带立体阴影与底部厚暗部）
  panel(g, x, y, w, h, {
    fill,
    shade,
    light,
    r: 20,
    lw: OUTLINE,
    shadow: 7,
    hi: 0.24,
    lo: 0.22,
  });

  // 2.5D 顶盖折面（给纸箱立体厚度感）
  const lidH = Math.min(26, h * 0.2);
  fillRoundRect(g, x + 4, y + 4, w - 8, lidH, 14, lidFill, 210);
  strokePoly(
    g,
    [
      [x + 6, y + lidH + 2],
      [x + w - 6, y + lidH + 2],
    ],
    INK,
    3,
    false,
    130,
  );
  // 左上角卡通糖果高光点
  fillRoundRect(g, x + 14, y + 10, 22, 6, 3, PAL.white, 195);

  // 特殊类型装饰纹理
  if (pkg.kind === 'fragile' && pkg.wrapped) {
    // 立体 3D 泡泡纸气泡（半透明白圈 + 高光点）
    const step = 22;
    for (let bx = x + 16; bx <= x + w - 16; bx += step) {
      for (let by = y + 20; by <= y + h - 16; by += step) {
        fillCircle(g, bx, by, 7, PAL.white, 125);
        strokeCircle(g, bx, by, 7, '#3AA88A', 1.8, 120);
        fillCircle(g, bx - 2, by - 2, 2.2, PAL.white, 220);
      }
    }
  } else if (pkg.kind === 'fragile' && !pkg.wrapped) {
    // 未加固易碎件：右上角可爱酒杯剪影提示易碎
    const gx = x + w - 24;
    const gy = y + 38;
    fillPoly(
      g,
      [
        [gx - 9, gy - 10],
        [gx + 9, gy - 10],
        [gx + 5, gy + 2],
        [gx - 5, gy + 2],
      ],
      PAL.white,
      200,
    );
    strokePoly(g, [[gx, gy + 2], [gx, gy + 12]], PAL.white, 3, false, 200);
    strokePoly(g, [[gx - 7, gy + 12], [gx + 7, gy + 12]], PAL.white, 3, false, 200);
  } else if (pkg.kind === 'large') {
    // 大件木箱加固斜撑
    strokePoly(g, [[x + 12, y + h - 14], [x + w - 12, y + lidH + 8]], '#A84E24', 5, false, 95);
    strokePoly(g, [[x + w - 12, y + h - 14], [x + 12, y + lidH + 8]], '#A84E24', 5, false, 95);
  } else if (pkg.kind === 'overweight') {
    // 超重件四角钢钉铆钉
    for (const [rx, ry] of [
      [x + 16, y + 16],
      [x + w - 16, y + 16],
      [x + 16, y + h - 16],
      [x + w - 16, y + h - 16],
    ]) {
      fillCircle(g, rx, ry, 5, '#DCE6F2');
      strokeCircle(g, rx, ry, 5, INK, 2.5);
    }
  } else if (pkg.kind === 'urgent') {
    // 急件两侧黄色闪电速度线
    fillPoly(
      g,
      [
        [x + w - 22, y + 26],
        [x + w - 10, y + 26],
        [x + w - 18, y + 40],
        [x + w - 9, y + 40],
        [x + w - 24, y + 58],
        [x + w - 19, y + 43],
        [x + w - 27, y + 43],
      ],
      PAL.gold,
      240,
    );
  }

  // 中央封箱胶带（带顶部折耳）
  const tapeW = w * 0.19;
  fillRect(g, cx - tapeW / 2, y + 4, tapeW, h - 8, PAL.tape, 235);
  fillRect(g, cx - tapeW / 2 + 2, y + 4, tapeW * 0.45, h - 8, PAL.white, 110);
  strokeRect(g, cx - tapeW / 2, y + 4, tapeW, h - 8, INK, 3.5);

  // 右下角面单 + 精细条码
  const lw = w * 0.35;
  const lh = Math.min(34, h * 0.22);
  const lx = x + w - lw - 9;
  const ly = y + h - lh - 10;
  fillRoundRect(g, lx, ly, lw, lh, 6, PAL.white);
  strokeRoundRect(g, lx, ly, lw, lh, 6, INK, 3);
  for (let i = 0; i < 4; i++) {
    fillRect(g, lx + 6 + (i * (lw - 12)) / 4, ly + 6, i % 2 === 0 ? 3.5 : 2.5, Math.max(4, lh - 12), INK);
  }

  // 左上特性贴纸（带圆角与小高光）
  const sy = y + Math.min(30, h * 0.22);
  const sw = w * 0.56;
  if (tagText) {
    fillRoundRect(g, x + 8, sy - 15, sw, 30, 10, tagFill);
    fillRoundRect(g, x + 12, sy - 12, sw - 8, 8, 4, PAL.white, 90);
    strokeRoundRect(g, x + 8, sy - 15, sw, 30, 10, INK, 3.5);
  }

  // 分区色环 + 白色圆形地区码徽章（让包裹与目标货架色号一目了然！）
  const br = Math.min(w, h) * 0.245;
  const bx = cx - w * 0.14;
  const by = cy + (tagText ? h * 0.04 : 0);
  const isUnknown = pkg.kind === 'obscured' && !pkg.revealed;
  const badgeFill = isUnknown ? '#3C4657' : PAL.white;
  const ringColor =
    pkg.kind === 'return'
      ? PAL.flow
      : pkg.kind === 'overweight'
        ? '#354D69'
        : isUnknown
          ? PAL.gold
          : zoneTheme(pkg.zone).accent;

  // 外彩色色环
  badge(g, bx, by, br + 4, ringColor, { lw: 4, shadow: 4 });
  // 内纯白底圆
  badge(g, bx, by, br - 2, badgeFill, { lw: 3, shadow: 0 });

  const badgeText =
    pkg.kind === 'return'
      ? '退'
      : pkg.kind === 'overweight'
        ? '⚖'
        : isUnknown
          ? '?'
          : zoneLabel(pkg.zone);

  return {
    badgeX: bx,
    badgeY: by,
    badgeFontSize: Math.round(br * 1.24),
    badgeText,
    tagX: x + 8 + sw / 2,
    tagY: sy,
    tagText,
  };
}

/** 创建自包含的纸箱节点（中心对齐于节点原点 0,0），自带常驻文字子节点与动态进度条。 */
export function createBoxNode(
  parent: Node,
  name: string,
  pkg: Package,
  size = ICON,
  heightSlots = 1,
): Node {
  const n = makeNode(name, parent, 0, 0);
  const g = addGraphics(n, size + 16, size * heightSlots + 24);
  const meta = drawBoxGraphics(g, pkg, 0, 0, size, heightSlots);
  const codeColor = pkg.kind === 'obscured' && !pkg.revealed ? PAL.gold : INK;
  makeLabel(n, meta.badgeText, meta.badgeX, meta.badgeY, meta.badgeFontSize, codeColor, {
    name: 'zoneCode',
  });
  if (meta.tagText) {
    makeLabel(n, meta.tagText, meta.tagX, meta.tagY, 21, PAL.white, {
      name: 'kindTag',
      lw: 4,
    });
  }
  // 急件 / 扫码进度条覆盖层
  if (pkg.kind === 'urgent' || (pkg.kind === 'obscured' && !pkg.revealed)) {
    const barNode = makeNode('progressBar', n, 0, 0);
    addGraphics(barNode, size + 16, size + 24);
  }
  return n;
}

/** 更新急件倒计时条或遮挡件扫码激光条（纯 Graphics 重绘，零节点创建）。 */
export function updateBoxOverlay(node: Node, pkg: Package, size = ICON): void {
  const barNode = node.getChildByName('progressBar');
  if (!barNode) return;
  const g = barNode.getComponent(Graphics);
  if (!g) return;
  g.clear();

  const half = size / 2;
  if (pkg.kind === 'urgent' && pkg.urgentLeft !== undefined && pkg.urgentTotal && pkg.urgentTotal > 0) {
    const ratio = Math.max(0, Math.min(1, pkg.urgentLeft / pkg.urgentTotal));
    fillRoundRect(g, -half + 6, -half - 16, size - 12, 12, 5, INK, 200);
    if (ratio > 0) {
      const fill = ratio < 0.35 ? PAL.danger : PAL.gold;
      fillRoundRect(g, -half + 8, -half - 14, Math.max(8, (size - 16) * ratio), 8, 4, fill);
    }
  } else if (pkg.kind === 'obscured' && pkg.scanningLeft > 0) {
    const ratio = Math.max(0, Math.min(1, 1 - pkg.scanningLeft / 0.6));
    const scanY = -half + 10 + (size - 20) * ratio;
    fillRect(g, -half + 6, scanY - 4, size - 12, 8, PAL.secondary, 220);
    fillRoundRect(g, -half + 6, -half - 16, size - 12, 12, 5, INK, 200);
    fillRoundRect(g, -half + 8, -half - 14, Math.max(8, (size - 16) * ratio), 8, 4, PAL.secondary);
  }
}

// ---------- 4b. 磅秤台与异常箱 ----------

/** 重绘磅秤台底板与实时称重进度条。 */
export function drawScaleStation(
  g: Graphics,
  rect: Rect2D,
  slot: ScaleSlot | null,
  highlight: boolean,
): void {
  g.clear();
  panel(g, 0, 0, rect.w, rect.h, {
    fill: slot ? '#D8F5EC' : '#E9F2FA',
    shade: slot ? '#B2E3D4' : '#CBDCEB',
    light: PAL.white,
    r: 22,
    lw: OUTLINE,
    shadow: 7,
  });
  if (slot) {
    const ratio = Math.max(0, Math.min(1, 1 - slot.timeLeft / Math.max(0.01, slot.total)));
    fillRoundRect(g, 34, rect.h - 32, rect.w - 68, 16, 8, '#CBD5E1');
    if (ratio > 0) {
      fillRoundRect(g, 34, rect.h - 32, Math.max(12, (rect.w - 68) * ratio), 16, 8, PAL.secondary);
    }
  }
  if (highlight) {
    strokeRoundRect(g, -6, -6, rect.w + 12, rect.h + 12, 26, PAL.gold, 10);
  }
}

/** 重绘异常箱底板。 */
export function drawReturnBin(
  g: Graphics,
  rect: Rect2D,
  highlight: boolean,
): void {
  g.clear();
  panel(g, 0, 0, rect.w, rect.h, {
    fill: '#EFE6FF',
    shade: '#D9C7FA',
    light: PAL.white,
    r: 22,
    lw: OUTLINE,
    shadow: 7,
  });
  if (highlight) {
    strokeRoundRect(g, -6, -6, rect.w + 12, rect.h + 12, 26, PAL.gold, 10);
  }
}

// ---------- 4. 木质货架底框 ----------

/** 货架堆叠区域几何参数（相对货架节点左上角，为进度点与状态文字留足独立高度）。 */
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

/** 重绘单个木质货架（分区主题色招牌、高亮圆珠进度点、木纹背板与空槽引导框）。 */
export function drawShelfFrame(
  g: Graphics,
  zone: Zone,
  rect: Layout['zones'][number],
  packFlash: number,
  highlightColor?: string,
): void {
  g.clear();
  const used = occupiedSlots(zone);
  const ready = canPack(zone);
  const theme = zoneTheme(zone.index);

  // 货架主体暖木柜框
  const frame = packFlash > 0 ? PAL.secondary : PAL.wood;
  const frameShade = packFlash > 0 ? PAL.secondaryDark : PAL.woodDark;
  panel(g, 0, 0, rect.w, rect.h, {
    fill: frame,
    shade: frameShade,
    light: PAL.woodLight,
    r: 26,
    lw: OUTLINE,
    shadow: 9,
    hi: 0.1,
    lo: 0.14,
  });

  // 柜框底部两颗小铜钉
  fillCircle(g, 20, rect.h - 18, 5, PAL.gold);
  strokeCircle(g, 20, rect.h - 18, 5, INK, 2.5);
  fillCircle(g, rect.w - 20, rect.h - 18, 5, PAL.gold);
  strokeCircle(g, rect.w - 20, rect.h - 18, 5, INK, 2.5);

  // 顶部彩色分区招牌（带主题色外框与奶白内牌）
  panel(g, 16, 12, rect.w - 32, 82, {
    fill: theme.accent,
    shade: theme.accentDark,
    light: theme.light,
    r: 18,
    lw: 5,
    shadow: 5,
    hi: 0.25,
    lo: 0.25,
    gloss: true,
  });
  fillRoundRect(g, 28, 22, rect.w - 56, 62, 12, theme.tint);
  strokeRoundRect(g, 28, 22, rect.w - 56, 62, 12, INK, 3.5);

  // 填充进度珠（点亮时使用分区主题色 + 白色高光点）
  const dots = zone.slots;
  const dotR = Math.min(13, (rect.w - 60) / (dots * 2.4));
  const totalW = dots * dotR * 2 + (dots - 1) * 10;
  let dx = rect.w / 2 - totalW / 2 + dotR;
  const dy = 116;
  for (let i = 0; i < dots; i++) {
    const on = i < used;
    const fill = on ? (ready ? PAL.secondary : theme.accent) : '#F1E3CF';
    badge(g, dx, dy, dotR, fill, {
      lw: 4,
      shadow: 0,
      light: on ? PAL.white : undefined,
    });
    dx += dotR * 2 + 10;
  }

  // 深色温馨木柜背板 + 竖向木板缝 + 柔和内阴影
  const { stackTop, rowH, bottom } = shelfStackMetrics(rect, zone.slots);
  const innerW = rect.w - 36;
  const innerH = rowH * zone.slots;
  fillRoundRect(g, 18, stackTop, innerW, innerH, 14, PAL.woodDeep);
  for (let px = 18 + innerW / 3; px < 18 + innerW - 10; px += innerW / 3) {
    fillRect(g, px, stackTop + 4, 4, innerH - 8, '#663B1C', 135);
  }
  // 柜顶内投影
  fillRect(g, 18, stackTop, innerW, 24, INK, 64);
  strokeRoundRect(g, 18, stackTop, innerW, innerH, 14, INK, 4);

  // 每层空槽柔和占位框 + 厚实层板与板下投影
  for (let i = 0; i < zone.slots; i++) {
    const slotBottom = bottom - rowH * i;
    const slotTop = slotBottom - rowH;
    // 层板上方柔和投影
    fillRect(g, 22, slotTop + 9, innerW - 8, 12, INK, 34);
    // 空槽引导淡框
    if (i >= used) {
      const padX = Math.max(24, (innerW - 118) / 2);
      const padY = Math.max(18, (rowH - 110) / 2);
      strokeRoundRect(
        g,
        18 + padX,
        slotTop + padY,
        Math.max(24, innerW - padX * 2),
        Math.max(24, rowH - padY * 2),
        14,
        theme.light,
        3,
        65,
      );
    }
  }

  for (let i = 0; i <= zone.slots; i++) {
    const y = bottom - rowH * i;
    panel(g, 12, y - 9, rect.w - 24, 18, {
      fill: PAL.woodLight,
      shade: PAL.wood,
      light: '#FFE5BD',
      r: 7,
      lw: 4,
      shadow: 0,
    });
  }

  // 缠泡泡纸进度条（0.4s 实时填充，带高光）
  if (isLocked(zone)) {
    const top = zone.items[zone.items.length - 1];
    const wl = top?.wrappingLeft ?? 0;
    if (wl > 0) {
      const ratio = Math.max(0, Math.min(1, 1 - wl / WRAP_DURATION));
      const bw = rect.w - 44;
      fillRoundRect(g, 22, 160, bw, 14, 7, '#F1E3CF');
      strokeRoundRect(g, 22, 160, bw, 14, 7, INK, 3);
      fillRoundRect(g, 25, 163, Math.max(10, (bw - 6) * ratio), 8, 4, PAL.secondary);
    }
  }

  // 打包白闪
  if (packFlash > 0) {
    fillRoundRect(g, 0, 0, rect.w, rect.h, 26, PAL.white, Math.round(150 * packFlash));
  }

  // 拖拽瞄准 / 清仓选列高亮框
  if (highlightColor) {
    strokeRoundRect(g, -6, -6, rect.w + 12, rect.h + 12, 30, highlightColor, 10);
  }
}

// ---------- 5. 吉祥物：超萌橘猫「旺财」 ----------

export interface CatWidget {
  node: Node;
  graphics: Graphics;
  redraw: (mood: CatMood, timeSec: number) => void;
}

/** 创建可复用的橘猫「旺财」组件节点（居中于 x, y，按 scale 缩放）。 */
export function createCatWidget(parent: Node, x: number, y: number, scale = 1): CatWidget {
  const node = makeNode('catWangcai', parent, x, y);
  node.setScale(new Vec3(scale, scale, 1));
  const graphics = addGraphics(node, 420, 380);
  // 纸箱上的名字贴纸（常驻 1 个 Label，重绘不重建）
  makeLabel(node, '旺财', 94, 118, 34, INK, { name: 'catName' });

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
        ? Math.sin(timeSec * 26) * 5
        : Math.sin(timeSec * 2.6) * 2.5;
  const tailSway = Math.sin(timeSec * (mood === 'happy' ? 9 : 3.2)) * 14;

  groundShadow(g, 0, 158, 158, 28);

  // 摇摆的大橘尾巴（带白尾尖）
  g.lineWidth = 36;
  g.strokeColor = col(INK);
  g.moveTo(104, -56);
  g.bezierCurveTo(192, -40 + tailSway, 198, 48 + tailSway, 144, 72 + tailSway * 0.5);
  g.stroke();

  g.lineWidth = 24;
  g.strokeColor = col('#F79E4C');
  g.moveTo(104, -56);
  g.bezierCurveTo(192, -40 + tailSway, 198, 48 + tailSway, 144, 72 + tailSway * 0.5);
  g.stroke();

  // 身体 + 奶白肚皮
  fillEllipse(g, 0, 40 + bob, 112, 95, '#F79E4C');
  strokeEllipse(g, 0, 40 + bob, 112, 95, INK, OUTLINE);
  fillEllipse(g, 0, 60 + bob, 64, 56, '#FFE8CC');

  // 红色小领巾 + 金色小铃铛
  fillPoly(
    g,
    [
      [-64, 24 + bob],
      [64, 24 + bob],
      [28, 56 + bob],
      [-28, 56 + bob],
    ],
    PAL.danger,
  );
  strokePoly(
    g,
    [
      [-64, 24 + bob],
      [64, 24 + bob],
      [28, 56 + bob],
      [-28, 56 + bob],
    ],
    INK,
    5,
    true,
  );
  badge(g, 0, 48 + bob, 14, PAL.gold, { lw: 4, shadow: 2, light: PAL.white });

  // 双耳（粉嫩耳蜗）
  for (const sx of [-1, 1]) {
    const outer: Array<[number, number]> = [
      [sx * 32, -74 + bob],
      [sx * 86, -134 + bob],
      [sx * 94, -52 + bob],
    ];
    fillPoly(g, outer, '#F79E4C');
    strokePoly(g, outer, INK, OUTLINE, true);

    fillPoly(
      g,
      [
        [sx * 50, -76 + bob],
        [sx * 79, -112 + bob],
        [sx * 82, -62 + bob],
      ],
      '#FFB9B0',
    );
  }

  // 圆润猫头 + 额头虎斑 + 奶油脸颊
  fillEllipse(g, 0, -34 + bob, 108, 88, '#F79E4C');
  fillEllipse(g, -26, -66 + bob, 44, 26, '#FFBA7A', 130);
  strokeEllipse(g, 0, -34 + bob, 108, 88, INK, OUTLINE);
  for (const sx of [-26, 0, 26]) {
    fillEllipse(g, sx, -100 + bob, 9, 18, '#D97428');
  }
  fillEllipse(g, 0, -6 + bob, 62, 46, '#FFEAD0');

  // 粉红可爱腮红
  fillEllipse(g, -64, -10 + bob, 18, 11, '#FF8FA3', 165);
  fillEllipse(g, 64, -10 + bob, 18, 11, '#FF8FA3', 165);

  // 亮晶晶大眼（随情绪切换）
  for (const sx of [-1, 1]) {
    if (mood === 'happy') {
      strokePoly(
        g,
        [
          [sx * 42 - 19, -34 + bob],
          [sx * 42 - 8, -48 + bob],
          [sx * 42 + 8, -48 + bob],
          [sx * 42 + 19, -34 + bob],
        ],
        INK,
        8,
        false,
      );
    } else {
      const r = mood === 'panic' ? 23 : 20;
      badge(g, sx * 42, -40 + bob, r, PAL.white, { lw: 5, shadow: 0 });
      fillCircle(g, sx * 42, -38 + bob, mood === 'panic' ? 8 : 13, INK);
      // 双高光星芒，更灵动有神
      fillCircle(g, sx * 42 + 5, -44 + bob, 5, PAL.white);
      fillCircle(g, sx * 42 - 4, -33 + bob, 2.5, PAL.white);
    }
  }

  // 小粉鼻
  const nose: Array<[number, number]> = [
    [-10, -12 + bob],
    [10, -12 + bob],
    [0, 0 + bob],
  ];
  fillPoly(g, nose, '#FF6B8B');
  strokePoly(g, nose, INK, 4, true);

  // 嘴
  if (mood === 'panic') {
    fillEllipse(g, 0, 16 + bob, 13, 15, '#993846');
    strokeEllipse(g, 0, 16 + bob, 13, 15, INK, 4);
  } else {
    g.lineWidth = 5;
    g.strokeColor = col(INK);
    g.moveTo(-17, -(11 + bob));
    g.quadraticCurveTo(-8, -(23 + bob), 0, -(10 + bob));
    g.quadraticCurveTo(8, -(23 + bob), 17, -(11 + bob));
    g.stroke();
  }

  // 胡须
  for (const sx of [-1, 1]) {
    for (const dy of [-6, 8]) {
      strokePoly(
        g,
        [
          [sx * 64, -6 + dy + bob],
          [sx * 112, -12 + dy * 1.6 + bob],
        ],
        INK,
        4,
        false,
      );
    }
  }

  // 旺财蹲着的 2.5D 纸箱
  panel(g, -152, 60, 304, 112, {
    fill: PAL.cardboard,
    shade: PAL.cardboardShade,
    light: PAL.cardboardLight,
    r: 18,
    lw: OUTLINE,
    shadow: 8,
    hi: 0.24,
    lo: 0.26,
    gloss: true,
  });
  fillRect(g, -26, 64, 52, 104, PAL.tape);
  strokeRect(g, -26, 64, 52, 104, INK, 4);

  // 搭在箱沿的两只小橘爪（带软萌细节）
  for (const sx of [-1, 1]) {
    fillEllipse(g, sx * 76, 64 + bob * 0.4, 24, 17, '#FFBA7A');
    strokeEllipse(g, sx * 76, 64 + bob * 0.4, 24, 17, INK, 5);
    fillEllipse(g, sx * 76, 69 + bob * 0.4, 11, 7, '#FFE8CC');
  }
}

// ---------- 6. 打包飞出货箱 & 道具矢量图标 ----------

/** 创建打包飞出动画节点（「发货」金色礼盒纸箱 + 闪光星芒）。 */
export function createPackFlyNode(parent: Node): Node {
  const n = makeNode('packFly', parent, 0, 0);
  const g = addGraphics(n, 220, 180);
  panel(g, -86, -64, 172, 128, {
    fill: PAL.gold,
    shade: PAL.goldDark,
    light: '#FFE78A',
    r: 20,
    lw: 6,
    shadow: 6,
    gloss: true,
  });
  fillRect(g, -20, -60, 40, 120, PAL.tape);
  strokeRect(g, -20, -60, 40, 120, INK, 4);
  // 两侧闪光小星芒
  drawSparkle(g, -94, -46, 14, PAL.white);
  drawSparkle(g, 94, -38, 12, '#FFF3A8');
  makeLabel(n, '发货', 0, 2, 38, INK, { name: 'flyText' });
  return n;
}

/** 绘制四角星闪光装饰。 */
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

/** 绘制 3 种道具的定制卡通矢量图标（取代生硬的系统 Emoji）。 */
export function drawPropIcon(g: Graphics, kind: PropKind, cx: number, cy: number, enabled: boolean): void {
  if (kind === 'breath') {
    // 喘息：薄荷青卡通怀表 + 暂停双竖杠
    const accent = enabled ? PAL.secondary : '#A6B0BA';
    const light = enabled ? '#7EE8CE' : '#CBD5E1';
    fillRoundRect(g, cx - 10, cy - 36, 20, 12, 4, PAL.gold);
    strokeRoundRect(g, cx - 10, cy - 36, 20, 12, 4, INK, 3.5);
    badge(g, cx, cy + 2, 28, accent, { lw: 4.5, shadow: 3, light });
    badge(g, cx, cy + 2, 20, PAL.white, { lw: 3, shadow: 0 });
    fillRoundRect(g, cx - 9, cy - 8, 6, 20, 3, INK);
    fillRoundRect(g, cx + 3, cy - 8, 6, 20, 3, INK);
  } else if (kind === 'clear') {
    // 清仓（指定列立即打包）：金色疾速打包箱 + 星芒
    const boxFill = enabled ? PAL.gold : '#C2B8AC';
    const boxShade = enabled ? PAL.goldDark : '#A3998D';
    panel(g, cx - 26, cy - 22, 52, 46, {
      fill: boxFill,
      shade: boxShade,
      light: enabled ? '#FFF0A8' : undefined,
      r: 10,
      lw: 4.5,
      shadow: 3,
    });
    fillRect(g, cx - 6, cy - 20, 12, 42, PAL.tape);
    strokeRect(g, cx - 6, cy - 20, 12, 42, INK, 2.5);
    if (enabled) {
      drawSparkle(g, cx + 28, cy - 22, 11, PAL.white);
      drawSparkle(g, cx - 28, cy + 18, 8, '#FFE57A');
    }
  } else {
    // 帮手：呆萌青白快递小机器人头像
    const headFill = enabled ? '#6ED4F5' : '#BAC4CE';
    const headShade = enabled ? '#3EA6CC' : '#9AA4B0';
    // 天线
    strokePoly(g, [[cx, cy - 22], [cx, cy - 34]], INK, 4, false);
    badge(g, cx, cy - 36, 6, enabled ? PAL.gold : '#CBD5E1', { lw: 3, shadow: 0 });
    // 头部外壳
    panel(g, cx - 28, cy - 22, 56, 46, {
      fill: headFill,
      shade: headShade,
      light: enabled ? '#B8EEFF' : undefined,
      r: 14,
      lw: 4.5,
      shadow: 3,
    });
    // 深色面罩 + 亮眼微笑
    fillRoundRect(g, cx - 20, cy - 12, 40, 26, 8, '#2C3A4A');
    fillCircle(g, cx - 9, cy - 2, 4.5, enabled ? '#6EF2D0' : '#94A3B8');
    fillCircle(g, cx + 9, cy - 2, 4.5, enabled ? '#6EF2D0' : '#94A3B8');
    strokePoly(
      g,
      [
        [cx - 6, cy + 7],
        [cx, cy + 10],
        [cx + 6, cy + 7],
      ],
      enabled ? '#6EF2D0' : '#94A3B8',
      3,
      false,
    );
  }
}

// ---------- 7. 教学时停：聚光遮罩、亮光圈与流动箭头 ----------

const MASK_HEX = '#1A1008';

/**
 * 绘制全屏半透明聚光遮罩，并在指定的 1–2 个纵向不重叠矩形区域留出完全透亮的聚光窗。
 */
export function drawSpotlightMask(g: Graphics, holes: Rect2D[], alpha = 138): void {
  if (holes.length === 0) {
    fillRect(g, 0, 0, DESIGN_W, DESIGN_H, MASK_HEX, alpha);
    return;
  }

  // 按 y 升序整理并裁剪到屏幕范围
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

/** 脉冲亮光圈（多层外晕 + 金色主光环 + 白色高光芯 + 扩散波纹），用于高亮包裹与点击目标。 */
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
  const rippleAlpha = Math.round((1 - rippleT) * 185);

  // 1. 向外扩散的金色光波
  if (rippleAlpha > 6) {
    strokeCircle(g, cx, cy, rippleR, '#FFE57A', 7, rippleAlpha);
  }
  // 2. 柔和外光晕
  strokeCircle(g, cx, cy, baseR + 10 + 4 * pulse, '#FFD84D', 24, Math.round(62 + 36 * pulse));
  // 3. 中层金光圈
  strokeCircle(g, cx, cy, baseR + 2 * pulse, PAL.gold, 11, 245);
  // 4. 内侧亮白高光环
  strokeCircle(g, cx, cy, Math.max(8, baseR - 5 + 2 * pulse), PAL.white, 4, 230);
}

/** 脉冲亮光矩形框（外光晕 + 金色亮框 + 白色内高光），用于高亮目标货架列。 */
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

  // 外柔光
  strokeRoundRect(
    g,
    x - pad,
    y - pad,
    w + pad * 2,
    h + pad * 2,
    radius + pad,
    '#FFD84D',
    22,
    Math.round(68 + 42 * pulse),
  );
  // 金色主光框
  strokeRoundRect(g, x - 2, y - 2, w + 4, h + 4, radius + 2, PAL.gold, 10, 250);
  // 白色内高光
  strokeRoundRect(g, x + 2, y + 2, w - 4, h - 4, Math.max(4, radius - 2), PAL.white, 4, 220);
}

/** 流动金色虚线引导箭头（从起点平滑流向终点）。 */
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

  // 流动虚线段
  for (let d = offset; d < len - 34; d += step) {
    const end = Math.min(d + dash, len - 30);
    const sx = x0 + ux * d;
    const sy = y0 + uy * d;
    const ex = x0 + ux * end;
    const ey = y0 + uy * end;
    strokePoly(g, [[sx, sy], [ex, ey]], INK, 17, false, 220);
    strokePoly(g, [[sx, sy], [ex, ey]], PAL.gold, 10, false, 255);
    strokePoly(g, [[sx, sy], [ex, ey]], PAL.white, 3, false, 200);
  }

  // 箭头头部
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
