import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveWechatFont } from '../assets/scripts/platform/wechatFont';

function device() {
  const copies: string[][] = [];
  const ctx = {
    font: '',
    measureText() {
      const good = this.font.endsWith('Round') || this.font === 'bold 64px Score';
      return { width: good ? 300 : 240 };
    },
  };
  return {
    copies, env: { USER_DATA_PATH: 'wxfile://usr' },
    createOffscreenCanvas: () => ({ getContext: () => ctx }),
    getFileSystemManager: () => ({ copyFileSync: (a: string, b: string) => { copies.push([a,b]); } }),
    loadFont: () => 'Round',
  };
}

test('微信字体正常和仅粗体可用时不复制字体', () => {
  const host = device();
  assert.deepEqual(resolveWechatFont('round','Round','a.ttf',host), { family:'Round', bold:false });
  assert.deepEqual(resolveWechatFont('score','Score','b.ttf',host), { family:'Score', bold:true });
  assert.equal(host.copies.length,0);
});

test('适配器返回 Arial 或字体名无效时从用户目录重试', () => {
  for (const name of ['Arial','unregistered']) {
    const host = device();
    assert.deepEqual(resolveWechatFont('round',name,'a.ttf',host), { family:'Round', bold:false });
    assert.deepEqual(host.copies,[['a.ttf','wxfile://usr/yizhan-round.ttf']]);
  }
});

test('重试失败时补粗，缺少离屏画布时保留已注册的字体', () => {
  const host = device();
  host.loadFont = () => { throw new Error('unavailable'); };
  assert.deepEqual(resolveWechatFont('score','Arial','b.ttf',host), { family:'Arial', bold:true });
  assert.equal(resolveWechatFont('round','Round','a.ttf',{}).bold,false);
});

import { readFileSync } from 'node:fs';
import { planAtlas } from '../assets/scripts/platform/fontAtlas';

test('两套原始字库轮廓均能完整绘制，图集不超过 2048，数字保留等宽', () => {
  for (const kind of ['round','score']) {
    const bytes = Uint8Array.from(readFileSync('assets/resources/clay/'+kind+'.ttf'));
    const atlas = planAtlas(bytes.buffer,kind==='score');
    const defs = atlas.config.fontDefDictionary;
    assert.equal(Object.keys(defs).length,kind==='round'?1081:18);
    assert.ok(atlas.width<=2048 && atlas.height<=2048);
    for (const {rect,xAdvance} of Object.values(defs)) {
      assert.ok(rect.x>=1 && rect.y>=1 && xAdvance>0);
      assert.ok(rect.x+rect.width<atlas.width && rect.y+rect.height<atlas.height);
    }
    if (kind==='score') for(let cp=48;cp<58;cp++)assert.equal(defs[cp].xAdvance,128*.62);
    else for(const ch of '选择关卡今日爆单解压分拣东西南区')assert.ok(defs[ch.charCodeAt(0)]);
    let fills=0, contours=0;
    function point(x:number,y:number) {
      assert.ok(x>=0 && x<atlas.width && y>=0 && y<atlas.height);
    }
    atlas.draw({
      moveTo(x,y){point(x,y);contours++;},lineTo:point,
      quadraticCurveTo(x,y,a,b){point(x,y);point(a,b);},
      closePath(){contours--;},beginPath(){assert.equal(contours,0);},
      fill(){assert.equal(contours,0);fills++;},
    });
    assert.equal(fills,kind==='round'?1079:17);
  }
});
