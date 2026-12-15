/** 原生资源按场景加载。跨屏共用首页角色、材质和字体，其余图集随页面释放。 */
import { Font, JsonAsset, Layers, Node, Rect, resources, Size, Sprite, SpriteFrame, Texture2D, UITransform } from 'cc';

type Table = Record<string, Record<string, number[]>>;
let table: Table;
let face: Font;
const textures = new Map<string, Texture2D>();
const frames = new Map<string, SpriteFrame>();
const loading = new Map<string, Promise<void>>();

export function clayFont(): Font { return face; }

function load(group: string): Promise<void> {
  const existing = loading.get(group);
  if (existing) return existing;
  const task = new Promise<void>((resolve, reject) => {
    if (group === 'frames') {
      resources.load('clay/frames', JsonAsset, (err, asset) => {
        if (err) return reject(err);
        table = asset.json as Table;
        resolve();
      });
    } else if (group === 'round') {
      resources.load('clay/round', Font, (err, font) => {
        if (err) return reject(err);
        face = font.addRef();
        resolve();
      });
    } else {
      resources.load('clay/' + group + '/texture', Texture2D, (err, texture) => {
        if (err) return reject(err);
        texture.addRef();
        textures.set(group, texture);
        resolve();
      });
    }
  }).catch(err => { loading.delete(group); throw err; });
  loading.set(group, task);
  return task;
}

export function loadClay(group = 'home'): Promise<void[]> {
  return Promise.all(['frames', 'round', 'common', 'home', group].map(load));
}

export function releaseScenes(keep: string): void {
  for (const [group, texture] of textures) {
    if (group === keep || group === 'home' || group === 'common') continue;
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
  return table[group][key];
}

export function picture(parent: Node, group: string, key: string, x: number, y: number,
  w: number, h: number, mode: 'stretch' | 'fit' | 'slice' = 'stretch'): Node {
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
