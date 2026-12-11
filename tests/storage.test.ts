/**
 * 道具获取与好评存档测试。
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  CHAPTER_STARS,
  buyBreath,
  canClaimFreeBreath,
  claimFreeBreath,
  consumeBreath,
  grantChapterPraise,
  isChapterUnlocked,
  isUnlocked,
  loadSave,
  recordResult,
  setStorageBackend,
  todayKey,
  totalStars,
  type SaveData,
} from '../assets/scripts/platform/storage';

/** 用内存版 localStorage 支撑 writeSave（测试环境无 DOM）。 */
const store = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

function fresh(): SaveData {
  store.clear();
  setStorageBackend({
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, v),
    removeItem: (k) => void store.delete(k),
  });
  return loadSave();
}

test('每日免费喘息：每天只能领 1 次', () => {
  const d = fresh();
  assert.equal(canClaimFreeBreath(d), true);
  assert.equal(claimFreeBreath(d), true);
  assert.equal(d.breathStock, 1);
  assert.equal(canClaimFreeBreath(d), false, '当天不可重复领取');
  assert.equal(claimFreeBreath(d), false);
  assert.equal(d.breathStock, 1);
});

test('每日免费喘息：跨日重置', () => {
  const d = fresh();
  const today = new Date(2026, 11, 8, 10, 0, 0);
  const tomorrow = new Date(2026, 11, 9, 10, 0, 0);

  assert.equal(claimFreeBreath(d, today), true);
  assert.equal(d.lastFreeDate, todayKey(today));
  assert.equal(canClaimFreeBreath(d, today), false, '当天不可重复领取');
  assert.equal(canClaimFreeBreath(d, tomorrow), true, '次日应可再领');
  assert.equal(claimFreeBreath(d, tomorrow), true);
  assert.equal(d.breathStock, 2);
});

test('好评兑换喘息：余额不足时失败', () => {
  const d = fresh();
  d.praise = 30;
  assert.equal(buyBreath(d, 50), false);
  assert.equal(d.praise, 30);
  assert.equal(d.breathStock, 0);

  d.praise = 120;
  assert.equal(buyBreath(d, 50), true);
  assert.equal(d.praise, 70);
  assert.equal(d.breathStock, 1);
  assert.equal(buyBreath(d, 50), true);
  assert.equal(d.praise, 20);
  assert.equal(buyBreath(d, 50), false, '余额不足');
});

test('消耗喘息库存：库存为 0 时失败', () => {
  const d = fresh();
  assert.equal(consumeBreath(d), false);
  d.breathStock = 1;
  assert.equal(consumeBreath(d), true);
  assert.equal(d.breathStock, 0);
  assert.equal(consumeBreath(d), false);
});

test('章节首通发放好评：每章只发一次', () => {
  const d = fresh();
  // 未通关：不应发放
  assert.equal(grantChapterPraise(d, 100), 0);
  assert.equal(d.praise, 0);

  // 通关第 1 章 Boss（第 10 关）
  recordResult(d, 10, 'B', 1, 1000);
  assert.equal(grantChapterPraise(d, 100), 1);
  assert.equal(d.praise, 100);
  assert.deepEqual(d.praiseChapters, [1]);

  // 重复调用不重复发放
  assert.equal(grantChapterPraise(d, 100), 0);
  assert.equal(d.praise, 100);

  // 再通关第 2 章 Boss
  recordResult(d, 20, 'A', 2, 2000);
  assert.equal(grantChapterPraise(d, 100), 1);
  assert.equal(d.praise, 200);
});

test('章节首通好评：需要 Boss 关达 B 线以上', () => {
  const d = fresh();
  // 第 10 关未通关（C 级 0 星）不应发放
  recordResult(d, 10, 'C', 0, 10);
  assert.equal(grantChapterPraise(d, 100), 0);
  assert.equal(d.praise, 0);
});

test('章节解锁按累计星章判定', () => {
  const d = fresh();
  assert.equal(isChapterUnlocked(d, 1), true);
  assert.equal(isChapterUnlocked(d, 2), false, '第 2 章需 12 星');
  // 刷 4 关各 3 星 = 12 星
  for (let id = 1; id <= 4; id++) recordResult(d, id, 'S', 3, 100);
  assert.equal(totalStars(d), 12);
  assert.equal(isChapterUnlocked(d, 2), true);
  assert.equal(isChapterUnlocked(d, 3), false, '第 3 章需 30 星');
});

test('关卡解锁同时受章节门槛与线性解锁约束', () => {
  const d = fresh();
  assert.equal(isUnlocked(d, 1), true);
  assert.equal(isUnlocked(d, 2), false, '第 1 关未通关');
  recordResult(d, 1, 'B', 1, 100);
  assert.equal(isUnlocked(d, 2), true);

  // 星章不足时，第 2 章的关卡全部锁定（即使前一关已通关）
  recordResult(d, 10, 'B', 1, 100);
  assert.equal(isUnlocked(d, 11), false, '第 2 章星章门槛未达');
});

test('星章为累计值，不因解锁扣除', () => {
  const d = fresh();
  for (let id = 1; id <= 5; id++) recordResult(d, id, 'S', 3, 100);
  const before = totalStars(d);
  assert.equal(before, 15);
  assert.equal(isChapterUnlocked(d, 2), true);
  assert.equal(totalStars(d), before, '解锁章节不应扣除星章');
});

test('10 章 99 关扩展：10 章星章门槛严格递增，且第 10 章 Boss（L99）通关正常发放首通好评', () => {
  assert.equal(CHAPTER_STARS.length, 10);
  for (let i = 1; i < CHAPTER_STARS.length; i++) {
    assert.ok(CHAPTER_STARS[i] > CHAPTER_STARS[i - 1], `第 ${i + 1} 章星章门槛应高于上一章`);
  }
  const d = fresh();
  recordResult(d, 99, 'B', 1, 8000);
  assert.equal(grantChapterPraise(d, 100), 1, '通关第 99 关应发放第 10 章首通好评');
  assert.deepEqual(d.praiseChapters, [10]);
  assert.equal(d.praise, 100);
});
