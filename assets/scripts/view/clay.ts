/** 原生资源按场景加载。跨屏共用首页角色、材质和字体，其余图集随页面释放。 */
import { assetManager, type AssetManager, BitmapFont, Font, JsonAsset, Layers, Node, Rect, resources, Size, Sprite, SpriteFrame, Texture2D, UITransform } from 'cc';

import { resolveWechatFont, wechatAtlas } from '../platform/wechatFont';

const boldFonts = new WeakSet<Font>();
export function needsBold(font: Font): boolean { return boldFonts.has(font); }

type Table = Record<string, Record<string, number[]>>;
let table: Table;
let sharedEntry = false;
let face: Font;
let displayDigits: Font;
export function scoreFont():Font {return displayDigits;}
const textures = new Map<string, Texture2D>();
const frames = new Map<string, SpriteFrame>();
const loading = new Map<string, Promise<void>>();

export function clayFont(): Font { return face; }

// 目录与 Creator Bundle 同名。页面同时请求同一包内多张纹理时只启动一次下载。
const packages: Record<string, string> = {
  home:'lobby', entry:'lobby', common:'shared', tickets:'shared',
  actor:'workshop', daylight:'workshop', book:'collection',
};
const bundles = new Map<string, Promise<AssetManager.Bundle>>();
function bundleFor(group: string): Promise<AssetManager.Bundle> {
  const name = packages[group] ?? group;
  const existing = bundles.get(name);
  if (existing) return existing;
  const request = new Promise<AssetManager.Bundle>((resolve, reject) => {
    assetManager.loadBundle(name, (error, bundle) => {
      if (error) reject(error);
      else resolve(bundle);
    });
  }).catch(error => {
    bundles.delete(name);
    throw error;
  });
  bundles.set(name, request);
  return request;
}

function gameFont(group: 'round' | 'score', font: Font): Font {
  try {
    const atlas = wechatAtlas(font.nativeUrl, group==='score');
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

function load(group: string): Promise<void> {
  const existing = loading.get(group);
  if (existing) return existing;
  const task = new Promise<void>((resolve, reject) => {
    if (group === 'frames') {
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
      bundleFor(group).then(bundle => {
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
  return textures.has('common') && textures.has('tickets');
}

export function loadClay(group = 'home'): Promise<void[]> {
  // 微信精简图集让常用分件只保留在 entry，其他构建仍可复用 common 的副本。
  const groups = ['frames', 'round', 'score', 'home'];
  if (sharedEntry || (group === 'home' && !textures.has('common'))) groups.push('entry');
  if (group !== 'home') groups.push('common', 'tickets');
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
