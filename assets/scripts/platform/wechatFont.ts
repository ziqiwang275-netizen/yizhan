import { planAtlas } from './fontAtlas';

// 真机可能仅提供小游戏全局变量，开发者工具也会把接口放在 globalThis 上。
declare const wx: AtlasHost & FontHost;
function wechatHost() {
  return typeof wx !== 'undefined' ? wx : (globalThis as { wx?: AtlasHost & FontHost }).wx;
}

// 微信适配器会把 loadFont 失败转换为成功返回 Arial。首次绘制前检查，
// 避免错误字形进入常驻的 CHAR 和 BITMAP 缓存。
interface MeasureContext {
  font: string;
  measureText(text: string): { width: number };
}
interface FontHost {
  createOffscreenCanvas?(options: { type: '2d'; width: number; height: number }): {
    getContext(type: '2d'): MeasureContext | null;
  };
  loadFont?(path: string): string | null;
  env?: { USER_DATA_PATH: string };
  getFileSystemManager?(): { copyFileSync(src: string, dest: string): void };
}

export function resolveWechatFont(
  kind: 'round' | 'score', family: string | null, url: string,
  host: FontHost | undefined = wechatHost(),
): { family: string | null; bold: boolean } {
  if (!host) return { family, bold: false };
  let ctx: MeasureContext | null = null;
  try {
    ctx = host.createOffscreenCanvas?.({ type: '2d', width: 8, height: 8 }).getContext('2d') ?? null;
  } catch { /* 老基础库可能没有离屏 2D 画布。 */ }
  // 中文通常为等宽，使用两套字库都收录的半角字符。
  function matches(name: string | null, bold: boolean): boolean {
    if (!name || name.toLowerCase() === 'arial') return false;
    if (!ctx) return !bold;
    try {
      const prefix = bold ? 'bold 64px ' : '64px ';
      ctx.font = prefix + 'Arial';
      const base = ctx.measureText('1118:90/').width;
      ctx.font = prefix + name;
      const width = ctx.measureText('1118:90/').width;
      return !base || !width ? !bold : Math.abs(width - base) > 0.5;
    } catch { return !bold; }
  }
  if (matches(family, false)) return { family, bold: false };
  if (matches(family, true)) return { family, bold: true };

  // 部分设备不能直接注册包内路径。只在失败时从沙盒重试，固定文件名避免累积。
  const dir = host.env?.USER_DATA_PATH;
  if (dir && url && host.loadFont && host.getFileSystemManager) {
    try {
      const file = dir + '/yizhan-' + kind + '.ttf';
      host.getFileSystemManager().copyFileSync(url, file);
      const retry = host.loadFont(file);
      if (matches(retry, false)) return { family: retry, bold: false };
      if (matches(retry, true)) return { family: retry, bold: true };
    } catch { /* 空间不足或注册失败仍可进入游戏。 */ }
  }
  return { family, bold: true };
}


interface AtlasHost {
  getFileSystemManager(): { readFileSync(path: string): ArrayBuffer };
  createCanvas(): {
    width: number; height: number;
    getContext(type: '2d'): Parameters<ReturnType<typeof planAtlas>['draw']>[0] & {
      fillStyle: string;
      getImageData(x:number,y:number,width:number,height:number): {data: Uint8ClampedArray};
    };
  };
}

// 引擎已创建主画布，此处创建的画布仅在启动时用来栅格化本地字形。
export function wechatAtlas(url: string, numeric: boolean, host: AtlasHost | undefined = wechatHost()) {
  if (!host) return null;
  const atlas = planAtlas(host.getFileSystemManager().readFileSync(url),numeric);
  const { width, height, config } = atlas;
  const canvas = host.createCanvas();
  try {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    atlas.draw(ctx);
    const {data} = ctx.getImageData(0,0,width,height);
    const pixels = new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
    if (pixels.length !== width*height*4) throw Error('Invalid pixel buffer');
    // 透明像素也保留白色，避免线性采样产生黑边。
    let ink = 0;
    for (let i=0; i<pixels.length; i+=4) {
      pixels[i]=pixels[i+1]=pixels[i+2]=255;
      ink+=pixels[i+3];
    }
    if (!ink) throw Error('Empty atlas');
    return {width,height,config,pixels};
  } finally {
    canvas.width=canvas.height=1;
  }
}
