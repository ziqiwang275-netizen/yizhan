/**
 * 分区货架规则（v3.0 · 打包发货）。
 *
 * 核心变化：清空货架的主力是玩家主动「打包」——凑满整列即整列清空并给奖励。
 * 兜底出库只在列被易碎件锁住时生效，用于防止死锁。
 *
 * 规则：
 * - 放置：包裹落入目标列顶部，要求该列可用空格 ≥ 包裹占格（大件 2 格）。
 * - 易碎件：落入后其正上方一格锁定 → 该列**不可再放置**、**不可打包**；
 *   进入兜底出库状态，每 rescueInterval 移除最底部一件，直到解锁。
 * - 打包：占用格数 ≥ 槽位数且未被易碎件锁住 → 立即整列清空。
 *
 * 关键实现选择：易碎件的「勿压」锁定**不存储为独立的格状态**，而是由
 * 「栈顶是否为易碎件」派生，天然满足「锁定跟随包裹下移」。
 */

import { PACKAGE_SIZE, type Package, type Zone } from './types';

/** 单个包裹实际占格数（大件若被打包台缩格则按 1 格计）。 */
export function packageSlots(pkg: Package): number {
  return pkg.shrunk ? 1 : PACKAGE_SIZE[pkg.kind];
}

/** 该列已占用的格数（大件按 2 格计，缩格后按 1 格计）。 */
export function occupiedSlots(zone: Zone): number {
  let sum = 0;
  for (const item of zone.items) sum += packageSlots(item);
  return sum;
}

/**
 * 该列是否被易碎件锁住（栈顶是易碎件）。
 *
 * 规则：易碎件可放入任何**还有空格**的列；放入后该列被冻结——
 * 不能继续放置、也不能打包，直到兜底出库把它取走（固定 `rescueInterval` 秒）。
 *
 * 为什么不是「必须独占空列」：v3.0 初版要求空列，但实战中各列通常都非空，
 * 易碎件经常无处可放而滞留传送带直到溢出。模拟显示后期高手 bot 也有 44% 失败率，
 * 属结构性阻塞。改为「冻结固定时长」后：永远放得下、惩罚可预期、可教学。
 */
export function isLocked(zone: Zone): boolean {
  if (zone.items.length === 0) return false;
  const top = zone.items[zone.items.length - 1];
  return top.kind === 'fragile' && !top.wrapped;
}

/** 该列栈顶易碎件是否正在缠泡泡纸。 */
export function isWrapping(zone: Zone): boolean {
  if (!isLocked(zone)) return false;
  const top = zone.items[zone.items.length - 1];
  return (top.wrappingLeft ?? 0) > 0;
}

/** 启动栈顶易碎件缠泡泡纸（duration 默认 0.4s）。 */
export function startWrap(zone: Zone, duration: number): 'ok' | 'not_locked' | 'already_wrapping' {
  if (!isLocked(zone)) return 'not_locked';
  const top = zone.items[zone.items.length - 1];
  if ((top.wrappingLeft ?? 0) > 0) return 'already_wrapping';
  top.wrappingLeft = duration;
  return 'ok';
}

/** 推进缠泡泡纸进度；完成瞬间标记 `wrapped = true` 并返回 true。 */
export function tickWrap(zone: Zone, dt: number): boolean {
  if (!isLocked(zone)) return false;
  const top = zone.items[zone.items.length - 1];
  if (!top.wrappingLeft || top.wrappingLeft <= 0) return false;
  top.wrappingLeft = Math.max(0, top.wrappingLeft - dt);
  if (top.wrappingLeft > 0) return false;
  top.wrapped = true;
  zone.rescueTimer = 0;
  return true;
}

/** 该列当前可放置的格数。 */
export function availableSlots(zone: Zone): number {
  if (isLocked(zone)) return 0;
  return zone.slots - occupiedSlots(zone);
}

/**
 * 该列是否还能放入指定占格数的包裹。
 *
 * 大件（占 2 格）**只要求该列至少 1 格可用**；放入后若超出槽位，该列立即打包。
 *
 * 为什么不是「必须 2 格可用」：v3.2 校准 60 关时发现，「必须 2 格」在高速下会形成死锁——
 * 列剩 1 格时大件进不去，而列只能靠同区的普通件填满才能打包，大件在传送带上排队直到溢出。
 * 第 40 关实测弹回 1467 次 locked + 889 次 no_space，全档位 bot 通关率 0%。
 * 这与 v2.1 的分区级负载率是同一类问题：结构性约束在高速下必然崩。
 *
 * 放宽后大件的定位变为纯粹的「加速填充工具」，难度改由到达间隔、易碎件冻结与波次峰值承担。
 */
export function canPlace(zone: Zone, size: number): boolean {
  if (size >= 2) return availableSlots(zone) >= 1;
  return availableSlots(zone) >= size;
}

/**
 * 该列是否满足打包条件。
 *
 * 满列即打包——普通件因此**永远不会因满格被挡住**（满了就打包清空）。
 * 只有大件（需 2 格）与易碎件（锁列）会造成阻塞。
 */
export function canPack(zone: Zone): boolean {
  if (zone.items.length === 0) return false;
  if (isLocked(zone)) return false;
  return occupiedSlots(zone) >= zone.slots;
}

/** 放入栈顶。调用前须先用 canPlace 校验。 */
export function push(zone: Zone, pkg: Package): void {
  zone.items.push(pkg);
}

/** 打包：整列清空。返回被清走的件数。 */
export function packZone(zone: Zone): number {
  const n = zone.items.length;
  zone.items = [];
  zone.packCount += 1;
  zone.rescueTimer = 0;
  return n;
}

/**
 * 易碎件兜底自动加固计时器（防忘点软锁）。
 *
 * 正常玩法下玩家点击货架 0.4s 即可缠好泡泡纸；若玩家长时间未点击，
 * 达到 `rescueInterval` 后自动完成加固（`top.wrapped = true`），避免永久死局。
 */
export function tickRescue(zone: Zone, dt: number, rescueInterval: number): boolean {
  if (!isLocked(zone)) {
    zone.rescueTimer = 0;
    return false;
  }
  zone.rescueTimer += dt;
  if (zone.rescueTimer < rescueInterval) return false;
  zone.rescueTimer = 0;
  const top = zone.items[zone.items.length - 1];
  if (top) {
    top.wrapped = true;
    top.wrappingLeft = 0;
  }
  return true;
}
