/**
 * 局内暂停弹窗（支持挑战模式 / 解压模式差异化操作）。
 *
 * - 挑战模式：继续 / 重开本关 / 返回选关
 * - 解压模式：继续 / 节奏档位切换（悠闲 → 舒缓 → 轻快）/ 结束整理
 */

import { Node } from 'cc';
import type { Mode } from '../core/types';
import { inRect, type Point2D, type Rect2D } from './coord';
import { DESIGN_H, DESIGN_W } from './layout';
import {
  INK,
  PAL,
  addGraphics,
  drawButtonPanel,
  fillRect,
  makeLabel,
  makeNode,
  panel,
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

    const gNode = makeNode('pauseBg', this.root);
    const g = addGraphics(gNode, DESIGN_W, DESIGN_H);

    // 半透明遮罩 + 居中木牌
    fillRect(g, 0, 0, DESIGN_W, DESIGN_H, '#2B1C12', 165);
    panel(g, 190, 680, 700, 790, {
      fill: PAL.cream,
      shade: '#EEDCC6',
      r: 32,
      lw: 7,
      shadow: 12,
    });

    makeLabel(this.root, '已暂停', DESIGN_W / 2, 790, 82, PAL.primary, { lw: 14 });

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
      makeLabel(
        this.root,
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

  /** 消费弹窗内点击；弹窗打开时恒返回 true 阻止穿透到局内。 */
  handleTap(p: Point2D): boolean {
    if (!this.isOpen) return false;
    for (const b of this.buttons) {
      if (inRect(p, b.rect)) {
        b.action();
        return true;
      }
    }
    return true;
  }
}
