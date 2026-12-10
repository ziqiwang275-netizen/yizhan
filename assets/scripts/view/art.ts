/**
 * v2 卡通美术元素库 ·「清新绘本糖果手绘风」（Cocos Creator Graphics + 常驻 Label）。
 *
 * 视觉体系：
 * - 上墙：晴空蓝白玻璃大橱窗（飘浮白云 + 屋顶远景 + 阳光斜光束）与蓝白波浪店篷
 * - 中段：暖奶白墙面 + 马卡龙分区精品货柜（奶白桦木柜框 + 分区浅色内舱 + 糖果招牌）
 * - 传送带：奶白金属护栏 + 深青石板皮带 + 荧光薄荷箭头 + 旋转齿轮滚筒
 * - 包裹：真 3/4 视角 3D 顶盖纸箱，7 种类型具备独立剪影特征（急件小翅膀、超重铆钉箱、易碎酒杯/3D 泡泡纸等）
 * - 吉祥物：戴天蓝快递鸭舌帽的店长橘猫「旺财」（情绪联动闪光/冷汗细节）
 *
 * 严格遵循「Graphics 按需重绘、Label 常驻复用」零泄漏原则。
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

// ---------- 1. 晴空绘本风驿站室内背景 ----------

/**
 * 构建静态室内背景节点：
 * - `'game'`: 局内单带（蓝白波浪店篷 + 晴空白云大橱窗 + 营业小挂牌 + 挂钟绿植 + 暖奶白护墙 + 木地板）
 * - `'game_dual'`: 局内双带（保留蓝白店篷与清新晴空壁纸，隐藏上墙小物防遮挡）
 * - `'menu'`: 主界面/菜单（顶部置顶蓝白店篷 + 晴空白云天空背景 + 暖奶白护墙 + 木地板）
 */
