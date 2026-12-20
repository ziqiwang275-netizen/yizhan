import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getAdBackend, MOCK_AD_BACKEND, rewardedAdsEnabled, RunAdQuota, setAdBackend } from '../assets/scripts/platform/ad';
import {
  APP_ROOT_OFFSET,
  chainCalloutFor,
  comboMilestoneFor,
  comboPulseScale,
  grabPopScale,
  inRect,
  propBadgeInfo,
  slamBannerCurve,
  squashStretchScale,
  stageIntroCallout,
  toLocalPoint,
  toLocalRect,
  uiLocationToDesign,
} from '../assets/scripts/view/coord';
import {
  DESIGN_H,
  DESIGN_W,
  makeFrame,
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
    const f = makeFrame(390,845);
    const pause = f.pause;
    assert.ok(pause.y >= f.nav && pause.y+pause.h < f.nav+f.hud);
    assert.ok(inRect({x:pause.x,y:pause.y},pause));
    assert.ok(!inRect({x:pause.x+pause.w,y:pause.y},pause));
    assert.ok(!inRect({x:pause.x,y:pause.y+pause.h},pause));
    assert.equal(f.props.length, 1);
    setAdBackend(MOCK_AD_BACKEND);
    const mockProps = makeFrame(390,845).props;
    setAdBackend(null);
    assert.deepEqual(mockProps.map(b=>b.key), ['breath','clear','helper']);
    for (const b of [...f.props,...mockProps]) {
      assert.ok(b.y >= f.shelfEnd && b.y+b.h <= f.bottom);
      assert.ok(b.x >= 0 && b.x + b.w <= DESIGN_W);
    }
  });
});

describe('激励广告单局额度池（platform/ad.ts）', () => {
  it('默认关闭广告，三个入口均不可用，重新开局和取消注入也不回退到模拟发奖', () => {
    const quota = new RunAdQuota();
    const checkDisabled = () => {
      assert.equal(rewardedAdsEnabled(), false);
      assert.equal(quota.remainingTotal(), 0);
      for (const key of ['prop','revive','double'] as const) {
        assert.equal(quota.canUse(key), false);
        assert.equal(getAdBackend().showRewarded(key).completed, false);
        assert.deepEqual(quota.consume(key), {ok:false, mock:false, reason:'unavailable'});
      }
    };
    checkDisabled();
    setAdBackend(MOCK_AD_BACKEND);
    assert.equal(quota.canUse('revive'), true);
    setAdBackend(null);
    quota.reset();
    checkDisabled();
  });

  it('无广告道具栏仅保留居中的喘息触点，非广告获取方式不变', () => {
    for (const [w,h] of [[360,640],[390,844],[430,932],[360,840]]) {
      const {props,k} = makeFrame(w,h);
      assert.deepEqual(props.map(p=>p.key), ['breath']);
      assert.ok(Math.abs(props[0].x*2+props[0].w-DESIGN_W)<.001);
      assert.ok(props[0].h>=44*k);
    }
    assert.equal(propBadgeInfo('breath',2,1,true,false).mode,'direct_stock');
    assert.equal(propBadgeInfo('breath',2,0,true,false).mode,'direct_free');
    assert.equal(propBadgeInfo('breath',1,0,false,false).mode,'praise');
    for(const key of ['clear','helper'] as const) assert.equal(propBadgeInfo(key,1,0,false,false).mode,'empty');
  });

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

    setAdBackend(null);
  });
});

describe('Q 弹压扁回弹与抓起弹性曲线（view/coord.ts）', () => {
  it('squashStretchScale 依次经历压扁、过冲拉长并最终收敛到 (1, 1)', () => {
    // 压扁峰值阶段（t ≈ 0.24 → age = 0.067s）
    const squashed = squashStretchScale(0.067, 0.28, 1);
    assert.equal(squashed.done, false);
    assert.ok(squashed.sx > 1.2, `压扁时横向应拉宽，实际 ${squashed.sx}`);
    assert.ok(squashed.sy < 0.8, `压扁时纵向应压低，实际 ${squashed.sy}`);

    // 过冲拉长阶段（t ≈ 0.58 → age = 0.165s）
    const stretched = squashStretchScale(0.165, 0.28, 1);
    assert.equal(stretched.done, false);
    assert.ok(stretched.sx < 0.96, `回弹时横向应收窄，实际 ${stretched.sx}`);
    assert.ok(stretched.sy > 1.08, `回弹时纵向应拉长，实际 ${stretched.sy}`);

    // 动画结束后精确归位
    const end = squashStretchScale(0.3, 0.28, 1);
    assert.deepEqual(end, { sx: 1, sy: 1, done: true });

    // 同列轻度共振（amp=0.35）幅度小于主落位
    const ripple = squashStretchScale(0.067, 0.28, 0.35);
    assert.ok(ripple.sx > 1 && ripple.sx < squashed.sx);
    assert.ok(ripple.sy < 1 && ripple.sy > squashed.sy);
  });

  it('grabPopScale 在抓起瞬间弹性弹出并稳定在 1.07', () => {
    const mid = grabPopScale(0.08, 0.16);
    assert.ok(mid.sy > 1.12, '抓起中段应略微向上弹长');
    const steady = grabPopScale(0.2, 0.16);
    assert.deepEqual(steady, { sx: 1.07, sy: 1.07 });
  });
});

