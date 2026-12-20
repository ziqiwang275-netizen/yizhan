/**
 * 布局计算：宽 1080，高度随窗口比例变化，原点在左上角。
 *
 * 局内交互热区（暂停按钮、道具栏按钮、货架分区、磅秤/异常箱、双传送带）统一在此定义。
 */

import type { Rect2D } from './coord';
import { rewardedAdsEnabled } from '../platform/ad';

export const DESIGN_W = 1080;
export const DESIGN_H = 2340;

/** B28 按逻辑像素排版，再等比换算为宽 1080 的局部坐标。宿主数据从窗口左上角量起。 */
export interface Insets {
  top?: number;
  bottom?: number;
  menuBottom?: number;
  menuLeft?: number;
}

export function makeFrame(width: number, height: number, insets: Insets = {}) {
  const k = DESIGN_W / width;
  const clamp = (a: number) => Math.min(1, Math.max(0, a));
  // 按可用高度在短屏、基准、宽屏和细长屏之间连续插值。
  const tall = clamp((height - 640) / 200);
  const wide = clamp((width - 390) / 40);
  const narrow = clamp((390 - width) / 30);
  const mix = (short: number, base: number, large: number, slim: number) =>
    short + tall * (base + wide * (large - base) + narrow * (slim - base) - short);
  const top = insets.top ?? mix(28, 48, 54, 37);
  const bottom = height - (insets.bottom ?? mix(20, 34, 34, 28));
  const nav = Math.max(top + mix(46,47,47,47), (insets.menuBottom ?? 0) + mix(7,8,8,8));
  const titleRight = Math.min(240, (insets.menuLeft ?? width - 112) - 8);
  const rect = (x: number, y: number, w: number, h: number): Rect2D => ({ x:x*k, y:y*k, w:w*k, h:h*k });
  const hud = mix(56,64,70,64);
  const tray = bottom - 6 - mix(64,107,115,100);
  const end = tray - mix(64,73,83,74);
  const pause = rect(width-57, nav + (hud-50)/2 - 1, 50, 50);
  const station = rect(10,end+8,(width-28)/2,tray-end-16);
  // 清仓和帮手仅通过广告获取。绘制、触点和推荐共用同一组可用道具。
  const keys = rewardedAdsEnabled() ? ['breath','clear','helper'] as const : ['breath'] as const;
  const propW = keys.length === 1 ? (width - 32)*.6 : (width - 50)/3;
  const propX = keys.length === 1 ? (width - propW)/2 : 16;
  const props = keys.map((key,i) =>
    ({ key, ...rect(propX+i*(propW+9),tray,propW,bottom-6-tray) }));
  // B31 R02 保留 B28 键帽，首页热区按后确认的四档中心和间距。
  const modesH = mix(67,90,101,88);
  const foot = bottom - mix(94,103,118,107);
  const startH = mix(64,81,90,82);
  const startX = mix(26,24,24,24);
  const startY = foot - mix(82,104.5,114,108);
  const modesY = startY - mix(105,136.5,152,139);
  const chapter = startY - mix(18,18.5,20,21);
  const desk = modesY - mix(22,29,36,30);
  // B31 店招与阿柴从资源栏和柜台两端定位。宿主挤占空间时只缩小场景，不移动八个热区。
  const resources = mix(30,37,42,37);
  const signY = nav + resources + mix(14,22,27,26);
  const signW = mix(249,311,344,297);
  const actorW = mix(169,247,270,248);
  const scale = Math.max(0, Math.min(1, (desk-signY)/(.257*signW+.78*actorW), (width-20)/signW));
  const brand = { resources, signY, signW:signW*scale, actorW:actorW*scale, short:height<740 };
  return {
    width, height:height*k, k, rect, top:top*k, bottom:bottom*k, nav:nav*k, titleRight:titleRight*k,
    compact:height < 760, back:rect(width/2-93,bottom-54,186,48),
    hud:hud*k, pause, station, bin:{...station,x:(width/2+4)*k}, props,
    brand, desk:desk*k, chapter:chapter*k, start:rect(startX,startY,width-2*startX,startH),
    modes:[0,1,2].map(i=>rect(20+i*((width-60)/3+10),modesY,(width-60)/3,modesH)),
    entries:[0,1,2,3].map(i=>rect(20+i*(width-32)/4,foot,(width-32)/4-8,mix(66,77,84,78))),
    shelfTop:(nav+hud+mix(99,137,157,142))*k, singleTop:(nav+hud+mix(86,116,131,119))*k,
    shelfEnd:end*k, rail:mix(35,51,58,52)*k,
  };
}
export type Frame = ReturnType<typeof makeFrame>;

