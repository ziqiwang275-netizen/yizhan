import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DAILY_THEMES } from '../assets/scripts/core/daily';
import { chapterLevels } from '../assets/scripts/core/levels';
import { FACILITIES, CODEX_ENTRIES, CLERK_INTERVALS } from '../assets/scripts/core/meta';
import { makeFrame } from '../assets/scripts/view/layout';
import { loadSave } from '../assets/scripts/platform/storage';
import { chapterProgress, briefEffect, entries, metaLayout, shelf, tabs } from '../assets/scripts/view/metaLayout';

test('B36 四档配送票、升级和收藏格保留 44 像素触点与 8 像素间隔',()=>{
  for (const [w,h] of [[360,640],[390,845],[430,932],[360,840]]) {
    for (const insets of [{},{menuLeft:w-130,menuBottom:h===640?79:110}]) {
      const frame=makeFrame(w,h,insets);
      const m=metaLayout(frame);
      assert.ok(11+m.titleW<=(insets.menuLeft??w)-8);
      assert.ok(m.cellH>=44 && m.levelH>=44 && m.upH-11>=44);
      assert.ok(m.cellY+4*(m.cellH+8)<=m.pageY+.001);
      assert.ok(m.upY+6*(m.upH+8)<=m.foot+.001);
      assert.equal(m.detail-m.pageY,56);
      assert.ok(m.n+56+5*(m.levelH+8)<=m.foot+.001);
      assert.ok(m.foot+48<=frame.bottom/frame.k-7.99);
    }
  }
  assert.deepEqual(chapterLevels(10).map(l=>l.id),[91,92,93,94,95,96,97,98,99]);
});

test('B36 四个筛选范围与末页六格，旧选择不覆盖新页首件',()=>{
  assert.deepEqual(tabs.map(([key])=>entries(key).length),[30,8,12,10]);
  const all=[0,1,2].map(page=>shelf('all',page,null));
  assert.deepEqual(all.map(p=>p.items.length),[12,12,6]);
  assert.deepEqual(all.flatMap(p=>p.items),CODEX_ENTRIES);
  assert.equal(shelf('all',2,all[0].active.id).active,all[2].items[0]);
  assert.equal(shelf('all',2,CODEX_ENTRIES[29].id).active,CODEX_ENTRIES[29]);
  assert.equal(shelf('special',2,null).page,0);
  assert.equal(shelf('all',-1,null).page,0);
});

test('B36 设施短文案保留加成、生效关卡和店员实际间隔',()=>{
  for(const def of FACILITIES) {
    for(let i=0;i<=def.maxLevel;i++) {
      const text=briefEffect(def.id,i);
      assert.deepEqual(text.match(/[0-9.]+/g),def.effectText(i).match(/[0-9.]+/g));
      if(def.id==='clerk'&&i)assert.ok(text.includes(CLERK_INTERVALS[i].toFixed(1)+'s'));
    }
  }
});

test('B36 配送票标记、五题徽标和三十对收藏分件均在正式图集中',()=>{
  const path='assets/resources/clay/';
  const frames=JSON.parse(readFileSync(path+'frames.json','utf8'));
  const png=readFileSync(path+'shared/tickets.png');
  for(const id of ['flag','crown','full','empty',...DAILY_THEMES.map(t=>t.id)]) {
    const [x,y,w,h]=frames.tickets[id];
    assert.ok(x>=2&&y>=2&&w>0&&h>0&&x+w<=png.readUInt32BE(16)-2&&y+h<=png.readUInt32BE(20)-2);
  }
  for(const {id} of CODEX_ENTRIES) {
    assert.ok(frames.book['card_'+id] && frames.book['lock_'+id]);
    assert.notDeepEqual(frames.book['card_'+id],frames.book['lock_'+id]);
  }
});

test('选关区分缺星、前章未过和补星推荐，其他章保留本章进度',()=>{
  const save=loadSave();
  assert.equal(chapterProgress(save,2,0,30).label,'0 / 12 · 差 12');
  for(let id=1;id<=4;id++)save.records[id]={grade:'S',stars:3,bestScore:9000};
  assert.equal(chapterProgress(save,2,0,30).label,'先过第 10 关');
  for(let id=1;id<=20;id++)save.records[id]={grade:'B',stars:1,bestScore:9000};
  const first=chapterProgress(save,1,10,30);
  assert.equal(first.recommended,1);
  assert.equal(first.label,'补星 · 差 10');
  assert.equal(first.fraction,20/30);
  assert.equal(chapterProgress(save,2,10,30).label,'本章 10 / 30');
  assert.equal(chapterProgress(save,3,0,30).label,'20 / 30 · 差 10');
});
