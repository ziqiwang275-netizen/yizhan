import type { Package, Zone } from '../core/types';
import { availableSlots, isLocked, isWrapping } from '../core/shelf';
import type { Point2D } from './coord';
import { DESIGN_W, HUD_H, ICON } from './layout';

/** 只偏移画面，命中测试始终使用原始触点。初始抓取保留按下位置，不追帧。 */
export function heldCenter(at: Point2D, down: Point2D, center: Point2D): Point2D {
  const t = Math.min(1, Math.hypot(at.x-down.x, at.y-down.y)/132);
  const lift = t*t*(3-2*t);
  const x = at.x + (center.x-down.x)*(1-lift);
  const y = at.y + (center.y-down.y)*(1-lift) - 82*lift;
  return {
    x: Math.max(ICON/2, Math.min(DESIGN_W-ICON/2, x)),
    y: Math.max(HUD_H+ICON/2, y),
  };
}

export function arrivalTime(distance: number, rush: boolean): number {
  return Math.min(rush ? 0.086 : 0.112, 0.052 + distance/8400);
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

/** 整段演出与判定异步。曲线按绝对时间采样，跳帧不会漏掉盖印。 */
export const PACK_TIME = 0.48;

export function easeSpan(time: number, start: number, end: number): number {
  const u = Math.min(1, Math.max(0, (time-start)/(end-start)));
  return u*u*(3-2*u);
}

export function packPose(age: number) {
  const close = easeSpan(age, 0, 0.095);
  const tape = easeSpan(age, 0.055, 0.145);
  const press = easeSpan(age, 0.105, 0.2);
  const lift = easeSpan(age, 0.215, 0.31);
  const impact = easeSpan(age, 0.18, 0.215) - easeSpan(age, 0.215, 0.29);
  const rebound = easeSpan(age, 0.215, 0.29) - easeSpan(age, 0.29, 0.36);
  const depart = easeSpan(age, 0.265, PACK_TIME);
  return {
    close, tape, depart,
    seal: press*(1-lift),
    stampAlpha: easeSpan(age, 0.09, 0.135)*(1-lift),
    marked: age >= 0.2,
    sx: 1 + impact*0.09 - rebound*0.035,
    sy: 1 - impact*0.12 + rebound*0.055,
    alpha: 1-easeSpan(age, 0.31, PACK_TIME),
  };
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
