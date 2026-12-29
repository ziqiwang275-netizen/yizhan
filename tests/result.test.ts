import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeFrame } from '../assets/scripts/view/layout';
import { arrive, challengeLayout, dialogLayout, rescueHint, resultLayout, videoFailure } from '../assets/scripts/view/resultLayout';

test('B37 三种弹窗从徽章至末键均在安全区，连续画幅不挤占触点',()=>{
  for(let h=640;h<=940;h+=5){
    const f=makeFrame(360,h);
    for(const key of ['pause','prop','revive'] as const) {
      const rows=key==='revive'?2:3;
      const a=dialogLayout(f,key,rows);
      assert.ok(a.y-36>=f.top/f.k && a.y+a.height<=f.bottom/f.k);
      assert.ok(a.bh>=44 && a.by+rows*(a.bh+10)-10<=a.y+a.height);
    }
  }
});

test('B37 结算常驻明细在短屏保留间隔，解压只占两行操作',()=>{
  for(const [w,h] of [[360,640],[390,845],[430,932],[360,840],[375,667]]){
    const f=makeFrame(w,h);
    for(const rest of [false,true]){
      const a=resultLayout(f,rest);
      assert.ok(a.bh>=44&&a.boxH>=260);
      assert.ok(Math.abs(a.last+a.bh+8-f.bottom/f.k)<.001);
      assert.ok(a.main-a.actions>51.99||rest);
      assert.equal(a.main===a.actions,rest);
    }
  }
});

test('B37 复活提示区分分数不足、已达 B 线和每日冲榜',()=>{
  assert.match(rescueHint(false,6.8,119,200),/差 1 分 · 还剩 7 秒/);
  assert.match(rescueHint(false,6.8,120,200),/已过 B 线，还要坚持 7 秒/);
  assert.match(rescueHint(true,Infinity,120,0),/继续冲榜/);
  assert.match(videoFailure('cancelled'),/已取消/);
  assert.match(videoFailure('unavailable'),/播放失败/);
  assert.match(videoFailure('quota_exceeded'),/次数已用完/);
});

test('B37 章与星的入场时序可直接落稳，时间越界不反弹',()=>{
  assert.equal(arrive(-90,150),0);
  assert.equal(arrive(0,170),0);
  assert.ok(arrive(90,195)>.5);
  assert.equal(arrive(195,195),1);
  assert.equal(arrive(330-2*90,150),1);
  assert.equal(arrive(1000,170),1);
});

test('UI 0.0.3 · 闯关成绩单和明细共用安全区内的操作位置',()=>{
  for(const w of [360,375,390,430])for(let h=640;h<=940;h+=5){
    const f=makeFrame(w,h), a=challengeLayout(f);
    assert.ok(a.desk-a.dogW*.85>=f.nav/f.k-1);
    assert.ok(a.divider-a.cardY>=140);
    assert.ok(a.videoY+44+8<=a.main);
    const penalty=challengeLayout(f,true,7);
    assert.ok(penalty.divider-penalty.cardY-34-23-7>=7*18-.001);
    assert.equal(penalty.main,a.main);
    assert.equal(penalty.videoY,a.videoY);
    assert.ok(penalty.desk-penalty.dogW*.85>=f.nav/f.k-1);
    const plain=challengeLayout(f,false);
    assert.equal(plain.main,a.main);
    assert.equal(plain.last,a.last);
    assert.ok(plain.divider>=a.divider+43 && plain.videoY<=plain.cardY+plain.height-11);
    assert.ok(a.mainH>=44&&a.main+a.mainH+8<=a.last+.001);
    assert.ok(a.last+45<=f.bottom/f.k);
  }
});
