import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MOCK_AD_BACKEND, RunAdQuota, setAdBackend } from '../assets/scripts/platform/ad';
import {
  APP_ROOT_OFFSET,
  inRect,
  toLocalPoint,
  toLocalRect,
  uiLocationToDesign,
} from '../assets/scripts/view/coord';
import {
  DESIGN_H,
  DESIGN_W,
  FUNC_TOP,
  HUD_H,
  PAUSE_BUTTON_RECT,
  propButtons,
} from '../assets/scripts/view/layout';

describe('坐标系换算（coord.ts）', () => {
  it('AppRoot 偏移将居中 Canvas 左上角映射为设计稿原点 (0,0)', () => {
    assert.equal(APP_ROOT_OFFSET.x, -DESIGN_W / 2);
    assert.equal(APP_ROOT_OFFSET.y, DESIGN_H / 2);
  });

  it('toLocalPoint 满足任意层级线性叠加（不产生嵌套偏移）', () => {
    const parent = toLocalPoint(100, 702);
    const child = toLocalPoint(50, 120);
    const combinedX = parent.x + child.x;
    const combinedY = parent.y + child.y;
    const direct = toLocalPoint(150, 822);
    assert.equal(combinedX, direct.x);
    assert.equal(combinedY, direct.y);
  });

  it('toLocalRect 正确把设计稿左上角矩形转为 Cocos 左下角矩形', () => {
    // 顶部在 y=100、高 200 的矩形：底边在 y=300
    const r = toLocalRect(40, 100, 300, 200);
    assert.equal(r.x, 40);
    assert.equal(r.y, -300);
    assert.equal(r.w, 300);
    assert.equal(r.h, 200);
    // Cocos 向上延伸 h 后顶边为 -100（对应设计稿 y=100）
    assert.equal(r.y + r.h, -100);
  });

  it('uiLocationToDesign 在标准 1080×2340 下正确翻转 Y 轴', () => {
    // 屏幕左上角 (0, 2340) → 设计稿 (0, 0)
    assert.deepEqual(uiLocationToDesign(0, DESIGN_H), { x: 0, y: 0 });
    // 屏幕右下角 (1080, 0) → 设计稿 (1080, 2340)
    assert.deepEqual(uiLocationToDesign(DESIGN_W, 0), { x: DESIGN_W, y: DESIGN_H });
    // 屏幕中心 → 设计稿中心
    assert.deepEqual(uiLocationToDesign(540, 1170), { x: 540, y: 1170 });
  });

  it('uiLocationToDesign 在宽屏留白 (1400×2340) 下精准扣除左右留白', () => {
    // 左右各留白 160px
    assert.deepEqual(uiLocationToDesign(160, 2340, 1400, 2340), { x: 0, y: 0 });
    assert.deepEqual(uiLocationToDesign(1240, 0, 1400, 2340), { x: 1080, y: 2340 });
  });

  it('热区矩形校验：暂停按钮在 HUD 内、道具按钮在功能区内', () => {
    assert.ok(PAUSE_BUTTON_RECT.y + PAUSE_BUTTON_RECT.h < HUD_H);
    assert.equal(inRect({ x: 1000, y: 60 }, PAUSE_BUTTON_RECT), true);
    assert.equal(inRect({ x: 100, y: 60 }, PAUSE_BUTTON_RECT), false);

    const btns = propButtons();
    assert.equal(btns.length, 3);
    for (const b of btns) {
      assert.ok(b.y >= FUNC_TOP);
      assert.ok(b.x >= 0 && b.x + b.w <= DESIGN_W);
    }
  });
});

describe('激励广告单局额度池（platform/ad.ts）', () => {
  it('共享总上限 3 次、道具子上限 2 次，且取消播放不扣额度', () => {
    setAdBackend(MOCK_AD_BACKEND);
    const quota = new RunAdQuota();
    assert.equal(quota.remainingTotal(), 3);
    assert.equal(quota.remainingFor('prop'), 2);

    assert.equal(quota.consume('prop').ok, true);
    assert.equal(quota.consume('prop').ok, true);
    // 第 3 次道具广告被子上限拦截
    const thirdProp = quota.consume('prop');
    assert.equal(thirdProp.ok, false);
    assert.equal(thirdProp.reason, 'quota_exceeded');
    // 但总池还剩 1 次可用于复活
    assert.equal(quota.remainingTotal(), 1);
    assert.equal(quota.consume('revive').ok, true);
    assert.equal(quota.remainingTotal(), 0);
    assert.equal(quota.consume('double').ok, false);

    // 取消广告不扣次数
    quota.reset();
    setAdBackend({
      isMock: false,
      showRewarded: () => ({ completed: false, mock: false, reason: 'cancelled' }),
    });
    const cancelled = quota.consume('prop');
    assert.equal(cancelled.ok, false);
    assert.equal(cancelled.reason, 'cancelled');
    assert.equal(quota.remainingTotal(), 3);

    setAdBackend(MOCK_AD_BACKEND);
  });
});
