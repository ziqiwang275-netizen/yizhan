import type { SortTheme } from '../core/categories';
import type { Package, PackEvent, Zone } from '../core/types';
import { occupiedSlots, availableSlots, isLocked, isWrapping, packageSlots } from '../core/shelf';
import type { Point2D } from './coord';
import { DESIGN_W, ICON, type Layout } from './layout';

export type ParcelPose = Point2D & { size: number; angle: number; sy: number };
export const RETURN_TIME = { cancel: .14, retry: .145, reject: .16, wrong: .19 };
export const LANDING_TIME = .178;

/** 只偏移画面，投放始终使用原始触点。静按先压后抬，快速移动无需等待。 */
export function heldPose(at: Point2D, down: Point2D, origin: ParcelPose, age: number, layout: Layout, reduced: boolean, web = false): ParcelPose {
  const { frame: { k, nav, hud }, shelfTop, zones } = layout;
  const dx = at.x-down.x, dy = at.y-down.y;
  const lift = Math.max(easeSpan(Math.hypot(dx,dy)/k,0,30),easeSpan(age,.06,.16));
  const x = Math.min(DESIGN_W-ICON*.54,Math.max(ICON*.54,at.x));
  const rest = 1-lift;
  const squash = age>0 && age<.105 ? .064*Math.sin(Math.PI*age/.105) : 0;
  let size = origin.size*rest+ICON*(reduced ? 1 : 1.07)*lift;
  const sy = reduced ? 1 : 1+(origin.sy-1-squash)*rest;
  let y: number;
  if (web) {
    // Web 保持按下时的相对位置。逐渐让出指尖空间，穿过列头只缩小，不锁定纵坐标。
    const offset = (42*k+ICON*.09)*easeSpan(dy,0,144*k);
    y = Math.max(nav+hud+ICON*.49,origin.y+dy-offset);
    const overHeader = headerLift(at.y,layout)*(1-easeSpan(y,zones[0].stackTop-ICON*.5,zones[0].stackTop+ICON*.5));
    size *= 1-.225*lift*overHeader;
  } else {
    y = Math.max(nav+hud+ICON*.49, at.y-42*k-ICON*.09);
    const top = shelfTop-ICON*.48, bottom = zones[0].stackTop+ICON*.95;
    if (y>top && y<bottom) y = top+(y-top)*easeSpan(y,shelfTop+8*k,bottom);
    y = (origin.y+dy)*rest+y*lift;
    // 经过列头时让出图标、列名和数量行。重抓回带件的首帧仍沿用原姿态。
    if (lift>0 && y<zones[0].stackTop+size*.52) {
      size *= 1-.225*lift*headerLift(at.y,layout);
      y = Math.min(y,shelfTop-size*.451*sy-9*k);
    }
  }
  return {
    x: (origin.x+dx)*rest+x*lift, y, size, sy,
    angle: reduced ? 0 : origin.angle*rest-3.72*Math.tanh(dx/(58*k))*lift,
  };
}

export function headerLift(y: number, layout: Layout): number {
  const {shelfTop,frame:{k}} = layout;
  return easeSpan(y,shelfTop-65*k,shelfTop+18*k);
}

/** 终点跟随带面，重新抓取时沿用上一帧实际姿态。 */
export function returnPose(from: ParcelPose, dest: ParcelPose, age: number, duration: number, k: number): ParcelPose {
  if (age>=duration) return dest;
  if (age<=0) return from;
  const f = easeSpan(age,0,duration), rest = 1-f;
  const arc = Math.sin(Math.PI*age/duration);
  return {
    x: from.x*rest+dest.x*f, y: from.y*rest+dest.y*f-12*k*arc,
    size: from.size*rest+dest.size*f, angle: from.angle*rest-3.44*arc,
    sy: from.sy*rest+f,
  };
}

export function arrivalTime(distance: number, rush: boolean): number {
  return Math.min(rush ? .086 : .102, .052 + distance/8400);
}

