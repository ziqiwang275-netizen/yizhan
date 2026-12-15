import type { SortTheme } from '../core/categories';
import { dimensions, icon, picture } from './clay';
import { Graphics, Node } from 'cc';
import { binPose, easeSpan, packPose } from './clayMotion';
import { SCAN_DURATION, WRAP_DURATION } from '../core/levels';
import { canPack, isLocked, occupiedSlots } from '../core/shelf';
import type { Package, ScaleSlot, Zone } from '../core/types';
import type { Rect2D } from './coord';
import { DESIGN_H, DESIGN_W, ICON, type Layout } from './layout';
import {
  INK,
  OUTLINE,
  PAL,
  addGraphics,
  fillCircle,
  fillPoly,
  fillRect,
  fillRoundRect,
  makeLabel,
  makeNode,
  panel,
  setNodeAlpha,
  strokeCircle,
  strokePoly,
  strokeRoundRect,
  zoneTheme,
} from './style';

export type CatMood = 'idle' | 'happy' | 'panic';

/** 场景件与操作区分离，双带只收起可能遮挡的摆件。 */
export function buildRoom(parent: Node, mode: 'game' | 'game_dual' | 'menu', theme = 'region'): Node {
  const root = makeNode('room', parent);
  if (mode === 'menu') {
    // 二级页沿用驿站柜台的材质，避开首页烘焙在店面上的大字招牌。
    picture(root, 'common', 'teal', -24, -32, DESIGN_W+48, DESIGN_H+80, 'slice');
    picture(root, 'home', 'base', 0, 2176, DESIGN_W, 280);
    picture(root, 'home', 'leaf', -20, -32, 300, 300);
    picture(root, 'home', 'leaf', 894, -47, 216, 216).setScale(-1, 1, 1);
    const shade = addGraphics(makeNode('scrim', root), DESIGN_W, DESIGN_H);
    fillRect(shade, 0, -32, DESIGN_W, 2208, '#113931', 102);
    fillRect(shade, 0, 2176, DESIGN_W, 220, '#59331A', 52);
    return root;
  }
  const wall = makeNode(theme, root);
  picture(wall, theme, 'transom', 0, 0, DESIGN_W, 250);
  picture(wall, theme, 'window', 0, 220, DESIGN_W, 696);
  const part = (key: string, x: number, y: number, w: number) => {
    const [, , width, height] = dimensions(theme, key);
    picture(wall, theme, key, x, y, w, w * height/width);
  };
  if (theme === 'night') {
    part('wheel', 820, 202, 158);
    part('frame', 0, 173, DESIGN_W);
    part('canopy', 0, 182, DESIGN_W);
    part('lantern', 0, 216, DESIGN_W);
  } else if (theme === 'mega') {
    part('baskets', 0, 540, DESIGN_W);
    part('arm', 0, 180, DESIGN_W);
  } else if (theme === 'promo' || theme === 'fresh') {
    part('canopy', 0, 184, theme === 'fresh' ? DESIGN_W : 390);
    if (mode === 'game') part('display', 706, 550, 350);
  } else if (mode === 'game') {
    part('stamp', 910, 565, 90);
    part('tape', 740, 585, 134);
  }
  picture(root, theme, 'worktop', 0, 690, DESIGN_W, DESIGN_H-690);
  return root;
}

/** 静态轨道与滚轮分开。只更新滚轮和箭头的变换。 */
export function conveyor(parent: Node, layout: Layout): (time: number, rush: boolean, stalled: boolean) => void {
  const wheels: Node[] = [];
  const arrows: Node[] = [];
  for (const y of layout.beltYs) {
    const rail = makeNode('track', parent, 0, y);
    const h = layout.beltYs.length === 2 ? 166 : 214;
    picture(rail, 'common', 'teal', 12, -h/2, 1056, h, 'slice');
    for (let i = 0; i < 6; i++) picture(rail, 'common', 'beltTread', 60 + i*160, 19-h/2, 160, h-42);
    for (const x of [50, 1030]) wheels.push(icon(rail, 'beltWheel', x, 0, 76));
    for (let i = 0; i < 4; i++) arrows.push(icon(rail, 'beltArrow', 0, 0, 76));
  }
  let last = 0, phase = 0;
  return (time, rush, stalled) => {
    if (!stalled) phase += (time-last) * (rush ? 158 : 94);
    last = time;
    for (const wheel of wheels) wheel.angle = phase % 360;
    arrows.forEach((a, i) => a.setPosition(120 + ((i%4 * 210 - phase%840 + 840)%840), 0));
  };
}

