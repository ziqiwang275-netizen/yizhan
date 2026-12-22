import { tapHost, type TapHost, type TapLoginResponse } from './miniGameHost';

const TIMEOUT_MS = 8000;

// credential 仅表示平台已发放一次性凭证。只有服务端确认身份后才是 authenticated。
export type TapLoginState = 'idle' | 'pending' | 'credential' | 'authenticated' | 'unavailable' | 'disposed';
// 令牌只存在校验函数的闭包中，不写入本地存档或组件的可序列化字段。
type CheckSession = () => Promise<boolean>;
export type ExchangeTapCode = (code: string) => Promise<CheckSession | undefined>;

function loginService(host: TapHost, origin: string): ExchangeTapCode {
  function post(path: string, data: { code?: string }, token?: string): Promise<TapLoginResponse> {
    return new Promise((resolve, reject) => {
      if (!host.request) return reject();
      const header: Record<string, string> = { 'content-type': 'application/json' };
      if (token) header.Authorization = 'Bearer ' + token;
      host.request({
        url: origin + path, method: 'POST', header, data, timeout: TIMEOUT_MS,
        success: resolve, fail: () => reject(),
      });
    });
  }
  return async code => {
    const response = await post('/taptap/login', { code });
    const token = response.data?.token;
    if (response.statusCode !== 200 || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return;
    return async () => {
      const check = await post('/taptap/session', {}, token);
      return check.statusCode === 200 && check.data?.valid === true;
    };
  };
}

export class TapLogin {
  private current: TapLoginState = 'idle';
  private cancel?: () => void;
  private checkServer?: CheckSession;

  constructor(
    private readonly host: TapHost,
    private readonly exchange?: ExchangeTapCode,
    private readonly timeout = TIMEOUT_MS,
  ) {}

  get state(): TapLoginState { return this.current; }

  // 宿主可能不回调，或在超时、切场景后仍然回调。每个请求只接受一次结果。
  private call<T>(start: (finish: (value: T) => void) => void, fallback: T): Promise<T> {
    return new Promise(resolve => {
      const finish = (value: T) => {
        if (this.cancel !== cancel) return;
        this.cancel = undefined;
        clearTimeout(timer);
        resolve(value);
      };
      const cancel = () => finish(fallback);
      const timer = setTimeout(cancel, this.timeout);
      this.cancel = cancel;
      try { start(finish); } catch { cancel(); }
    });
  }

  async refresh(): Promise<void> {
    if (this.current === 'pending' || this.current === 'disposed') return;
    const check = this.host.checkSession;
    const previous = this.current;
    this.current = 'pending';
    if ((previous === 'credential' || previous === 'authenticated') && check) {
      const valid = await this.call<boolean>(done => check.call(this.host, {
        success: () => done(true), fail: () => done(false),
      }), false);
      if (this.state === 'disposed') return;
      const verify = this.checkServer;
      let accepted = valid && previous === 'credential';
      if (valid && verify) {
        accepted = await this.call<boolean>(done => {
          verify().then(done, () => done(false));
        }, false);
      }
      if (this.state !== 'pending') return;
      if (accepted) {
        this.current = previous;
        return;
      }
    }
    this.checkServer = undefined;
    const login = this.host.login;
    if (!login) {
      this.current = 'unavailable';
      return;
    }
    const code = await this.call<string>(done => login.call(this.host, {
      timeout: this.timeout,
      success: result => done(typeof result?.code === 'string' ? result.code.trim() : ''),
      fail: () => done(''),
    }), '');
    if (this.state === 'disposed') return;
    const exchange = this.exchange;
    if (!code || !exchange) {
      this.current = code ? 'credential' : 'unavailable';
      return;
    }
    // 不保存或重用 code。兑换失败后下一次回前台重新向平台申请。
    const session = await this.call<CheckSession | undefined>(done => {
      exchange(code).then(done, () => done(undefined));
    }, undefined);
    if (this.state !== 'pending') return;
    this.checkServer = session;
    this.current = session ? 'authenticated' : 'unavailable';
  }

  dispose(): void {
    this.current = 'disposed';
    this.checkServer = undefined;
    this.cancel?.();
  }
}

export function createTapLogin(): TapLogin | undefined {
  const host = tapHost();
  if (typeof host?.login !== 'function') return;
  const origin = (globalThis as { __yizhanTapLoginOrigin?: string }).__yizhanTapLoginOrigin;
  return new TapLogin(host, origin ? loginService(host, origin) : undefined);
}