export function landingSquash(age: number): number {
  if (age<=0 || age>=LANDING_TIME) return 0;
  const t = age/LANDING_TIME;
  return .13*Math.sin(2.5*Math.PI*t)*(1-t)**2;
}

/** 回位不占用手势，下一次按下可直接接管。 */
export class ButtonPress {
  private paint?: (depth: number) => void;
  private elapsed = 0;
  private released = false;
  private depth = 0;

  begin(paint: (depth: number) => void): void {
    this.clear();
    this.paint = paint;
    this.elapsed = 0;
    this.released = false;
    this.update(0);
  }

  release(valid: boolean): void {
    if (!this.paint || this.released) return;
    this.depth = Math.max(valid ? .72 : 0,this.depth);
    this.elapsed = 0;
    this.released = true;
    this.update(0);
  }

  update(dt: number): void {
    if (!this.paint) return;
    this.elapsed += dt;
    if (this.released) {
      if (this.elapsed>=.11) this.clear();
      else this.paint(this.depth*(1-easeSpan(this.elapsed,0,.11)));
    } else if (this.depth<1) {
      this.depth = .23+.77*easeSpan(this.elapsed,0,.07);
      this.paint(this.depth);
    }
  }

  clear(): void {
    this.paint?.(0);
    this.paint = undefined;
    this.depth = 0;
  }
}

/** 余程按三次曲线衰减，抵达时速度归零。 */
export function remaining(age: number, duration: number): number {
  return duration <= 0 ? 0 : Math.pow(1 - Math.min(1, Math.max(0, age/duration)), 3);
}

/** 只给出悬停提示，实际投放仍由 Game.place 处理。 */
export function shelfHint(pkg: Pick<Package, 'kind' | 'zone'>, zone: Zone): string {
  if (pkg.kind === 'return') return '投异常箱';
  if (pkg.kind === 'overweight') return '先称重';
  if (pkg.kind !== 'vip' && pkg.zone !== zone.index) return '分类不符';
  if (isLocked(zone)) return isWrapping(zone) ? '加固中' : '先加固';
  if (availableSlots(zone) < 1) return '货架已满';
  return '松手入架';
}

/** 普通悬停按 B33 B 方案只预示空间，分类留到松手判定。 */
export function shelfState(zone: Zone, held: Package | null, active: boolean,
  critical: boolean, clearing: boolean, teaching: boolean, packed: boolean) {
  const free = availableSlots(zone);
  const locked = isLocked(zone);
  const clear = clearing && zone.items.length > 0;
  const vip = held?.kind === 'vip' && !locked && free > 0;
  const crown = vip && !active;
  const last = free === 1 && !locked && !active && !critical && !clear && !crown;
  let status = packed ? '已打包' : free ? `差 ${free} 格` : '打包！';
  let landing = 0;
  let tone = clear ? 'clear' : locked ? 'locked' : last ? 'last' : packed ? 'packed' : 'idle';
  if (clear) status = '点此清仓';
  else if (locked) status = isWrapping(zone) ? '加固中' : active ? '先加固' : '点此加固';
  else if (active && held) {
    const device = held.kind === 'return' || held.kind === 'overweight';
    const hint = teaching || device || vip ? shelfHint(held,zone) : '';
    if (hint && hint !== '松手入架') {
      status = hint;
      tone = 'blocked';
    } else if (free > 0) {
      const size = packageSlots(held);
      landing = Math.min(free,size);
      tone = vip || teaching ? 'accept' : 'aim';
      if (tone === 'accept') status = landing === free && held.kind !== 'fragile' ? '松手打包' : '松手入架';
      else if (held.kind === 'large') status = `占 ${landing} 格`;
    }
  }
  return { free, locked, crown, last, status, landing, tone };
}

