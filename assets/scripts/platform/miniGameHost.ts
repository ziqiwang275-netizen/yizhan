// 部分真机只暴露宿主全局变量，开发工具也可能挂在 globalThis 上。
interface MiniHost {
  createCanvas?: () => unknown;
  getSystemInfoSync?: () => unknown;
  getWindowInfo?: () => unknown;
}
declare const tap: MiniHost | undefined;
declare const wx: MiniHost | undefined;

export function miniGameHost(): MiniHost | undefined {
  const env = globalThis as { tap?: MiniHost; wx?: MiniHost };
  const native = typeof tap !== 'undefined' ? tap : env.tap;
  if (native?.createCanvas || native?.getWindowInfo || native?.getSystemInfoSync) return native;
  return typeof wx !== 'undefined' ? wx : env.wx;
}
