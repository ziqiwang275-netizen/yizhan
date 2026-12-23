import { test } from 'node:test';
import assert from 'node:assert/strict';
import { miniGameHost, reportTapHomeReady } from '../assets/scripts/platform/miniGameHost';
import { resolveWechatFont } from '../assets/scripts/platform/wechatFont';
import { requestTapRewarded, rewardedAdsEnabled, RunAdQuota } from '../assets/scripts/platform/ad';

test('TapTap 窗口和字体优先使用原生宿主，微信与无宿主保持原行为', (t) => {
  const env = globalThis as { tap?: unknown; wx?: unknown };
  t.after(() => { delete env.tap; delete env.wx; });
  assert.equal(miniGameHost(), undefined);
  const wechat = { getSystemInfoSync: () => ({}) };
  env.wx = wechat;
  env.tap = () => {};
  assert.equal(miniGameHost(), wechat);
  const native = {
    getWindowInfo: () => ({ windowWidth: 390 }),
    env: { USER_DATA_PATH: 'local' },
    getFileSystemManager: () => ({ copyFileSync() {} }),
    loadFont: () => 'Round',
  };
  env.tap = native;
  assert.equal(miniGameHost(), native);
  assert.equal(resolveWechatFont('round', 'Arial', 'round.ttf').family, 'Round');
  delete env.tap;
  assert.equal(miniGameHost(), wechat);
});

test('TapTap 默认不展示广告，未配置位置不调用 SDK，不占用奖励额度', async () => {
  const quota = new RunAdQuota();
  const before = quota.remainingTotal();
  assert.equal(rewardedAdsEnabled(), false);
  let calls = 0;
  for (const placement of ['revive', 'double', 'prop'] as const) {
    assert.equal((await requestTapRewarded(placement)).reason, 'unavailable');
    const result = await requestTapRewarded(placement, {
      adUnitIds: { revive: ' ' },
      async show() { calls++; return { isEnded: true }; },
    });
    assert.equal(result.reason, 'unavailable');
    assert.equal(quota.consume(placement).ok, false);
  }
  assert.equal(calls, 0);
  assert.equal(quota.remainingTotal(), before);
});

test('TapTap 预留接口只接受完整观看回调，取消或加载失败不发奖', async () => {
  const adUnitIds = { prop: 'test-prop', revive: 'test-revive', double: 'test-double' };
  for (const placement of ['revive', 'double', 'prop'] as const) {
    const result = await requestTapRewarded(placement, {
      adUnitIds, async show(id) { return { isEnded: id === adUnitIds[placement] }; },
    });
    assert.deepEqual(result, { completed: true, mock: false });
  }
  const cancel = await requestTapRewarded('double', { adUnitIds, async show() { return { isEnded: false }; } });
  assert.deepEqual(cancel, { completed: false, mock: false, reason: 'cancelled' });
  const failed = await requestTapRewarded('prop', { adUnitIds, async show() { throw Error('offline'); } });
  assert.deepEqual(failed, { completed: false, mock: false, reason: 'unavailable' });
  assert.equal(rewardedAdsEnabled(), false);
});

test('仅 TapTap 启动计时生效，首页可交互只报一次，宿主异常不影响游戏', (t) => {
  const env = globalThis as { tap?: unknown; wx?: unknown; __yizhanTapStart?: number };
  t.after(() => { delete env.tap; delete env.wx; delete env.__yizhanTapStart; });
  const reports: { sceneId: number; costTime: number }[] = [];
  env.wx = { reportScene: () => reports.push({sceneId: 0, costTime: 0}) };
  reportTapHomeReady();
  env.tap = { reportScene(event: typeof reports[number]) { reports.push(event); throw Error('unsupported'); } };
  reportTapHomeReady();
  assert.equal(reports.length, 0);
  env.__yizhanTapStart = Date.now() - 120;
  reportTapHomeReady();
  reportTapHomeReady();
  assert.equal(reports.length, 1);
  assert.equal(reports[0].sceneId, 7);
  assert.ok(reports[0].costTime >= 120);
  env.tap = {};
  env.__yizhanTapStart = Date.now();
  reportTapHomeReady();
  assert.equal(reports.length, 1);
});
