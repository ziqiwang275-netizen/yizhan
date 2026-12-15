import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getSortTheme } from '../assets/scripts/core/categories';
import { DAILY_THEMES } from '../assets/scripts/core/daily';
import { LEVELS, RELAX_TIERS, relaxLevel } from '../assets/scripts/core/levels';
import { FACILITIES, CODEX_ENTRIES } from '../assets/scripts/core/meta';
import { arrivalTime, binPose, heldCenter, PACK_TIME, packPose, remaining, shelfHint } from '../assets/scripts/view/clayMotion';
import { DESIGN_W, DESIGN_H, PAUSE_BUTTON_RECT } from '../assets/scripts/view/layout';
import { Game } from '../assets/scripts/core/game';

const dir = 'assets/resources/clay/';
const frames: Record<string, Record<string, number[]>> = JSON.parse(readFileSync(dir+'frames.json','utf8'));

test('合盖、贴带、落章、回弹与飞离按同一时间轴采样，跳帧不会丢印', () => {
  const start = packPose(0), impact = packPose(0.215);
  assert.equal(start.close + start.tape + start.stampAlpha, 0);
  assert.ok(!packPose(0.199).marked);
  assert.equal(impact.close*impact.tape*impact.seal, 1);
  assert.ok(impact.marked && impact.sy < 1 && impact.sx > 1 && impact.depart === 0);
  assert.ok(packPose(0.29).sy > 1);
  assert.ok(packPose(0.33).marked && !packPose(0.33).stampAlpha);
  assert.equal(packPose(PACK_TIME).alpha, 0);
  assert.deepEqual(packPose(PACK_TIME+0.1), packPose(PACK_TIME));
});

test('异常箱在悬停时不开具回执，收件后先吞件再显示确认，超时复位', () => {
  const hover = binPose(2, true);
  assert.ok(hover.lid === 1 && !hover.mail && !hover.check);
  assert.ok(binPose(0.05, false).mail && !binPose(0.05, false).check);
  assert.ok(!binPose(0.17, false).mail && binPose(0.17, false).check);
  const end = binPose(0.42, false);
  assert.ok(!end.mail && !end.check && !end.lid && !end.press);
});

test('分层操作件全部来自常驻图集，评级章保留高清源帧', () => {
  for (const key of [
    'contact','scanBeam','weighDeck','weighHand','weighPan','weighDial',
    'rtnBed','rtnMail','rtnLid','rtnFace','rtnCheck','rtnArrow',
    'crewRim','crewHull','crewPin','crewBlade','seal_handle','seal_block','seal_ink',
  ]) assert.ok(frames.common[key], key);
  for (const tier of ['S','A','B','C']) assert.ok(frames.common['grade_'+tier][2] >= 208);
});

test('挑战、解压及每日主题都具备实际可生成的分区和单品图案', () => {
  for (const level of [...LEVELS, ...RELAX_TIERS.map(t => relaxLevel(t.key)), ...DAILY_THEMES]) {
    const theme = getSortTheme(level.sortTheme);
    const atlas = frames[theme.id];
    for (const name of ['window', 'transom', 'worktop']) assert.ok(atlas[name], theme.id+'/'+name);
    for (let z=0; z<level.zones; z++) {
      const count = theme.subItemMode ? theme.zones[z].items.length : 1;
      for (let i=0; i<count; i++) {
        const key = 'box_'+z+'_'+i;
        assert.ok(atlas[key], theme.id+'/'+key);
      }
    }
  }
  for (const entry of CODEX_ENTRIES) {
    assert.ok(frames.book['card_'+entry.id]);
    assert.ok(frames.book['lock_'+entry.id]);
  }
  for (const f of FACILITIES) assert.ok(frames.common[f.id]);
  for (const name of ['body','head','eyes','left','right','cuffs','parcel']) {
    const [, , w, h, x, y] = frames.home['dog_'+name];
    assert.ok(x>=0 && y>=0 && x+w<=440 && y+h<=396);
  }
});

test('原生图集尺寸、边距及帧间隔离', () => {
  for (const [group, entries] of Object.entries(frames)) {
    const png = readFileSync(dir+group+'.png');
    const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
    assert.ok(width<=2048 && height<=2048);
    const boxes = Object.values(entries);
    boxes.forEach(([x,y,w,h], i) => {
      assert.ok(w>0 && h>0 && x>=2 && y>=2 && x+w<=width-2 && y+h<=height-2);
      for (const [a,b,c,d] of boxes.slice(0,i)) {
        assert.ok(x+w+4<=a || a+c+4<=x || y+h+4<=b || b+d+4<=y, group);
      }
    });
  }
});

test('四种竖屏的暂停触控区域至少为 48 × 48，避开计时牌', () => {
  for (const [w,h] of [[360,640],[390,845],[430,932],[360,840]]) {
    const scale = Math.min(w/DESIGN_W, h/DESIGN_H);
    const p = PAUSE_BUTTON_RECT;
    assert.ok(p.w*scale >= 48 && p.h*scale >= 48);
    assert.ok(p.x >= 894 && p.x+p.w <= DESIGN_W);
  }
});

test('悬停反馈区分分类错误、特殊装置、锁列与可上架状态', () => {
  const game = new Game(LEVELS[98], 77, 'challenge');
  const zone = game.zones[0];
  assert.equal(shelfHint({ kind: 'overweight', zone: 0 }, zone), '先称重');
  assert.equal(shelfHint({ kind: 'return', zone: -1 }, zone), '投异常箱');
  assert.equal(shelfHint({ kind: 'normal', zone: 1 }, zone), '分类不符');
  assert.equal(shelfHint({ kind: 'vip', zone: -1 }, zone), '松手入架');
  assert.equal(shelfHint({ kind: 'large', zone: 0 }, zone), '松手入架');
  const top = zone.items[zone.items.length-1];
  top.kind = 'fragile';
  assert.equal(shelfHint({ kind: 'vip', zone: -1 }, zone), '先加固');
  top.wrappingLeft = 0.3;
  assert.equal(shelfHint({ kind: 'normal', zone: 0 }, zone), '加固中');
  top.wrapped = true;
  assert.equal(shelfHint({ kind: 'normal', zone: 0 }, zone), '松手入架');
});

test('快速抬起不跳帧，落位余程单调，高峰时长封顶', () => {
  const down = { x: 302, y: 435 }, origin = { x: 270, y: 445 };
  assert.deepEqual(heldCenter(down,down,origin),origin);
  const pointer = { x: 150, y: 1240 };
  assert.deepEqual(heldCenter(pointer,down,origin), { x: 150, y: 1158 });
  assert.equal(pointer.y, 1240);
  assert.equal(arrivalTime(1600,true),0.086);
  for (const rush of [true,false]) {
    const t = arrivalTime(780,rush);
    assert.equal(remaining(0,t),1);
    assert.ok(remaining(t/3,t)>remaining(2*t/3,t));
    assert.equal(remaining(t,t),0);
    assert.equal(remaining(2*t,t),0);
  }
});
