/**
 * 卡通风格基础绘制原语（Cocos Creator 3.8）。
 *
 * 所有对外坐标参数均采用**设计稿坐标系**（左上原点，+Y 向下），
 * 内部统一经 `coord.ts` 换算为 Cocos 局部坐标（+Y 向上）。
 */

import {
  Color,
  EventTouch,
  Graphics,
  HorizontalTextAlignment,
  Label,
  Layers,
  Node,
  UIOpacity,
  UITransform,
  Vec3,
  VerticalTextAlignment,
  view,
} from 'cc';
import { toLocalPoint, toLocalRect, uiLocationToDesign, type Point2D } from './coord';

export const INK = '#1A1730';
export const OUTLINE = 6;

/**
 * v3 全新原创美术体系 ·「星夜急便屋」（动漫夜市手绘卡通风）：
 * - 彻底跳出浅黄/浅蓝常规框架，采用深邃暮夜靛蓝（#1F2347）作氛围画布
 * - 前景以暖橘灯笼光、奶白发光货舱、高饱和糖果霓虹色形成极强明暗与冷暖对比
 * - 轮廓线改用深靛紫墨线（#1A1730），色彩更通透、更有动画电影质感
 */
export const PAL = {
  wall: '#1E2246',
  wallShade: '#171A38',
  wallMint: '#252B52',
  wallMintShade: '#1D2244',
  floor: '#2F2744',
  floorShade: '#231C36',
  wood: '#FFF8EE',
  woodDark: '#E3D5C5',
  woodLight: '#FFFFFF',
  woodDeep: '#2A2F57',
  belt: '#202642',
  beltDark: '#161A30',
  roller: '#FFE194',
  rail: '#343D69',
  cardboard: '#FFA85C',
  cardboardShade: '#DF7A32',
  cardboardLight: '#FFD29E',
  tape: '#FFF4DA',
  fragile: '#52E0FF',
  fragileShade: '#1DA9D4',
  large: '#D46B3E',
  largeShade: '#9B421E',
  primary: '#FF5C77',
  primaryDark: '#CF3351',
  secondary: '#1FD6A8',
  secondaryDark: '#0FA380',
  danger: '#FF3E5E',
  dangerDark: '#C41A3B',
  gold: '#FFD038',
  goldDark: '#E09700',
  flow: '#A46BFF',
  flowDark: '#743CD9',
  sky: '#36C2FF',
  skyDark: '#1289CC',
  lantern: '#FF8533',
  lanternGlow: '#FFE27A',
  white: '#FFFFFF',
  cream: '#FFF9F0',
  paper: '#FFFDF9',
  inkSoft: '#6C6785',
} as const;

/** 分区专属霓虹糖果主题色（发光招牌 + 奶白分拣舱柔和内光 + 能量格 + 包裹徽章联动）。 */
export interface ZoneTheme {
  accent: string;
  accentDark: string;
  tint: string;
  bay: string;
  bayShadow: string;
  light: string;
}

export const ZONE_THEMES: readonly ZoneTheme[] = [
  {
    accent: '#FF5C7C',
    accentDark: '#CC2F52',
    tint: '#FFF1F5',
    bay: '#FFF5F7',
    bayShadow: '#F5D6DF',
    light: '#FFA3B6',
  }, // 东区 · 霓虹樱桃粉
  {
    accent: '#18C9D4',
    accentDark: '#0C93A1',
    tint: '#ECFDFF',
    bay: '#F1FCFD',
    bayShadow: '#CBEFF3',
    light: '#7CF0F7',
  }, // 西区 · 赛博青碧蓝
  {
    accent: '#FFBA26',
    accentDark: '#D18600',
    tint: '#FFF9E8',
    bay: '#FFFBF0',
    bayShadow: '#F5E4B8',
    light: '#FFE082',
  }, // 南区 · 灯笼琥珀金
  {
    accent: '#A16BFF',
    accentDark: '#6F3AD6',
    tint: '#F6F0FF',
    bay: '#F8F4FF',
    bayShadow: '#DFD0FA',
    light: '#CFB2FF',
  }, // 北区 · 星夜紫罗兰
  {
    accent: '#32D483',
    accentDark: '#179E5C',
    tint: '#EEFCF4',
    bay: '#F2FDF7',
    bayShadow: '#C7F0D9',
    light: '#86F0BA',
  }, // 中区 · 荧光抹茶绿
  {
    accent: '#FF8A3D',
    accentDark: '#CC5814',
    tint: '#FFF5EC',
    bay: '#FFF8F2',
    bayShadow: '#F5DBC4',
    light: '#FFC294',
  }, // 郊区 · 暖橘落日橙
];

