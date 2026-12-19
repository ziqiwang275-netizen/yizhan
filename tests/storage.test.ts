/**
 * 道具获取与好评存档测试。
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  CHAPTER_STARS,
  campaignGoal,
  buyBreath,
  canClaimFreeBreath,
  claimFreeBreath,
  consumeBreath,
  grantChapterPraise,
  hasAffordableFacilityUpgrade,
  hasSeenTutorial,
  highestUnlockedLevel,
  isChapterUnlocked,
  isUnlocked,
  loadSave,
  markTutorialSeen,
  recordResult,
  resetTutorialsSeen,
  setStorageBackend,
  todayKey,
  totalStars,
  type SaveData,
} from '../assets/scripts/platform/storage';
import { FACILITIES } from '../assets/scripts/core/meta';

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

test('教学完成持久化：记录/去重/跨重载保持/重置及旧存档兼容', () => {
  const d = fresh();
  assert.equal(hasSeenTutorial(d, 'drag'), false);
  markTutorialSeen(d, 'drag');
  markTutorialSeen(d, 'drag');
  markTutorialSeen(d, 'fragile');
  assert.equal(hasSeenTutorial(d, 'drag'), true);
  assert.equal(hasSeenTutorial(d, 'fragile'), true);
  assert.equal(d.tutorialsSeen.length, 2, '重复标记不应产生重复项');

  // 重新读取存档仍保持已看状态
  const reloaded = loadSave();
  assert.equal(hasSeenTutorial(reloaded, 'drag'), true);
  assert.equal(hasSeenTutorial(reloaded, 'fragile'), true);

  // 重置教学记录
  resetTutorialsSeen(reloaded);
  assert.equal(hasSeenTutorial(reloaded, 'drag'), false);
  assert.deepEqual(reloaded.tutorialsSeen, []);
});

test('最新已解锁关 highestUnlockedLevel 正确处理线性解锁与章节星章门槛', () => {
  const d = fresh();
  assert.equal(highestUnlockedLevel(d), 1);

  recordResult(d, 1, 'B', 1, 500);
  assert.equal(highestUnlockedLevel(d), 2);

  // 通关第 1 章 1~10 关各 1 星（共 10 星 < 第 2 章门槛 12 星）
  for (let id = 1; id <= 10; id++) recordResult(d, id, 'B', 1, 1000);
  assert.equal(highestUnlockedLevel(d), 10, '第 2 章星章不足时最新可玩关停在 L10');

  // 把 L1/L2 刷到 2 星（总星 12），第 2 章解锁 → 自动指向 L11
  recordResult(d, 1, 'A', 2, 1500);
  recordResult(d, 2, 'A', 2, 1500);
  assert.equal(highestUnlockedLevel(d), 11, '第 2 章解锁后应指向 L11');
});

test('设施升级红点与最便宜可升项检测 hasAffordableFacilityUpgrade', () => {
  const d = fresh();
  assert.equal(hasAffordableFacilityUpgrade(d).affordable, false);

  const cheapestBase = Math.min(...FACILITIES.map((f) => f.baseCost));
  d.cash = cheapestBase - 1;
  assert.equal(hasAffordableFacilityUpgrade(d).affordable, false);

  d.cash = cheapestBase;
  const info = hasAffordableFacilityUpgrade(d);
  assert.equal(info.affordable, true);
  assert.equal(info.cheapestCost, cheapestBase);
  assert.ok(info.count >= 1 && info.cheapestId && info.cheapestName);

  // 全部满级后即使钞票很多也不应提示可升级
  d.cash = 999999;
  for (const f of FACILITIES) {
    d.facilities[f.id] = f.maxLevel;
  }
  const maxed = hasAffordableFacilityUpgrade(d);
  assert.equal(maxed.affordable, false);
  assert.equal(maxed.count, 0);
  assert.equal(maxed.cheapestId, null);
});

test('P07 · 补星优先一星关，解锁后回到主线，同关最高分与最佳星级独立',()=>{
  const data=fresh();
  assert.deepEqual(CHAPTER_STARS,[0,12,30,48,65,82,99,116,133,150]);
  for(let i=1;i<=10;i++)recordResult(data,i,'B',1,120);
  recordResult(data,1,'A',2,400);
  assert.equal(campaignGoal(data).gap,1);
  assert.equal(campaignGoal(data).recommended,2);
  recordResult(data,2,'A',2,3500);
  assert.equal(campaignGoal(data).recommended,11);
  assert.equal(campaignGoal(data).gap,0);
  recordResult(data,1,'S',3,300);
  assert.deepEqual(data.records[1],{stars:3,grade:'S',bestScore:400});
  assert.equal(campaignGoal(data).recommended,11);
});

test('P07 · 已通关未满星持续推荐，297 星后不再补星；旧门槛已开章节均保留',()=>{
  const data=fresh();
  const old=[0,12,30,50,72,95,115,135,155,175];
  for(let i=1;i<=99;i++)recordResult(data,i,i===47?'A':'S',i===47?2:3,90000);
  assert.ok(CHAPTER_STARS.every((n,i)=>n<=old[i]));
  assert.equal(campaignGoal(data).finished,true);
  assert.equal(campaignGoal(data).recommended,47);
  recordResult(data,47,'S',3,88000);
  assert.equal(campaignGoal(data).replay,0);
  assert.equal(campaignGoal(data).stars,297);
});
