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
  createImage?(): { width: number; height: number; src: string; onload: (() => void) | null; onerror: (() => void) | null };
  reportScene?(options: { sceneId: 7; costTime: number; fail(): void }): void;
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

// 从 TapTap 包入口计时，不把宿主进程和下载主包的时间计入脚本耗时。
export function reportTapHomeReady(): void {
  const env = globalThis as { __yizhanTapStart?: number };
  const start = env.__yizhanTapStart;
  if (typeof start !== 'number') return;
  delete env.__yizhanTapStart;
  try {
    tapHost()?.reportScene?.({ sceneId: 7, costTime: Math.max(0, Date.now() - start), fail() {} });
  } catch { /* 旧版宿主不支持上报时照常进入游戏。 */ }
}