export function zoneTheme(index: number): ZoneTheme {
  const safe = ((index % ZONE_THEMES.length) + ZONE_THEMES.length) % ZONE_THEMES.length;
  return ZONE_THEMES[safe];
}

export interface LabelHandle {
  node: Node;
  label: Label;
}

/** 十六进制颜色字符串 → Cocos Color。 */
export function col(hex: string, alpha = 255): Color {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return new Color(r, g, b, alpha);
}

/** 获取或创建 UITransform（绝不重复 addComponent）。 */
export function ensureTransform(node: Node): UITransform {
  return node.getComponent(UITransform) ?? node.addComponent(UITransform);
}

/** 获取或创建 UIOpacity 并设置透明度（0..1）。 */
export function setNodeAlpha(node: Node, alpha: number): void {
  const op = node.getComponent(UIOpacity) ?? node.addComponent(UIOpacity);
  op.opacity = Math.max(0, Math.min(255, Math.round(alpha * 255)));
}

/** 以设计稿局部坐标定位节点。 */
export function setDesignPos(node: Node, x: number, y: number): void {
  const p = toLocalPoint(x, y);
  node.setPosition(new Vec3(p.x, p.y, 0));
}

/**
 * 创建设计稿坐标下的节点（相对父节点左上角偏移 x, y）。
 * 配合 `AppRoot` 位于 Canvas 左上角，可任意层级嵌套而不产生偏移叠加。
 */
export function makeNode(name: string, parent: Node, x = 0, y = 0): Node {
  const n = new Node(name);
  n.layer = Layers.Enum.UI_2D;
  parent.addChild(n);
  const tf = ensureTransform(n);
  tf.setAnchorPoint(0, 1);
  setDesignPos(n, x, y);
  return n;
}

/** 给节点挂载（或复用）按设计稿尺寸工作的 Graphics。 */
export function addGraphics(node: Node, w: number, h: number): Graphics {
  const tf = ensureTransform(node);
  tf.setContentSize(w, h);
  return node.getComponent(Graphics) ?? node.addComponent(Graphics);
}

/** 将触摸事件转换为设计稿坐标（优先按 AppRoot UITransform 精确逆变换，兜底用可视尺寸换算）。 */
export function touchToDesign(e: EventTouch, appRoot?: Node | null): Point2D {
  const ui = e.getUILocation();
  if (appRoot) {
    const tf = appRoot.getComponent(UITransform);
    if (tf) {
      const local = tf.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
      return { x: local.x, y: -local.y };
    }
  }
  const sz = view.getVisibleSize();
  return uiLocationToDesign(ui.x, ui.y, sz.width, sz.height);
}

// ---------- 设计稿坐标系下的基础几何封装 ----------

export function fillRect(g: Graphics, x: number, y: number, w: number, h: number, hex: string, alpha = 255): void {
  const r = toLocalRect(x, y, w, h);
  g.fillColor = col(hex, alpha);
  g.rect(r.x, r.y, r.w, r.h);
  g.fill();
}

export function strokeRect(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  hex: string,
  lw: number,
  alpha = 255,
): void {
  if (lw <= 0) return;
  const r = toLocalRect(x, y, w, h);
  g.lineWidth = lw;
  g.strokeColor = col(hex, alpha);
  g.rect(r.x, r.y, r.w, r.h);
  g.stroke();
}

export function fillRoundRect(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  hex: string,
  alpha = 255,
): void {
  const r = toLocalRect(x, y, w, h);
  g.fillColor = col(hex, alpha);
  g.roundRect(r.x, r.y, r.w, r.h, radius);
  g.fill();
}

export function strokeRoundRect(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  hex: string,
  lw: number,
  alpha = 255,
): void {
  if (lw <= 0) return;
  const r = toLocalRect(x, y, w, h);
  g.lineWidth = lw;
  g.strokeColor = col(hex, alpha);
  g.roundRect(r.x, r.y, r.w, r.h, radius);
  g.stroke();
}

export function fillPoly(g: Graphics, pts: Array<[number, number]>, hex: string, alpha = 255): void {
  if (pts.length < 3) return;
  g.fillColor = col(hex, alpha);
  g.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], -pts[i][1]);
  g.close();
  g.fill();
}

