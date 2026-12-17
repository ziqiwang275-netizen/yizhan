import { icon } from './clay';
/**
 * 爆仓紧急复活弹窗（高转化激励广告位）：
 * 当挑战模式因溢出爆仓且本局尚有复活广告额度时弹出，
 * 清晰呈现「差 X 秒过关 / 复活清空传送带 + 送 6 秒喘息」，点击即可原地救场继续高分连击。
 */

import { Node } from 'cc';
import { REVIVE_BREATH_DURATION } from '../core/levels';
import { inRect, type Point2D, type Rect2D } from './coord';
import { DESIGN_W, modalBounds, type Frame } from './layout';
import {
  INK,
  OUTLINE,
  PAL,
  modalCard,
  badge,
  drawButtonPanel,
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

  constructor(parent: Node, private readonly frame: Frame) {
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


    // 深色半透明遮罩 + 居中醒目卡片
    const { k } = this.frame;
    const box = modalBounds(this.frame,354);
    const { card, g } = modalCard(this.root,'reviveBg',box,this.frame.height);

    // 顶部红色急件救场徽章
    badge(g, DESIGN_W / 2, box.y, 68, PAL.danger, { lw: OUTLINE, shadow: 6, light: '#FF9BA6' });
    icon(card, 'rushBolt', DESIGN_W / 2, box.y, 103);

    makeLabel(card, '爆仓啦！紧急救场？', DESIGN_W / 2, box.y+54*k, 22*k, PAL.danger, { lw: 10 });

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
    makeLabel(card, hookText, DESIGN_W / 2, box.y+94*k, Math.floor(Math.min(14*k,(box.w-28*k)/hookText.length)), INK);

    // 复活福利白卡
    panel(g, box.x+21*k, box.y+116*k, box.w-42*k, 82*k, {
      fill: PAL.white,
      shade: '#E6F1FA',
      r: 24,
      lw: 5,
      shadow: 5,
    });
    makeLabel(card, '复活立刻获得 3 重救命增益：', DESIGN_W / 2, box.y+131*k, 12*k, PAL.skyDark);
    makeLabel(card, '🧹 清空传送带全部积压  ·  ❤️ 溢出归零', DESIGN_W / 2, box.y+157*k, 12*k, INK);
    makeLabel(card,
      `⏸ 赠送 ${REVIVE_BREATH_DURATION} 秒喘息暂停（保留当前分数与连击）`,
      DESIGN_W / 2,
      box.y+181*k,
      11*k,
      PAL.secondaryDark,
    );

    // 主按钮：看广告复活（高对比高亮）
    const reviveRect: Rect2D = { x:box.x+19*k, y:box.y+219*k, w:box.w-38*k, h:54*k };
    drawButtonPanel(g, reviveRect.x, reviveRect.y, reviveRect.w, reviveRect.h, 'primary');
    makeLabel(card, '📺 看广告立即复活', DESIGN_W / 2, reviveRect.y + 17*k, 16*k, PAL.white, { lw: 9 });
    makeLabel(card, '免费继续本局（每局限 1 次）', DESIGN_W / 2, reviveRect.y + 37*k, 12*k, '#FFE9DA');
    this.buttons.push({ rect: reviveRect, action: cb.onRevive });

    // 次按钮：放弃本局
    const quitRect: Rect2D = { x:reviveRect.x, y:box.y+285*k, w:reviveRect.w, h:48*k };
    drawButtonPanel(g, quitRect.x, quitRect.y, quitRect.w, quitRect.h, 'secondary');
    makeLabel(card, '放弃，进入结算', DESIGN_W / 2, quitRect.y + 24*k, 16*k, PAL.inkSoft);
    this.buttons.push({ rect: quitRect, action: cb.onGiveUp });
  }

  close(): void {
    this.isOpen = false;
    this.root.active = false;
    this.root.destroyAllChildren();
    this.buttons = [];
  }

  buttonAt(p: Point2D): OverlayButton | undefined {
    if (!this.isOpen) return undefined;
    return this.buttons.find(b => inRect(p, b.rect));
  }
}
