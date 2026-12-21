/**
 * 卡通风格基础绘制原语（Cocos Creator 3.8）。
 *
 * 所有对外坐标参数均采用**设计稿坐标系**（左上原点，+Y 向下），
 * 内部统一经 `coord.ts` 换算为 Cocos 局部坐标（+Y 向上）。
 */

import {
  BitmapFont,
  Color,
  EventTouch,
  Graphics,
  HorizontalTextAlignment,
  Label,
  Layers,
  Node,
  Sprite,
  UIOpacity,
  UITransform,
  Vec2,
  Vec3,
  VerticalTextAlignment,
  view,
  tween,
} from 'cc';
import { toLocalPoint, toLocalRect, uiLocationToDesign, type Point2D, type Rect2D } from './coord';

import { uiText, english } from './localization';
import { scoreFont, clayFont, needsBold, icon, picture } from './clay';

export const INK = '#533321';
export const OUTLINE = 6;

/** 榉木、奶油纸、珊瑚橙和薄荷绿。 */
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
  primary: '#F47448',
  primaryDark: '#BD4527',
  secondary: '#51C79F',
  secondaryDark: '#227B67',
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
  text: '#35251F',
  buttonText: '#321F19',
} as const;

// B27 按列序配色。事件提示另用状态色，不随主题或品类改色。
export const ZONE_THEMES = [
  { accent: '#FFD4C5', accentDark: '#C87661', bay: '#FFF5F7', bayShadow: '#F5D6DF' },
  { accent: '#CBE7FB', accentDark: '#588DB2', bay: '#F1FCFD', bayShadow: '#CBEFF3' },
  { accent: '#FBE5A8', accentDark: '#BD8533', bay: '#FFF9E8', bayShadow: '#F5E4B8' },
  { accent: '#E4D6F5', accentDark: '#9671BB', bay: '#F8F4FF', bayShadow: '#DFD0FA' },
  { accent: '#CDEEDC', accentDark: '#559E75', bay: '#F2FDF7', bayShadow: '#C7F0D9' },
  { accent: '#F6D6B2', accentDark: '#BB7846', bay: '#FFF8F2', bayShadow: '#F5DBC4' },
] as const;

export type ZoneTheme = typeof ZONE_THEMES[number];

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

