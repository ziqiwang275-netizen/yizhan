/**
 * 统一坐标换算层（纯数学，无引擎依赖，可直接单测）。
 *
 * ## 坐标约定
 *
 * - **设计稿坐标系**：1080×2340，原点在**左上角**，+X 向右，+Y 向下（与策划案与布局常量一致）。
 * - **Cocos UI 坐标系**：Canvas 原点在**屏幕中心**，+X 向右，+Y 向上；`Graphics.rect(x, y, w, h)`
 *   的 `(x, y)` 为矩形**左下角**。
 *
 * ## 单一不变式（彻底杜绝嵌套偏移与 Y 轴倒置）
 *
 * 1. `Boot` 将 `AppRoot` 放置在 Canvas 局部坐标 `(-DESIGN_W / 2, +DESIGN_H / 2)`，
 *    使 `AppRoot` 的局部原点 `(0, 0)` 恰好对应屏幕左上角。
 * 2. 在 `AppRoot` 及其**任意层级子节点**内部，设计稿偏移 `(dx, dy)` 统一映射为
 *    Cocos 局部坐标 `(dx, -dy)`——满足线性叠加，不再出现嵌套子节点多加 `DESIGN_H` 的错位。
 * 3. `Graphics` 绘制设计稿矩形 `(x, y, w, h)` 时，先经 `toLocalRect` 换算为
 *    `{ x, y: -(y + h), w, h }`，确保阴影在下、高光在上、整体方向与设计稿完全一致。
 * 4. 触摸事件 `EventTouch.getUILocation()`（左下角原点）统一经 `uiLocationToDesign`
 *    或 `AppRoot` 的 `convertToNodeSpaceAR` 转回设计稿坐标。
 */

import { DESIGN_H, DESIGN_W } from './layout';

export interface Point2D {
  x: number;
  y: number;
}

export interface Rect2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** `AppRoot` 相对于居中 `Canvas` 的偏移（左上角对齐）。 */
export const APP_ROOT_OFFSET: Readonly<Point2D> = {
  x: -DESIGN_W / 2,
  y: DESIGN_H / 2,
};

/** 设计稿点（相对父节点左上角，+Y 向下）→ Cocos 局部点（+Y 向上）。 */
export function toLocalPoint(x: number, y: number): Point2D {
  return { x, y: -y };
}

/** 设计稿矩形（左上角 x,y，向下扩展 h）→ Cocos Graphics 矩形（左下角 x,y，向上扩展 h）。 */
export function toLocalRect(x: number, y: number, w: number, h: number): Rect2D {
  return { x, y: -(y + h), w, h };
}

/**
 * Cocos `EventTouch.getUILocation()`（左下原点，支持非 9:19.5 屏幕留白）→ 设计稿坐标（左上原点）。
 */
export function uiLocationToDesign(
  uiX: number,
  uiY: number,
  visibleW = DESIGN_W,
  visibleH = DESIGN_H,
): Point2D {
  const originX = (visibleW - DESIGN_W) / 2;
  const originY = (visibleH + DESIGN_H) / 2;
  return {
    x: uiX - originX,
    y: originY - uiY,
  };
}

/** 点是否在设计稿矩形内。 */
export function inRect(p: Point2D, r: Rect2D): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}
