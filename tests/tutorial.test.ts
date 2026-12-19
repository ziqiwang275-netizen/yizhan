import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../assets/scripts/core/game';
import { getLevel } from '../assets/scripts/core/levels';
import { computeStationBuffs, emptyFacilities } from '../assets/scripts/core/meta';
import type { Package } from '../assets/scripts/core/types';
import { tutorialStep, tutorialTarget } from '../assets/scripts/view/tutorial';

function parcel(id: number, kind: Package['kind'], belt = 0): Package {
  return { id, kind, belt, zone: 1, progress: .2, dragging: false, graced: false,
    revealed: kind !== 'obscured', scanningLeft: 0 };
}

for (const [id, seed] of [[14, 1007], [33, 1033], [51, 1037]]) {
  test(`P01 第 ${id} 关种子 ${seed}，先上易碎件再完成同列教学`, () => {
    const g = new Game(getLevel(id)!, seed);
    const target = () => tutorialTarget(g);
    const step = () => tutorialStep(g, target());
    const advance = () => {
      for (let frame = 0; frame < 300 && !step(); frame++) g.update(1/60, target);
    };
    for (let frame = 0; frame < 240 && !(g.belt[0]?.progress >= .21); frame++) g.update(1/60, target);
    const first = g.belt[0];
    assert.equal(first.kind, 'fragile');
    assert.ok(g.place(first.id, first.zone).accepted);
    advance();
    const pkg = target()!;
    assert.equal(pkg.zone, first.zone);
    if (id === 14) {
      const scan = step();
      assert.ok(scan?.mode === 'tap_pkg' && !('targetZone' in scan));
      assert.ok(g.scan(pkg.id).ok);
      assert.equal(step(), null);
      advance();
    }
    const wrap = step();
    assert.ok(wrap?.mode === 'tap_shelf' && wrap.targetZone === first.zone);
    assert.ok(g.wrap(first.zone).ok);
    assert.equal(step(), null, '加固中不允许时停');
    advance();
    const drag = step();
    assert.ok(drag?.mode === 'drag' && drag.pkgId === pkg.id && drag.targetZone === first.zone);
    assert.ok(g.place(drag.pkgId, drag.targetZone).accepted);
    assert.equal(g.rejected, 0);
  });
}

test('P01 磅秤忙时继续称重，空闲后才引导下一件', () => {
  const g = new Game(getLevel(24)!);
  g.belt.push(parcel(100, 'overweight'), parcel(101, 'overweight'));
  assert.ok(g.weigh(100).ok);
  const target = () => tutorialTarget(g);
  assert.equal(tutorialStep(g, target()), null);
  for (let i = 0; i < 17; i++) g.update(.05, target);
  const step = tutorialStep(g, target());
  assert.ok(step?.mode === 'drag_station' && step.station === 'scale' && step.pkgId === 101);
  assert.ok(g.weigh(step.pkgId).ok);
});

test('P01 自动显形直达拖放，追踪件离带后重新选件', () => {
  const g = new Game(getLevel(14)!);
  const first = parcel(110, 'obscured');
  first.revealed = true;
  g.belt.push(first, parcel(111, 'obscured'));
  const step = () => tutorialStep(g, tutorialTarget(g, 110));
  assert.equal(step()?.mode, 'drag');
  g.belt.shift();
  const next = step();
  assert.ok(next?.mode === 'tap_pkg' && next.pkgId === 111);
  g.belt.shift();
  assert.equal(step(), null);
});

test('P01 满级店员只跳过教学件，教学结束后恢复自动上架', () => {
  const buffs = computeStationBuffs({...emptyFacilities(), clerk: 3});
  const g = new Game(getLevel(1)!, 1, 'challenge', buffs);
  const target = () => tutorialTarget(g);
  for (let i = 0; i < 58; i++) g.update(.05, target);
  const first = target()!;
  assert.equal(g.placed, 0);
  g.belt.push(parcel(120, 'normal'));
  g.update(.05, target);
  assert.equal(g.placed, 1);
  assert.equal(target(), first);
  for (let i = 0; i < 57; i++) g.update(.05);
  assert.ok(!g.belt.includes(first));
});

