/** 原生资源按场景加载。跨屏共用首页角色、材质和字体，其余图集随页面释放。 */
import { director, Director, assetManager, BitmapFont, Font, ImageAsset, JsonAsset, Layers, Node, Rect, resources, Size, Sprite, SpriteFrame, Texture2D, UITransform } from 'cc';

import { loadGameBundle } from '../platform/gameBundles';
import { tapHost } from '../platform/miniGameHost';
import { resolveWechatFont, wechatAtlas } from '../platform/wechatFont';

const boldFonts = new WeakSet<Font>();
export function needsBold(font: Font): boolean { return boldFonts.has(font); }

type Table = Record<string, Record<string, number[]>>;
let table: Table;
let sharedEntry = false;
let face: Font;
let fullFace: Font | undefined;
let displayDigits: Font;
export function scoreFont():Font {return displayDigits;}
const textures = new Map<string, Texture2D>();
const frames = new Map<string, SpriteFrame>();
const loading = new Map<string, Promise<void>>();

export function clayFont(): Font { return fullFace ?? face; }

// 目录与 Creator Bundle 同名。页面同时请求同一包内多张纹理时只启动一次下载。
const packages: Record<string, string> = {
  home:'lobby', entry:'lobby', common:'shared', tickets:'shared',
  actor:'workshop', daylight:'workshop', book:'collection',
};
function bundleFor(group: string) {
  return loadGameBundle(packages[group] ?? group);
}

function gameFont(group: 'round' | 'score', font: Font): Font {
  try {
    // TapTap Android 直接用已注册的 TTF，避免离屏字形回读和透明字形风险。
    const info = tapHost()?.getSystemInfoSync?.() as { platform?: string } | undefined;
    const atlas = info?.platform === 'android' ? null : wechatAtlas(font.nativeUrl, group==='score');
    if (atlas) {
      const texture = new Texture2D();
      texture.reset({width:atlas.width, height:atlas.height, format:Texture2D.PixelFormat.RGBA8888});
      texture.uploadData(atlas.pixels);
      const frame = new SpriteFrame();
      frame.reset({texture});
      frame.packable = false;
      const bitmap = new BitmapFont();
      bitmap.name = group;
      bitmap.spriteFrame = frame;
      bitmap.fontSize = atlas.config.fontSize;
      bitmap.fntConfig = atlas.config;
      bitmap.onLoaded();
      return bitmap;
    }
  } catch (error) {
    console.warn('Font atlas unavailable',group,error);
  }
  // 画布或文件读取不可用时，保留原来的字体适配。
  const resolved = resolveWechatFont(group, font._nativeAsset, font.nativeUrl);
  if (resolved.family && resolved.family !== font._nativeAsset) font._nativeAsset = resolved.family;
  if (resolved.bold) boldFonts.add(font);
  return font;
}

const starterImages = new Set(['common', 'tickets', 'actor', 'daylight', 'region']);

// 同尺寸预览图沿用原坐标。原分包已就绪时直接用 PNG，避免重复解码和上传。
async function preview(group: string): Promise<Texture2D | null> {
  const host = tapHost();
  const home = packages[group] === 'lobby';
  if (!host?.createImage || (!home && !starterImages.has(group))) return null;
  if (!home) {
    if (assetManager.getBundle(packages[group] ?? group)) return null;
    await bundleFor('starter');
  }
  return new Promise<Texture2D | null>(resolve => {
    const image = host.createImage!();
    const timeout = setTimeout(() => finish(null), 1200);
    function finish(texture: Texture2D | null) {
      clearTimeout(timeout);
      image.onload = image.onerror = null;
      resolve(texture);
    }
    image.onerror = () => finish(null);
    image.onload = () => {
      const texture = new Texture2D();
      try {
        if (!image.width || !image.height) throw Error('Empty preview');
        texture.reset({ width: image.width, height: image.height });
        texture.uploadData(image);
        finish(texture);
      } catch {
        texture.destroy();
        finish(null);
      }
    };
    try { image.src = (home ? '' : 'subpackages/starter/') + group + '.webp'; } catch { finish(null); }
  }).catch(() => null);
}

// 首页和首关的原图只在首帧后替换。串行解码，避免多个大图同帧上传。
// 界面已释放时不再解码，也不向重进同一关后创建的新纹理写入。
const previews = new Map<string, Texture2D>();
let restoring = Promise.resolve();
export function restoreTapImages(): void {
  for (const [group, texture] of previews) {
    void bundleFor(group).then(bundle => {
      restoring = restoring.then(async () => {
        if (textures.get(group) !== texture) return;
        const image = await new Promise<ImageAsset>((resolve, reject) => {
          bundle.load<ImageAsset>(group, ImageAsset, (err, asset) => {
            if (err) return reject(err);
            asset.addRef();
            resolve(asset);
          });
        });
        try {
          await new Promise<void>(resolve => director.once(Director.EVENT_AFTER_DRAW, () => resolve()));
          if (textures.get(group) === texture && image.width === texture.width && image.height === texture.height) {
            texture.uploadData(image.data);
          }
        } finally { image.decRef(); }
      }).catch(error => console.warn('Keep preview', group, error));
    }).catch(() => { /* 离线保留预览 */ });
  }
  previews.clear();
}

