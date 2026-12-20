/**
 * 统一坐标换算层（纯数学，无引擎依赖，可直接单测）。
 *
 * ## 坐标约定
 *
 * - **设计稿坐标系**：基准 1080×2340，高度随画幅变化，原点在**左上角**，+X 向右，+Y 向下（与策划案与布局常量一致）。
 * - **Cocos UI 坐标系**：Canvas 原点在**屏幕中心**，+X 向右，+Y 向上；`Graphics.rect(x, y, w, h)`
 *   的 `(x, y)` 为矩形**左下角**。
 *
 * ## 单一不变式（彻底杜绝嵌套偏移与 Y 轴倒置）
 *
 * 1. `Boot` 将 `AppRoot` 初始化在基准位置，AppFlow 按窗口宽度等比适配，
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
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}

export interface SquashSample {
  sx: number;
  sy: number;
  done: boolean;
}

/**
 * 包裹落位 Q 弹压扁回弹曲线（纯数学，零引擎依赖）：
 * - 0..24%：瞬间压扁（sx→1+0.28×amp, sy→1-0.28×amp）
 * - 24..60%：弹性过冲拉长（sx→1-0.11×amp, sy→1+0.15×amp）
 * - 60..100%：阻尼回正到 (1, 1)
 */
export function squashStretchScale(age: number, duration = 0.28, amp = 1): SquashSample {
  if (age < 0 || age >= duration || duration <= 0) {
    return { sx: 1, sy: 1, done: true };
  }
  const t = age / duration;
  const a = Math.max(0, amp);
  let dx = 0;
  let dy = 0;
  if (t < 0.24) {
    // 快速压扁（easeOutQuad）
    const u = t / 0.24;
    const ease = 1 - (1 - u) * (1 - u);
    dx = 0.28 * a * ease;
    dy = -0.28 * a * ease;
  } else if (t < 0.6) {
    // 过冲回弹拉长（easeInOutSine）
    const u = (t - 0.24) / 0.36;
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * u);
    dx = (0.28 - 0.39 * ease) * a;
    dy = (-0.28 + 0.43 * ease) * a;
  } else {
    // 阻尼微震归位
    const u = (t - 0.6) / 0.4;
    const damp = (1 - u) * Math.cos(u * Math.PI * 1.5);
    dx = -0.11 * a * damp;
    dy = 0.15 * a * damp;
  }
  return { sx: 1 + dx, sy: 1 + dy, done: false };
}

/** 抓起包裹时的果冻弹出缩放（从 1.0 弹至 1.14 后稳定在 1.07）。 */
export function grabPopScale(age: number, duration = 0.16): { sx: number; sy: number } {
  if (age <= 0 || duration <= 0) return { sx: 1.07, sy: 1.07 };
  if (age >= duration) return { sx: 1.07, sy: 1.07 };
  const t = age / duration;
  const pop = Math.sin(t * Math.PI) * 0.09;
  return { sx: 1.07 - pop * 0.45, sy: 1.07 + pop };
}

export interface ArcadeCallout {
  headline: string;
  sub: string;
  color: string;
  accent: string;
  band: string;
  tier: number;
}

/**
 * 连续打包街机大字呼号（DOUBLE! / TRIPLE! / QUADRA! / UNSTOPPABLE! + VIP 黄金爆单）。
 */
export function chainCalloutFor(chain: number, hasVip = false): ArcadeCallout | null {
  if (chain >= 5) {
    return {
      headline: 'UNSTOPPABLE!',
      sub: hasVip ? '👑 黄金无敌爆单！火力全开' : '👑 驿站战神 · 火力全开！',
      color: '#FFE875',
      accent: '#FF3E5E',
      band: '#D91E48',
      tier: 4,
    };
  }
  if (chain === 4) {
    return {
      headline: 'QUADRA!',
      sub: hasVip ? '👑 四连黄金神手！' : '💥 四连神手 · 势不可挡',
      color: '#FFB8FF',
      accent: '#A46BFF',
      band: '#6C32D6',
      tier: 3,
    };
  }
  if (chain === 3) {
    return {
      headline: 'TRIPLE!',
      sub: hasVip ? '👑 三连黄金狂飙！' : '⚡ 三连狂飙 · 全场沸腾',
      color: '#6BFFEA',
      accent: '#18C9D4',
      band: '#0A8B99',
      tier: 2,
    };
  }
  if (chain === 2) {
    return {
      headline: 'DOUBLE!',
      sub: hasVip ? '👑 双连黄金爆单！' : '🔥 双连爆单 · 节奏起飞',
      color: '#FFD84A',
      accent: '#FF5C77',
      band: '#D63858',
      tier: 1,
    };
  }
  if (hasVip) {
    return {
      headline: 'VIP JACKPOT!',
      sub: '👑 黄金爆单 · 额外 +50% 赏金',
      color: '#FFE875',
      accent: '#E0286B',
      band: '#B86E00',
      tier: 2,
    };
  }
  return null;
}

/**
 * 连击里程碑全屏斩击播报（10 / 20 / 30 / 50 / 75 / 100+）。
 */