/** 整段演出与判定异步。曲线按绝对时间采样，跳帧不会漏掉盖印。 */
export const PACK_TIME = 0.48;
export const STAMP_AT = .2;
export const RECEIPT_LIFE = .58;
export interface Dispatch {
  orderZone?: number;
  receiptZone?: number;
  born: number;
  zone: number;
  points: number;
  vip: boolean;
  alert: boolean;
  chain: number;
  struck: boolean;
}

/** 只合并演出。首笔定窗，连包数、危急和赏金均取自已结算事件。 */
export function collectDispatch(groups: Dispatch[], ev: PackEvent, now: number): Dispatch {
  let group = groups[groups.length-1];
  if (!group || now-group.born > .25+1e-9) {
    group = {born:now,zone:ev.zone,points:0,vip:false,alert:true,chain:1,struck:false};
    groups.push(group);
  } else if (!group.struck) {
    // 优先第二笔腾空的列，落章后即使合入新分数也不再挪签。
    group.receiptZone ??= ev.zone;
  }
  if (ev.groupOrder) group.orderZone = ev.zone;
  group.points += ev.gain + (ev.placeGain ?? 0);
  group.chain = ev.chain;
  group.vip ||= !!ev.vipBonus;
  group.alert &&= ev.multipliers.alert === 2;
  return group;
}

export function strikeOnce(group: Dispatch, now: number): boolean {
  if (group.struck || now-group.born < STAMP_AT-1e-9) return false;
  group.receiptZone ??= group.zone;
  group.struck = true;
  return true;
}

/** 从发货列向两侧寻找连续空位。分签优先于普通入架分。 */
export function reserveReceipt(free: boolean[], origin: number, span: number): number {
  for (let d=0; d<free.length; d++) {
    for (const start of [origin-d,origin+d]) {
      if (start<0 || start+span>free.length) continue;
      if (!free.slice(start,start+span).every(Boolean)) continue;
      free.fill(false,start,start+span);
      return start;
    }
  }
  return -1;
}

export function easeSpan(time: number, start: number, end: number): number {
  const u = Math.min(1, Math.max(0, (time-start)/(end-start)));
  return u*u*(3-2*u);
}

export function packPose(age: number) {
  const close = easeSpan(age,.015,.095);
  const tape = easeSpan(age,.09,.145);
  const press = easeSpan(age,.118,STAMP_AT);
  const release = easeSpan(age,.217,.32);
  const impact = easeSpan(age,.16,.209)-easeSpan(age,.21,.251);
  const rebound = easeSpan(age,.21,.26)-easeSpan(age,.26,.305);
  const depart = Math.max(0,Math.min(1,(age-.265)/(PACK_TIME-.265)));
  return {
    close, tape, depart, release,
    seal: press*(1-release),
    stampAlpha: easeSpan(age,.055,.118)*(1-easeSpan(age,.25,.322)),
    marked: age>=STAMP_AT,
    ink: 1+.22*(1-easeSpan(age,STAMP_AT,.264)),
    size: (.42+.52*easeSpan(age,-.012,.066))*(1-.31*depart),
    sx: 1+.062*impact-.03*rebound,
    sy: 1-.165*impact+.072*rebound,
    alpha: 1-easeSpan(age,.372,PACK_TIME),
  };
}

/** 在单列空区内起飞。短列给上方回执留空，压章时箱底不移动。 */
export function flightLift(depart: number, row: number, room: number): number {
  return (.19*depart+.81*depart*depart)*Math.min(2.42*row,Math.max(0,room));
}

/** 异常箱仅在真实收件后吞件。悬停最多开启箱盖。 */
export function binPose(age: number, hover: boolean) {
  const received = age >= 0 && age < 0.42;
  const drop = easeSpan(age, 0, 0.145);
  const lid = received ? 1-easeSpan(age, 0.135, 0.285) : 0;
  return {
    lid: hover ? 1 : lid,
    drop, mail: received && drop < 1,
    check: received && drop === 1,
    press: easeSpan(age, 0.125, 0.18) - easeSpan(age, 0.18, 0.295),
  };
}

