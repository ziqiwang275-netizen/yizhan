import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buyBreath, claimCheckIn, flushSave, grantBonusCash, loadSave, recordResult, saveSound,
  setStorageBackend, soundEnabled, writeSave,
} from '../assets/scripts/platform/storage';

const key = 'yizhan-buhuang-save-v1';
function setup(raw: string | null = null) {
  const store = new Map<string,string>();
  if (raw !== null) store.set(key,raw);
  const state = {deny:false,full:false,writes:0,store};
  setStorageBackend({
    getItem(k) {
      if (state.deny) throw Error('denied');
      return store.get(k) ?? null;
    },
    setItem(k,v) {
      state.writes++;
      if (state.full) throw Error('quota');
      store.set(k,v);
    },
    removeItem() { assert.fail('unexpected removal'); },
  });
  return state;
}

test('新玩家、历史 v1 缺字段、更新后继续、按原格式回读',()=>{
  const fresh = setup();
  const first = loadSave();
  recordResult(first,1,'A',2,350);
  assert.equal(JSON.parse(fresh.store.get(key)!).records[1].bestScore,350);
  const history = setup(JSON.stringify({version:1,records:first.records,cash:8}));
  const old = loadSave();
  assert.equal(old.cash,8);
  assert.deepEqual(old.dailyTasks.claimed,[]);
  recordResult(old,1,'B',1,500);
  const legacy = JSON.parse(history.store.get(key)!);
  assert.equal(legacy.version,1);
  assert.deepEqual(legacy.records[1],{grade:'A',stars:2,bestScore:500});
  assert.deepEqual(loadSave(),old);
});

test('部分损坏只修复对应字段，保留有效进度与偏好',()=>{
  const date = '2026-12-28';
  const sample = {version:1,records:{1:{grade:'S',stars:3,bestScore:1234},2:null,3:{grade:'B',stars:1,bestScore:-3}},
    levelClears:{1:5,2:'x'},cash:180,praise:42,breathStock:3,lastFreeDate:date,praiseChapters:[1,1,999],
    facilities:{shelf:2,scanner:-3},checkIn:{totalDays:9,lastDate:date},tutorialsSeen:['drag','bad'],
    dailyTasks:{date,progress:{runs3:2,combo15:null},claimed:['combo15','other']},codexUnlocked:['n_box',false],
    relax:{sessions:7,totalPlaced:12,totalPacks:4,lastTier:'mild'},
    dailyEndless:{today:{date,bestScore:345,bestDuration:13.4,bestCombo:6,bestPacks:2,attempts:7},
      allTime:{bestScore:678,date,duration:21.5}}};
  const {store} = setup(JSON.stringify(sample));
  store.set('yizhan.ui.language','en');
  saveSound('music',false);
  const data = loadSave();
  assert.deepEqual(data.records[1],sample.records[1]);
  assert(!data.records[2]);
  assert.equal(data.records[3].bestScore,0);
  assert.deepEqual([data.levelClears[1],data.cash,data.praise,data.breathStock,data.lastFreeDate],[5,180,42,3,date]);
  assert.deepEqual([data.facilities.shelf,data.facilities.scanner],[2,0]);
  assert.deepEqual(data.praiseChapters,[1]);
  assert.deepEqual(data.checkIn,sample.checkIn);
  assert.deepEqual(data.dailyTasks,{date,progress:{runs3:2,combo15:0,zeroOverflow:0},claimed:['combo15']});
  assert.deepEqual(data.codexUnlocked,['n_box']);
  assert.deepEqual(data.tutorialsSeen,['drag']);
  assert.deepEqual(data.dailyEndless,sample.dailyEndless);
  assert.deepEqual(data.relax,sample.relax);
  writeSave(data);
  assert.deepEqual(loadSave(),data);
  assert.equal(store.get('yizhan.ui.language'),'en');
  assert.equal(soundEnabled('music'),false);
});

test('未知、损坏、高版本或读取被拒的存档在奖励、切后台和退出时都不覆盖',()=>{
  for (const raw of ['','{','null','{}','{"version":1,"records":[]}','{"version":2,"records":{}}','denied']) {
    const state = setup(raw === 'denied' ? '{"version":1,"records":{},"cash":900}' : raw);
    const initial = state.store.get(key);
    state.deny = raw==='denied';
    const data = loadSave();
    state.deny = false;
    loadSave();
    claimCheckIn(data);
    grantBonusCash(data,10);
    flushSave();
    assert.equal(state.writes,0);
    assert.equal(state.store.get(key),initial);
  }
});

test('配额异常有限退避，重试用最新状态，不重放奖励与购买',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const state = setup();
  const data = loadSave();
  data.praise = 100;
  state.full = true;
  grantBonusCash(data,30);
  buyBreath(data,50);
  t.mock.timers.tick(500);
  assert.equal(state.writes,2);
  state.full = false;
  t.mock.timers.tick(2000);
  assert.deepEqual([loadSave().cash,loadSave().praise,loadSave().breathStock],[30,50,1]);
  assert.equal(state.writes,3);
  state.full = true;
  grantBonusCash(data,2);
  for (const ms of [500,2000,8000,60000]) t.mock.timers.tick(ms);
  assert.equal(state.writes,7);
  state.full = false;
  flushSave();
  assert.equal(loadSave().cash,32);
});

test('失败后另一个窗口已换档，重试与退出均不得覆盖',()=>{
  const state = setup();
  const data = loadSave();
  state.full = true;
  grantBonusCash(data,10);
  state.store.set(key,'{"version":2}');
  state.full = false;
  flushSave();
  writeSave(data);
  assert.equal(state.store.get(key),'{"version":2}');
});
