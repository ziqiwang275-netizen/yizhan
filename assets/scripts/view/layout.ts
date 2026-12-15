/**
 * 布局计算：把策划案 3.2 的屏幕分区换算成设计稿坐标（1080×2340，左上原点）。
 *
 * 所有交互热区（暂停按钮、道具栏按钮、货架分区、磅秤/异常箱、双传送带）统一在此定义。
 */

import type { PropKind } from '../core/types';
import type { Rect2D } from './coord';

export const DESIGN_W = 1080;
export const DESIGN_H = 2340;

/** 3.2 的纵向分区（像素）。 */
export const HUD_H = 187; // 0–8%
export const BELT_TOP = 187; // 8%
export const BELT_BOTTOM = 702; // 30%
export const SHELF_TOP = 702; // 30%
export const SHELF_BOTTOM = 1778; // 76%
export const FUNC_TOP = 1778; // 76%

/** 传送带左右端点（设计稿 x）。包裹从右向左移动。 */
export const BELT_LEFT = 70;
export const BELT_RIGHT = 1010;

/** 包裹图标边长（3.2：140px）。 */
export const ICON = 140;

/** 货架区顶部留给「地区标识 + 状态文字」的高度。 */
const ZONE_HEADER = 96;
const SIDE_MARGIN = 20;
const COL_GAP = 12;
const ROW_MAX = 180;

export interface ZoneRect {
  x: number;
  y: number;
  w: number;
  h: number;
  /** 单格高度。 */
  rowH: number;
  /** 货架堆叠区域顶部 y（不含表头）。 */
  stackTop: number;
}

export interface Layout {
  zones: ZoneRect[];
  /** 主传送带中心 y（兼容单带引用）。 */
  beltY: number;
  /** 全部传送带中心 y（单带 1 项，双带 2 项）。 */
  beltYs: number[];
}

export interface PropButtonRect {
  key: PropKind;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 最短 360 × 640 画幅按高度适配时保留 48 × 48 的暂停热区，内收绘制按钮。 */
export const PAUSE_BUTTON_RECT: Readonly<Rect2D> = { x: DESIGN_W - 176, y: 0, w: 176, h: 176 };

/** 磅秤投放区热区（L24+ 超重件关卡显示，位于功能区上半部左侧）。 */
export const SCALE_STATION_RECT: Readonly<Rect2D> = { x: 60, y: FUNC_TOP + 46, w: 450, h: 148 };

/** 异常箱投放区热区（L42+ 退货件关卡显示，位于功能区上半部右侧）。 */
export const RETURN_BIN_RECT: Readonly<Rect2D> = { x: 570, y: FUNC_TOP + 46, w: 450, h: 148 };

/** 计算各分区列的矩形与传送带中心 y。 */
export function computeLayout(zones: number, slots: number, belts: 1 | 2 = 1): Layout {
  const colW = (DESIGN_W - SIDE_MARGIN * 2 - COL_GAP * (zones - 1)) / zones;
  const stackTop = SHELF_TOP + ZONE_HEADER;
  const stackH = SHELF_BOTTOM - stackTop - 16;
  const rowH = Math.min(ROW_MAX, stackH / slots);
  const rects: ZoneRect[] = [];
  for (let i = 0; i < zones; i++) {
    const x = SIDE_MARGIN + i * (colW + COL_GAP);
    rects.push({
      x,
      y: SHELF_TOP,
      w: colW,
      h: SHELF_BOTTOM - SHELF_TOP,
      rowH,
      stackTop,
    });
  }
  const beltYs = belts === 2 ? [340, 560] : [(BELT_TOP + BELT_BOTTOM) / 2];
  return { zones: rects, beltY: beltYs[0], beltYs };
}

/**
 * 命中测试：给定设计稿坐标，返回分区索引；未命中返回 -1。
 * **必须同时校验 y**：只在货架区内松手才算投放到该分区。
 */
export function hitZone(layout: Layout, x: number, y: number): number {
  if (y < SHELF_TOP || y > SHELF_BOTTOM) return -1;
  for (let i = 0; i < layout.zones.length; i++) {
    const z = layout.zones[i];
    if (x >= z.x && x <= z.x + z.w) return i;
  }
  return -1;
}

/** 道具栏按钮布局（仅挑战模式显示）。 */
export function propButtons(): PropButtonRect[] {
  const w = 300;
  const gap = 30;
  const totalW = 3 * w + 2 * gap;
  const startX = (DESIGN_W - totalW) / 2;
  const y = FUNC_TOP + 220;
  const keys: PropKind[] = ['breath', 'clear', 'helper'];
  return keys.map((key, i) => ({ key, x: startX + i * (w + gap), y, w, h: 190 }));
}

/** 包裹在传送带上的中心 x（设计稿）。 */
export function beltX(progress: number): number {
  return BELT_RIGHT - progress * (BELT_RIGHT - BELT_LEFT);
}

/** 地区码（3.2：东/西/南/北/中/郊）。 */
export const ZONE_LABELS = ['东', '西', '南', '北', '中', '郊'];

export function zoneLabel(index: number): string {
  return ZONE_LABELS[index % ZONE_LABELS.length];
}