/** B02 阿柴原始动作时序，按绝对时间采样，切换画幅不累积位移。 */
const period = 10.8;
const ease = (v: number) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, v)))) / 2;
function segment(t: number, a: number, b: number, c: number, d: number) {
  return ease((t-a)/(b-a)) * (1-ease((t-c)/(d-c)));
}

export function homeIdle(seconds: number, reduced = false) {
  const t = reduced || !Number.isFinite(seconds) ? 0 : ((seconds % period) + period) % period;
  const breath = .5 - .5 * Math.cos(2 * Math.PI * t / 3.6);
  const blink = segment(t,1.81,1.88,1.94,2.045) + segment(t,5.46,5.53,5.59,5.695) + segment(t,8.77,8.84,8.90,9.005);
  const flick = segment(t, 3.04, 3.19, 3.20, 3.38) - .34 * segment(t, 3.38, 3.48, 3.49, 3.71);
  const grip = segment(t, 6.31, 6.55, 7.48, 7.89);
  const tilt = segment(t, 6.47, 6.95, 7.04, 7.41);
  const headDip = segment(t, 6.16, 6.66, 7.08, 7.76);
  // 先看包裹再低头，落回柜台后手腕和尾巴依次回稳。
  const look = segment(t, 6.01, 6.22, 7.19, 7.61);
  const settle = segment(t, 7.41, 7.47, 7.48, 7.66);
  const tail = segment(t, 7.445, 7.62, 7.64, 7.87) - .22*segment(t,7.87,7.995,8.015,8.20);
  return {breath, blink, flick, grip, tilt, headDip, look, settle, tail};
}

/** 包裹到落点的连续路径。在列牌之间穿过，拖到货架内部后直接指向落点。 */
export function guidePath(layout: Layout, x: number, y: number, toX: number, toY: number) {
  const { zones, shelfTop, frame: { k } } = layout;
  const points: Array<[number, number]> = [[x, y]];
  const below = zones[0].stackTop + 3*k;
  if (zones.length > 1 && y < shelfTop && toY > below) {
    const middle = (x + toX)/2;
    let gap = zones[1].x - 3*k;
    for (let i=2; i<zones.length; i++) {
      const candidate = zones[i].x - 3*k;
      if (Math.abs(candidate-middle) < Math.abs(gap-middle)) gap = candidate;
    }
    // 让曲线在列缝处垂直衔接，避免覆盖列名。
    for (let i=1; i<=12; i++) {
      const t = i/12;
      points.push([x+(gap-x)*t*(2-t), y+(shelfTop-y)*t*t]);
    }
    points.push([gap, below]);
    for (let i=1; i<12; i++) {
      const t = i/12;
      points.push([gap+(toX-gap)*t*t, below+(toY-below)*t*(2-t)]);
    }
  }
  points.push([toX,toY]);
  return points;
}

/** 拖入时只标记能填入的格数。点击加固时指向已占用的顶格。 */
export function guideRows(zone: Zone, item: Package | undefined) {
  const free = zone.slots-occupiedSlots(zone);
  if (!item) return {first:free, count:1};
  const size = packageSlots(item);
  const count = Math.min(free,size);
  return {first:free-count,count};
}

/** 先分流无分类面单的特殊件。遮挡或扫描中不读取目标列、商品和类别颜色。 */
export function parcelFace(theme: SortTheme, pkg: Pick<Package,'kind'|'zone'|'itemName'|'revealed'>, english = false) {
  if (pkg.kind==='obscured' && !pkg.revealed) return 'pkg_covered';
  if (pkg.kind==='return') return 'rtnMail';
  if (pkg.kind==='vip') return 'crVIP';
  const variant = theme.subItemMode ? theme.zones[pkg.zone].items.findIndex(i=>i.name===pkg.itemName) : 0;
  return 'box_'+pkg.zone+'_'+Math.max(0,variant)+(theme.id==='region' && english ? '_en' : '');
}
