/**
 * 分拣主题与商品品类体系（零引擎依赖，可直接在 Node 单测）。
 *
 * 设计演进（10 章 99 关从社区片区站 → 专业分类云仓）：
 * - Ch1–2（region）：经典社区片区（东 / 西 / 南 / 北），零门槛上手
 * - Ch3–4（promo）：电商大促品类（💄 美妆 / 🍔 食品 / 📱 数码 / 👕 服饰 / 🎁 礼盒 / 🏠 日百），包裹直印品类大图标
 * - Ch5–6（fresh）：同城鲜活急送（🧊 生鲜 / ☕ 饮品 / 💊 医药 / 💐 鲜花 / 🍰 烘焙 / 🍜 热食），开启「单品归类」
 * - Ch7–8（night）：夜市潮玩数码（💄 美妆 / 📱 数码 / 🎮 潮玩 / 👟 穿搭 / 🐾 萌宠 / 🎸 影音），单品归类
 * - Ch9–10（mega）：全明星超级云仓（💄 美妆 / 🍔 美食 / 📱 数码 / 👕 服饰 / 📚 文创 / 🐾 萌宠），6 大品类全开单品归类
 */

import type { Rng } from './rng';
import type { SortThemeId } from './types';

export interface SubItemDef {
  icon: string;
  name: string;
}

export interface CategoryZoneDef {
  /** 货架招牌主图标（region 主题为空，纯显示汉字）。 */
  icon: string;
  /** 货架分类简称（1–2 字）。 */
  name: string;
  /** 属于该分类的具体单品池（subItemMode=true 时随机抽取印在包裹上）。 */
  items: readonly SubItemDef[];
}

export interface SortTheme {
  id: SortThemeId;
  title: string;
  badge: string;
  /** 是否开启「单品归类」模式（货架标大类，包裹印该大类下的具体单品）。 */
  subItemMode: boolean;
  /** 最多 6 个分区定义（对应 0..5 号列）。 */
  zones: readonly CategoryZoneDef[];
}