function boxFrame(theme: SortTheme, pkg: Package): string {
  const item = theme.subItemMode ? theme.zones[pkg.zone].items.findIndex(i => i.name === pkg.itemName) : 0;
  return 'box_' + pkg.zone + '_' + Math.max(0, item);
}

export function createBoxNode(parent: Node, name: string, pkg: Package, theme: SortTheme,
  size = ICON, heightSlots = 1): Node {
  const n = makeNode(name, parent);
  const h = size * heightSlots;
  const hidden = pkg.kind === 'obscured' && !pkg.revealed;
  const special = hidden ? 'scanBase' : pkg.kind === 'return' ? 'rtnMail' : pkg.kind === 'vip' ? 'crVIP' : null;
  if (special) {
    icon(n, special, 0, 0, size);
    if (hidden) {
      icon(n, 'scanCover', 0, 0, size);
      makeLabel(n, '?', 0, 4, size*0.45, PAL.white);
      picture(n, 'common', 'scanBeam', -size*0.49, -size*0.10, size*0.98, size*0.20).active = false;
    }
  } else {
    const key = boxFrame(theme, pkg);
    if (heightSlots > 1) picture(n, 'common', 'seal_body', -size/2, -h/2, size, h);
    picture(n, theme.id, key, -size/2, -size/2, size, size, 'fit');
    if (pkg.kind === 'fragile') icon(n, 'fragGuard', 0, 0, size);
    if (pkg.kind === 'large') picture(n, 'common', 'bigClasp', -size/2, -h/2, size, size*0.32);
    if (pkg.kind === 'urgent') icon(n, 'rushBolt', size*0.31, -size*0.27, size*0.49);
    if (pkg.kind === 'overweight') icon(n, 'weighHeavy', -size*0.29, -size*0.26, size*0.52);
    const tag = pkg.kind === 'fragile' ? (pkg.wrapped ? '已包' : '易碎') : pkg.kind === 'large' ? '大件' :
      pkg.kind === 'overweight' ? '超重' : pkg.kind === 'urgent' ? '急件' : '';
    if (tag) makeLabel(n, tag, 0, h*0.41, Math.min(26, size*0.23), PAL.white, { name: 'kindTag', lw: 6 });
  }
  if (pkg.kind === 'urgent' || pkg.kind === 'vip' || hidden) {
    addGraphics(makeNode('progressBar', n), size + 48, size + 56);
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
    const ratio = Math.max(0, Math.min(1, 1 - pkg.scanningLeft / SCAN_DURATION));
    const scanY = -half + 12 + (size - 24) * ratio;
    const beam = node.getChildByName('scanBeam')!;
    beam.active = true;
    beam.setPosition(0, -scanY);
    fillRoundRect(g, -half + 6, -half - 20, size - 12, 13, 6.5, INK, 225);
    fillRoundRect(g, -half + 8, -half - 18, Math.max(8, (size - 16) * ratio), 9, 4.5, PAL.secondary);
  }
}

// ---------- 4b. 磅秤台与异常箱 ----------

/** 装置采用原稿的 450 × 148 投放台，边框、指针、活动件分层。 */
function station(parent: Node, name: string, rect: Rect2D) {
  const root = makeNode(name, parent, rect.x, rect.y);
  const rim = makeNode('focus', root);
  const g = addGraphics(rim, rect.w + 18, rect.h + 18);
  strokeRoundRect(g, -3, -3, rect.w + 6, rect.h + 6, 32, PAL.gold, 12);
  rim.active = false;
  return { root, rim };
}

