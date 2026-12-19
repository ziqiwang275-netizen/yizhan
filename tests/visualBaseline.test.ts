import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gradeTargets,LEVELS} from '../assets/scripts/core/levels';
import {Game} from '../assets/scripts/core/game';
import {announcementFrame,briefNotice,scoreTrack} from '../assets/scripts/view/hudState';
import {makeFrame} from '../assets/scripts/view/layout';

test('游戏视觉 0.0.1 · 99 关过关分与实际评分边界一致，目标条不溢出',()=>{
  for(const level of LEVELS){
    const threshold=Math.ceil(level.targetScore*.6);
    for(const score of [threshold-1,threshold,level.targetScore,level.targetScore*2]){
      const g=new Game(level,19);
      g.score=score;
      if (score >= threshold) {
        const idle=scoreTrack(g);
        assert.equal(idle.passed,false);
        assert.equal(idle.label,'需手动分拣');
      }
      g.placed=g.manualHandled=1;
      const track=scoreTrack(g);
      g.end();
      const s=g.settlement!;
      assert.equal(track.passed,s.cleared);
      const {A,S}=gradeTargets(level);
      assert.equal(track.label,!s.cleared?'过关分 '+threshold:score<A?'A 线 '+A:score<S?'S 线 '+S:'已达 S 线');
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

test('P08.3 · 99 关 B/A/S 相邻分值、漏件与手动资格一致',()=>{
  const percents=[150,130,120,115,115,110,108,105,104,104];
  for(const level of LEVELS){
    const {B,A,S}=gradeTargets(level);
    assert.equal(S,Math.ceil(level.targetScore*percents[level.chapter-1]/100));
    for(const [score,overflow,manual,grade] of [
      [B-1,0,1,'C'],[B,0,1,'B'],[A-1,0,1,'B'],[A,0,1,'A'],[S-1,1,1,'A'],
      [S,1,1,'S'],[S,2,1,'A'],[S,0,0,'C'],
    ] as const){
      const g=new Game(level,12);
      g.overflow=overflow;
      g.manualHandled=g.placed=manual;
      g.score=score;
      const track=scoreTrack(g);
      assert.equal(track.label==='已达 S 线',grade==='S');
      assert.equal(track.marks[0].lit,grade!=='C');
      assert.equal(track.marks[1].lit,grade==='S'||grade==='A');
      g.end();
      assert.equal(g.settlement!.grade,grade);
    }
  }
});
