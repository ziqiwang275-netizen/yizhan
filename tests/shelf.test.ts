/**
 * 货架规则单元测试（v3.0 · 打包发货）。
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  availableSlots,
  canPack,
  canPlace,
  isLocked,
  isWrapping,
  occupiedSlots,
  packZone,
  push,
  startWrap,
  tickRescue,
  tickWrap,
} from '../assets/scripts/core/shelf';
import type { Package, PackageKind, Zone } from '../assets/scripts/core/types';

function makeZone(slots: number): Zone {
  return { index: 0, slots, items: [], rescueTimer: 0, packCount: 0, lastPackAt: -999 };
}

let seq = 0;
function pkg(kind: PackageKind): Package {
  return {
    id: ++seq,
    kind,
    zone: 0,
    progress: 0,
    belt: 0,
    dragging: false,
    graced: false,
    revealed: kind !== 'obscured',
    scanningLeft: 0,
  };
}

test('空列：可用空格等于槽位数，不可打包', () => {
  const z = makeZone(4);
  assert.equal(occupiedSlots(z), 0);
  assert.equal(isLocked(z), false);
  assert.equal(availableSlots(z), 4);
  assert.equal(canPack(z), false);
});

test('大件占 2 格', () => {
  const z = makeZone(4);
  push(z, pkg('large'));
  assert.equal(occupiedSlots(z), 2);
  assert.equal(availableSlots(z), 2);
});

test('大件只需 1 格可用即可放入（避免高速下的死锁）', () => {
  const z = makeZone(4);
  push(z, pkg('large'));
  push(z, pkg('normal'));
  assert.equal(availableSlots(z), 1);
  assert.equal(canPlace(z, 2), true, '剩 1 格也应可放大件');
  assert.equal(canPlace(z, 1), true);
});

test('大件放入后超出槽位 → 立即满足打包条件', () => {
  const z = makeZone(4);
  push(z, pkg('normal'));
  push(z, pkg('normal'));
  push(z, pkg('normal'));
  assert.equal(canPlace(z, 2), true);
  push(z, pkg('large'));
  assert.equal(occupiedSlots(z), 5);
  assert.ok(occupiedSlots(z) > z.slots, '应超出槽位');
  assert.equal(canPack(z), true, '超出即打包');
});

test('易碎件可放入任何还有空格的列', () => {
  const z = makeZone(4);
  push(z, pkg('normal'));
  assert.equal(canPlace(z, 1), true, '有空格即可放');
});

test('易碎件冻结该列：不可再放置、不可打包', () => {
  const z = makeZone(4);
  push(z, pkg('normal'));
  push(z, pkg('fragile'));
  assert.equal(isLocked(z), true);
  assert.equal(availableSlots(z), 0);
  assert.equal(canPlace(z, 1), false);
  assert.equal(canPack(z), false);
});

test('易碎件即使在顶格（列已满）也冻结，不可打包', () => {
  const z = makeZone(2);
  push(z, pkg('normal'));
  push(z, pkg('fragile'));
  assert.equal(occupiedSlots(z), 2);
  assert.equal(isLocked(z), true);
  assert.equal(canPack(z), false, '满列但含易碎件，不可打包');
});

test('易碎件就地加固后保留在列内，满列直接满足打包条件', () => {
  const z = makeZone(4);
  push(z, pkg('normal'));
  push(z, pkg('normal'));
  push(z, pkg('normal'));
  push(z, pkg('fragile'));
  assert.equal(occupiedSlots(z), 4);
  assert.equal(canPack(z), false, '加固前不可打包');
  assert.equal(tickRescue(z, 4, 4), true);
  assert.equal(z.items.length, 4, '易碎件加固后应留在列内而非凭空消失');
  assert.equal(z.items[3].wrapped, true);
  assert.equal(isLocked(z), false);
  assert.equal(canPack(z), true, '加固后达成 4/4 满列应立即可打包');
});

test('主动缠泡泡纸：startWrap + tickWrap 0.4s 完成加固解锁', () => {
  const z = makeZone(4);
  assert.equal(startWrap(z, 0.4), 'not_locked', '空列返回 not_locked');
  push(z, pkg('normal'));
  assert.equal(startWrap(z, 0.4), 'not_locked', '非易碎栈顶返回 not_locked');
  push(z, pkg('fragile'));
  assert.equal(isLocked(z), true);
  assert.equal(isWrapping(z), false);

  assert.equal(startWrap(z, 0.4), 'ok');
  assert.equal(isWrapping(z), true);
  assert.equal(startWrap(z, 0.4), 'already_wrapping', '缠绕进行中不可重复启动');
  assert.equal(isLocked(z), true, '缠绕未完成前仍锁定');

  assert.equal(tickWrap(z, 0.2), false);
  assert.equal(isWrapping(z), true);
  assert.equal(tickWrap(z, 0.25), true);
  assert.equal(isWrapping(z), false);
  assert.equal(isLocked(z), false);
  assert.equal(z.items[1].wrapped, true);
  assert.equal(z.items.length, 2);
});

test('满列即可打包（普通件永不因满格被挡）', () => {
  const z = makeZone(3);
  push(z, pkg('normal'));
  assert.equal(canPack(z), false);
  push(z, pkg('normal'));
  assert.equal(canPack(z), false);
  push(z, pkg('normal'));
  assert.equal(canPack(z), true);
});

test('大件可以一次性把列填满并触发打包', () => {
  const z = makeZone(3);
  push(z, pkg('normal'));
  push(z, pkg('large'));
  assert.equal(occupiedSlots(z), 3);
  assert.equal(canPack(z), true);
});

test('打包：整列清空并计数', () => {
  const z = makeZone(3);
  for (let i = 0; i < 3; i++) push(z, pkg('normal'));
  const n = packZone(z);
  assert.equal(n, 3);
  assert.equal(z.items.length, 0);
  assert.equal(z.packCount, 1);
  assert.equal(availableSlots(z), 3);
});

test('解冻计时仅对未解冻的易碎锁定列生效', () => {
  const z = makeZone(4);
  push(z, pkg('normal'));
  assert.equal(tickRescue(z, 10, 4), false);
  assert.equal(z.items.length, 1);

  z.items = [];
  push(z, pkg('fragile'));
  assert.equal(isLocked(z), true);
  assert.equal(tickRescue(z, 2, 4), false);
  assert.equal(z.items.length, 1);
  assert.equal(tickRescue(z, 2, 4), true);
  assert.equal(z.items.length, 1, '加固后包裹保留在列内');
  assert.equal(z.items[0].wrapped, true);
  assert.equal(isLocked(z), false);
  // 已加固后再次推进不应重复触发
  assert.equal(tickRescue(z, 10, 4), false);
});

test('易碎件解冻时长固定为 rescueInterval，不依赖下方堆叠深度', () => {
  const z = makeZone(4);
  push(z, pkg('normal'));
  push(z, pkg('fragile'));
  assert.equal(isLocked(z), true);
  tickRescue(z, 4, 4);
  assert.equal(z.items.length, 2, '解冻保留列内全部包裹');
  assert.equal(isLocked(z), false);
});
