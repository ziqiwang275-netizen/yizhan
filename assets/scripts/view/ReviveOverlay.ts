/**
 * 爆仓紧急复活弹窗（高转化激励广告位）：
 * 当挑战模式因溢出爆仓且本局尚有复活广告额度时弹出，
 * 清晰呈现「差 X 秒过关 / 复活清空传送带 + 送 6 秒喘息」，点击即可原地救场继续高分连击。
 */

import { Node } from 'cc';
import { REVIVE_BREATH_DURATION } from '../core/levels';
import { inRect, type Point2D, type Rect2D } from './coord';
import { DESIGN_H, DESIGN_W } from './layout';
import {
  INK,
  OUTLINE,
  PAL,
  addGraphics,
  badge,
  drawButtonPanel,
  fillRect,
  makeLabel,
  makeNode,
  panel,
} from './style';

export interface ReviveCallbacks {
  onRevive: () => void;
  onGiveUp: () => void;
}

interface OverlayButton {
  rect: Rect2D;
  action: () => void;
}

export class ReviveOverlay {
  readonly root: Node;
  private buttons: OverlayButton[] = [];
  private isOpen = false;

  constructor(parent: Node) {
    this.root = makeNode('reviveOverlay', parent);
    this.root.active = false;
  }

  get visible(): boolean {
    return this.isOpen;
  }

  open(timeLeftSec: number, score: number, targetScore: number, cb: ReviveCallbacks, isDaily = false): void {
    this.root.destroyAllChildren();
    this.buttons = [];
    this.isOpen = true;
    this.root.active = true;

    const gNode = makeNode('reviveBg', this.root);
    const g = addGraphics(gNode, DESIGN_W, DESIGN_H);

    // 深色半透明遮罩 + 居中醒目卡片
    fillRect(g, 0, 0, DESIGN_W, DESIGN_H, '#161C2A', 180);
    panel(g, 110, 620, 860, 890, {
      fill: PAL.cream,
      shade: '#EEDEC8',
      light: PAL.white,
      r: 36,
      lw: 7,
      shadow: 14,
      gloss: true,
    });

    // 顶部红色急件救场徽章
    badge(g, DESIGN_W / 2, 620, 68, PAL.danger, { lw: OUTLINE, shadow: 6, light: '#FF9BA6' });
    makeLabel(this.root, '⚡', DESIGN_W / 2, 622, 64, PAL.gold, { lw: 6 });

    makeLabel(this.root, '爆仓啦！紧急救场？', DESIGN_W / 2, 756, 58, PAL.danger, { lw: 10 });

    let hookText: string;
    if (isDaily) {
      hookText = `当前已斩获 ${score} 分！复活清带继续冲今日爆单榜！`;
    } else {
      const remain = Math.max(1, Math.ceil(timeLeftSec));
      const bLine = Math.round(targetScore * 0.6);
      const gap = Math.max(0, bLine - score);
      hookText =
        gap === 0
          ? `分数已达过关线！再坚持 ${remain} 秒就能通关！`
          : `再撑 ${remain} 秒（还差 ${gap} 分过关），现在放弃太可惜！`;
    }
    makeLabel(this.root, hookText, DESIGN_W / 2, 846, 30, INK);

    // 复活福利白卡
    panel(g, 176, 906, 728, 198, {
      fill: PAL.white,
      shade: '#E6F1FA',
      r: 24,
      lw: 5,
      shadow: 5,
    });
    makeLabel(this.root, '复活立刻获得 3 重救命增益：', DESIGN_W / 2, 954, 28, PAL.skyDark);
    makeLabel(this.root, '🧹 清空传送带全部积压  ·  ❤️ 溢出归零', DESIGN_W / 2, 1006, 28, INK);
    makeLabel(
      this.root,
      `⏸ 赠送 ${REVIVE_BREATH_DURATION} 秒喘息暂停（保留当前分数与连击）`,
      DESIGN_W / 2,
      1058,
      28,
      PAL.secondaryDark,
    );

    // 主按钮：看广告复活（高对比高亮）
    const reviveRect: Rect2D = { x: 190, y: 1158, w: 700, h: 142 };
    drawButtonPanel(g, reviveRect.x, reviveRect.y, reviveRect.w, reviveRect.h, 'primary');
    makeLabel(this.root, '📺 看广告立即复活', DESIGN_W / 2, reviveRect.y + 52, 42, PAL.white, { lw: 9 });
    makeLabel(this.root, '免费继续本局（每局限 1 次）', DESIGN_W / 2, reviveRect.y + 106, 24, '#FFE9DA');
    this.buttons.push({ rect: reviveRect, action: cb.onRevive });

    // 次按钮：放弃本局
    const quitRect: Rect2D = { x: 310, y: 1344, w: 460, h: 102 };
    drawButtonPanel(g, quitRect.x, quitRect.y, quitRect.w, quitRect.h, 'secondary');
    makeLabel(this.root, '放弃，进入结算', DESIGN_W / 2, quitRect.y + 51, 32, PAL.inkSoft);
    this.buttons.push({ rect: quitRect, action: cb.onGiveUp });
  }

  close(): void {
    this.isOpen = false;
    this.root.active = false;
    this.root.destroyAllChildren();
    this.buttons = [];
  }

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