/** 静态纯色片共用相邻图片的纹理。九宫格边距按原图的 14 像素还原圆角。 */
export function patch(parent:Node,x:number,y:number,w:number,h:number,hex:string,
  radius=0,alpha=255,group='common',key=radius?'curve':'flat'):Node {
  const scale=radius ? Math.min(radius,w/2,h/2)/14 : 1;
  const node=picture(parent,group,key,0,0,w/scale,h/scale,radius?'slice':'stretch');
  node.setPosition(x+w/2,-y-h/2);
  node.setScale(scale,scale,1);
  node.getComponent(Sprite)!.color=col(hex,alpha);
  return node;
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
/** 页面和弹窗只移动绘制层，触控仍按设计坐标响应。 */
export function enterPanel(node: Node) {
  node.setPosition(0, -18);
  return tween(node).to(0.16, { position: new Vec3() }, { easing: 'cubicOut' }).start();
}

export function popIcon(node: Node, delay = 0): void {
  node.setScale(0.68, 0.68, 1);
  tween(node).delay(delay)
    .to(0.16, { scale: new Vec3(1.075, 1.075, 1) }, { easing: 'quadOut' })
    .to(0.10, { scale: new Vec3(1, 1, 1) }, { easing: 'quadInOut' }).start();
}

/** 固定遮罩和每次打开新建的卡片分开，关闭后销毁卡片与其动画。 */
export function modalCard(root: Node, name: string, bounds: Rect2D, height: number) {
  const { x,y,w,h } = bounds;
  const width = x*2+w;
  const shade = addGraphics(makeNode('shade', root), width, height);
  fillRect(shade, 0, 0, width, height, '#291C18', 167);
  const card = makeNode(name, root);
  picture(card, 'common', 'biscuit', x-6, y-6, w+12, h+16, 'slice');
  picture(card, 'common', 'paper', x, y, w, h, 'slice');
  for (const left of [x+32, x+w-66]) picture(card, 'common', 'pin', left, y+33, 34, 34);
  const g = addGraphics(makeNode('controls', card), width, height);
  enterPanel(card);
  return { card, g };
}

export function drawButtonPanel(
  g: Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  variant: 'primary' | 'secondary' | 'disabled' | 'accent' = 'secondary',
): void {
  const material = { primary: 'coral', secondary: 'cream', accent: 'teal', disabled: 'oat' };
  const tile = picture(g.node, 'common', material[variant], x, y, w, h, 'slice');
  if (variant === 'disabled') setNodeAlpha(tile, 0.72);
}

// B31 R02 沿用 B28 整枚键帽，透明边缘不参与命中判定。
export function drawStartButton(visual: Node, title: string, width: number, k: number, short: boolean, reducedMotion: () => boolean) {
  const w = width - (short ? 62 : 51)*k;
  const h = (short ? 82 : 107)*k;
  const shadow = makeNode('shadow',visual);
  const shade = addGraphics(shadow,w,h);
  fillRoundRect(shade,-w*.467,-h*.32,w*.934,h*.75,h*.375,'#7f3912',22);
  fillRoundRect(shade,-w*.455,-h*.32,w*.91,h*.725,h*.36,'#7f3912',30);
  const cap = picture(visual, 'entry', 'startCap', -w/2, -h/2, w, h);
  const x = (short ? 95 : 109)*k;
  const r = (short ? 16 : 18)*k;
  const mark = makeNode('playMark', visual, x, 0);
  fillCircle(addGraphics(mark, 2*r, 2*r), 0, 0, r, '#73351E');
  const d = (short ? 21 : 24)*k;
  const play = picture(visual, 'entry', 'play', x+k-d/2, -d/2, d, d, 'fit');
  const {node, label} = makeLabel(visual, title, -16*k, -k, Math.round((english()?short?25:29:short?29:34)*k), PAL.buttonText);
  label.enableShadow = true;
  label.shadowColor = col('#FFFFFF', 136);
  label.shadowOffset = new Vec2(0, -k);
  const edge = makeNode('pressed', visual);
  strokeRoundRect(addGraphics(edge,w,h), -w*.444,-h*.283,w*.888,h*.56,h*.28,'#843c21',2.4*k);
  edge.active = false;
  return (depth: number) => {
    edge.active = reducedMotion() && depth>0;
    const dy = edge.active ? 0 : depth*2*k;
    shadow.active = dy<k;
    cap.setPosition(0,-dy);
    cap.setScale(1,1-2*dy/h,1);
    mark.setPosition(x,-dy);
    play.setPosition(x+k,-dy);
    node.setPosition(-16*k,k-dy);
  };
}

/** 翻章与翻页使用同一套箭头，不依赖系统字库的方向字形。 */
export function drawPager(root: Node, g: Graphics, rect: Rect2D, dir: 'prev' | 'next',
  unit: '章' | '页', enabled: boolean): void {
  const { x, y, w, h } = rect;
  drawButtonPanel(g, x, y, w, h, enabled ? 'secondary' : 'disabled');
  const prev = dir === 'prev';
  const cx = x + w / 2, cy = y + h / 2 - 2;
  const arrow = icon(root, dir, cx + (prev ? -37 : 37), cy, 34);
  if (!enabled) setNodeAlpha(arrow, 140);
  makeLabel(root, (prev ? '上' : '下') + unit, cx + (prev ? 14 : -14), cy, 28, enabled ? PAL.text : '#694838');
}

export function drawHomeBack(root: Node, g: Graphics, rect: Rect2D): void {
  const { x, y, w, h } = rect;
  drawButtonPanel(g, x, y, w, h);
  icon(root, 'back', x + w / 2 - 104, y + h / 2 - 3, 52);
  makeLabel(root, '返回主界面', x + w / 2 + 30, y + h / 2 - 3, 36, PAL.text);
}

// B27 数字等宽 589/1000 em，斜线按一位数字预留。余额增长时保留右边界。
export function drawResourceValue(root: Node, text: string, right: number, y: number, width: number, size: number): void {
  const fit = Math.floor(width / (Math.max(1, text.length) * 0.62));
  makeLabel(root, text, right, y, Math.min(size, fit), PAL.text, { align: 'right',name:'balance' });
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
// 高频读数在所有画幅共享同一组栅格字号。换页的短句走页面位图，
// 避免中英文切换后继续向 1024² 字符图集加入整套中文、英文和各档字号。
const readings = new Set(['score','timer','combo','clockTitle','chain','comboUnit','target',
  'paceText','riskNote','overflowTitle','urgentSeconds']);
const pageWords = new Set(['sign','status','urge','name','desc','count','level','caption','effect',
  'rescueTag','dailySeed','dailyTheme','summary','stats','relaxHint','scaleTitle','scaleStatus','returnTitle','returnCount']);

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
  const digits=['score','combo','timer','urgentSeconds','netGain','balance','stats','packs'].includes(o.name??'') ||
    (o.name==='metaLabel' && size>=44 && /^[+]?\d+[\d /.:]*s?$/.test(text));
  const font = digits?scoreFont():clayFont();
  if (font) l.font = font;
  // Creator 3.8 的 CHAR 绘制固定忽略 isBold，补粗时走整段绘制。
  const bold = (o.weight ?? (font && !needsBold(font) ? 500 : 900)) >= 700;
  if(!(font instanceof BitmapFont) && !bold && o.name && readings.has(o.name))l.cacheMode=Label.CacheMode.CHAR;
  else if(o.name&&pageWords.has(o.name))l.cacheMode=Label.CacheMode.BITMAP;
  l.string = uiText(text);
  l.fontSize = size;
  l.lineHeight = Math.round(size * 1.2);
  l.isBold = bold;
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
  if(digits && o.name==='metaLabel' && size>=76){
    l.enableShadow=true;
    l.shadowColor=col('#582814',205);
    l.shadowOffset=new Vec2(0,-Math.round(size*.056));
  }
  return { node: n, label: l };
}