export function comboMilestoneFor(combo: number): ArcadeCallout | null {
  if (combo === 10) {
    return {
      headline: '10 COMBO!',
      sub: '⚡ 手感起飞 · 得分倍率 ×2.0',
      color: '#6BFFEA',
      accent: '#36C2FF',
      band: '#0E7EC4',
      tier: 1,
    };
  }
  if (combo === 20) {
    return {
      headline: '20 ON FIRE!',
      sub: '🔥 火力全开 · 得分倍率 ×3.0',
      color: '#FFD84A',
      accent: '#FF5C77',
      band: '#D93252',
      tier: 2,
    };
  }
  if (combo === 30) {
    return {
      headline: '30 LEGENDARY!',
      sub: '🌟 传说手速 · 星夜急便王',
      color: '#FFB8FF',
      accent: '#A46BFF',
      band: '#6C32D6',
      tier: 3,
    };
  }
  if (combo === 50 || combo === 75 || (combo >= 100 && combo % 50 === 0)) {
    return {
      headline: `${combo} GODLIKE!`,
      sub: '👑 封神连击 · 无人能挡！',
      color: '#FFE875',
      accent: '#FF3E5E',
      band: '#C9183E',
      tier: 4,
    };
  }
  return null;
}

export interface SlamBannerSample {
  scale: number;
  alpha: number;
  /** 横向高光扫光进度 0..1。 */
  sweep: number;
  /** 离场轻微上浮偏移（像素，正值向上）。 */
  liftY: number;
  done: boolean;
}

/**
 * 街机大字砸屏冲击曲线（纯数学，零引擎依赖）：
 * - 0..14%：从 1.92× 极速砸落至 0.92×，瞬间满透
 * - 14..28%：弹性回弹 0.92× → 1.07× → 1.0×
 * - 28..74%：稳停展示并伴随横向扫光 sweep 0→1
 * - 74..100%：上浮放大并疾速淡出
 */
export function slamBannerCurve(age: number, duration = 1.05): SlamBannerSample {
  if (age < 0 || age >= duration || duration <= 0) {
    return { scale: 1, alpha: 0, sweep: 1, liftY: 0, done: true };
  }
  const t = age / duration;
  let scale = 1;
  let alpha = 1;
  let liftY = 0;

  if (t < 0.14) {
    const u = t / 0.14;
    const ease = u * u;
    scale = 1.92 - 1.0 * ease;
    alpha = Math.min(1, u * 1.8);
  } else if (t < 0.28) {
    const u = (t - 0.14) / 0.14;
    scale = 0.92 + Math.sin(u * Math.PI) * 0.15 + u * 0.08;
    alpha = 1;
  } else if (t < 0.74) {
    scale = 1.0;
    alpha = 1;
  } else {
    const u = (t - 0.74) / 0.26;
    scale = 1.0 + u * 0.12;
    alpha = Math.max(0, 1 - u * u);
    liftY = u * 36;
  }

  const sweep = t < 0.18 ? 0 : Math.min(1, (t - 0.18) / 0.42);
  return { scale, alpha, sweep, liftY, done: false };
}

/** HUD 连击徽章脉冲缩放曲线（爆发瞬间弹大至 1.36× 后快速回落至 1.0×）。 */
export function comboPulseScale(age: number, duration = 0.28): number {
  if (age < 0 || age >= duration || duration <= 0) return 1;
  const t = age / duration;
  return 1 + Math.sin(t * Math.PI) * (1 - t * 0.35) * 0.42;
}

export type PropBadgeMode = 'direct_stock' | 'direct_free' | 'praise' | 'ad' | 'empty';

export interface PropBadgeInfo {
  text: string;
  mode: PropBadgeMode;
  color: string;
}

/**
 * 道具角标认知与一键直放判定（纯函数，可直接单测）：
 * - 剩余次数为 0：显示 '0' 并置灰
 * - 喘息有库存：显示 '×N'，点击一键直放
 * - 喘息无库存但今日免费未领：显示 '免'，点击一键领免并直放
 * - 关闭广告后只保留喘息的好评兑换。
 */
export function propBadgeInfo(
  kind: 'breath' | 'clear' | 'helper',
  leftInRun: number,
  breathStock: number,
  canFreeBreathToday: boolean,
  adsEnabled: boolean,
): PropBadgeInfo {
  if (leftInRun <= 0) {
    return { text: '0', mode: 'empty', color: '#555C8A' };
  }
  if (kind === 'breath') {
    if (breathStock > 0) {
      return { text: `×${breathStock}`, mode: 'direct_stock', color: '#18C9D4' };
    }
    if (canFreeBreathToday) {
      return { text: '免', mode: 'direct_free', color: '#1FD6A8' };
    }
    if (!adsEnabled) return { text: '兑换', mode: 'praise', color: '#145743' };
  }
  if (!adsEnabled) return { text: '0', mode: 'empty', color: '#555C8A' };
  return { text: '📺', mode: 'ad', color: '#FF5C77' };
}

/** 冲分关（rush）与 Boss 关（boss / L99 终极总 Boss）开场街机大字呼号。 */
export function stageIntroCallout(
  levelId: number,
  chapter: number,
  type: 'tutorial' | 'normal' | 'rush' | 'boss',
): ArcadeCallout | null {
  if (type === 'boss') {
    if (levelId >= 99) {
      return {
        headline: 'FINAL BOSS!',
        sub: '👑 驿站之巅总决战 · 双列开场 · 三波压轴狂潮！',
        color: '#FFE875',
        accent: '#FF3E5E',
        band: '#B8143C',
        tier: 4,
      };
    }
    return {
      headline: 'BOSS STAGE!',
      sub: `👑 第 ${chapter} 章压轴战 · 三波爆单高峰来袭！`,
      color: '#FFE875',
      accent: '#FF5C77',
      band: '#C91E48',
      tier: 3,
    };
  }
  if (type === 'rush') {
    return {
      headline: 'RUSH HOUR!',
      sub: '⚡ 冲分狂欢 · 每 6 连击送金色 VIP 万能件！',
      color: '#6BFFEA',
      accent: '#A46BFF',
      band: '#5D2BD1',
      tier: 2,
    };
  }
  return null;
}
