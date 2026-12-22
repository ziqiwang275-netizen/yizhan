// 部分真机只暴露宿主全局变量，开发工具也可能挂在 globalThis 上。
interface MiniHost {
  createCanvas?: () => unknown;
  getSystemInfoSync?: () => unknown;
  getWindowInfo?: () => unknown;
}
export interface TapLoginResponse {
  statusCode: number;
  data?: { token?: string; valid?: boolean };
}

export interface TapHost extends MiniHost {
  login?(options: {
    timeout: number;
    success(result: { code?: string }): void;
    fail(): void;
  }): void;
  checkSession?(options: { success(): void; fail(): void }): void;
  request?(options: {
    url: string;
    method: 'POST';
    header: Record<string, string>;
    data: { code?: string };
    timeout: number;
    success(response: TapLoginResponse): void;
    fail(): void;
  }): void;
}

declare const tap: TapHost | undefined;
declare const wx: MiniHost | undefined;

// 登录只能使用原生 tap。微信也有同名接口，不能复用画布的 wx 回退。
export function tapHost(): TapHost | undefined {
  return typeof tap !== 'undefined' ? tap : (globalThis as { tap?: TapHost }).tap;
}

export function miniGameHost(): MiniHost | undefined {
  const native = tapHost();
  if (native?.createCanvas || native?.getWindowInfo || native?.getSystemInfoSync) return native;
  return typeof wx !== 'undefined' ? wx : (globalThis as { wx?: MiniHost }).wx;
}