// 首关只依赖 starter。非首章仍预取推荐主题，首页原图不与首关抢最初的下载槽。
export function warmTapLevel(theme: string): void {
  const started = Date.now();
  const pending = [bundleFor('starter').then(bundle => {
    console.info('[yizhan] starter ready after home (ms)', Date.now() - started);
    return bundle;
  })];
  if (!starterImages.has(theme)) pending.push(bundleFor(theme));
  const timer = setTimeout(restoreTapImages, 20000);
  void Promise.all(pending).catch(() => undefined).then(() => {
    clearTimeout(timer);
    void bundleFor('actor').catch(() => undefined);
    restoreTapImages();
  });
}

function load(group: string): Promise<void> {
  const existing = loading.get(group);
  if (existing) return existing;
  const task = new Promise<void>((resolve, reject) => {
    if (group === 'roundFull') {
      bundleFor('starter').then(bundle => {
        bundle.load('roundFull', Font, (err, font) => {
          if (err) return reject(err);
          fullFace = gameFont('round', font).addRef();
          resolve();
        });
      }).catch(reject);
    } else if (group === 'frames') {
      resources.load('clay/frames', JsonAsset, (err, asset) => {
        if (err) return reject(err);
        table = asset.json as Table;
        sharedEntry = Object.keys(table.entry).some(key => !table.common[key]);
        resolve();
      });
    } else if (group === 'round' || group === 'score') {
      resources.load('clay/'+group, Font, (err, font) => {
        if (err) return reject(err);
        const ready = gameFont(group, font).addRef();
        if (group==='round') face=ready;
        else displayDigits=ready;
        resolve();
      });
    } else {
      void preview(group).then(async startup => {
        if (startup) {
          startup.addRef();
          textures.set(group, startup);
          previews.set(group, startup);
          resolve();
          return;
        }
        const bundle = await bundleFor(group);
        bundle.load(group + '/texture', Texture2D, (err, texture) => {
          if (err) return reject(err);
          texture.addRef();
          textures.set(group, texture);
          resolve();
        });
      }).catch(reject);
    }
  }).catch(err => { loading.delete(group); throw err; });
  loading.set(group, task);
  return task;
}

export function menuReady(): boolean {
  return textures.has('common') && textures.has('tickets') && (!tapHost() || !!fullFace);
}

export function loadClay(group = 'home'): Promise<void[]> {
  // 微信精简图集让常用分件只保留在 entry，其他构建仍可复用 common 的副本。
  const groups = ['frames', 'round', 'score', 'home'];
  if (sharedEntry || (group === 'home' && !textures.has('common'))) groups.push('entry');
  if (group !== 'home') {
    groups.push('common', 'tickets');
    if (tapHost()) groups.push('roundFull');
  }
  if (group === 'book') groups.push('book');
  else if (group !== 'home' && group !== 'menu') groups.push('actor', 'daylight', group);
  return Promise.all(groups.map(load));
}

export function releaseScenes(keep: string): void {
  for (const [group, texture] of textures) {
    if (group === keep || group === 'home' || group === 'common' || group === 'tickets') continue;
    if (group === 'entry' && (!textures.has('common') || sharedEntry)) continue;
    if (group === 'daylight' && table[keep]?.window) continue;
    if (group === 'actor' && (table[keep]?.window || keep === 'settle' || keep === 'dailySettle')) continue;
    for (const [id, frame] of frames) {
      if (!id.startsWith(group + '/')) continue;
      frame.destroy();
      frames.delete(id);
    }
    previews.delete(group);
    textures.delete(group);
    loading.delete(group);
    texture.decRef();
  }
}

export function dimensions(group: string, key: string): number[] {
  return group === 'common' ? table.common[key] ?? table.entry[key] : table[group][key];
}

export function picture(parent: Node, group: string, key: string, x: number, y: number,
  w: number, h: number, mode: 'stretch' | 'fit' | 'slice' = 'stretch'): Node {
  if (group === 'entry' && textures.has('common') && table.common[key]) group = 'common';
  if (group === 'common' && !table.common[key] && table.entry[key]) group = 'entry';
  const id = group + '/' + key + (mode === 'slice' ? ':9' : '');
  const [u, v, width, height] = dimensions(group, key);
  let frame = frames.get(id);
  if (!frame) {
    frame = new SpriteFrame();
    frame.reset({ texture: textures.get(group)!, rect: new Rect(u, v, width, height), originalSize: new Size(width, height) });
    if (mode === 'slice') {
      frame.insetLeft = frame.insetRight = Math.round(Math.min(width, height) * 0.36);
      frame.insetTop = frame.insetBottom = Math.round(height * 0.38);
    }
    frames.set(id, frame);
  }
  const node = new Node(key);
  node.layer = Layers.Enum.UI_2D;
  parent.addChild(node);
  const tf = node.addComponent(UITransform);
  const sprite = node.addComponent(Sprite);
  sprite.sizeMode = Sprite.SizeMode.CUSTOM;
  sprite.type = mode === 'slice' ? Sprite.Type.SLICED : Sprite.Type.SIMPLE;
  sprite.spriteFrame = frame;
  const scale = Math.min(w / width, h / height);
  if (mode === 'fit') tf.setContentSize(width * scale, height * scale);
  else tf.setContentSize(w, h);
  node.setPosition(x + w / 2, -y - h / 2);
  return node;
}

export function icon(parent: Node, key: string, cx: number, cy: number, size: number): Node {
  return picture(parent, 'common', key, cx - size / 2, cy - size / 2, size, size, 'fit');
}