export function buildRoom(parent: Node, mode: 'game' | 'game_dual' | 'menu' = 'game'): Node {
  const root = makeNode('room', parent);
  const g = addGraphics(root, DESIGN_W, DESIGN_H);
  const inGame = mode !== 'menu';
  const showWallProps = mode === 'game';

  // 1. 上半部晴空蓝白壁纸（清爽通透，彻底告别发闷土黄）
  fillRect(g, 0, 0, DESIGN_W, 704, PAL.wall);
  for (let x = 0; x < DESIGN_W; x += 90) {
    fillRect(g, x, 0, 44, 704, PAL.wallShade, 120);
  }

  // 菜单页额外绘制远景飘浮软白云，营造清新绘本氛围
  if (!inGame) {
    drawSoftCloud(g, 190, 290, 1.05);
    drawSoftCloud(g, 890, 260, 0.9);
    drawSoftCloud(g, 540, 460, 1.15);
  }

  // 2. 中段暖奶白墙面（高亮度中性底色，让马卡龙色精品货柜与 3D 纸箱格外鲜亮）
  fillRect(g, 0, 704, DESIGN_W, 1076, PAL.wallMint);
  for (let x = 0; x < DESIGN_W; x += 120) {
    fillRect(g, x, 704, 60, 1076, PAL.wallMintShade, 115);
  }

  // 蓝白双层腰线装饰条
  panel(g, -8, 684, DESIGN_W + 16, 26, {
    fill: PAL.white,
    shade: '#E3EEF8',
    r: 0,
    lw: 5,
    shadow: 5,
  });
  fillRect(g, 0, 691, DESIGN_W, 8, PAL.sky, 175);

  // 3. 晴空蓝 × 奶白波浪店篷（局内紧贴 HUD 下沿，菜单页置顶做门头篷）
  const awningTop = inGame ? HUD_H - 4 : 0;
  const awningH = inGame ? 22 : 16;
  const stripeCount = 15;
  const stripeW = DESIGN_W / stripeCount;
  const scallopR = stripeW / 2;
  for (let i = 0; i < stripeCount; i++) {
    const sx = i * stripeW;
    const isBlue = i % 2 === 0;
    const fill = isBlue ? PAL.sky : PAL.white;
    const shade = isBlue ? PAL.skyDark : '#DCE9F5';
    fillCircle(g, sx + scallopR, awningTop + awningH + 5, scallopR, INK, 45);
    fillRect(g, sx, awningTop, stripeW + 1, awningH, fill);
    fillCircle(g, sx + scallopR, awningTop + awningH - 1, scallopR, fill);
    fillCircle(g, sx + scallopR, awningTop + awningH + 2, scallopR - 5, shade, 100);
    strokeCircle(g, sx + scallopR, awningTop + awningH - 1, scallopR, INK, 4);
  }
  for (let i = 0; i < stripeCount; i++) {
    const sx = i * stripeW;
    const isBlue = i % 2 === 0;
    fillRect(g, sx + 1, awningTop, stripeW - 1, awningH - 1, isBlue ? PAL.sky : PAL.white);
    fillRect(g, sx + 6, awningTop + 4, stripeW - 12, 6, PAL.white, isBlue ? 95 : 190);
  }
  fillRect(g, 0, awningTop, DESIGN_W, 5, INK);

  // 4. 局内单带专属店面小物：中央晴空大橱窗 + 左侧小挂牌 + 右侧挂钟与多肉
  if (showWallProps) {
    // 晴空大橱窗（y=246..328，严丝合缝位于单条传送带上方，绝不遮挡！）
    drawSkyWindow(g, 240, 246, 600, 82);

    // 窗外斜射暖阳光束
    fillPoly(
      g,
      [
        [300, 328],
        [470, 328],
        [350, 684],
        [170, 684],
      ],
      '#FFF9D6',
      78,
    );
    fillPoly(
      g,
      [
        [590, 328],
        [770, 328],
        [650, 684],
        [460, 684],
      ],
      '#FFF9D6',
      68,
    );

    // 左侧：可爱「营业中」小门牌 + 小红心图钉
    drawOpenSign(root, g, 54, 250, 146, 74);

    // 右侧：薄荷蓝卡通挂钟 + 迷你多肉盆栽
    drawWallClock(g, 976, 286, 35);
    drawMiniPlant(g, 892, 304);
  }

  // 5. 地面暖色拼木地板（严格裁切在 [0, DESIGN_W]）
  fillRect(g, 0, 1780, DESIGN_W, DESIGN_H - 1780, PAL.floor);
  const floorTop = 1780;
  const floorH = DESIGN_H - floorTop;
  const clipX = (x0: number, x1: number, bound: number): number =>
    floorTop + ((bound - x0) / (x1 - x0)) * floorH;
  for (let x = 0; x < DESIGN_W + 160; x += 200) {
    const tl = x;
    const tr = x + 64;
    const br = x + 22;
    const bl = x - 118;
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

function drawSoftCloud(g: Graphics, cx: number, cy: number, scale: number): void {
  const s = scale;
  fillEllipse(g, cx, cy + 6 * s, 68 * s, 26 * s, '#C8E4FA', 130);
  fillCircle(g, cx - 34 * s, cy + 4 * s, 24 * s, PAL.white, 235);
  fillCircle(g, cx, cy - 10 * s, 32 * s, PAL.white, 245);
  fillCircle(g, cx + 36 * s, cy + 4 * s, 22 * s, PAL.white, 235);
  fillRoundRect(g, cx - 42 * s, cy + 2 * s, 84 * s, 24 * s, 12 * s, PAL.white, 240);
}

function drawSkyWindow(g: Graphics, x: number, y: number, w: number, h: number): void {
  // 奶白窗框底板
  panel(g, x, y, w, h, {
    fill: PAL.white,
    shade: '#DCE8F2',
    r: 18,
    lw: 5,
    shadow: 5,
  });
  const ix = x + 10;
  const iy = y + 9;
  const iw = w - 20;
  const ih = h - 18;
  // 晴空渐层玻璃
  fillRoundRect(g, ix, iy, iw, ih, 10, '#96D5FF');
  fillRoundRect(g, ix, iy + ih * 0.45, iw, ih * 0.55, 10, '#C9ECFF', 220);

  // 窗内白云与远景彩色小屋顶
  drawSoftCloud(g, ix + 125, iy + 28, 0.52);
  drawSoftCloud(g, ix + iw - 140, iy + 24, 0.48);
  // 远景童话小屋顶剪影
  fillPoly(g, [[ix + 210, iy + ih], [ix + 250, iy + ih - 24], [ix + 290, iy + ih]], '#FFA69E', 190);
  fillPoly(g, [[ix + 310, iy + ih], [ix + 360, iy + ih - 28], [ix + 410, iy + ih]], '#FFD166', 190);

  // 玻璃斜向高光条
  fillPoly(
    g,
    [
      [ix + 38, iy],
      [ix + 64, iy],
      [ix + 36, iy + ih],
      [ix + 10, iy + ih],
    ],
    PAL.white,
    120,
  );
  fillPoly(
    g,
    [
      [ix + iw - 96, iy],
      [ix + iw - 74, iy],
      [ix + iw - 102, iy + ih],
      [ix + iw - 124, iy + ih],
    ],
    PAL.white,
    105,
  );

  // 窗格竖条与内描边
  fillRect(g, x + w / 3 - 4, iy, 8, ih, PAL.white);
  strokeRect(g, x + w / 3 - 4, iy, 8, ih, INK, 3);
  fillRect(g, x + (w * 2) / 3 - 4, iy, 8, ih, PAL.white);
  strokeRect(g, x + (w * 2) / 3 - 4, iy, 8, ih, INK, 3);
  strokeRoundRect(g, ix, iy, iw, ih, 10, INK, 3.5);
}

function drawOpenSign(parent: Node, g: Graphics, x: number, y: number, w: number, h: number): void {
  // 挂绳
  strokePoly(g, [[x + 28, y], [x + w / 2, y - 14], [x + w - 28, y]], INK, 3.5, false);
  fillCircle(g, x + w / 2, y - 14, 5, PAL.danger);
  strokeCircle(g, x + w / 2, y - 14, 5, INK, 2.5);
  panel(g, x, y, w, h, {
    fill: PAL.primary,
    shade: PAL.primaryDark,
    light: '#FFA48C',
    r: 16,
    lw: 4.5,
    shadow: 4,
    gloss: true,
  });
  fillRoundRect(g, x + 9, y + 9, w - 18, h - 18, 10, PAL.cream);
  strokeRoundRect(g, x + 9, y + 9, w - 18, h - 18, 10, INK, 3);
  makeLabel(parent, '营业中', x + w / 2, y + h / 2, 28, PAL.primaryDark, { name: 'openSignText' });
}

function drawWallClock(g: Graphics, cx: number, cy: number, r: number): void {
  badge(g, cx, cy - r - 5, 8, PAL.gold, { lw: 3.5, shadow: 0 });
  badge(g, cx, cy, r, PAL.sky, { lw: 4.5, shadow: 4, light: '#9AD8FF' });
  badge(g, cx, cy, r - 8, PAL.white, { lw: 3.5, shadow: 0 });
  for (const [dx, dy] of [
    [0, -(r - 15)],
    [0, r - 15],
    [-(r - 15), 0],
    [r - 15, 0],
  ]) {
    fillCircle(g, cx + dx, cy + dy, 2.8, PAL.inkSoft);
  }
  strokePoly(g, [[cx, cy], [cx - 10, cy - 10]], INK, 4.5, false);
  strokePoly(g, [[cx, cy], [cx + 14, cy - 12]], PAL.primary, 3.5, false);
  fillCircle(g, cx, cy, 4.5, INK);
}

function drawMiniPlant(g: Graphics, px: number, py: number): void {
  fillEllipse(g, px - 12, py - 14, 9, 15, '#37C878');
  strokeEllipse(g, px - 12, py - 14, 9, 15, INK, 3);
  fillEllipse(g, px + 12, py - 14, 9, 15, '#37C878');
  strokeEllipse(g, px + 12, py - 14, 9, 15, INK, 3);
  fillEllipse(g, px, py - 20, 10, 19, '#62E69B');
  strokeEllipse(g, px, py - 20, 10, 19, INK, 3);
  fillPoly(
    g,
    [
      [px - 17, py - 4],
      [px + 17, py - 4],
      [px + 12, py + 19],
      [px - 12, py + 19],
    ],
    PAL.gold,
  );
  strokePoly(
    g,
    [
      [px - 17, py - 4],
      [px + 17, py - 4],
      [px + 12, py + 19],
      [px - 12, py + 19],
    ],
    INK,
    3.5,
    true,
  );
  fillRoundRect(g, px - 20, py - 8, 40, 9, 4, '#FFE38A');
  strokeRoundRect(g, px - 20, py - 8, 40, 9, 4, INK, 3.5);
}

// ---------- 2. 轻科技萌系传送带 ----------

/** 重绘单条或双条传送带（奶白金属护栏、深青石板皮带、荧光箭头、旋转金心齿轮滚筒、警示红灯）。 */
export function drawConveyorGraphics(
  g: Graphics,
  layout: Layout,
  stalled: boolean,
  timeSec: number,
  rush = false,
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

    // 奶白金属轻科技外壳
    panel(g, x, y, w, h, {
      fill: '#E5EEF6',
      shade: '#B7C8D9',
      light: PAL.white,
      r: dual ? 28 : 34,
      lw: OUTLINE,
      shadow: dual ? 7 : 9,
      hi: 0.2,
      lo: 0.24,
    });

    // 左右两端天蓝护角装饰条
    fillRoundRect(g, x + 6, y + 6, 48, h - 12, 22, PAL.sky, 170);
    fillRoundRect(g, x + w - 54, y + 6, 48, h - 12, 22, PAL.sky, 170);

    // 护栏铆钉
    for (let rx = x + 116; rx <= x + w - 116; rx += 156) {
      fillCircle(g, rx, y + 10, 4.5, PAL.white);
      strokeCircle(g, rx, y + 10, 4.5, INK, 2);
      fillCircle(g, rx, y + h - 10, 4.5, '#CBD8E6');
      strokeCircle(g, rx, y + h - 10, 4.5, INK, 2);
    }

    // 深青石板橡胶带底色
    fillRoundRect(g, bx, by, bw, bh, 15, PAL.belt);
    fillRect(g, bx + 8, by + 5, bw - 16, 11, '#587086', 120);

    // 滚动防滑斜纹
    const step = 112;
    const off = stalled ? 0 : (timeSec * 80 + bi * 56) % step;
    const tilt = dual ? 30 : 38;
    const stripeW = 34;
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

    // 中心发光双层方向箭头（◄ ◄ ◄；爆单高峰变炽热橙金加速流动！）
    const chevColor = stalled ? PAL.gold : rush ? '#FF8B3D' : '#6EF5D6';
    const chevStep = 144;
    const chevSpeed = rush ? 128 : 80;
    const chevOff = stalled ? 0 : (timeSec * chevSpeed + bi * 72) % chevStep;
    const ch = dual ? 15 : 19;
    for (let cx = bx + bw - 52 - chevOff; cx > bx + 56; cx -= chevStep) {
      strokePoly(
        g,
        [
          [cx + ch * 0.8, cy - ch],
          [cx - ch * 0.4, cy],
          [cx + ch * 0.8, cy + ch],
        ],
        chevColor,
        rush ? 6.5 : 5.5,
        false,
        stalled ? 135 : rush ? 215 : 175,
      );
    }

    strokeRoundRect(g, bx, by, bw, bh, 15, INK, 5);

    // 旋转金心齿轮滚筒
    const rollerR = dual ? 23 : 29;
    const rot = stalled ? 0 : -timeSec * 3.0;
    for (const rx of [x + 34, x + w - 34]) {
      badge(g, rx, cy, rollerR, PAL.white, { lw: 5, shadow: 0, light: PAL.white });
      for (let k = 0; k < 4; k++) {
        const a = rot + (k * Math.PI) / 4;
        const dx = Math.cos(a) * (rollerR - 6);
        const dy = Math.sin(a) * (rollerR - 6);
        strokePoly(
          g,
          [
            [rx - dx, cy - dy],
            [rx + dx, cy + dy],
          ],
          '#7D91A6',
          3.8,
          false,
        );
      }
      badge(g, rx, cy, 10, PAL.gold, { lw: 3.5, shadow: 0, light: '#FFF2A8' });
    }

    // 左侧溢出警戒条 + 发光警报小圆灯
    const hz = dual ? 28 : 34;
    hazard(g, bx + 4, by + 4, hz, bh - 8, 16, 0);
    strokeRoundRect(g, bx + 4, by + 4, hz, bh - 8, 8, INK, 4);
    fillCircle(g, bx + 4 + hz / 2, by + 16, 9, PAL.danger, 90);
    badge(g, bx + 4 + hz / 2, by + 16, 6.5, PAL.danger, { lw: 2.5, shadow: 0, light: '#FFAEB8' });
  }
}

// ---------- 3. 真 3/4 视角 3D 卡通纸箱包裹 ----------

/** 绘制单个 3D 立体卡通纸箱（倾斜顶盖 + 3D 折耳胶带 + 专属剪影特征 + 分区双色环徽章）。 */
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

  // 3D 顶盖高度与透视内收
  const lidH = Math.min(26, Math.round(h * 0.19));
  const lidInset = Math.round(w * 0.08);
  const frontY = y + lidH;
  const frontH = h - lidH;

  let fill: string = PAL.cardboard;
  let shade: string = PAL.cardboardShade;
  let light: string = PAL.cardboardLight;
  let lidFill = '#FFE2AD';
  let tagText: string | null = null;
  let tagFill: string = PAL.gold;

  if (pkg.kind === 'fragile') {
    fill = pkg.wrapped ? '#83E6C6' : PAL.fragile;
    shade = pkg.wrapped ? '#48BD99' : PAL.fragileShade;
    light = pkg.wrapped ? '#C8FAEA' : '#B8EBFC';
    lidFill = pkg.wrapped ? '#B2F6DF' : '#ACE7FC';
    tagText = pkg.wrapped ? '已加固' : '易碎';
    tagFill = pkg.wrapped ? PAL.secondaryDark : PAL.danger;
  } else if (pkg.kind === 'large') {
    fill = PAL.large;
    shade = PAL.largeShade;
    light = '#FFC196';
    lidFill = '#FFB07B';
    tagText = '大件';
    tagFill = PAL.gold;
  } else if (pkg.kind === 'obscured') {
    fill = pkg.revealed ? PAL.cardboard : '#BFC8D4';
    shade = pkg.revealed ? PAL.cardboardShade : '#8E9AA8';
    light = pkg.revealed ? PAL.cardboardLight : '#E4EAF0';
    lidFill = pkg.revealed ? '#FFE2AD' : '#D7E0EA';
    tagText = pkg.revealed ? '已扫' : '扫码';
    tagFill = pkg.revealed ? PAL.secondary : '#475569';
  } else if (pkg.kind === 'overweight') {
    fill = '#7F9EC0';
    shade = '#537091';
    light = '#B8CFE8';
    lidFill = '#A0BCD9';
    tagText = '超重';
    tagFill = '#304763';
  } else if (pkg.kind === 'urgent') {
    fill = '#FF6678';
    shade = '#D43248';
    light = '#FFAAB5';
    lidFill = '#FF94A1';
    tagText = '急件';
    tagFill = PAL.goldDark;
  } else if (pkg.kind === 'return') {
    fill = '#B78CFF';
    shade = '#8354D6';
    light = '#DFC9FF';
    lidFill = '#CEB2FF';
    tagText = '退货';
    tagFill = PAL.flowDark;
  }

  // 急件专属：两侧探出的白色速递小翅膀（识别度拉满！）
  if (pkg.kind === 'urgent') {
    for (const sx of [-1, 1]) {
      const wx = cx + sx * (w / 2 - 2);
      const wy = cy - 4;
      const wing: Array<[number, number]> = [
        [wx, wy - 14],
        [wx + sx * 18, wy - 26],
        [wx + sx * 14, wy - 8],
        [wx + sx * 20, wy - 2],
        [wx + sx * 12, wy + 10],
        [wx, wy + 12],
      ];
      fillPoly(g, wing, PAL.white);
      strokePoly(g, wing, INK, 4, true);
    }
  }

  // 超重件专属：顶部金属提手
  if (pkg.kind === 'overweight') {
    strokeRoundRect(g, cx - 22, y - 10, 44, 18, 8, '#304763', 7);
    strokeRoundRect(g, cx - 22, y - 10, 44, 18, 8, INK, 2.5);
  }

  // 接触椭圆投影
  fillEllipse(g, cx, y + h + 4, w * 0.44, 9, INK, 58);

  // 1) 正面箱体（圆角底部 + 立体暗部与高光）
  panel(g, x, frontY - 4, w, frontH + 4, {
    fill,
    shade,
    light,
    r: 16,
    lw: OUTLINE,
    shadow: 0,
    hi: 0.2,
    lo: 0.24,
  });

  // 2) 真 3D 透视倾斜顶盖（梯形顶面 + 中央合盖缝）
  const topLid: Array<[number, number]> = [
    [x + lidInset, y],
    [x + w - lidInset, y],
    [x + w - 2, frontY + 2],
    [x + 2, frontY + 2],
  ];
  fillPoly(g, topLid, lidFill);
  // 顶盖左前糖果高光条
  fillPoly(
    g,
    [
      [x + lidInset + 8, y + 4],
      [x + w * 0.42, y + 4],
      [x + w * 0.39, frontY - 4],
      [x + 12, frontY - 4],
    ],
    PAL.white,
    130,
  );
  strokePoly(g, topLid, INK, OUTLINE, true);

  // 3) 3D 折叠封箱胶带（从顶盖弯折延续到正面！）
  const tapeW = w * 0.19;
  const topTapeW = tapeW * 0.86;
  const lidTape: Array<[number, number]> = [
    [cx - topTapeW / 2, y + 3],
    [cx + topTapeW / 2, y + 3],
    [cx + tapeW / 2, frontY + 2],
    [cx - tapeW / 2, frontY + 2],
  ];
  fillPoly(g, lidTape, '#FFFDF5');
  strokePoly(g, lidTape, INK, 3.2, true);
  fillRect(g, cx - tapeW / 2, frontY + 2, tapeW, frontH - 6, PAL.tape, 240);
  strokeRect(g, cx - tapeW / 2, frontY + 2, tapeW, frontH - 6, INK, 3.2);

  // 4) 7 种包裹专属插画细节
  if (pkg.kind === 'fragile' && pkg.wrapped) {
    // 立体 3D 泡泡纸气泡（双层反光珠）
    const step = 22;
    for (let bx = x + 16; bx <= x + w - 16; bx += step) {
      for (let by = frontY + 14; by <= y + h - 14; by += step) {
        fillCircle(g, bx, by, 7, PAL.white, 130);
        strokeCircle(g, bx, by, 7, '#2F9E7E', 1.8, 125);
        fillCircle(g, bx - 2.2, by - 2.2, 2.3, PAL.white, 235);
      }
    }
  } else if (pkg.kind === 'fragile' && !pkg.wrapped) {
    // 易碎品：右上红白斜纹胶带 + 可爱高脚杯剪影
    const gx = x + w - 24;
    const gy = frontY + 24;
    fillPoly(
      g,
      [
        [gx - 9, gy - 9],
        [gx + 9, gy - 9],
        [gx + 5, gy + 3],
        [gx - 5, gy + 3],
      ],
      PAL.white,
      225,
    );
    strokePoly(g, [[gx, gy + 3], [gx, gy + 13]], PAL.white, 3, false, 225);
    strokePoly(g, [[gx - 7, gy + 13], [gx + 7, gy + 13]], PAL.white, 3, false, 225);
  } else if (pkg.kind === 'large') {
    // 大件木板箱：横向木条缝 + 交叉加强木撑
    strokePoly(g, [[x + 12, y + h - 14], [x + w - 12, frontY + 12]], '#9E461C', 5, false, 95);
    strokePoly(g, [[x + w - 12, y + h - 14], [x + 12, frontY + 12]], '#9E461C', 5, false, 95);
    strokeRoundRect(g, x + 10, frontY + 10, w - 20, frontH - 20, 8, '#A64E22', 3, 120);
  } else if (pkg.kind === 'overweight') {
    // 超重钢箱：四角金属护角铆钉
    for (const [rx, ry] of [
      [x + 15, frontY + 13],
      [x + w - 15, frontY + 13],
      [x + 15, y + h - 15],
      [x + w - 15, y + h - 15],
    ]) {
      fillCircle(g, rx, ry, 5, '#E2EDF8');
      strokeCircle(g, rx, ry, 5, INK, 2.5);
    }
  } else if (pkg.kind === 'obscured' && !pkg.revealed) {
    // 未扫码神秘件：横向麻绳捆绑线
    strokePoly(g, [[x + 5, frontY + frontH * 0.5], [x + w - 5, frontY + frontH * 0.5]], '#6B584A', 4.5, false, 165);
  } else if (pkg.kind === 'urgent') {
    // 急件闪电标
    fillPoly(
      g,
      [
        [x + w - 23, frontY + 10],
        [x + w - 11, frontY + 10],
        [x + w - 19, frontY + 24],
        [x + w - 10, frontY + 24],
        [x + w - 25, frontY + 42],
        [x + w - 20, frontY + 27],
        [x + w - 28, frontY + 27],
      ],
      PAL.gold,
      250,
    );
  }

  // 5) 右下角精致航空邮票面单 + 条码
  const lw = w * 0.35;
  const lh = Math.min(32, frontH * 0.28);
  const lx = x + w - lw - 9;
  const ly = y + h - lh - 9;
  fillRoundRect(g, lx, ly, lw, lh, 6, PAL.white);
  fillRect(g, lx + 3, ly + 3, lw - 6, 4, PAL.sky, 170);
  strokeRoundRect(g, lx, ly, lw, lh, 6, INK, 2.8);
  for (let i = 0; i < 4; i++) {
    fillRect(g, lx + 6 + (i * (lw - 12)) / 4, ly + 9, i % 2 === 0 ? 3.5 : 2.2, Math.max(4, lh - 14), INK);
  }

  // 6) 左上高饱和圆角特性贴纸
  const sy = frontY + Math.min(20, frontH * 0.22);
  const sw = w * 0.56;
  if (tagText) {
    fillRoundRect(g, x + 7, sy - 14, sw, 28, 10, tagFill);
    fillRoundRect(g, x + 11, sy - 11, sw - 8, 7, 3.5, PAL.white, 95);
    strokeRoundRect(g, x + 7, sy - 14, sw, 28, 10, INK, 3.5);
  }

  // 7) 分区马卡龙双色环地区徽章
  const br = Math.min(w, frontH) * 0.27;
  const bx = cx - w * 0.14;
  const by = frontY + frontH * 0.54 + (tagText ? 4 : -2);
  const isUnknown = pkg.kind === 'obscured' && !pkg.revealed;
  const badgeFill = isUnknown ? '#334155' : PAL.white;
  const ringColor =
    pkg.kind === 'return'
      ? PAL.flow
      : pkg.kind === 'overweight'
        ? '#304763'
        : isUnknown
          ? PAL.gold
          : zoneTheme(pkg.zone).accent;

  badge(g, bx, by, br + 4.5, ringColor, { lw: 4, shadow: 4 });
  badge(g, bx, by, br - 1.5, badgeFill, { lw: 3, shadow: 0 });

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
    tagX: x + 7 + sw / 2,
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
  const g = addGraphics(n, size + 56, size * heightSlots + 36);
  const meta = drawBoxGraphics(g, pkg, 0, 0, size, heightSlots);
  const codeColor = pkg.kind === 'obscured' && !pkg.revealed ? PAL.gold : INK;
  makeLabel(n, meta.badgeText, meta.badgeX, meta.badgeY, meta.badgeFontSize, codeColor, {
    name: 'zoneCode',
  });
  if (meta.tagText) {
    makeLabel(n, meta.tagText, meta.tagX, meta.tagY, 20, PAL.white, {
      name: 'kindTag',
      lw: 4,
    });
  }
  if (pkg.kind === 'urgent' || (pkg.kind === 'obscured' && !pkg.revealed)) {
    const barNode = makeNode('progressBar', n, 0, 0);
    addGraphics(barNode, size + 24, size + 36);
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
    fillRoundRect(g, -half + 6, -half - 18, size - 12, 13, 6, INK, 215);
    if (ratio > 0) {
      const fill = ratio < 0.35 ? PAL.danger : PAL.gold;
      const bw = Math.max(8, (size - 16) * ratio);
      fillRoundRect(g, -half + 8, -half - 16, bw, 9, 4.5, fill);
      fillRoundRect(g, -half + 10, -half - 15, Math.max(4, bw - 4), 3, 1.5, PAL.white, 150);
    }
  } else if (pkg.kind === 'obscured' && pkg.scanningLeft > 0) {
    const ratio = Math.max(0, Math.min(1, 1 - pkg.scanningLeft / 0.6));
    const scanY = -half + 12 + (size - 24) * ratio;
    fillRect(g, -half + 6, scanY - 4, size - 12, 8, '#4AF2C8', 230);
    fillRoundRect(g, -half + 6, -half - 18, size - 12, 13, 6, INK, 215);
    fillRoundRect(g, -half + 8, -half - 16, Math.max(8, (size - 16) * ratio), 9, 4.5, PAL.secondary);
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
    fill: slot ? '#D6F7ED' : '#EBF5FF',
    shade: slot ? '#AAE6D5' : '#C8E1F7',
    light: PAL.white,
    r: 24,
    lw: OUTLINE,
    shadow: 7,
    gloss: true,
  });
  if (slot) {
    const ratio = Math.max(0, Math.min(1, 1 - slot.timeLeft / Math.max(0.01, slot.total)));
    fillRoundRect(g, 34, rect.h - 32, rect.w - 68, 16, 8, '#D2E2F0');
    strokeRoundRect(g, 34, rect.h - 32, rect.w - 68, 16, 8, INK, 3);
    if (ratio > 0) {
      fillRoundRect(g, 37, rect.h - 29, Math.max(12, (rect.w - 74) * ratio), 10, 5, PAL.secondary);
    }
  }
  if (highlight) {
    strokeRoundRect(g, -6, -6, rect.w + 12, rect.h + 12, 28, PAL.gold, 10);
  }
}

