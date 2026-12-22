import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTapLogin, TapLogin } from '../assets/scripts/platform/tapLogin';
import type { TapHost } from '../assets/scripts/platform/miniGameHost';

type LoginOptions = Parameters<NonNullable<TapHost['login']>>[0];

test('微信和无宿主环境不调用同名登录接口，双宿主只用 tap', async t => {
  const env = globalThis as { tap?: TapHost; wx?: TapHost };
  t.after(() => { delete env.tap; delete env.wx; });
  let wxCalls = 0;
  assert.equal(createTapLogin(), undefined);
  env.wx = { login() { wxCalls++; } };
  assert.equal(createTapLogin(), undefined);
  env.tap = {};
  assert.equal(createTapLogin(), undefined);
  env.tap = { login(options) { options.success({ code: 'fixture' }); } };
  const login = createTapLogin();
  await login?.refresh();
  assert.equal(login?.state, 'credential');
  assert.equal(wxCalls, 0);
});

test('首次取凭证，返回前台先检查会话，失效后只重登一次', async () => {
  let valid = true;
  const calls: string[] = [];
  const native: TapHost = {
    login(options) {
      assert.equal(this, native);
      calls.push('login');
      options.success({ code: 'fixture' });
    },
    checkSession(options) {
      assert.equal(this, native);
      calls.push('check');
      if (valid) options.success();
      else options.fail();
    },
  };
  const login = new TapLogin(native);
  await login.refresh();
  await login.refresh();
  valid = false;
  await Promise.all([login.refresh(), login.refresh()]);
  assert.deepEqual(calls, ['login', 'check', 'check', 'login']);
  assert.equal(login.state, 'credential');
  assert(!JSON.stringify(login).includes('fixture'));
});

test('空凭证、SDK 异常与失败均不视为登录成功，下一次前台可重试', async () => {
  for (const fail of [
    (o: LoginOptions) => o.success({ code: '  ' }),
    (o: LoginOptions) => o.fail(),
    () => { throw Error('offline'); },
  ]) {
    const host: TapHost = { login: fail };
    const login = new TapLogin(host);
    await login.refresh();
    assert.equal(login.state, 'unavailable');
    host.login = o => o.success({ code: 'fixture' });
    await login.refresh();
    assert.equal(login.state, 'credential');
  }
});

test('超时释放请求，忽略迟到和重复的凭证回调', async () => {
  const callbacks: LoginOptions[] = [];
  const login = new TapLogin({ login(o) { callbacks.push(o); } }, undefined, 10);
  await Promise.all([login.refresh(), login.refresh()]);
  assert.equal(callbacks.length, 1);
  assert.equal(login.state, 'unavailable');
  const retry = login.refresh();
  callbacks[0].success({ code: 'late' });
  callbacks[1].fail();
  callbacks[1].success({ code: 'duplicate' });
  await retry;
  assert.equal(login.state, 'unavailable');
});

test('组件销毁后取消等待，失效回调也不能重新登录', async () => {
  let calls = 0;
  let expired!: () => void;
  const login = new TapLogin({
    login(o) { calls++; o.success({ code: 'fixture' }); },
    checkSession(o) { expired = o.fail; },
  });
  await login.refresh();
  const check = login.refresh();
  login.dispose();
  expired();
  await check;
  await login.refresh();
  assert.equal(login.state, 'disposed');
  assert.equal(calls, 1);
});

test('模拟服务端只兑换一次，每次失败都重新取码，检查会话不能替代兑换', async () => {
  let requests = 0;
  const exchanges: string[] = [];
  const login = new TapLogin({
    login(o) {
      o.success({ code: 'fixture-' + (++requests) });
      o.success({ code: 'duplicate' });
    },
    checkSession(o) { o.success(); },
  }, async code => {
    exchanges.push(code);
    if (exchanges.length === 1) throw Error('offline');
    return exchanges.length === 3 ? async () => true : undefined;
  });
  await login.refresh();
  assert.equal(login.state, 'unavailable');
  await login.refresh();
  assert.equal(login.state, 'unavailable');
  await Promise.all([login.refresh(), login.refresh()]);
  assert.equal(login.state, 'authenticated');
  await login.refresh();
  assert.deepEqual(exchanges, ['fixture-1', 'fixture-2', 'fixture-3']);
  assert.equal(login.state, 'authenticated');
});

test('模拟兑换中销毁组件，迟到的成功结果不能恢复登录态', async () => {
  let resolve!: (result: () => Promise<boolean>) => void;
  const login = new TapLogin({ login(o) { o.success({ code: 'fixture' }); } },
    () => new Promise<() => Promise<boolean>>(done => { resolve = done; }));
  const request = login.refresh();
  await Promise.resolve();
  login.dispose();
  resolve(async () => true);
  await request;
  assert.equal(login.state, 'disposed');
});