describe('街机连包大字呼号与连击里程碑斩击（view/coord.ts）', () => {
  it('chainCalloutFor 正确映射 DOUBLE / TRIPLE / QUADRA / UNSTOPPABLE 与 VIP JACKPOT', () => {
    assert.equal(chainCalloutFor(1, false), null);
    assert.equal(chainCalloutFor(1, true)?.headline, 'VIP JACKPOT!');
    assert.equal(chainCalloutFor(2, false)?.headline, 'DOUBLE!');
    assert.equal(chainCalloutFor(3, false)?.headline, 'TRIPLE!');
    assert.equal(chainCalloutFor(4, false)?.headline, 'QUADRA!');
    assert.equal(chainCalloutFor(5, false)?.headline, 'UNSTOPPABLE!');
    assert.equal(chainCalloutFor(8, true)?.headline, 'UNSTOPPABLE!');
  });

  it('comboMilestoneFor 仅在 10 / 20 / 30 / 50 / 75 / 100 等里程碑触发', () => {
    assert.equal(comboMilestoneFor(9), null);
    assert.equal(comboMilestoneFor(10)?.headline, '10 COMBO!');
    assert.equal(comboMilestoneFor(15), null);
    assert.equal(comboMilestoneFor(20)?.headline, '20 ON FIRE!');
    assert.equal(comboMilestoneFor(30)?.headline, '30 LEGENDARY!');
    assert.equal(comboMilestoneFor(50)?.headline, '50 GODLIKE!');
    assert.equal(comboMilestoneFor(75)?.headline, '75 GODLIKE!');
    assert.equal(comboMilestoneFor(100)?.headline, '100 GODLIKE!');
    assert.equal(comboMilestoneFor(101), null);
  });

  it('slamBannerCurve 与 comboPulseScale 满足砸屏、扫光、淡出与脉冲收敛', () => {
    const start = slamBannerCurve(0.01, 1.0);
    assert.equal(start.done, false);
    assert.ok(start.scale > 1.7, `起手应从大缩放砸落，实际 ${start.scale}`);

    const hold = slamBannerCurve(0.4, 1.0);
    assert.equal(hold.scale, 1.0);
    assert.equal(hold.alpha, 1);
    assert.ok(hold.sweep > 0 && hold.sweep < 1, '停留期应处于横向扫光进程中');

    const fade = slamBannerCurve(0.9, 1.0);
    assert.ok(fade.alpha < 0.7 && fade.liftY > 0, '尾段应上浮淡出');

    const end = slamBannerCurve(1.05, 1.0);
    assert.equal(end.done, true);
    assert.equal(end.alpha, 0);

    // HUD 连击脉冲
    assert.ok(comboPulseScale(0.12, 0.28) > 1.25, '中段脉冲应明显放大');
    assert.equal(comboPulseScale(0.35, 0.28), 1);
  });
});

describe('道具角标一键直放状态与 Rush/Boss 开场横幅（view/coord.ts）', () => {
  it('propBadgeInfo 准确区分库存直放、今日免费直放、看广告与次数用尽', () => {
    const stock = propBadgeInfo('breath', 2, 3, true, true);
    assert.equal(stock.mode, 'direct_stock');
    assert.equal(stock.text, '×3');

    const free = propBadgeInfo('breath', 2, 0, true, true);
    assert.equal(free.mode, 'direct_free');
    assert.equal(free.text, '免');

    const adBreath = propBadgeInfo('breath', 1, 0, false, true);
    assert.equal(adBreath.mode, 'ad');
    assert.equal(adBreath.text, '📺');

    const adClear = propBadgeInfo('clear', 1, 5, true, true);
    assert.equal(adClear.mode, 'ad');
    assert.equal(adClear.text, '📺');

    const empty = propBadgeInfo('helper', 0, 5, true, true);
    assert.equal(empty.mode, 'empty');
    assert.equal(empty.text, '0');
  });

  it('stageIntroCallout 为 Rush / Boss / Final Boss 返回专属开场横幅，普通关与教学关返回 null', () => {
    assert.equal(stageIntroCallout(1, 1, 'tutorial'), null);
    assert.equal(stageIntroCallout(11, 2, 'normal'), null);

    const rush = stageIntroCallout(15, 2, 'rush');
    assert.equal(rush?.headline, 'RUSH HOUR!');

    const boss = stageIntroCallout(20, 2, 'boss');
    assert.equal(boss?.headline, 'BOSS STAGE!');

    const finalBoss = stageIntroCallout(99, 10, 'boss');
    assert.equal(finalBoss?.headline, 'FINAL BOSS!');
  });
});