export const SORT_THEMES: Record<SortThemeId, SortTheme> = {
  region: {
    id: 'region',
    title: '片区派送',
    badge: '📍 片区派送',
    subItemMode: false,
    zones: [
      { icon: '', name: '东', items: [{ icon: '东', name: '东区' }] },
      { icon: '', name: '西', items: [{ icon: '西', name: '西区' }] },
      { icon: '', name: '南', items: [{ icon: '南', name: '南区' }] },
      { icon: '', name: '北', items: [{ icon: '北', name: '北区' }] },
      { icon: '', name: '中', items: [{ icon: '中', name: '中区' }] },
      { icon: '', name: '郊', items: [{ icon: '郊', name: '郊区' }] },
    ],
  },
  promo: {
    id: 'promo',
    title: '电商大促品类',
    badge: '💄 品类分拣',
    subItemMode: false,
    zones: [
      { icon: '💄', name: '美妆', items: [{ icon: '💄', name: '美妆' }] },
      { icon: '🍔', name: '食品', items: [{ icon: '🍔', name: '食品' }] },
      { icon: '📱', name: '数码', items: [{ icon: '📱', name: '数码' }] },
      { icon: '👕', name: '服饰', items: [{ icon: '👕', name: '服饰' }] },
      { icon: '🎁', name: '礼盒', items: [{ icon: '🎁', name: '礼盒' }] },
      { icon: '🏠', name: '日百', items: [{ icon: '🏠', name: '日百' }] },
    ],
  },
  fresh: {
    id: 'fresh',
    title: '同城鲜活急送',
    badge: '🧠 鲜活归类',
    subItemMode: true,
    zones: [
      {
        icon: '🧊',
        name: '生鲜',
        items: [
          { icon: '🦞', name: '龙虾' },
          { icon: '🐟', name: '鲜鱼' },
          { icon: '🥩', name: '牛排' },
          { icon: '🍓', name: '草莓' },
        ],
      },
      {
        icon: '☕',
        name: '饮品',
        items: [
          { icon: '🧋', name: '奶茶' },
          { icon: '☕', name: '咖啡' },
          { icon: '🧃', name: '果汁' },
          { icon: '🍵', name: '茗茶' },
        ],
      },
      {
        icon: '💊',
        name: '医药',
        items: [
          { icon: '💊', name: '胶囊' },
          { icon: '🩹', name: '创可贴' },
          { icon: '🌡️', name: '体温计' },
          { icon: '🧴', name: '药剂' },
        ],
      },
      {
        icon: '💐',
        name: '鲜花',
        items: [
          { icon: '🌹', name: '玫瑰' },
          { icon: '🌻', name: '向日葵' },
          { icon: '🌷', name: '郁金香' },
          { icon: '💐', name: '花束' },
        ],
      },
      {
        icon: '🍰',
        name: '烘焙',
        items: [
          { icon: '🎂', name: '蛋糕' },
          { icon: '🥐', name: '牛角包' },
          { icon: '🍩', name: '甜甜圈' },
          { icon: '🧁', name: '杯糕' },
        ],
      },
      {
        icon: '🍜',
        name: '热食',
        items: [
          { icon: '🍜', name: '拉面' },
          { icon: '🥟', name: '饺子' },
          { icon: '🍕', name: '披萨' },
          { icon: '🍱', name: '便当' },
        ],
      },
    ],
  },
  night: {
    id: 'night',
    title: '夜市潮玩数码',
    badge: '🧠 潮玩归类',
    subItemMode: true,
    zones: [
      {
        icon: '💄',
        name: '美妆',
        items: [
          { icon: '💄', name: '口红' },
          { icon: '💅', name: '美甲' },
          { icon: '🧴', name: '护肤' },
          { icon: '🪞', name: '粉饼' },
        ],
      },
      {
        icon: '📱',
        name: '数码',
        items: [
          { icon: '📱', name: '手机' },
          { icon: '🎧', name: '耳机' },
          { icon: '📷', name: '相机' },
          { icon: '💻', name: '笔电' },
        ],
      },
      {
        icon: '🎮',
        name: '潮玩',
        items: [
          { icon: '🎮', name: '手柄' },
          { icon: '🧸', name: '玩偶' },
          { icon: '🎲', name: '盲盒' },
          { icon: '🤖', name: '手办' },
        ],
      },
      {
        icon: '👟',
        name: '穿搭',
        items: [
          { icon: '👟', name: '球鞋' },
          { icon: '👜', name: '潮包' },
          { icon: '🕶️', name: '墨镜' },
          { icon: '🧢', name: '潮帽' },
        ],
      },
      {
        icon: '🐾',
        name: '萌宠',
        items: [
          { icon: '🦴', name: '狗粮' },
          { icon: '🐟', name: '猫罐' },
          { icon: '🧶', name: '毛球' },
          { icon: '🐾', name: '宠窝' },
        ],
      },
      {
        icon: '🎸',
        name: '影音',
        items: [
          { icon: '🎸', name: '吉他' },
          { icon: '🎵', name: '黑胶' },
          { icon: '🎤', name: '麦霸' },
          { icon: '🎬', name: '影碟' },
        ],
      },
    ],
  },
  mega: {
    id: 'mega',
    title: '全明星超级云仓',
    badge: '🧠 超级云仓',
    subItemMode: true,
    zones: [
      {
        icon: '💄',
        name: '美妆',
        items: [
          { icon: '💄', name: '口红' },
          { icon: '🧴', name: '面霜' },
          { icon: '💅', name: '甲油' },
          { icon: '🪞', name: '妆镜' },
        ],
      },
      {
        icon: '🍔',
        name: '美食',
        items: [
          { icon: '🍔', name: '汉堡' },
          { icon: '🍰', name: '蛋糕' },
          { icon: '🍣', name: '寿司' },
          { icon: '🧋', name: '奶茶' },
        ],
      },
      {
        icon: '📱',
        name: '数码',
        items: [
          { icon: '🎧', name: '耳机' },
          { icon: '📷', name: '相机' },
          { icon: '🎮', name: '手柄' },
          { icon: '⌚', name: '手表' },
        ],
      },
      {
        icon: '👕',
        name: '服饰',
        items: [
          { icon: '👗', name: '裙装' },
          { icon: '👟', name: '跑鞋' },
          { icon: '🧥', name: '外套' },
          { icon: '👜', name: '手袋' },
        ],
      },
      {
        icon: '📚',
        name: '文创',
        items: [
          { icon: '📚', name: '图书' },
          { icon: '🎨', name: '颜料' },
          { icon: '✏️', name: '文具' },
          { icon: '🧩', name: '拼图' },
        ],
      },
      {
        icon: '🐾',
        name: '萌宠',
        items: [
          { icon: '🦴', name: '骨头' },
          { icon: '🐱', name: '猫粮' },
          { icon: '🐶', name: '宠衣' },
          { icon: '🐠', name: '鱼缸' },
        ],
      },
    ],
  },
};

/** 10 个主线章节对应的分拣主题。 */
export function sortThemeForChapter(chapter: number): SortThemeId {
  if (chapter <= 2) return 'region';
  if (chapter <= 4) return 'promo';
  if (chapter <= 6) return 'fresh';
  if (chapter <= 8) return 'night';
  return 'mega';
}

export function getSortTheme(id: SortThemeId = 'region'): SortTheme {
  return SORT_THEMES[id] ?? SORT_THEMES.region;
}

export function categoryZoneFor(themeId: SortThemeId | undefined, zoneIndex: number): CategoryZoneDef {
  const theme = getSortTheme(themeId);
  const safe = ((zoneIndex % theme.zones.length) + theme.zones.length) % theme.zones.length;
  return theme.zones[safe];
}

/** 货架顶部招牌显示文本（region 显示「东 区」，品类主题显示「💄 美妆」）。 */
export function zoneSignLabel(themeId: SortThemeId | undefined, zoneIndex: number): string {
  const def = categoryZoneFor(themeId, zoneIndex);
  if (!def.icon) return `${def.name} 区`;
  return `${def.icon} ${def.name}`;
}

/** 提示语/教学卡中的分区称呼（例如「东」或「💄 美妆」）。 */
export function zoneDisplayName(themeId: SortThemeId | undefined, zoneIndex: number): string {
  const def = categoryZoneFor(themeId, zoneIndex);
  return def.icon ? `${def.icon}${def.name}` : def.name;
}

/** 用确定性 Rng 为某分区抽取包裹上的展示物品（同种子严格可复现）。 */
export function pickZoneItem(
  themeId: SortThemeId | undefined,
  zoneIndex: number,
  rng?: Rng,
): SubItemDef {
  const def = categoryZoneFor(themeId, zoneIndex);
  const items = def.items;
  if (items.length <= 1 || !rng) return items[0];
  return items[rng.int(0, items.length)];
}
