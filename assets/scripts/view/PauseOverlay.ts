import { icon } from './clay';
/**
 * 局内暂停弹窗（支持挑战模式 / 解压模式差异化操作）。
 *
 * - 挑战模式：继续 / 重开本关 / 返回选关
 * - 解压模式：继续 / 节奏档位切换（悠闲 → 舒缓 → 轻快）/ 结束整理
 */

import { Node } from 'cc';
import type { Mode } from '../core/types';
import { inRect, type Point2D, type Rect2D } from './coord';
import { DESIGN_W } from './layout';
import {
  INK,
  PAL,
  modalCard,
  drawButtonPanel,
  makeLabel,
  makeNode,
} from './style';

export interface PauseCallbacks {
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
  onSwitchRelaxTier: () => void;
  onEndRelax: () => void;
}

interface OverlayButton {
  rect: Rect2D;
  action: () => void;
}

export class PauseOverlay {
  readonly root: Node;
  private buttons: OverlayButton[] = [];
  private isOpen = false;

  constructor(parent: Node) {
    this.root = makeNode('pauseOverlay', parent);
    this.root.active = false;
  }

  get visible(): boolean {
    return this.isOpen;
  }

  open(mode: Mode, relaxTierLabel: string, cb: PauseCallbacks): void {
    this.root.destroyAllChildren();
    this.buttons = [];
    this.isOpen = true;
    this.root.active = true;


    // 半透明遮罩 + 居中木牌
    const { card, g } = modalCard(this.root, 'pauseBg', 190, 680, 700, 790);

    icon(card, 'meterPause', 394, 795, 84);
    makeLabel(card, '已暂停', DESIGN_W / 2 + 56, 790, 72, PAL.primary, { lw: 12 });

    const defs: Array<{ label: string; primary?: boolean; accent?: boolean; action: () => void }> = [
      { label: '继续分拣', primary: true, action: cb.onResume },
    ];

    if (mode === 'relax') {
      defs.push({ label: `节奏：${relaxTierLabel}`, accent: true, action: cb.onSwitchRelaxTier });
      defs.push({ label: '结束整理', action: cb.onEndRelax });
    } else if (mode === 'daily') {
      defs.push({ label: '重开今日（同种子）', action: cb.onRestart });
      defs.push({ label: '返回每日爆单榜', action: cb.onExit });
    } else {
      defs.push({ label: '重开本关', action: cb.onRestart });
      defs.push({ label: '返回关卡列表', action: cb.onExit });
    }

    defs.forEach((item, i) => {
      const rect: Rect2D = { x: 290, y: 920 + i * 165, w: 500, h: 124 };
      const variant = item.primary ? 'primary' : item.accent ? 'accent' : 'secondary';
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, variant);
      makeLabel(card,
        item.label,
        rect.x + rect.w / 2,
        rect.y + rect.h / 2,
        38,
        item.primary || item.accent ? PAL.white : INK,
        { lw: item.primary || item.accent ? 8 : 0 },
      );
      this.buttons.push({ rect, action: item.action });
    });
  }

  close(): void {
    this.isOpen = false;
    this.root.active = false;
    this.root.destroyAllChildren();
    this.buttons = [];
  }

  /** 由 GameView 在同一按钮内松手后确认，弹窗空白区域不穿透。 */
  buttonAt(p: Point2D): OverlayButton | undefined {
    if (!this.isOpen) return undefined;
    return this.buttons.find(b => inRect(p, b.rect));
  }
}
