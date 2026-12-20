import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, statSync } from 'node:fs';
import { cueGain, sfx, type Cue } from '../assets/scripts/platform/sfx';
import { setStorageBackend, saveSound, soundEnabled } from '../assets/scripts/platform/storage';
import { setLanguage, uiText } from '../assets/scripts/view/localization';

test('A03 · 音频偏好相互独立，写入不触碰原存档', () => {
  const data = new Map([['progress','1']]);
  setStorageBackend({
    getItem: key => data.get(key) ?? null,
    setItem: (key,value) => { data.set(key,value); },
    removeItem: key => { data.delete(key); },
  });
  try {
    assert(soundEnabled('music') && soundEnabled('effects'));
    saveSound('music',false);
    assert(!soundEnabled('music') && soundEnabled('effects'));
    saveSound('effects',false);
    saveSound('music',true);
    assert(soundEnabled('music') && !soundEnabled('effects'));
    assert.equal(data.get('progress'),'1');
    assert.equal(data.size,3);
  } finally { setStorageBackend(null); }
});

test('A03 · 音效静音覆盖所有采样，落箱分层与发货变体按事件选择', () => {
  const calls: [Cue,number][] = [];
  sfx.sample = (id,delay) => { calls.push([id,delay]); return true; };
  try {
    sfx.enabled=false;
    sfx.playGrab(); sfx.playPlace(1,true); sfx.playVipPlace(); sfx.playPack(2); sfx.cue('J01');
    assert.deepEqual(calls,[]);
    sfx.enabled=true;
    sfx.playGrab(); sfx.playPlace(8,true); sfx.playPlace(9);
    assert.deepEqual(calls,[['S01',0],['S02',0],['N08',.019],['F01',.046],['S02',0],['N01',.019]]);
    calls.length=0;
    sfx.playPack(1); sfx.playPack(2); sfx.playPack(3,true); sfx.playPack(1,false,true);
    assert.deepEqual(calls.map(c=>c[0]),['P01','P02','P03','P04']);
  } finally { sfx.enabled=true; sfx.sample=undefined; }
});

test('A03 · 双语开关与全部本地音效资源', () => {
  setLanguage('en');
  try {
    assert.deepEqual(['音乐 · 开','音乐 · 关','音效 · 开','音效 · 关'].map(uiText),
      ['Music · On','Music · Off','Sound FX · On','Sound FX · Off']);
  } finally { setLanguage('zh'); }
  const ids = Object.keys(cueGain);
  assert.equal(ids.length,49);
  let bytes=0;
  for (const id of ids) {
    const file='assets/resources/clay/workshop/'+id+'.mp3';
    bytes+=statSync(file).size;
    assert.equal(JSON.parse(readFileSync(file+'.meta','utf8')).importer,'audio-clip');
  }
  assert(bytes<=300000);
});
