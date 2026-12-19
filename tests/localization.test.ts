import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CODEX_ENTRIES, DAILY_TASKS, CHECK_IN_REWARDS, FACILITIES } from '../assets/scripts/core/meta';
import { SORT_THEMES } from '../assets/scripts/core/categories';
import { briefEffect } from '../assets/scripts/view/metaLayout';
import { english, setLanguage, uiText } from '../assets/scripts/view/localization';

test('视觉 0.0.2 · 语言切换、异常偏好和回切不污染原始文本', () => {
  setLanguage(undefined);
  assert.equal(english(),false);
  const source='点击问号包裹扫码';
  assert.equal(uiText(source),'点问号扫码');
  setLanguage('en');
  assert.equal(uiText(source),'Tap ? to scan');
  assert.equal(uiText('0123456789 / 297'),'0123456789 / 297');
  assert.equal(uiText('未配置的测试文案'),'未配置的测试文案');
  setLanguage('bad');
  assert.equal(uiText(source),'点问号扫码');
});

test('视觉 0.0.2 · 所有主题、分区、图鉴名称与特性、设施等级、任务和签到奖励均能译出', () => {
  setLanguage('en');
  const words=[
    ...Object.values(SORT_THEMES).flatMap(t=>[t.title,...t.zones.map(z=>z.name+(t.id==='region'?'区':''))]),
    ...FACILITIES.flatMap(f=>[f.name,...Array.from({length:f.maxLevel+1},(_,i)=>briefEffect(f.id,i))]),
    ...CODEX_ENTRIES.flatMap(p=>[p.name,p.trait,p.name+'  ·  '+p.trait]),
    ...DAILY_TASKS.map(t=>t.desc), ...CHECK_IN_REWARDS.map(t=>t.label),
  ];
  for(const word of words)assert.doesNotMatch(uiText(word),/[一-鿿]|^$/,word);
  setLanguage('zh');
});

test('视觉 0.0.2 · 嵌套目标、惩罚、奖励与排名保留数值及动作', () => {
  setLanguage('en');
  assert.equal(uiText('请按住亮框里的包裹，拖到「饮品」货架'),'Drag to Drinks');
  assert.equal(uiText('请点击亮框里的「东区」货架缠泡泡纸'),'Tap East to wrap');
  assert.equal(uiText('扣 25 分 · 连击清零 · 溢出 +1'),'-25 · Combo lost · +1 miss');
  for(let chapter=1;chapter<=9;chapter++){
    assert.equal(uiText('第 '+chapter+' 章 · 三波高峰'),'Ch. '+chapter+' · 3 waves');
  }
  assert.equal(uiText('今日爆单  ·  84000 分'),'Daily · 84000 pts');
  assert.equal(uiText('图鉴「标准纸箱、文件袋」好评 +40'),'Box, Mail · +40 likes');
  assert.equal(uiText('还差 1 颗星章解锁第 2 章'),'1 more star for Ch. 2');
  assert.equal(uiText('还差 3 颗星章解锁第 9 章'),'Need 3 stars for Ch. 9');
  setLanguage('zh');
});

test('B46 事件名称独立于秒数，题目提示与解压计数分开翻译', () => {
  setLanguage('en');
  for (const [zh,en] of [
    ['西区催件','West rush'],['货车抛锚','Breakdown'],['团购发货','Bulk order'],
    ['种子','Seed'],['已上架','Sorted'],['已打包','Shipped'],
    ['点问号扫码，再按商品归类','Tap ? to scan, then sort'],['超重件先称重','Weigh first'],
    ['退货投异常箱','Use Returns'],['留心上下两条传送带','Watch both belts'],
    ['易碎件上架后点列加固','Tap shelf to wrap fragile boxes'],
  ]) assert.equal(uiText(zh),en);
  setLanguage('zh');
});

test('P07 · 中英文追分、补星和模拟榜提示',()=>{
  setLanguage('en');
  try{
    for(const phrase of ['本章 23 / 30','补星 · 第 2 关','A 级 · 溢出超限','距 S 级还差 750 分',
      '全 297 星达成！','白银快手 · 距黄金站长还差 500 分','模拟榜第 11 名 · 超越 0%',
      '2026-12-18 · 模拟榜 · 无设施加成','距「午夜拆箱猫」还差 100 分','当前 800 分 · 已达 S 线']){
      assert.doesNotMatch(uiText(phrase),/[一-鿿]/);
    }
  }finally{setLanguage('zh');}
});
