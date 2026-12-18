import type { Game } from '../core/game';
import { canPlace, isLocked, isWrapping, occupiedSlots, packageSlots } from '../core/shelf';
import type { Package, Zone } from '../core/types';

export type ActiveTutorialStep = { title: string; sub: string } & (
  | { mode:'drag'; pkgId:number; targetZone:number }
  | { mode:'tap_shelf'; targetZone:number }
  | { mode:'tap_pkg'; pkgId:number }
  | { mode:'drag_station'; pkgId:number; station:'scale' | 'return_bin' }
);

/** 出件当帧即保留一件，手势与自动上架共用同一选择。目标离带后改选下一件。 */
export function tutorialTarget(g: Game, trackedId = -1, draggedId?: number): Package | undefined {
  const tut = g.level.tutorial;
  const matches = (p: Package) => {
    if (tut === 'drag' || tut === 'pack') return p.kind === 'normal';
    if (tut === 'dual_belt') return p.belt === 1 && p.kind === 'normal';
    return p.kind === tut;
  };
  const preferred = tut === 'obscured' ? trackedId : draggedId;
  return (preferred !== undefined && preferred > 0
    ? g.belt.find(p => p.id === preferred && matches(p))
    : undefined) ?? g.belt.find(matches);
}

/** 只有可立即执行的操作才时停。扫码、称重和已开始的加固沿用正常计时。 */
export function tutorialStep(g: Game, pkg: Package | undefined): ActiveTutorialStep | null {
  const tut = g.level.tutorial;
  if (g.phase !== 'playing' || !tut) return null;

  const shelfTap = (zone: Zone): ActiveTutorialStep => ({
    mode: 'tap_shelf', targetZone: zone.index,
    title: `点击${g.sortTheme.zones[zone.index].name}${g.sortTheme.id === 'region' ? '区' : ''}货架加固`,
    sub: '等待泡泡纸包好再放下一件',
  });
  if (tut === 'fragile') {
    const locked = g.zones.find(z => isLocked(z) && !isWrapping(z));
    if (locked) return shelfTap(locked);
  }
  if (!pkg || (!pkg.dragging && pkg.progress < 0.16)) return null;
  const pkgId = pkg.id;
  // 遮挡件显形前不查询目标列，也不提前提示该列需要加固。
  if (tut === 'obscured' && !pkg.revealed) {
    if (pkg.scanningLeft > 0) return null;
    return { mode: 'tap_pkg', pkgId, title: '点击问号包裹扫码', sub: '扫码需要 0.6 秒，传送带会继续移动' };
  }
  if (tut === 'overweight') {
    if (g.scaleSlot) return null;
    return { mode: 'drag_station', pkgId, station: 'scale', title: '把超重件拖到左下磅秤',
      sub: '称重 0.8 秒，目标列解锁后自动上架' };
  }
  if (tut === 'return') {
    return { mode: 'drag_station', pkgId, station: 'return_bin', title: '把退货件拖到右下异常箱',
      sub: '松手收件，退货不发货' };
  }

  const zone = g.zones[pkg.zone];
  if (!zone || isWrapping(zone)) return null;
  if (isLocked(zone)) return shelfTap(zone);
  if (!canPlace(zone, packageSlots(pkg))) return null;
  const name = g.sortTheme.zones[pkg.zone].name + (g.sortTheme.id === 'region' ? '区' : '货架');
  const drag = (title: string, sub: string): ActiveTutorialStep =>
    ({ mode: 'drag', pkgId, targetZone: pkg.zone, title, sub });
  switch (tut) {
    case 'drag': return drag(`按住包裹，拖到${name}`, '松手上架，满列自动打包');
    case 'pack': return drag(`拖到${name}，${zone.slots - occupiedSlots(zone) === 1 ? '补满最后一格' : '继续放满这一列'}`, '这列放满就会打包');
    case 'large': return drag(`把大件拖到${name}`, '占两格，只剩一格也能放');
    case 'fragile': return drag(`先把易碎件拖到${name}`, '上架后暂时锁住这一列');
    case 'obscured': return drag(`面单已显形，拖到${name}`, '按面单上的字选择货架');
    case 'urgent': return drag(`先把急件拖到${name}`, '看箱顶倒计时，超时计入溢出');
    case 'dual_belt': return drag(`将下带包裹拖到${name}`, '上下两条传送带都会漏件');
    default: return null;
  }
}
