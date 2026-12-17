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
import { DESIGN_W, modalBounds, type Frame } from './layout';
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

  constructor(parent: Node, private readonly frame: Frame) {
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
    const { k } = this.frame;
    const box = modalBounds(this.frame,306);
    const { card, g } = modalCard(this.root,'pauseBg',box,this.frame.height);
    icon(card, 'meterPause', 540-52*k, box.y+53*k, 32*k);
    makeLabel(card, '已暂停', DESIGN_W/2+15*k, box.y+52*k, 24*k, PAL.primary, { lw: 8 });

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
      const rect: Rect2D = { x:box.x+25*k, y:box.y+(93+i*65)*k, w:box.w-50*k, h:54*k };
      const variant = item.primary ? 'primary' : item.accent ? 'accent' : 'secondary';
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, variant);
      makeLabel(card,
        item.label,
        rect.x + rect.w / 2,
        rect.y + rect.h / 2,
        Math.round(17*k),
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