export function modalBounds(f: Frame, height: number): Rect2D {
  const w = Math.min(f.width - 32, 362)*f.k;
  const h = height*f.k;
  return { x:(DESIGN_W-w)/2, y:f.nav+(f.bottom-f.nav-h)*.47, w, h };
}

/** 传送带左右端点（设计稿 x）。包裹从右向左移动。 */
export const BELT_LEFT = 70;
export const BELT_RIGHT = 1010;

/** 包裹图标边长（3.2：140px）。 */
export const ICON = 140;

/** 履板占整条轨道的 10%–65%，前沿以下是滚轮。箱底留在履板内。 */
export const TREAD_TOP = .10;
export const TREAD_BOTTOM = .65;
const PARCEL_BASE = TREAD_BOTTOM - .03;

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
  frame: Frame;
  shelfTop: number;
  shelfEnd: number;
  railHeight: number;
  railTops: number[];
  beltParcelSize: number;
  zones: ZoneRect[];
  /** 主带包裹中心 y。 */
  beltY: number;
  /** 逐带包裹中心，供绘制、拾取、回带和教学共用。 */
  beltYs: number[];
}

/** 双设备之间为常驻店员留位，绘制、教学与投放共用收窄后的矩形。 */
export function workbenchFrame(frame: Frame, clerk: boolean): Frame {
  if (!clerk) return frame;
  const gap = 24*frame.k;
  return {...frame, station:{...frame.station,w:frame.station.w-gap},
    bin:{...frame.bin,x:frame.bin.x+gap,w:frame.bin.w-gap}};
}

/** 货架、轨道、设备和触控共用同一画幅。 */
export function computeLayout(zones: number, slots: number, belts: 1 | 2 = 1, frame = makeFrame(390,845)): Layout {
  const { k } = frame;
  const dual = belts === 2;
  const shelfTop = dual ? frame.shelfTop : frame.singleTop;
  const shelfEnd = frame.shelfEnd - (dual ? 0 : 8*k);
  const railHeight = dual ? frame.rail : (frame.compact ? 46 : 62)*k;
  const bottomTrack = shelfTop - railHeight - (dual ? 3 : 7)*k;
  // 从货架向上排轨道，双带间留出秒牌间距。小屏只缩带上的箱体，不缩拾取热区。
  const railTops = dual ? [bottomTrack - railHeight - 6*k, bottomTrack] : [bottomTrack];
  const beltParcelSize = dual ? Math.min(Math.round(ICON*.86),railHeight*.86) : Math.min(ICON,railHeight*.9);
  const beltYs = railTops.map(top => top + railHeight*PARCEL_BASE - beltParcelSize/2);
  // 两列预留侧板，密集列收窄边框。列缝继续沿用 B28 的非接收区。
  const margin = (zones === 2 ? 22 : zones === 3 ? 14 : zones === 4 ? 11 : 9)*k;
  const gap = 6*k;
  const colW = (DESIGN_W - margin*2 - gap*(zones-1))/zones;
  const header = zones <= 3 ? (frame.compact ? 49 : 59) : (frame.compact ? 53 : 65);
  const stackTop = shelfTop + (header+4)*k;
  const rowH = (shelfEnd-stackTop-(zones <= 3 ? 11 : 8)*k)/slots;
  const rects = Array.from({length:zones}, (_,i) => ({
    x:margin+i*(colW+gap), y:shelfTop, w:colW, h:shelfEnd-shelfTop, rowH, stackTop,
  }));
  return { frame, shelfTop, shelfEnd, railHeight, railTops, beltParcelSize, zones:rects, beltY:beltYs[0], beltYs };
}