export function strokePoly(
  g: Graphics,
  pts: Array<[number, number]>,
  hex: string,
  lw: number,
  closed = true,
  alpha = 255,
): void {
  if (lw <= 0 || pts.length < 2) return;
  g.lineWidth = lw;
  g.strokeColor = col(hex, alpha);
  g.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], -pts[i][1]);
  if (closed) g.close();
  g.stroke();
}

export function fillCircle(g: Graphics, cx: number, cy: number, radius: number, hex: string, alpha = 255): void {
  g.fillColor = col(hex, alpha);
  g.circle(cx, -cy, radius);
  g.fill();
}

export function strokeCircle(
  g: Graphics,
  cx: number,
  cy: number,
  radius: number,
  hex: string,
  lw: number,
  alpha = 255,
): void {
  if (lw <= 0 || radius <= 0) return;
  g.lineWidth = lw;
  g.strokeColor = col(hex, alpha);
  g.circle(cx, -cy, radius);
  g.stroke();
}

export function fillEllipse(
  g: Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hex: string,
  alpha = 255,
): void {
  g.fillColor = col(hex, alpha);
  g.ellipse(cx, -cy, rx, ry);
  g.fill();
}

export function strokeEllipse(
  g: Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hex: string,
  lw: number,
  alpha = 255,
): void {
  if (lw <= 0) return;
  g.lineWidth = lw;
  g.strokeColor = col(hex, alpha);
  g.ellipse(cx, -cy, rx, ry);
  g.stroke();
}

// ---------- 卡通赛璐珞面板与装饰 ----------

/**
 * 卡通面板：偏移投影 + 平涂 + 顶部柔光带 + 底部暗部带 + 左上角糖果高光 + 粗描边。
 */
export function panel(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  o: {
    fill: string;
    shade?: string;
    light?: string;
    stroke?: string;
    lw?: number;
    r?: number;
    shadow?: number;
    hi?: number;
    lo?: number;
    gloss?: boolean;
  },
): void {
  const r = o.r ?? 20;
  const lw = o.lw ?? OUTLINE;
  const shadow = o.shadow ?? 6;

  if (shadow > 0) {
    fillRoundRect(g, x, y + shadow, w, h, r, INK, 68);
  }

  fillRoundRect(g, x, y, w, h, r, o.fill);

  if (o.light) {
    const hi = o.hi ?? 0.34;
    const hiH = Math.max(4, h * hi - 6);
    fillRoundRect(g, x + 6, y + 6, Math.max(4, w - 12), hiH, Math.max(2, r - 6), o.light, 155);
  }
  if (o.shade) {
    const lo = o.lo ?? 0.26;
    const loH = Math.max(4, h * lo - 6);
    fillRoundRect(g, x + 6, y + h - loH - 4, Math.max(4, w - 12), loH, Math.max(2, r - 6), o.shade, 170);
  }
  if (o.gloss && w >= 48 && h >= 36) {
    const gw = Math.min(36, w * 0.22);
    fillRoundRect(g, x + 14, y + 10, gw, 7, 3.5, PAL.white, 175);
    fillCircle(g, x + 20 + gw, y + 13.5, 3.5, PAL.white, 175);
  }

  if (lw > 0) {
    strokeRoundRect(g, x, y, w, h, r, o.stroke ?? INK, lw);
  }
}

/** 立体卡通按钮底板（带果冻高光点）。 */
export function drawButtonPanel(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  variant: 'primary' | 'secondary' | 'disabled' | 'accent' = 'secondary',
): void {
  if (variant === 'disabled') {
    panel(g, x, y, w, h, { fill: '#E8E0D7', shade: '#D4C9BC', r: 24, lw: 5, shadow: 5 });
  } else if (variant === 'primary') {
    panel(g, x, y, w, h, {
      fill: PAL.primary,
      shade: PAL.primaryDark,
      light: '#FFB47B',
      r: 26,
      lw: OUTLINE,
      shadow: 9,
      hi: 0.28,
      lo: 0.3,
      gloss: true,
    });
  } else if (variant === 'accent') {
    panel(g, x, y, w, h, {
      fill: PAL.secondary,
      shade: PAL.secondaryDark,
      light: '#6EE6C7',
      r: 26,
      lw: OUTLINE,
      shadow: 9,
      hi: 0.28,
      lo: 0.3,
      gloss: true,
    });
  } else {
    panel(g, x, y, w, h, {
      fill: PAL.paper,
      shade: '#EAE0D2',
      light: PAL.white,
      r: 26,
      lw: OUTLINE,
      shadow: 9,
      hi: 0.22,
      lo: 0.22,
      gloss: true,
    });
  }
}

