import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DeskMotion, lobbyPose, resultPose } from '../assets/scripts/view/actorMotion';
import { strikeOnce, type Dispatch } from '../assets/scripts/view/clayMotion';

function batch(born=0): Dispatch {
  return {born,zone:0,points:213,chain:1,vip:false,alert:false,struck:false};
}

test('B49 先收爪提箱再落桌，日光落叶在主动作结束后收静',()=>{
  const prep=lobbyPose(6.4),lift=lobbyPose(6.9),land=lobbyPose(7.43);
  assert.ok(prep.prep>.99&&prep.lift===0);
  assert.ok(lift.lift===1&&lift.grip===1&&lift.leaf>0);
  assert.ok(land.lift===0&&land.land===1);
  assert.equal(lobbyPose(9).leaf,0);
  assert.equal(lobbyPose(9).light,0);
  for(const t of [5.8,6.4,6.9,7.43,8.2,10.8])assert.deepEqual(lobbyPose(t,true),lobbyPose(0,true));
});

test('B49 预警后松肩眨眼跟随解除时刻，中断和减动不补播',()=>{
  const dog=new DeskMotion();
  dog.sample(8,true,null,false,false);
  assert.equal(dog.sample(8.5,true,null,false,false).drip,1);
  dog.sample(9,false,null,false,false);
  assert.equal(dog.sample(9.22,false,null,false,false).release,1);
  assert.equal(dog.sample(9.22,false,null,false,true).release,0);
  dog.interrupt();
  assert.equal(dog.sample(9.23,false,null,false,false).release,0);
});

test('B49 举单高光只出现一次，正帽后点头，左右爪错时收回',()=>{
  assert.equal(resultPose('win',580).shine,1);
  assert.equal(resultPose('win',680).glint,1);
  assert.equal(resultPose('win',1100).glint,0);
  assert.equal(resultPose('win',580,true).shine,0);
  const bow=resultPose('loss',1550);
  assert.equal(bow.reach,0);
  assert.equal(bow.nod,1);
  const rest=resultPose('rest',1000);
  assert.ok(rest.handL[1]>rest.handR[1]);
  for(const key of ['win','rest','loss'] as const)
    assert.deepEqual(resultPose(key,2100),resultPose(key,3400));
});

test('B35 首页呼吸和接箱顺序，循环与减动不漂移',()=>{
  assert.deepEqual(lobbyPose(0),lobbyPose(10.8));
  assert.ok(lobbyPose(6.18).look>lobbyPose(6.18).grip);
  assert.equal(lobbyPose(6.495).grip,1);
  assert.equal(lobbyPose(6.89).tilt,1);
  assert.equal(lobbyPose(7.51).tilt,0);
  assert.ok(lobbyPose(7.51).tail>.85);
  assert.deepEqual(lobbyPose(6.89,true),lobbyPose(0,true));
});

test('B35 先转眼再转头，拖动收小头部动作',()=>{
  const dog=new DeskMotion();
  dog.sample(0,false,null,false,false);
  const eyes=dog.sample(.06,false,1,false,false);
  assert.ok(eyes.gaze>.8 && eyes.turn===0);
  const head=dog.sample(.3,false,1,false,false);
  assert.ok(head.turn>15);
  assert.ok(dog.sample(.6,false,1,true,false).turn<6);
});

test('B35 三笔复用首章，20 / 30 / 60 fps 都只压一次爪，尾巴跟随',()=>{
  for (const rate of [20,30,60]) {
    const dog=new DeskMotion(),group=batch(.007);
    dog.receive(group,true);
    let hits=0,pressed=false;
    for (let i=0;i<=rate;i++) {
      const now=i/rate;
      if (i===rate/10 || i===rate/5) dog.receive(group,false);
      const strike=strikeOnce(group,now);
      const p=dog.sample(now,false,null,false,false);
      if (strike) assert.equal(p.tap,1);
      if (!pressed && p.tap>.9) hits++;
      pressed=p.tap>.9;
      if (i===rate/2) assert.ok(p.wag>.65);
    }
    assert.equal(hits,1);
  }
});

test('B35 危急只压爪，解除后 200 ms 松肩，教学中断不补播',()=>{
  const dog=new DeskMotion(),group=batch();
  dog.receive(group,true);
  dog.sample(0,true,null,false,false);
  strikeOnce(group,.2);
  assert.equal(dog.sample(.2,true,null,false,false).tap,1);
  assert.equal(dog.sample(.34,true,null,false,false).joy,0);
  dog.sample(.4,false,null,false,false);
  assert.ok(Math.abs(dog.sample(.5,false,null,false,false).tense-.5)<1e-6);
  assert.equal(dog.sample(.6,false,null,false,false).tense,0);
  dog.interrupt();
  dog.receive(group,false);
  assert.equal(dog.sample(.61,false,null,false,false).wag,0);
  const next=batch(.7);
  dog.receive(next,true);
  strikeOnce(next,.9);
  assert.equal(dog.sample(.9,false,null,false,true).tap,.46);
});

test('B35 举单爪贴单角，扶箱完成再正帽，收工双爪错开伸展',()=>{
  for (let ms=0;ms<=2100;ms+=5) {
    const {slip,handR}=resultPose('win',ms);
    const dx=handR[0]-slip.x,dy=handR[1]-slip.y;
    assert.ok(Math.abs(dx*Math.cos(slip.angle)+dy*Math.sin(slip.angle)+102)<1e-6);
    assert.ok(Math.abs(-dx*Math.sin(slip.angle)+dy*Math.cos(slip.angle)-131)<1e-6);
    const p=resultPose('loss',ms);
    if (p.reach===1) {
      assert.ok(p.steady>=1);
      assert.equal(p.handR[0]-p.brim[0],47);
      assert.equal(p.handR[1]-p.brim[1],7);
    }
  }
  const p=resultPose('rest',430);
  assert.ok(p.handL[1]<p.handR[1]);
  for (const kind of ['win','loss','rest'] as const)
    assert.deepEqual(resultPose(kind,0,true),resultPose(kind,1800,true));
});

test('B35 柜台和结算角色图集分件完整且不越界',()=>{
  const dir='assets/resources/clay/';
  const frames=JSON.parse(readFileSync(dir+'frames.json','utf8')).actor;
  const image=readFileSync(dir+'workshop/actor.png');
  for (const key of 'face shirt tail ear_l ear_r paw_l paw_r eye muzzle head cap slip parcel'.split(' ')) {
    const [x,y,w,h]=frames[key];
    assert.ok(w>0 && h>0 && x>=2 && y>=2 && x+w<=image.readUInt32BE(16)-2 && y+h<=image.readUInt32BE(20)-2,key);
  }
});
