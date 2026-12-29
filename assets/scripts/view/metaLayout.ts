import type { Frame } from './layout';
import { chapterBossLevelId, MAX_STARS } from '../core/levels';
import { campaignGoal, CHAPTER_STARS, type SaveData } from '../platform/storage';
import { CODEX_ENTRIES, type CodexCategory, type FacilityId, FACILITIES } from '../core/meta';

/** 先说明未达到的解锁条件。补星只标在推荐章，其他章保留各自的进度。 */
export function chapterProgress(save: SaveData, chapter: number, earned: number, total: number) {
  const { stars, recommended, gap } = campaignGoal(save);
  const threshold = CHAPTER_STARS[chapter-1];
  const need = threshold - stars;
  const prior = chapter > 1 ? chapterBossLevelId(chapter-1) : 0;
  const locked = prior > 0 && !save.records[prior]?.stars;
  const active = Math.ceil(recommended / 10) === chapter;
  const label = need > 0 ? stars+' / '+threshold+' · 差 '+need :
    locked ? '先过第 '+prior+' 关' : gap && active ? '补星 · 差 '+gap :
    stars === MAX_STARS ? '全 '+MAX_STARS+' 星' : '本章 '+earned+' / '+total;
  return { label, recommended, needsStars: need > 0, fraction: need > 0 ? stars / threshold : gap && active ? stars / (stars + gap) : earned / total };
}

export type CodexFilter = 'all' | CodexCategory;
export const tabs: readonly [CodexFilter,string][] = [
  ['all','全部'],['normal','普通'],['special','特殊'],['weird','奇葩'],
];

export function entries(filter: CodexFilter) {
  return CODEX_ENTRIES.filter(e => filter==='all' || e.category===filter);
}

export function shelf(filter: CodexFilter, requested: number, selected: string|null) {
  const list=entries(filter);
  const total=Math.ceil(list.length/12);
  const page=Math.max(0,Math.min(total-1,requested));
  const items=list.slice(page*12,page*12+12);
  const active=items.find(e=>e.id===selected)??items[0];
  return {page,total,items,active};
}

// 从正式设施说明缩写，保留生效关卡与数值。
export function briefEffect(id: FacilityId,level: number): string {
  return FACILITIES.find(f=>f.id===id)!.effectText(level)
    .replace('第 14 关起','14关起').replace('上架普通件，计连击','普通件+连击')
    .replace('溢出失败','溢出')
    .replace('（S 级仍需','，S 级 ').replace('）','');
}

/** B36 以逻辑像素计算。保留原生菜单区域与底部安全区，所有绘制与热区共用同一矩形。 */
export function metaLayout(f: Frame) {
  const {width:w,k}=f, n=f.nav/k, foot=f.bottom/k-56;
  const tiny=foot-n<585;
  const rh=tiny?36:44;
  const levelH=(foot-n-96)/5;
  const upY=n+rh+9;
  const top=n+3;
  const detail=foot-(tiny?76:109);
  const pageY=detail-56;
  const cellY=top+52;
  return {
    w,n,foot,tiny,rh,levelH,upY,upH:(foot-upY-48)/6,
    top,detail,pageY,cellY,cellH:(pageY-cellY-32)/4,
    bannerY:n+3,taskH:tiny?70:96,signH:tiny?70:96,
    titleW:Math.min(w-30,f.titleRight/k-13),
  };
}