export function createScaleStation(parent: Node, rect: Rect2D, theme: SortTheme) {
  const { root, rim } = station(parent, 'scaleStation', rect);
  picture(root, 'common', 'weighDeck', 0, 0, rect.w, rect.h);
  const pan = makeNode('pan', root, 90, 94);
  picture(pan, 'common', 'weighPan', -78, -24, 156, 50);
  let weight: Node | undefined;
  icon(root, 'weighDial', 221, 69, 88);
  const pivot = makeNode('needle', root, 221, 78);
  picture(pivot, 'common', 'weighHand', -10, -36, 20, 46);
  const title = makeLabel(root, '磅秤', 346, 46, 36, INK, { name: 'scaleTitle' }).label;
  const status = makeLabel(root, '', 346, 91, 24, PAL.inkSoft, { name: 'scaleStatus' }).label;
  let release = -1, last = 0, loaded = false, idle = false;
  return (now: number, slot: ScaleSlot | null, hover: boolean, target: string) => {
    rim.active = hover && !slot;
    if (!hover && !slot && idle) return;
    if (loaded && !slot) release = now;
    const age = now-release;
    idle = !hover && !slot && age >= 0.18;
    loaded = !!slot;
    const elapsed = slot ? slot.total-slot.timeLeft : 0;
    if (slot) last = Math.min(1, Math.max(0, elapsed/Math.max(0.01, slot.total)));
    const sink = slot ? easeSpan(elapsed, 0, 0.085) : 1-easeSpan(age, 0, 0.125);
    const progress = slot ? last : last*(1-easeSpan(age, 0, 0.175));
    pivot.angle = 65 - 130*progress;
    pan.setPosition(90, -94-9*sink);
    if (slot && !weight) weight = picture(pan, theme.id, boxFrame(theme, slot.pkg), -43, -78, 86, 86, 'fit');
    if (!slot && weight) {
      weight.destroy();
      weight = undefined;
    }
    title.string = slot ? (slot.timeLeft > 0 ? '称重中' : '等待解锁') : '磅秤';
    status.string = slot ? (slot.timeLeft > 0 ? slot.timeLeft.toFixed(1)+' 秒' : target)
      : hover ? '松手称重' : '拖入超重件';
  };
}

export function createReturnBin(parent: Node, rect: Rect2D, count: number) {
  const { root, rim } = station(parent, 'returnBin', rect);
  const box = makeNode('bin', root, 0, rect.h);
  picture(box, 'common', 'rtnBed', 0, -rect.h, rect.w, rect.h);
  const lid = makeNode('lid', box, rect.w/2, 40-rect.h);
  picture(lid, 'common', 'rtnLid', -204, -38, 408, 42);
  picture(lid, 'common', 'rtnArrow', 95, -36, 58, 36);
  const mail = icon(box, 'rtnMail', 225, -115, 78);
  picture(box, 'common', 'rtnFace', 0, -rect.h, rect.w, rect.h);
  const check = icon(box, 'rtnCheck', 54, -46, 48);
  const title = makeLabel(box, '', 158, -44, 34, INK, { name: 'returnTitle' }).label;
  const counter = makeLabel(box, '', 365, -44, 31, INK, { name: 'returnCount' }).label;
  let born = -1, open = false, changed = -1, from = 0, angle = 0, idle = false;
  return (now: number, handled: number, hover: boolean) => {
    if (handled > count) born = now;
    if (idle && !hover && handled === count) return;
    count = handled;
    const age = now-born;
    const pose = binPose(age, hover);
    if (open !== hover) {
      open = hover;
      changed = now;
      from = angle;
    }
    const t = easeSpan(now-changed, 0, 0.1);
    angle = from + (pose.lid-from)*t;
    rim.active = hover;
    lid.setScale(1, 1-0.84*angle, 1);
    box.setScale(1, 1-0.05*pose.press, 1);
    mail.active = pose.mail;
    if (pose.mail) {
      mail.setPosition(225, -130+70*pose.drop);
      mail.angle = 8*(1-pose.drop);
    }
    check.active = pose.check;
    title.string = hover ? '松手退货' : pose.check ? '已处理' : '异常箱';
    counter.string = count+' 件';
    idle = !hover && t === 1 && age >= 0.42;
  };
}

/** 平面内先旋转，再沿 Y 轴投影成椭圆。停机后不再更新节点。 */
export function createHelper(parent: Node, cx: number) {
  const idle = icon(parent, 'helper', cx, 53, 90);
  const drone = makeNode('drone', parent, cx, 53);
  drone.active = false;
  picture(drone, 'common', 'crewHull', -41, -16, 82, 44);
  const blades = [-1, 1].map(side => {
    const hub = makeNode('hub', drone, side*31, -20);
    picture(hub, 'common', 'crewRim', -24, -8, 48, 22);
    const disc = makeNode('disc', hub);
    disc.setScale(1, 0.32, 1);
    const blade = picture(disc, 'common', 'crewBlade', -22, -8, 44, 16);
    icon(hub, 'crewPin', 0, 0, 13);
    return blade;
  });
  return (now: number, flying: boolean) => {
    if (!flying && !drone.active) return;
    idle.active = !flying;
    drone.active = flying;
    if (!flying) return;
    drone.setPosition(cx, -51+Math.sin(now*7)*5);
    blades[0].angle = now*790 % 360;
    blades[1].angle = -blades[0].angle;
  };
}

