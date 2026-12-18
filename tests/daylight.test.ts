import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { WINDOW_LOOP, WindowFocus, windowPose } from '../assets/scripts/view/ambientMotion';

const themes=['region','promo','fresh','night','mega'] as const;
const peaks=[3600,1780,2590,1520,2680];
const zero=(n:number)=>assert.ok(Math.abs(n)<1e-9);

test('B49 上窗落叶错峰、胶带回弹、云仓两次提箱，收静时全部归零',()=>{
  const a=windowPose('region',1300,1),b=windowPose('region',7900,1);
  assert.ok(a.theme==='region'&&a.near.alpha>0&&a.far.alpha===0);
  assert.ok(b.theme==='region'&&b.near.alpha===0&&b.far.alpha>0);
  const tape=windowPose('promo',2810,1);
  assert.ok(tape.theme==='promo'&&tape.kick===1);
  for(const [t,k,h] of [[2500,1,1],[8000,1,.48],[2500,.45,.45],[8000,0,0],[10800,1,0]]){
    const pose=windowPose('mega',t,k);
    assert.ok(pose.theme==='mega'&&pose.lift===h);
  }
  for(const theme of themes)assert.equal(windowPose(theme,3000,0).k,0);
});

test('B38 各景关键动作和错时方向沿用 B12',()=>{
  const leaf=windowPose('region',3600,1);
  assert.ok(leaf.theme==='region'&&leaf.x>.34&&leaf.alpha>.7&&leaf.shine>0);
  const tape=windowPose('promo',1780,1);
  assert.ok(tape.theme==='promo'&&tape.tip===1&&tape.curl>0&&tape.curl<tape.tip);
  const hem=windowPose('fresh',2590,1);
  assert.ok(hem.theme==='fresh'&&hem.first===.42&&hem.next>0&&hem.next<hem.first);
  const lights=windowPose('night',1520,1);
  assert.ok(lights.theme==='night'&&lights.a===-.222&&lights.a<lights.b&&lights.b<0);
  const jaw=windowPose('mega',2000,1);
  assert.ok(jaw.theme==='mega'&&jaw.jaw>jaw.load&&jaw.load>0);
});

test('B38 五景 10.8 秒首尾闭合，20、30、60 Hz 采样无越界',()=>{
  for(const theme of themes){
    assert.deepEqual(windowPose(theme,0,1),windowPose(theme,WINDOW_LOOP,1));
    for(const hz of [20,30,60])for(let i=0;i<hz*10.8;i++){
      const a=windowPose(theme,i*1000/hz,1);
      switch(a.theme){
        case 'region':
          if(a.alpha>0)assert.ok(a.x>.25&&a.x<.61&&a.y>5&&a.y<51);
          break;
        case 'promo':assert.ok(a.tip>=0&&a.tip<=1&&a.curl>=0&&a.curl<=1);break;
        case 'fresh':assert.ok(Math.abs(a.first)<=.42&&Math.abs(a.next)<=.42*.79);break;
        case 'night':assert.ok(Math.abs(a.a)<=.222&&Math.abs(a.b)<=.168);break;
        case 'mega':assert.ok(Math.max(a.jaw,a.load)+242<256);break;
      }
    }
  }
});

test('B38 急件降至 45%，警报与减动优先，抓取收静后恢复',()=>{
  const f=new WindowFocus();
  assert.equal(f.strength(0,false,true),.45);
  for(const t of peaks)assert.equal(f.strength(t,true,true),0);
  f.press(1400);
  zero(f.sample(1490)-.5);
  zero(f.sample(1580));
  f.release(3720,180);
  zero(f.sample(3900));
  zero(f.sample(4280)-.5);
  zero(f.sample(4660)-1);
  f.press(5100);
  f.release(5360,620);
  f.press(5480);
  f.release(5690,180);
  zero(f.sample(5980));
  zero(f.sample(6740)-1);
});

test('B38 小型图集、主题章、受光和同纹理接触影均可寻址',()=>{
  const table=JSON.parse(readFileSync('assets/resources/clay/frames.json','utf8'));
  for(const theme of themes){
    for(const role of ['Badge','Cell','Rim','Sky','Desk'])assert.ok(table.daylight[theme+role]);
    assert.deepEqual(table[theme].rack_shadow.slice(2),table.common.rack_shadow.slice(2));
  }
  for(const key of ['lamp0','lamp1','hem0','hem1','clamp','tote','blade','glint','sill'])assert.ok(table.daylight[key]);
});