/** 圆形徽章（设计稿圆心 cx, cy）。 */
export function badge(
  g: Graphics,
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  o: { stroke?: string; lw?: number; shadow?: number; light?: string } = {},
): void {
  const lw = o.lw ?? OUTLINE;
  const shadow = o.shadow ?? 4;
  if (shadow > 0) {
    fillCircle(g, cx, cy + shadow, radius, INK, 72);
  }
  fillCircle(g, cx, cy, radius, fill);
  if (o.light) {
    fillEllipse(g, cx, cy - radius * 0.45, radius * 0.62, radius * 0.34, o.light, 150);
  }
  if (lw > 0) {
    g.lineWidth = lw;
    g.strokeColor = col(o.stroke ?? INK);
    g.circle(cx, -cy, radius);
    g.stroke();
  }
}

/** 卡通五角星（设计稿圆心 cx, cy）。 */
export function star(g: Graphics, cx: number, cy: number, radius: number, filled: boolean): void {
  const spikes = 5;
  const inner = radius * 0.48;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const a = (Math.PI / spikes) * i - Math.PI / 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  fillPoly(g, pts, filled ? PAL.gold : '#E9DCCB');
  strokePoly(g, pts, INK, 5, true);
}

/** 斜向警示条纹（支持水平滚动偏移 offset，裁切在 [x, x+w] 区间内）。 */
export function hazard(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  stripe = 26,
  offset = 0,
): void {
  fillRect(g, x, y, w, h, PAL.gold);
  const shift = ((offset % (stripe * 2)) + stripe * 2) % (stripe * 2);
  for (let sx = x - h - shift; sx < x + w + stripe; sx += stripe * 2) {
    const x0 = Math.max(x, sx);
    const x1 = Math.min(x + w, sx + stripe);
    const x2 = Math.min(x + w, sx + stripe + h);
    const x3 = Math.max(x, sx + h);
    if (x1 <= x && x2 <= x) continue;
    if (x0 >= x + w && x3 >= x + w) continue;
    fillPoly(
      g,
      [
        [Math.max(x, Math.min(x + w, sx)), y + h],
        [Math.max(x, Math.min(x + w, sx + stripe)), y + h],
        [Math.max(x, Math.min(x + w, sx + stripe + h)), y],
        [Math.max(x, Math.min(x + w, sx + h)), y],
      ],
      INK,
    );
  }
}

/** 柔和动漫霓虹光晕圆（用于灯笼光、星芒光与能量灯）。 */
export function softGlowCircle(
  g: Graphics,
  cx: number,
  cy: number,
  radius: number,
  hex: string,
  maxAlpha = 70,
): void {
  fillCircle(g, cx, cy, radius, hex, Math.round(maxAlpha * 0.45));
  fillCircle(g, cx, cy, radius * 0.65, hex, maxAlpha);
}

/** 地面投影椭圆。 */
export function groundShadow(g: Graphics, cx: number, cy: number, rx: number, ry: number): void {
  fillEllipse(g, cx, cy, rx, ry, INK, 56);
}

/**
 * 创建带描边的 Label，并返回 `{ node, label }` 以便常驻复用。
 *
 * 已修复旧版重复 `addComponent(UITransform)` 的运行时崩溃问题。
 */
export function makeLabel(
  parent: Node,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  o: {
    stroke?: string;
    lw?: number;
    weight?: number;
    align?: 'left' | 'center' | 'right';
    name?: string;
  } = {},
): LabelHandle {
  const n = makeNode(o.name ?? 'label', parent, x, y);
  const tf = ensureTransform(n);
  const align = o.align ?? 'center';
  tf.setAnchorPoint(align === 'left' ? 0 : align === 'right' ? 1 : 0.5, 0.5);

  const l = n.addComponent(Label);
  l.string = text;
  l.fontSize = size;
  l.lineHeight = Math.round(size * 1.2);
  l.isBold = (o.weight ?? 900) >= 700;
  l.color = col(fill);
  l.horizontalAlign =
    align === 'left'
      ? HorizontalTextAlignment.LEFT
      : align === 'right'
        ? HorizontalTextAlignment.RIGHT
        : HorizontalTextAlignment.CENTER;
  l.verticalAlign = VerticalTextAlignment.CENTER;

  const outlineW = o.lw ?? 0;
  if (outlineW > 0) {
    l.enableOutline = true;
    l.outlineColor = col(o.stroke ?? INK);
    l.outlineWidth = Math.max(1, Math.round(outlineW * 0.45));
  }
  return { node: n, label: l };
}