/**
 * 命中测试：给定设计稿坐标，返回分区索引；未命中返回 -1。
 * **必须同时校验 y**：只在货架区内松手才算投放到该分区。
 */
export function hitZone(layout: Layout, x: number, y: number): number {
  if (y < layout.shelfTop || y >= layout.shelfEnd) return -1;
  for (let i = 0; i < layout.zones.length; i++) {
    const z = layout.zones[i];
    if (x >= z.x && x < z.x + z.w) return i;
  }
  return -1;
}

/** 包裹在传送带上的中心 x（设计稿）。 */
export function beltX(progress: number): number {
  return BELT_RIGHT - progress * (BELT_RIGHT - BELT_LEFT);
}

/** 秒牌按实际绘制位置排布，包含出口抖动。回带缓冲使同带包裹贴近时，只移动秒牌。 */
export function urgentBadges<T extends {x:number; y:number; size:number; lane:number; lesson:boolean}>(
  frame: Frame, items: readonly T[], stopped: boolean,
) {
  const {k,nav,hud,compact} = frame;
  const ordered = [...items].sort((a,b)=>a.lane-b.lane || a.x-b.x);
  const badges = ordered.map((item,i) => {
    const {x,y,size,lane,lesson} = item;
    const prev = ordered[i-1], next = ordered[i+1];
    const gap = Math.min(prev?.lane===lane ? x-prev.x : Infinity, next?.lane===lane ? next.x-x : Infinity);
    const w = k*(lesson ? 58 : Math.min(stopped ? 54 : 48,Math.max(38,Math.floor(gap/k-3))));
    const h = k*(lesson ? 26 : compact ? 20 : 23);
    const top = lesson ? y-size*.44-h+k : y-size/2-(compact ? 9 : 11)*k;
    return {item, rect:{x:Math.max(2*k,x-w/2),y:Math.max(nav+hud+2*k,top),w,h}};
  });
  for (let i=1;i<badges.length;i++) {
    const a = badges[i-1], b = badges[i];
    if (a.item.lane===b.item.lane) b.rect.x = Math.max(b.rect.x,a.rect.x+a.rect.w+3*k);
  }
  for (let i=badges.length-1;i>=0;i--) {
    const {item,rect} = badges[i], next = badges[i+1];
    const edge = next?.item.lane===item.lane ? next.rect.x-3*k : DESIGN_W-2*k;
    rect.x = Math.min(rect.x,edge-rect.w);
  }
  return badges;
}

/** 教学亮区同时包住秒牌和包裹，保留 4 个逻辑像素的描边间隙。 */
export function guideSource(frame: Frame, source: {x:number; y:number; size:number}, timer?: Rect2D): Rect2D {
  const {x,y,size} = source, pad = 4*frame.k;
  const left = Math.max(0,Math.min(x-size/2,timer?.x ?? x)-pad);
  const right = Math.min(DESIGN_W,Math.max(x+size/2,timer ? timer.x+timer.w : x)+pad);
  const top = Math.max(frame.nav+frame.hud,Math.min(y-size/2,timer?.y ?? y)-pad);
  return {x:left,y:top,w:right-left,h:y+size/2+pad-top};
}

/** 地区码（3.2：东/西/南/北/中/郊）。 */
export const ZONE_LABELS = ['东', '西', '南', '北', '中', '郊'];

export function zoneLabel(index: number): string {
  return ZONE_LABELS[index % ZONE_LABELS.length];
}