test('P01 双带只保留下带普通件，帮手在出件当帧也不能取走它', () => {
  const g = new Game(getLevel(51)!, 1037);
  assert.ok(g.useProp('helper').ok);
  const target = () => tutorialTarget(g);
  // 双带交替出件。按真实间隔推进到第二件出现的当帧，随后再验证一帧。
  const secondFrame = Math.ceil(2 * g.level.spawnInterval / .05);
  for (let i = 0; i < secondFrame; i++) g.update(.05, target);
  assert.equal(g.placed, 1);
  assert.equal(target()?.belt, 1);
  assert.equal(target()?.kind, 'normal');
  const reserved = target();
  g.update(.05, target);
  assert.equal(target(), reserved);
  assert.equal(g.placed, 1);
  g.belt.unshift(parcel(121, 'return', 1), parcel(122, 'vip', 1));
  for (const id of [121, 122]) assert.equal(tutorialTarget(g, -1, id), target());
});

test('P02 首关自然首件开局可拖，首次正确投放即打包，单次得分仍未达通关线', () => {
  const level = getLevel(1)!;
  for (let seed = 1000; seed < 2000; seed++) {
    const g = new Game(level, seed);
    assert.equal(g.belt.length, 1);
    const first = g.belt[0];
    assert.equal(first.zone, level.prefill![0].zone);
    assert.equal(g.score, 0);
    const result = g.place(first.id, first.zone);
    assert.ok(result.accepted && result.packed && !result.auto);
    assert.equal(g.zones[first.zone].items.length, 0);
    assert.equal(g.packs, 1);
    assert.ok(g.score < level.targetScore * .6);
  }
});

test('P02 货架强化后预置列仍只差一格，传送带、店员与帮手不抢教学件', () => {
  const level = getLevel(1)!;
  for (const shelf of [0, 1, 2, 3]) {
    const buffs = computeStationBuffs({ ...emptyFacilities(), shelf, conveyor: 5, clerk: 3 });
    const g = new Game(level, 1001, 'challenge', buffs);
    const target = () => tutorialTarget(g);
    const first = target()!;
    assert.equal(g.zones[first.zone].items.length, 2);
    assert.ok(g.useProp('helper').ok);
    for (let i = 0; i < 120 && !tutorialStep(g, target()); i++) g.update(1/60, target);
    const step = tutorialStep(g, target());
    assert.ok(step?.mode === 'drag' && step.pkgId === first.id);
    assert.ok(g.time <= 1.8);
    assert.equal(g.placed, 0);
    assert.ok(g.place(step.pkgId, step.targetZone).packed);
  }
  assert.equal(level.prefill![0].kinds.length, 2);
});

test('P02 首件前置不增加出件，第二件起保持原时刻与随机分区，其他关卡和模式不前置', () => {
  const level = getLevel(1)!;
  const g = new Game(level, 1003);
  const baseline = new Game({ ...level, tutorial: undefined }, 1003);
  assert.equal(new Game(getLevel(2)!).belt.length, 0);
  assert.equal(new Game(level, 1, 'relax').belt.length, 0);
  assert.equal(new Game(level, 1, 'daily').belt.length, 0);
  const firstId = g.belt[0].id;
  const sequence = (game: Game) => game.belt.filter(p => p.id !== firstId).map(p => [p.id, p.zone]);
  while (g.phase === 'playing') {
    g.update(.05);
    baseline.update(.05);
    assert.deepEqual(sequence(g), sequence(baseline));
  }
  assert.equal(g.settlement?.cleared, false);
  assert.equal(g.settlement?.failed, false);
});
