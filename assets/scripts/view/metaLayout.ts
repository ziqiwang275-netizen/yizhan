import type { Frame } from './layout';
import { CODEX_ENTRIES, type CodexCategory, type FacilityId, FACILITIES } from '../core/meta';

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

// 从正式设施说明缩写，保留真实上限和每局次数。
export function briefEffect(id: FacilityId,level: number): string {
  return FACILITIES.find(f=>f.id===id)!.effectText(level)
    .replace('（更从容）','').replace('（硬上限','，上限').replace('（上限','，上限')
    .replace('每区格数','每区').replace('需手动点击扫码','手动扫码').replace('遮挡件自动','自动')
    .replace('大件缩为','大件占').replace('自动上架','上架').replace('溢出失败','溢出')
    .replace('（S 级仍需','，S 级 ').replace('）','');
}

/** B36 以逻辑像素计算。保留原生菜单区域与底部安全区，所有绘制与热区共用同一矩形。 */
export function metaLayout(f: Frame) {
  const {width:w,k}=f, n=f.nav/k, foot=f.bottom/k-56;
  const tiny=foot-n<585;
  const rh=tiny?30:f.brand.resources;
  const levelH=(foot-n-96)/5;
  const upY=n+rh+(tiny?28:36);
  const top=n+rh+23;
  const detail=foot-(tiny?76:109);
  const pageY=detail-56;
  const cellY=top+52;
  return {
    w,n,foot,tiny,rh,levelH,upY,upH:(foot-upY-48)/6,
    top,detail,pageY,cellY,cellH:(pageY-cellY-32)/4,
    bannerY:n+rh+5,taskH:tiny?63:89,signH:tiny?61:85,
    titleW:Math.min(w-30,f.titleRight/k-13),
  };
}