/** 重绘异常箱底板。 */
export function drawReturnBin(g: Graphics, rect: Rect2D, highlight: boolean): void {
  g.clear();
  panel(g, 0, 0, rect.w, rect.h, {
    fill: '#F2EBFF',
    shade: '#D8C5FA',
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

// ---------- 4. 绘本风彩色精品货柜 ----------

/** 货架堆叠区域几何参数（相对货架节点左上角，为进度珠与状态文字留足独立高度）。 */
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

/**
 * 重绘单个精品卡通货柜：
 * - 奶白桦木清透外柜框（干净明亮，不发暗不沉重）
 * - 高饱和马卡龙圆角顶篷招牌
 * - 分区柔和粉彩内舱 + 洁白层板 + 空槽柔光枕形引导框
 */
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

  // 1. 奶白精品柜体外壳
  const frameFill = packFlash > 0 ? '#D2FAEE' : PAL.wood;
  const frameShade = packFlash > 0 ? '#9CEBD4' : PAL.woodDark;
  panel(g, 0, 0, rect.w, rect.h, {
    fill: frameFill,
    shade: frameShade,
    light: PAL.white,
    r: 28,
    lw: OUTLINE,
    shadow: 9,
    hi: 0.08,
    lo: 0.1,
  });

  // 2. 顶部高饱和糖果招牌顶篷（与该区包裹色环一一呼应）
  panel(g, 14, 12, rect.w - 28, 82, {
    fill: theme.accent,
    shade: theme.accentDark,
    light: theme.light,
    r: 20,
    lw: 5,
    shadow: 5,
    hi: 0.28,
    lo: 0.25,
    gloss: true,
  });
  // 招牌内嵌白胶囊底牌
  fillRoundRect(g, 28, 22, rect.w - 56, 62, 14, PAL.white, 240);
  strokeRoundRect(g, 28, 22, rect.w - 56, 62, 14, theme.accentDark, 3.5);

  // 3. 糖果发光进度珠
  const dots = zone.slots;
  const dotR = Math.min(13, (rect.w - 60) / (dots * 2.4));
  const totalW = dots * dotR * 2 + (dots - 1) * 10;
  let dx = rect.w / 2 - totalW / 2 + dotR;
  const dy = 117;
  for (let i = 0; i < dots; i++) {
    const on = i < used;
    const fill = on ? (ready ? PAL.secondary : theme.accent) : theme.bay;
    badge(g, dx, dy, dotR, fill, {
      lw: 4,
      shadow: 0,
      light: on ? PAL.white : undefined,
    });
    dx += dotR * 2 + 10;
  }

  // 4. 分区柔和粉彩内舱（明亮透气，3D 纸箱在里面格外立体！）
  const { stackTop, rowH, bottom } = shelfStackMetrics(rect, zone.slots);
  const innerW = rect.w - 32;
  const innerH = rowH * zone.slots;
  fillRoundRect(g, 16, stackTop, innerW, innerH, 16, theme.bay);
  // 内舱顶部柔和阴影
  fillRect(g, 16, stackTop, innerW, 20, theme.bayShadow, 185);
  strokeRoundRect(g, 16, stackTop, innerW, innerH, 16, INK, 4.5);

  // 5. 每层柔和投影 + 空槽白色圆角枕形引导框
  for (let i = 0; i < zone.slots; i++) {
    const slotBottom = bottom - rowH * i;
    const slotTop = slotBottom - rowH;
    fillRect(g, 20, slotTop + 8, innerW - 8, 10, theme.bayShadow, 130);
    if (i >= used) {
      const padX = Math.max(22, (innerW - 116) / 2);
      const padY = Math.max(18, (rowH - 108) / 2);
      fillRoundRect(
        g,
        16 + padX,
        slotTop + padY,
        Math.max(24, innerW - padX * 2),
        Math.max(24, rowH - padY * 2),
        16,
        PAL.white,
        105,
      );
      strokeRoundRect(
        g,
        16 + padX,
        slotTop + padY,
        Math.max(24, innerW - padX * 2),
        Math.max(24, rowH - padY * 2),
        16,
        theme.accent,
        3,
        95,
      );
    }
  }

  // 6. 洁白圆润层板（带精致主题色边条）
  for (let i = 0; i <= zone.slots; i++) {
    const y = bottom - rowH * i;
    panel(g, 11, y - 9, rect.w - 22, 18, {
      fill: PAL.white,
      shade: '#E6DDD2',
      r: 8,
      lw: 4,
      shadow: 0,
    });
    fillRect(g, 20, y - 2, rect.w - 40, 4, theme.accent, 110);
  }

  // 7. 缠泡泡纸进度条（0.4s 实时填充）
  if (isLocked(zone)) {
    const top = zone.items[zone.items.length - 1];
    const wl = top?.wrappingLeft ?? 0;
    if (wl > 0) {
      const ratio = Math.max(0, Math.min(1, 1 - wl / WRAP_DURATION));
      const bw = rect.w - 44;
      fillRoundRect(g, 22, 160, bw, 14, 7, PAL.white);
      strokeRoundRect(g, 22, 160, bw, 14, 7, INK, 3);
      fillRoundRect(g, 25, 163, Math.max(10, (bw - 6) * ratio), 8, 4, PAL.secondary);
    }
  }

  // 8. 打包闪光
  if (packFlash > 0) {
    fillRoundRect(g, 0, 0, rect.w, rect.h, 28, PAL.gold, Math.round(115 * packFlash));
    fillRoundRect(g, 0, 0, rect.w, rect.h, 28, PAL.white, Math.round(135 * packFlash));
  }

  // 9. 「差 1 件爆！」预热呼吸金光框（激发玩家追逐连爆的爽感）
  if (almostFullPulse > 0 && !highlightColor) {
    strokeRoundRect(
      g,
      -4,
      -4,
      rect.w + 8,
      rect.h + 8,
      30,
      PAL.gold,
      Math.round(6 + 4 * almostFullPulse),
      Math.round(135 + 115 * almostFullPulse),
    );
  }

  // 10. 拖拽瞄准 / 易碎锁定 / 清仓选列高亮框
  if (highlightColor) {
    strokeRoundRect(g, -6, -6, rect.w + 12, rect.h + 12, 32, highlightColor, 10);
  }
}

// ---------- 5. 戴快递小蓝帽的店长橘猫「旺财」 ----------

export interface CatWidget {
  node: Node;
  graphics: Graphics;
  redraw: (mood: CatMood, timeSec: number) => void;
}

/** 创建可复用的橘猫「旺财」组件节点（居中于 x, y，按 scale 缩放）。 */
export function createCatWidget(parent: Node, x: number, y: number, scale = 1): CatWidget {
  const node = makeNode('catWangcai', parent, x, y);
  node.setScale(new Vec3(scale, scale, 1));
  const graphics = addGraphics(node, 440, 400);
  makeLabel(node, '旺财', 92, 120, 34, INK, { name: 'catName' });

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
  const tailSway = Math.sin(timeSec * (mood === 'happy' ? 9.5 : 3.2)) * 16;

  groundShadow(g, 0, 160, 160, 28);

  // 摇摆大橘尾
  g.lineWidth = 36;
  g.strokeColor = col(INK);
  g.moveTo(104, -52);
  g.bezierCurveTo(194, -38 + tailSway, 200, 48 + tailSway, 144, 72 + tailSway * 0.5);
  g.stroke();
  g.lineWidth = 24;
  g.strokeColor = col('#FFA04D');
  g.moveTo(104, -52);
  g.bezierCurveTo(194, -38 + tailSway, 200, 48 + tailSway, 144, 72 + tailSway * 0.5);
  g.stroke();

  // 胖嘟嘟身体 + 奶白肚皮
  fillEllipse(g, 0, 40 + bob, 112, 95, '#FFA04D');
  strokeEllipse(g, 0, 40 + bob, 112, 95, INK, OUTLINE);
  fillEllipse(g, 0, 60 + bob, 64, 56, '#FFF0DC');

  // 红色小领巾 + 金铃铛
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

  // 双耳
  for (const sx of [-1, 1]) {
    const outer: Array<[number, number]> = [
      [sx * 36, -74 + bob],
      [sx * 90, -134 + bob],
      [sx * 96, -50 + bob],
    ];
    fillPoly(g, outer, '#FFA04D');
    strokePoly(g, outer, INK, OUTLINE, true);
    fillPoly(
      g,
      [
        [sx * 54, -76 + bob],
        [sx * 82, -112 + bob],
        [sx * 84, -60 + bob],
      ],
      '#FFB8B2',
    );
  }

  // 圆润猫头 + 奶油脸颊 + 粉红腮红
  fillEllipse(g, 0, -34 + bob, 108, 88, '#FFA04D');
  fillEllipse(g, -24, -64 + bob, 44, 24, '#FFC485', 140);
  strokeEllipse(g, 0, -34 + bob, 108, 88, INK, OUTLINE);
  fillEllipse(g, 0, -4 + bob, 62, 46, '#FFF1DF');
  fillEllipse(g, -64, -8 + bob, 18, 11, '#FF8FA6', 170);
  fillEllipse(g, 64, -8 + bob, 18, 11, '#FF8FA6', 170);

  // 快递小蓝帽（戴在头顶两耳之间，带金色小徽章与帽檐）
  fillEllipse(g, 0, -108 + bob, 54, 30, PAL.sky);
  fillEllipse(g, -12, -118 + bob, 26, 12, '#8FD8FF', 165);
  strokeEllipse(g, 0, -108 + bob, 54, 30, INK, 5);
  // 弧形帽檐
  panel(g, -46, -104 + bob, 92, 18, {
    fill: PAL.skyDark,
    shade: '#14629E',
    light: PAL.sky,
    r: 9,
    lw: 4.5,
    shadow: 2,
  });
  // 帽子正中金色小星章
  badge(g, 0, -116 + bob, 11, PAL.gold, { lw: 3.5, shadow: 0, light: PAL.white });

  // 亮晶晶大眼
  for (const sx of [-1, 1]) {
    if (mood === 'happy') {
      strokePoly(
        g,
        [
          [sx * 42 - 19, -32 + bob],
          [sx * 42 - 8, -46 + bob],
          [sx * 42 + 8, -46 + bob],
          [sx * 42 + 19, -32 + bob],
        ],
        INK,
        8,
        false,
      );
    } else {
      const r = mood === 'panic' ? 23 : 20;
      badge(g, sx * 42, -38 + bob, r, PAL.white, { lw: 5, shadow: 0 });
      fillCircle(g, sx * 42, -36 + bob, mood === 'panic' ? 8 : 13, INK);
      fillCircle(g, sx * 42 + 5, -42 + bob, 5, PAL.white);
      fillCircle(g, sx * 42 - 4, -31 + bob, 2.5, PAL.white);
    }
  }

  // 情绪小配件：开心双闪星 / 爆仓冷汗滴
  if (mood === 'happy') {
    drawSparkle(g, -116, -92 + bob, 15, PAL.gold);
    drawSparkle(g, 116, -86 + bob, 12, '#78F0D2');
  } else if (mood === 'panic') {
    fillPoly(
      g,
      [
        [86, -88 + bob],
        [98, -64 + bob],
        [86, -54 + bob],
        [74, -64 + bob],
      ],
      '#6ED4FF',
    );
    strokePoly(
      g,
      [
        [86, -88 + bob],
        [98, -64 + bob],
        [86, -54 + bob],
        [74, -64 + bob],
      ],
      INK,
      3.5,
      true,
    );
  }

  // 小粉鼻 + 表情嘴
  const nose: Array<[number, number]> = [
    [-10, -10 + bob],
    [10, -10 + bob],
    [0, 2 + bob],
  ];
  fillPoly(g, nose, '#FF6B8B');
  strokePoly(g, nose, INK, 4, true);

  if (mood === 'panic') {
    fillEllipse(g, 0, 18 + bob, 13, 15, '#993846');
    strokeEllipse(g, 0, 18 + bob, 13, 15, INK, 4);
  } else {
    g.lineWidth = 5;
    g.strokeColor = col(INK);
    g.moveTo(-17, -(9 + bob));
    g.quadraticCurveTo(-8, -(21 + bob), 0, -(8 + bob));
    g.quadraticCurveTo(8, -(21 + bob), 17, -(9 + bob));
    g.stroke();
  }

  // 胡须
  for (const sx of [-1, 1]) {
    for (const dy of [-5, 9]) {
      strokePoly(
        g,
        [
          [sx * 64, -5 + dy + bob],
          [sx * 112, -11 + dy * 1.6 + bob],
        ],
        INK,
        4,
        false,
      );
    }
  }

  // 旺财的 3D 纸箱
  panel(g, -154, 62, 308, 112, {
    fill: PAL.cardboard,
    shade: PAL.cardboardShade,
    light: PAL.cardboardLight,
    r: 18,
    lw: OUTLINE,
    shadow: 8,
    hi: 0.22,
    lo: 0.25,
    gloss: true,
  });
  fillRect(g, -26, 66, 52, 104, PAL.tape);
  strokeRect(g, -26, 66, 52, 104, INK, 4);

  // 搭在箱沿的两只软萌小橘爪
  for (const sx of [-1, 1]) {
    fillEllipse(g, sx * 76, 64 + bob * 0.4, 24, 17, '#FFBE80');
    strokeEllipse(g, sx * 76, 64 + bob * 0.4, 24, 17, INK, 5);
    fillEllipse(g, sx * 76, 69 + bob * 0.4, 11, 7, '#FFF0DC');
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
    light: '#FFE994',
    r: 22,
    lw: 6,
    shadow: 6,
    gloss: true,
  });
  fillRect(g, -20, -60, 40, 120, PAL.tape);
  strokeRect(g, -20, -60, 40, 120, INK, 4);
  drawSparkle(g, -96, -46, 15, PAL.white);
  drawSparkle(g, 96, -38, 13, '#FFF3A8');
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

/** 绘制 3 种道具的绘本糖果矢量图标。 */
export function drawPropIcon(g: Graphics, kind: PropKind, cx: number, cy: number, enabled: boolean): void {
  if (kind === 'breath') {
    const accent = enabled ? PAL.secondary : '#AAB4BF';
    const light = enabled ? '#82EED2' : '#D0D8E0';
    fillRoundRect(g, cx - 11, cy - 37, 22, 12, 4, PAL.gold);
    strokeRoundRect(g, cx - 11, cy - 37, 22, 12, 4, INK, 3.5);
    badge(g, cx, cy + 2, 29, accent, { lw: 4.5, shadow: 3, light });
    badge(g, cx, cy + 2, 20, PAL.white, { lw: 3, shadow: 0 });
    fillRoundRect(g, cx - 9, cy - 8, 6, 20, 3, INK);
    fillRoundRect(g, cx + 3, cy - 8, 6, 20, 3, INK);
  } else if (kind === 'clear') {
    const boxFill = enabled ? PAL.gold : '#C7BEB3';
    const boxShade = enabled ? PAL.goldDark : '#A69D92';
    panel(g, cx - 27, cy - 22, 54, 46, {
      fill: boxFill,
      shade: boxShade,
      light: enabled ? '#FFF2B2' : undefined,
      r: 12,
      lw: 4.5,
      shadow: 3,
      gloss: enabled,
    });
    fillRect(g, cx - 6, cy - 20, 12, 42, PAL.tape);
    strokeRect(g, cx - 6, cy - 20, 12, 42, INK, 2.5);
    if (enabled) {
      drawSparkle(g, cx + 29, cy - 22, 11, PAL.white);
      drawSparkle(g, cx - 29, cy + 18, 9, '#FFE57A');
    }
  } else {
    const headFill = enabled ? PAL.sky : '#BAC4CE';
    const headShade = enabled ? PAL.skyDark : '#9AA4B0';
    strokePoly(g, [[cx, cy - 22], [cx, cy - 35]], INK, 4, false);
    badge(g, cx, cy - 37, 6.5, enabled ? PAL.gold : '#CBD5E1', { lw: 3, shadow: 0 });
    panel(g, cx - 29, cy - 22, 58, 46, {
      fill: headFill,
      shade: headShade,
      light: enabled ? '#9AD8FF' : undefined,
      r: 15,
      lw: 4.5,
      shadow: 3,
      gloss: enabled,
    });
    fillRoundRect(g, cx - 20, cy - 12, 40, 26, 8, '#28384A');
    fillCircle(g, cx - 9, cy - 2, 4.5, enabled ? '#6EF5D6' : '#94A3B8');
    fillCircle(g, cx + 9, cy - 2, 4.5, enabled ? '#6EF5D6' : '#94A3B8');
    strokePoly(
      g,
      [
        [cx - 6, cy + 7],
        [cx, cy + 10],
        [cx + 6, cy + 7],
      ],
      enabled ? '#6EF5D6' : '#94A3B8',
      3,
      false,
    );
  }
}

// ---------- 7. 教学时停：聚光遮罩、亮光圈与流动箭头 ----------

const MASK_HEX = '#141B29';

/** 绘制全屏半透明聚光遮罩，并在指定的 1–2 个纵向不重叠矩形区域留出完全透亮的聚光窗。 */
export function drawSpotlightMask(g: Graphics, holes: Rect2D[], alpha = 138): void {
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

/** 脉冲亮光圈（多层外晕 + 金色主光环 + 白色高光芯 + 扩散波纹）。 */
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

  if (rippleAlpha > 6) {
    strokeCircle(g, cx, cy, rippleR, '#FFE57A', 7, rippleAlpha);
  }
  strokeCircle(g, cx, cy, baseR + 10 + 4 * pulse, '#FFD84D', 24, Math.round(62 + 36 * pulse));
  strokeCircle(g, cx, cy, baseR + 2 * pulse, PAL.gold, 11, 245);
  strokeCircle(g, cx, cy, Math.max(8, baseR - 5 + 2 * pulse), PAL.white, 4, 230);
}

/** 脉冲亮光矩形框（外光晕 + 金色亮框 + 白色内高光）。 */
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
    Math.round(68 + 42 * pulse),
  );
  strokeRoundRect(g, x - 2, y - 2, w + 4, h + 4, radius + 2, PAL.gold, 10, 250);
  strokeRoundRect(g, x + 2, y + 2, w - 4, h - 4, Math.max(4, radius - 2), PAL.white, 4, 220);
}

/** 流动金色虚线引导箭头。 */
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
    strokePoly(g, [[sx, sy], [ex, ey]], INK, 17, false, 220);
    strokePoly(g, [[sx, sy], [ex, ey]], PAL.gold, 10, false, 255);
    strokePoly(g, [[sx, sy], [ex, ey]], PAL.white, 3, false, 200);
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
