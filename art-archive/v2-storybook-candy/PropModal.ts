/**
 * 局内道具获取与使用确认弹窗（策划案 5.1 / 13.2）。
 *
 * 完整支持三种获取来源与额度校验：
 * 1. 喘息库存（每日免费 / 好评兑换累计）
 * 2. 每日免费领取（1 次/日）或好评兑换（50 好评/次）
 * 3. 激励视频获取（共享单局广告额度池，未接 SDK 时走 MockAdBackend 并明确标注）
 */

import { Node } from 'cc';
import { BREATH_PRICE, PROP_AD_LIMIT } from '../core/levels';
import type { PropKind } from '../core/types';
import { getAdBackend, type RunAdQuota } from '../platform/ad';
import { canClaimFreeBreath, type SaveData } from '../platform/storage';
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

export type PropAcquireMethod = 'stock' | 'free_daily' | 'praise' | 'ad';

export interface PropModalCallbacks {
  onConfirm: (kind: PropKind, method: PropAcquireMethod) => void;
  onCancel: () => void;
}

interface ModalButton {
  rect: Rect2D;
  disabled: boolean;
  action: () => void;
}

const PROP_META: Record<PropKind, { icon: string; name: string; desc: string }> = {
  breath: { icon: '⏸', name: '喘息', desc: '传送带暂停 10 秒，为你争取整理时间' },
  clear: { icon: '🧹', name: '清仓打包', desc: '点击指定非空货架，立即打包发货（计分、计链、可解冻）' },
  helper: { icon: '🤖', name: '帮手', desc: '接下来 3 件包裹自动正确上架（计分计连击）' },
};

export class PropModal {
  readonly root: Node;
  private buttons: ModalButton[] = [];
  private isOpen = false;

  constructor(parent: Node) {
    this.root = makeNode('propModal', parent);
    this.root.active = false;
  }

  get visible(): boolean {
    return this.isOpen;
  }

  open(
    kind: PropKind,
    remainingInRun: number,
    save: SaveData,
    adQuota: RunAdQuota,
    cb: PropModalCallbacks,
  ): void {
    this.root.destroyAllChildren();
    this.buttons = [];
    this.isOpen = true;
    this.root.active = true;

    const meta = PROP_META[kind];
    const gNode = makeNode('propModalBg', this.root);
    const g = addGraphics(gNode, DESIGN_W, DESIGN_H);

    // 暗色遮罩 + 居中卡片
    fillRect(g, 0, 0, DESIGN_W, DESIGN_H, '#2B1C12', 170);
    const cardY = 580;
    const cardH = kind === 'breath' ? 1020 : 790;
    panel(g, 130, cardY, 820, cardH, {
      fill: PAL.cream,
      shade: '#EEDCC6',
      r: 32,
      lw: 7,
      shadow: 12,
    });

    makeLabel(this.root, `${meta.icon}  ${meta.name}`, DESIGN_W / 2, cardY + 95, 64, PAL.primary, {
      lw: 12,
    });
    makeLabel(this.root, meta.desc, DESIGN_W / 2, cardY + 175, 28, INK);
    makeLabel(
      this.root,
      `本局剩余可用 ${remainingInRun} 次 · 当前好评 ${save.praise}`,
      DESIGN_W / 2,
      cardY + 230,
      26,
      PAL.inkSoft,
    );

    const options: Array<{
      label: string;
      variant: 'primary' | 'accent' | 'secondary' | 'disabled';
      disabled: boolean;
      action: () => void;
    }> = [];

    if (kind === 'breath') {
      if (save.breathStock > 0) {
        options.push({
          label: `使用库存（剩余 ${save.breathStock} 次）`,
          variant: 'accent',
          disabled: false,
          action: () => cb.onConfirm(kind, 'stock'),
        });
      } else if (canClaimFreeBreath(save)) {
        options.push({
          label: '领取今日免费喘息（1 次）',
          variant: 'accent',
          disabled: false,
          action: () => cb.onConfirm(kind, 'free_daily'),
        });
      }

      const canBuy = save.praise >= BREATH_PRICE;
      options.push({
        label: `好评兑换（消耗 ${BREATH_PRICE} 好评）`,
        variant: canBuy ? 'primary' : 'disabled',
        disabled: !canBuy,
        action: () => cb.onConfirm(kind, 'praise'),
      });
    }

    const adLeft = adQuota.remainingFor('prop');
    const adCan = adLeft > 0;
    const mockSuffix = getAdBackend().isMock ? ' · 模拟' : '';
    options.push({
      label: `激励视频获取（余 ${adLeft}/${PROP_AD_LIMIT}${mockSuffix}）`,
      variant: adCan ? 'primary' : 'disabled',
      disabled: !adCan,
      action: () => cb.onConfirm(kind, 'ad'),
    });

    options.push({
      label: '取消',
      variant: 'secondary',
      disabled: false,
      action: cb.onCancel,
    });

    let by = cardY + 295;
    for (const opt of options) {
      const rect: Rect2D = { x: 210, y: by, w: 660, h: 118 };
      drawButtonPanel(g, rect.x, rect.y, rect.w, rect.h, opt.variant);
      const textFill = opt.disabled
        ? '#A79C90'
        : opt.variant === 'primary' || opt.variant === 'accent'
          ? PAL.white
          : INK;
      makeLabel(this.root, opt.label, rect.x + rect.w / 2, rect.y + rect.h / 2, 34, textFill, {
        lw: opt.variant === 'primary' || opt.variant === 'accent' ? 7 : 0,
      });
      this.buttons.push({ rect, disabled: opt.disabled, action: opt.action });
      by += 148;
    }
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
        if (!b.disabled) b.action();
        return true;
      }
    }
    return true;
  }
}