// ---------- 4. 木质货架 ----------

export function shelfStackMetrics(rect: Layout['zones'][number], slots: number): {
  stackTop: number;
  rowH: number;
  bottom: number;
} {
  const stackTop = rect.stackTop - rect.y + 82;
  const stackH = rect.h - stackTop - 28;
  const rowH = stackH / slots;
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

  // 木质框架与落影
  fillRoundRect(g, 2, 10, rect.w - 4, rect.h, 30, '#0E1024', 110);
  panel(g, 0, 0, rect.w, rect.h, {
    fill: packFlash > 0 ? '#3BF2C4' : '#C5824A',
    shade: packFlash > 0 ? '#18B892' : '#885038',
    light: '#F9CF8F',
    r: 30,
    lw: OUTLINE,
    shadow: 0,
    hi: 0.08,
    lo: 0.12,
  });

  // 分类挂牌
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
    const fill = on ? (ready ? PAL.secondary : theme.accent) : '#744A3A';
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

/** 七个裁切件保留同一套 440 × 396 的局部坐标。 */
export interface CatWidget {
  node: Node;
  redraw: (mood: CatMood, timeSec: number) => void;
}

export function createCatWidget(parent: Node, x: number, y: number, scale = 1): CatWidget {
  const node = makeNode('mascotAChai', parent, x, y);
  node.setScale(scale, scale, 1);
  const body = makeNode('breathing', node);
  function part(p: Node, name: string): Node {
    const key = 'dog_' + name;
    const [, , w, h, dx, dy] = dimensions('home', key);
    return picture(p, 'home', key, dx-220, dy-198, w, h);
  }
  part(body, 'body');
  const head = makeNode('nod', body);
  part(head, 'head');
  const eyes = part(head, 'eyes');
  const arms = makeNode('hold', body);
  for (const k of ['parcel', 'left', 'right', 'cuffs']) part(arms, k);
  return { node, redraw(mood, t) {
    const beat = Math.sin(t * (mood === 'idle' ? 2.6 : 7));
    body.setPosition(0, beat * 2);
    head.setPosition(0, beat * 3);
    head.angle = mood === 'panic' ? Math.sin(t*23)*4 : beat * (mood === 'happy' ? 4 : 1.2);
    eyes.setScale(1, Math.min(1, 0.08 + Math.abs((t % 3.6)-3.2)*14), 1);
    arms.setPosition(0, mood === 'happy' ? (beat+1)*7 : beat*1.6);
  } };
}

export function createPackFlyNode(parent: Node) {
  const node = makeNode('packFly', parent);
  const box = makeNode('package', node);
  picture(box, 'common', 'seal_body', -86, -77, 172, 154);
  const flap = picture(box, 'common', 'seal_flap', -86, -77, 172, 60);
  const tape = picture(box, 'common', 'seal_tape', -20, -76, 40, 48);
  picture(box, 'common', 'seal_label', -68, -23, 136, 78);
  const ink = icon(box, 'seal_ink', 32, 15, 52);
  const stamp = makeNode('stamp', node);
  picture(stamp, 'common', 'seal_block', -40, -52, 80, 58);
  picture(stamp, 'common', 'seal_handle', -25, -111, 50, 64);
  makeLabel(box, '发货', -25, 15, 29, INK, { name: 'flyText' });
  return { node, animate(age: number) {
    const p = packPose(age);
    flap.angle = 12*(1-p.close);
    tape.setScale(1, p.tape, 1);
    tape.setPosition(0, 76-24*p.tape);
    stamp.active = p.stampAlpha > 0;
    if (stamp.active) {
      stamp.setPosition(32, 85-100*p.seal);
      stamp.angle = -12*(1-p.seal);
      setNodeAlpha(stamp, p.stampAlpha);
    }
    ink.active = p.marked;
    box.setScale(p.sx, p.sy, 1);
    box.setPosition(0, 77*(p.sy-1));
    setNodeAlpha(node, p.alpha);
    return p;
  } };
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
