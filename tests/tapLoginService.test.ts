import assert from 'node:assert/strict';
import { type Server } from 'node:http';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { test, type TestContext } from 'node:test';
import { createTapLogin } from '../assets/scripts/platform/tapLogin';
import { type TapHost } from '../assets/scripts/platform/miniGameHost';

const { createLoginServer } = require(resolve('server/taptap-login.cjs'));

async function local(t: TestContext) {
  let time = 0;
  const calls: URL[] = [];
  const fixture = { errcode: 0, openid: 'fixture-user', session_key: 'fixture-key' };
  const replies: Record<string, object> = {
    jscode2session: fixture,
    'stable-token': { errcode: 0, access_token: 'fixture-access', expires_in: 7200 },
    checksession: { errcode: 0 },
  };
  const server: Server = createLoginServer({
    appid: 'fixture-app', secret: 'fixture-secret', now: () => time,
    request: async (url: string, options: RequestInit) => {
      const target = new URL(url);
      calls.push(target);
      assert.equal(target.origin, 'https://cloud-miniapp.tapapis.cn');
      assert.equal(options.redirect, 'error');
      if (target.pathname.endsWith('/stable-token')) {
        assert.equal(options.method, 'POST');
        assert.deepEqual(JSON.parse(String(options.body)), {
          appid: 'fixture-app', secret: 'fixture-secret', grant_type: 'client_credential', force_refresh: false,
        });
      }
      const reply = replies[target.pathname.split('/').pop()!];
      if (reply instanceof Error) throw reply;
      return Response.json(reply);
    },
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); });
  const address = server.address();
  assert(address && typeof address === 'object');
  const origin = 'http://127.0.0.1:' + address.port;
  async function post(path: string, data: object, token?: string) {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (token) headers.authorization = 'Bearer ' + token;
    const response = await fetch(origin + path, { method: 'POST', headers, body: JSON.stringify(data) });
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const text = await response.text();
    assert(!text.includes('fixture-'));
    return { status: response.status, data: JSON.parse(text) };
  }
  return {
    origin, calls, replies, advance: (ms: number) => { time += ms; },
    login: (code: string) => post('/taptap/login', { code }),
    check: (token?: string) => post('/taptap/session', {}, token),
  };
}

test('本地 HTTP 兑换仅返回随机令牌，复查会话时复用平台调用凭据', async t => {
  const { login, check, calls, advance } = await local(t);
  const result = await login('fixture-1+/=');
  assert.equal(result.status, 200);
  assert.deepEqual(Object.keys(result.data), ['token']);
  const token = result.data.token;
  assert(/^[0-9a-f]{64}$/.test(token));
  assert.equal(calls[0].pathname, '/auth/v1/jscode2session');
  assert.equal(calls[0].searchParams.get('js_code'), 'fixture-1+/=');
  assert.equal(calls[0].searchParams.get('grant_type'), 'authorization_code');
  assert.equal(calls[0].searchParams.get('appid'), 'fixture-app');
  assert.equal(calls[0].searchParams.get('secret'), 'fixture-secret');
  assert.equal((await check()).status, 401);
  assert.equal((await check('0'.repeat(64))).status, 401);
  for (const response of await Promise.all([check(token), check(token)])) {
    assert.deepEqual(response, { status: 200, data: { valid: true } });
  }
  assert.equal(calls.filter(c => c.pathname.endsWith('/stable-token')).length, 1);
  const query = calls.at(-1)!.searchParams;
  assert.equal(query.get('openid'), 'fixture-user');
  assert.equal(query.get('access_token'), 'fixture-access');
  assert.equal(query.get('sig_method'), 'hmac_sha256');
  assert(/^[0-9a-f]{64}$/.test(query.get('signature')!));
  advance(3600000);
  assert.equal((await check(token)).status, 401);
  assert.equal(calls.length, 4);
});

test('错误、过期凭证和上游异常均不签发令牌或泄漏原始错误', async t => {
  const { login, calls, replies } = await local(t);
  assert.equal((await login(' ')).status, 400);
  assert.equal((await login('x'.repeat(5000))).status, 413);
  assert.equal(calls.length, 0);
  for (const [reply, status] of [
    [{ errcode: 1040029, errmsg: 'fixture-invalid' }, 401],
    [{ errcode: 0, openid: 'fixture-user' }, 502],
    [{ errcode: -1, errmsg: 'fixture-secret' }, 502],
    [new Error('fixture-upstream'), 502],
  ] as const) {
    replies.jscode2session = reply;
    assert.deepEqual(await login('fixture-fail'), { status, data: { valid: false } });
  }
});

test('同用户重新登录或平台判定失效后旧令牌不能再用', async t => {
  const { login, check, replies } = await local(t);
  const a = await login('fixture-a');
  const b = await login('fixture-b');
  assert(a.data.token !== b.data.token);
  assert.equal((await check(a.data.token)).status, 401);
  replies.checksession = { errcode: 1087009 };
  assert.equal((await check(b.data.token)).status, 401);
  replies.checksession = { errcode: 0 };
  assert.equal((await check(b.data.token)).status, 401);
});

test('小游戏通过 HTTP 登录，服务端判定失效后只换一次新码，微信不请求', async t => {
  const { origin, calls, replies } = await local(t);
  const env = globalThis as { tap?: TapHost; wx?: TapHost; __yizhanTapLoginOrigin?: string };
  t.after(() => { delete env.tap; delete env.wx; delete env.__yizhanTapLoginOrigin; });
  let attempts = 0;
  env.__yizhanTapLoginOrigin = origin;
  env.wx = {
    login(o) { o.success({ code: 'fixture-' + (++attempts) }); },
    checkSession(o) { o.success(); },
    request(o) {
      assert.equal(new URL(o.url).origin, origin);
      fetch(o.url, { method: o.method, headers: o.header, body: JSON.stringify(o.data) })
        .then(async response => o.success({ statusCode: response.status, data: await response.json() as object }))
        .catch(() => o.fail());
    },
  };
  assert.equal(createTapLogin(), undefined);
  env.tap = env.wx;
  const client = createTapLogin()!;
  await client.refresh();
  assert.equal(client.state, 'authenticated');
  await client.refresh();
  assert.equal(attempts, 1);
  replies.checksession = { errcode: 1087009 };
  await Promise.all([client.refresh(), client.refresh()]);
  assert.equal(client.state, 'authenticated');
  assert.equal(attempts, 2);
  assert.equal(calls.filter(c => c.pathname.endsWith('/jscode2session')).length, 2);
  replies.jscode2session = { errcode: 1040029 };
  await client.refresh();
  assert.equal(client.state, 'unavailable');
  client.dispose();
});
