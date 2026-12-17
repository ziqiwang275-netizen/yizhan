import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS} from '../assets/scripts/core/levels';
import {Game} from '../assets/scripts/core/game';
import {announcementFrame,briefNotice,scoreTrack} from '../assets/scripts/view/hudState';
import {makeFrame} from '../assets/scripts/view/layout';

test('游戏视觉 0.0.1 · 99 关过关分与实际评分边界一致，目标条不溢出',()=>{
  for(const level of LEVELS){
    const threshold=Math.ceil(level.targetScore*.6);
    for(const score of [threshold-1,threshold,level.targetScore,level.targetScore*2]){
      const g=new Game(level,19);
      g.score=score;
      const track=scoreTrack(score,level.targetScore);
      g.end();
      const s=g.settlement!;
      assert.equal(track.passed,s.cleared);
      assert.equal(track.label,s.cleared?'目标 '+level.targetScore:'过关分 '+threshold);
      assert.ok(track.ratio>=0&&track.ratio<=1);
    }
  }
});

test('游戏视觉 0.0.1 · 开场牌最大缩放避开胶囊、表盘和手势区',()=>{
  for(const [w,h] of [[360,640],[390,845],[360,840],[430,932],[393,852]]){
    for(const insets of [{},{top:46,menuLeft:w-130,menuBottom:104}]){
      const f=makeFrame(w,h,insets),k=f.k;
      const a=announcementFrame(w,f.titleRight/k,f.top/k);
      assert.ok(a.x-a.w*.51>=0 && a.x+a.w*.51<=f.titleRight/k);
      assert.ok(a.y-a.h*.51>=f.top/k && a.y+a.h*.51<f.nav/k);
    }
  }
});

test('游戏视觉 0.0.1 · 窄提示保留真实损失、错误目标及模拟标识',()=>{
  assert.equal(briefNotice('急件超时 扣 24 分 · 连击清零 · 溢出 +2'),'急件 -24\n溢出 +2');
  assert.equal(briefNotice('放错了 · 应放饮品'),'放错了\n放饮品');
  assert.equal(briefNotice('已消耗 50 好评使用喘息'),'喘息生效\n-50 好评');
  assert.equal(briefNotice('帮手已生效（模拟广告）'),'帮手生效\n模拟广告');
  assert.equal(briefNotice('播放失败，未扣次数'),'播放失败\n未扣次数');
});
