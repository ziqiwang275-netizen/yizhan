import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { getSortTheme } from '../assets/scripts/core/categories';
import { DAILY_THEMES, buildDailyLevel } from '../assets/scripts/core/daily';
import { LEVELS, RELAX_TIERS, relaxLevel } from '../assets/scripts/core/levels';
import { FACILITIES, CODEX_ENTRIES, NO_BUFFS } from '../assets/scripts/core/meta';
import { arrivalTime, binPose, guideRows, heldPose, landingSquash, returnPose, RETURN_TIME, ButtonPress, homeIdle, parcelFace, PACK_TIME, packPose, remaining, shelfHint, shelfState } from '../assets/scripts/view/clayMotion';
import { DESIGN_W, makeFrame, computeLayout, hitZone, modalBounds, workbenchFrame } from '../assets/scripts/view/layout';
import { hudClock, overflowState, urgentClock } from '../assets/scripts/view/hudState';
import { Game } from '../assets/scripts/core/game';

import { collectDispatch, reserveReceipt, strikeOnce, type Dispatch } from '../assets/scripts/view/clayMotion';
import { stampPcm } from '../assets/scripts/platform/sfx';

const dir = 'assets/resources/clay/';
const frames: Record<string, Record<string, number[]>> = JSON.parse(readFileSync(dir+'frames.json','utf8'));

test('基础资源沿用 B27 字库和许可，主键与导航分件可用', () => {
  const source = 'docs/美术预览/v0.0.2/分批制作预览/B27/r01/';
  const spec = JSON.parse(readFileSync(source + 'typeface.json', 'utf8'));
  const font = readFileSync(dir + 'round.ttf');
  assert.equal(createHash('sha256').update(font).digest('hex'), spec.sha256);
  for (const c of '闯资源符域≤0123456789') assert.ok(spec.chars.includes(c), c);
  assert.equal(readFileSync(dir + 'OFL.txt', 'utf8'), readFileSync(source + 'OFL.txt', 'utf8'));
  for (const key of ['startCap', 'play', 'prev', 'next', 'back']) assert.ok(frames.common[key], key);
});

test('合盖、贴带、落章、回弹与飞离按同一时间轴采样，跳帧不会丢印', () => {
  const start = packPose(0), impact = packPose(0.215);
  assert.equal(start.close + start.tape + start.stampAlpha, 0);
  assert.ok(!packPose(0.199).marked);
  assert.equal(impact.close*impact.tape*impact.seal, 1);
  assert.ok(impact.marked && impact.sy < 1 && impact.sx > 1 && impact.depart === 0);
  assert.ok(packPose(0.29).sy > 1);
  assert.ok(packPose(0.33).marked && !packPose(0.33).stampAlpha);
  assert.equal(packPose(PACK_TIME).alpha, 0);
  assert.deepEqual(packPose(PACK_TIME+0.1), packPose(PACK_TIME));
});

test('异常箱在悬停时不开具回执，收件后先吞件再显示确认，超时复位', () => {
  const hover = binPose(2, true);
  assert.ok(hover.lid === 1 && !hover.mail && !hover.check);
  assert.ok(binPose(0.05, false).mail && !binPose(0.05, false).check);
  assert.ok(!binPose(0.17, false).mail && binPose(0.17, false).check);
  const end = binPose(0.42, false);
  assert.ok(!end.mail && !end.check && !end.lid && !end.press);
});

test('分层操作件全部来自常驻图集，评级章保留高清源帧', () => {
  for (const key of [
    'contact','scanBeam','weighDeck','weighHand','weighPan','weighDial',
    'rtnBed','rtnMail','rtnLid','rtnFace','rtnCheck','rtnArrow',
    'crewRim','crewHull','crewPin','crewBlade','seal_handle','seal_block','seal_ink',
  ]) assert.ok(frames.common[key], key);
  for (const tier of ['S','A','B','C']) assert.ok(frames.common['grade_'+tier][2] >= 208);
});

test('挑战、解压及每日主题都具备实际可生成的分区和单品图案', () => {
  for (const level of [...LEVELS, ...RELAX_TIERS.map(t => relaxLevel(t.key)), ...DAILY_THEMES]) {
    const theme = getSortTheme(level.sortTheme);
    const atlas = frames[theme.id];
    for (const name of ['window', 'transom', 'worktop']) assert.ok(atlas[name], theme.id+'/'+name);
    for (let z=0; z<level.zones; z++) {
      const count = theme.subItemMode ? theme.zones[z].items.length : 1;
      for (let i=0; i<count; i++) {
        const key = 'box_'+z+'_'+i;
        assert.ok(atlas[key], theme.id+'/'+key);
      }
    }
  }
  for (const entry of CODEX_ENTRIES) {
    assert.ok(frames.book['card_'+entry.id]);
    assert.ok(frames.book['lock_'+entry.id]);
  }
  for (const f of FACILITIES) assert.ok(frames.common[f.id]);
  for (const name of ['body','head','eyes','left','right','cuffs','parcel']) {
    const [, , w, h, x, y] = frames.home['dog_'+name];
    assert.ok(x>=0 && y>=0 && x+w<=440 && y+h<=396);
  }
});

test('B40 合批分件与使用它们的图集一起加载，不依赖其他主题常驻', () => {
  for (const key of ['flat','curve','axle']) assert.ok(frames.common[key],key);
  for (const key of ['rack_shadow','rack_rivet']) {
    assert.deepEqual(frames.home[key].slice(2,4),frames.common[key].slice(2,4));
  }
  assert.ok(frames.daylight.flat);
  for (const theme of ['region','promo','fresh','night','mega']) {
    assert.deepEqual(frames[theme].stripe.slice(2,4),[10,76],theme);
  }
});

const bundleOf:Record<string,string> = {
  home:'lobby',entry:'lobby',actor:'workshop',daylight:'workshop',
  common:'shared',tickets:'shared',book:'collection',
};

test('首页首包与关卡分包独立，图集路径及原生 UUID 唯一', () => {
  const ids=new Set<string>();
  for (const group of Object.keys(frames)) {
    const bundle=bundleOf[group]??group;
    const config=JSON.parse(readFileSync(dir+bundle+'.meta','utf8')).userData;
    assert.equal(config.isBundle,true);
    assert.equal(config.bundleName,bundle);
    assert.equal(config.bundleConfigID,'clayLocal');
    const id=JSON.parse(readFileSync(dir+bundle+'/'+group+'.png.meta','utf8')).uuid;
    assert.ok(id&&!ids.has(id),group);
    ids.add(id);
  }
  const config=JSON.parse(readFileSync('settings/v2/packages/builder.json','utf8')).bundleConfig.custom.clayLocal.configs;
  assert.equal(config.miniGame.preferredOptions.compressionType,'subpackage');
  assert.equal(config.web.preferredOptions.compressionType,'merge_dep');
  for (const key of 'mint cream rack_rivet rack_shadow cash heart star clock flame cup upgrade book task calendar startCap play'.split(' ')) {
    assert.deepEqual(frames.entry[key].slice(2),frames.common[key].slice(2),key);
  }
});

test('原生图集尺寸、边距及帧间隔离', () => {
  for (const [group, entries] of Object.entries(frames)) {
    const png = readFileSync(dir+(bundleOf[group]??group)+'/'+group+'.png');
    const width = png.readUInt32BE(16), height = png.readUInt32BE(20);
    assert.ok(width<=2048 && height<=2048);
    const boxes = Object.values(entries);
    boxes.forEach(([x,y,w,h], i) => {
      assert.ok(w>0 && h>0 && x>=2 && y>=2 && x+w<=width-2 && y+h<=height-2);
      for (const [a,b,c,d] of boxes.slice(0,i)) {
        assert.ok(x+w+4<=a || a+c+4<=x || y+h+4<=b || b+d+4<=y, group);
      }
    });
  }
});

test('四种竖屏的暂停触控区域至少为 48 × 48，避开计时牌', () => {
  for (const [w,h,top,bottom,nav,shelf,end,tray] of [
    [360,640,28,20,74,229,486,550], [390,845,48,34,95,296,625,698],
    [430,932,54,34,101,328,694,777], [360,840,37,28,84,290,632,706],
  ]) {
    for (const host of [undefined, {top,bottom,menuBottom:top+38,menuLeft:w-99},
      {top,bottom,menuBottom:top+39,menuLeft:w-112}]) {
      const f = makeFrame(w,h,host);
      const {k,pause:p} = f;
      const near = (a:number,b:number) => assert.ok(Math.abs(a/k-b)<.01, `${w}×${h}: ${a/k} vs ${b}`);
      near(f.nav,nav);
      assert.ok(p.w/k>=48 && p.h/k>=48 && p.x+p.w<=DESIGN_W);
      assert.ok(p.y>=f.nav && p.y+p.h<=f.nav+f.hud);
      assert.ok(f.titleRight<=(host?.menuLeft??w)*k);
      const level = computeLayout(6,6,2,f);
      if (!host) near(level.shelfTop,shelf);
      near(level.shelfEnd,end);
      near(f.props[0].y,tray);
      for (const z of level.zones) {
        assert.ok(z.w>=44*k && z.h>0);
        assert.equal(hitZone(level,z.x+z.w,z.y),-1);
        assert.equal(hitZone(level,z.x,z.y+z.h),-1);
      }
      for (const group of [[...f.modes,f.start,...f.entries],[f.station,f.bin,...f.props,p]]) {
        for (const [i,r] of group.entries()) {
          assert.ok(r.w>=44*k && r.h>=44*k && r.y>=f.nav && r.y+r.h<=f.bottom);
          for (const t of group.slice(i+1)) {
            assert.ok(Math.max(r.x-t.x-t.w,t.x-r.x-r.w,r.y-t.y-t.h,t.y-r.y-r.h)>=8*k-.001);
          }
        }
      }
      for (const height of [286,306,354,418]) {
        const box = modalBounds(f,height);
        assert.ok(box.y>=f.nav && box.y+box.h<=f.bottom);
      }
    }
  }
});

test('首页沿用 B31 R02 触点，胶囊下移不挤走底部操作', () => {
  for (const [w,h,x,y,bw,bh] of [
    [360,640,26,444,308,64], [390,845,24,603.5,342,81],
    [430,932,24,666,382,90], [360,840,24,597,312,82],
  ]) {
    const f = makeFrame(w,h);
    assert.deepEqual(f.start,f.rect(x,y,bw,bh));
    const menu = makeFrame(w,h,{menuBottom:104,menuLeft:234});
    assert.ok(menu.nav/menu.k >= 111 && menu.titleRight/menu.k <= 226);
    assert.deepEqual(menu.entries,f.entries);
    assert.deepEqual(menu.props,f.props);
  }
});

test('悬停反馈区分分类错误、特殊装置、锁列与可上架状态', () => {
  const game = new Game(LEVELS[98], 77, 'challenge');
  const zone = game.zones[0];
  assert.equal(shelfHint({ kind: 'overweight', zone: 0 }, zone), '先称重');
  assert.equal(shelfHint({ kind: 'return', zone: -1 }, zone), '投异常箱');
  assert.equal(shelfHint({ kind: 'normal', zone: 1 }, zone), '分类不符');
  assert.equal(shelfHint({ kind: 'vip', zone: -1 }, zone), '松手入架');
  assert.equal(shelfHint({ kind: 'large', zone: 0 }, zone), '松手入架');
  const top = zone.items[zone.items.length-1];
  top.kind = 'fragile';
  assert.equal(shelfHint({ kind: 'vip', zone: -1 }, zone), '先加固');
  top.wrappingLeft = 0.3;
  assert.equal(shelfHint({ kind: 'normal', zone: 0 }, zone), '加固中');
  top.wrapped = true;
  assert.equal(shelfHint({ kind: 'normal', zone: 0 }, zone), '松手入架');
});

test('B33 按键短按立即反馈，滑出和再次按下独立回位', () => {
  const feedback = new ButtonPress();
  let depth = 0;
  const paint = (value:number) => { depth = value; };
  feedback.begin(paint);
  assert.equal(depth,.23);
  feedback.release(true);
  assert.equal(depth,.72);
  feedback.update(.055);
  assert.ok(depth>0 && depth<.72);
  feedback.begin(paint);
  feedback.update(.07);
  assert.equal(depth,1);
  feedback.release(false);
  feedback.update(.11);
  assert.equal(depth,0);
});

test('B33 静按抬起、回带中重抓、减动与落稳', () => {
  for (const [w,h] of [[360,640],[390,845],[430,932],[360,840]]) {
    const layout = computeLayout(6,6,2,makeFrame(w,h));
    const { k } = layout.frame;
    const origin = { x:270, y:layout.beltYs[1], size:120, angle:0, sy:1 };
    const down = { x:302, y:origin.y-10 };
    assert.deepEqual(heldPose(down,down,origin,0,layout,false),origin);
    assert.ok(heldPose(down,down,origin,.05,layout,false).sy<1);
    assert.ok(heldPose(down,down,origin,.16,layout,false).y<down.y);
    const p = { x:150, y:layout.shelfEnd-30 };
    const pose = heldPose(p,down,origin,0,layout,false);
    assert.equal(pose.x,p.x);
    assert.ok(Math.abs((p.y-pose.y-140*.09)/k-42)<.001);
    assert.equal(heldPose(p,down,origin,.05,layout,true).angle,0);
    for (const duration of Object.values(RETURN_TIME)) {
      assert.deepEqual(returnPose(pose,origin,0,duration,k),pose);
      assert.deepEqual(returnPose(pose,origin,duration,duration,k),origin);
      for (const fps of [20,30,60]) {
        for (let i=1;i/fps<duration;i++) {
          const mid = returnPose(pose,origin,i/fps,duration,k);
          assert.deepEqual(heldPose(mid,mid,mid,0,layout,false),mid);
        }
      }
    }
  }
  assert.ok(landingSquash(.03)>0 && landingSquash(.1)<0);
  assert.equal(landingSquash(.178),0);
  assert.equal(arrivalTime(1600,true),.086);
  assert.equal(arrivalTime(1600,false),.102);
  for (const rush of [true,false]) {
    const t = arrivalTime(780,rush);
    assert.equal(remaining(0,t),1);
    assert.ok(remaining(t/3,t)>remaining(2*t/3,t));
    assert.equal(remaining(t,t),0);
    assert.equal(remaining(2*t,t),0);
  }
});

test('B29 教学保护、溢出预警、爆仓与复活分别读取真实状态', () => {
  const lesson = new Game(LEVELS[0]);
  lesson.overflow = 4;
  lesson.update(.01);
  assert.equal(lesson.alert,true);
  assert.equal(overflowState(lesson),'protected');
  for (const overflowLimit of [3,4,5]) {
    const game = new Game(LEVELS[1],19,'challenge',{...NO_BUFFS,overflowLimit});
    game.overflow = overflowLimit-2;
    assert.equal(overflowState(game),'normal');
    game.overflow++;
    assert.equal(overflowState(game),'critical');
    game.overflow++;
    game.update(.01);
    assert.equal(overflowState(game),'failed');
    assert.ok(game.revive());
    assert.equal(overflowState(game),'normal');
    assert.ok(game.reviveBreath);
    assert.equal(game.stallLeftTime,6);
    game.update(6);
    assert.equal(game.reviveBreath,false);
    game.useProp('breath');
    assert.equal(game.stallLeftTime,10);
    assert.equal(game.reviveBreath,false);
  }
});

test('B29 挑战向上读秒，每日向下读用时，解压无警报和时限', () => {
  const game = new Game(LEVELS[1]);
  game.time = game.level.duration-10.07;
  assert.deepEqual(hudClock(game),{text:'11s',last:false});
  game.update(.08);
  assert.deepEqual(hudClock(game),{text:'10s',last:true});
  const daily = new Game(buildDailyLevel('2026-12-16').level,19,'daily');
  daily.time = 89.95;
  assert.deepEqual([daily.dailyWave,hudClock(daily)],[3,{text:'01:29',last:false}]);
  daily.update(.1);
  assert.deepEqual([daily.dailyWave,hudClock(daily)],[4,{text:'01:30',last:false}]);
  const relax = new Game(relaxLevel('easy'),19,'relax');
  relax.overflow = 4;
  assert.equal(overflowState(relax),'relax');
  assert.deepEqual(hudClock(relax),{text:'',last:false});
});

test('B29 急件按原始时长判末段，停带与加倍先后结束，拖起超时按实扣分', () => {
  const total = 4.552;
  for (const ratio of [.36,.35,.349]) {
    const clock = urgentClock(total*ratio,total);
    assert.equal(clock.seconds,2);
    assert.equal(clock.late,ratio<.35);
  }
  for (const score of [0,30,820]) {
    const game = new Game(LEVELS[32],19);
    game.belt.push({id:1000,kind:'urgent',zone:1,progress:.5,belt:0,dragging:true,
      graced:false,revealed:true,scanningLeft:0,urgentTotal:total,urgentLeft:1.26});
    game.combo = 3;
    game.score = score;
    assert.ok(game.useProp('breath').ok);
    game.update(6.02);
    assert.equal(game.flowLeftTime,0);
    assert.equal(Math.ceil(game.stallLeftTime),4);
    assert.equal(game.belt[0].urgentLeft,1.26);
    game.update(4.4);
    assert.equal(Math.ceil(game.belt[0].urgentLeft!),1);
    game.update(.85);
    assert.equal(game.belt.some(p => p.id === 1000),false);
    assert.deepEqual([game.combo,game.overflow,game.score],[0,1,Math.max(0,score-50)]);
    assert.equal(game.log.find(l => l.urgentLoss !== undefined)?.urgentLoss,Math.min(score,50));
  }
});

test('B30 四档两至六列共用柜体与热区边界，左右列缝不接收', () => {
  for (const [w,h] of [[360,640],[390,845],[430,932],[360,840]]) {
    for (const n of [2,3,4,5,6]) {
      for (const belts of [1,2] as const) {
        const layout = computeLayout(n,6,belts,makeFrame(w,h));
        for (const [i,z] of layout.zones.entries()) {
          const mid = z.x+z.w/2;
          assert.ok(z.stackTop>z.y && z.stackTop+6*z.rowH<layout.shelfEnd);
          assert.ok(z.w>=44*layout.frame.k);
          for (const y of [z.y,z.stackTop,layout.shelfEnd-1]) {
            assert.equal(hitZone(layout,z.x,y),i);
            assert.equal(hitZone(layout,z.x+z.w-1,y),i);
            assert.equal(hitZone(layout,z.x-1,y),-1);
            assert.equal(hitZone(layout,z.x+z.w,y),-1);
          }
          assert.equal(hitZone(layout,mid,z.y-1),-1);
          assert.equal(hitZone(layout,mid,layout.shelfEnd),-1);
        }
      }
    }
  }
});

test('B30 普通悬停不预判分类，大件按剩余格和缩格额度预览，锁列不亮皇冠', () => {
  const game = new Game(LEVELS[2],19);
  const zone = game.zones[0];
  const item = { id:700,kind:'normal' as const,zone:0,progress:.5,belt:0,dragging:false,
    graced:false,revealed:true,scanningLeft:0 };
  zone.items = [item];
  const aim = (pkg: typeof game.belt[number], shrink = 0) =>
    shelfState(zone,pkg,true,shrink,false,false,false,false);
  assert.deepEqual(aim(item),aim({...item,zone:1}));
  assert.equal(aim(item).tone,'aim');
  for (const kind of ['large','urgent','fragile','obscured'] as const) {
    assert.deepEqual(aim({...item,kind}),aim({...item,kind,zone:1}));
  }
  assert.equal(aim({...item,kind:'return'}).status,'投异常箱');
  assert.equal(aim({...item,kind:'large'}).landing,2);
  assert.equal(aim({...item,kind:'large'},1).landing,1);
  zone.items = Array.from({length:zone.slots-1},(_,id)=>({...item,id}));
  assert.equal(aim({...item,kind:'large'}).landing,1);
  const idle = (critical:boolean) => shelfState(zone,null,false,0,critical,false,false,false);
  assert.equal(idle(false).last,true);
  assert.equal(idle(true).last,false);
  const vip = {...item,kind:'vip' as const,zone:-1};
  const crown = () => shelfState(zone,vip,false,0,false,false,false,false).crown;
  assert.equal(crown(),true);
  const top = zone.items[zone.items.length-1];
  top.kind = 'fragile';
  assert.equal(crown(),false);
  assert.equal(aim(vip).landing,0);
  assert.equal(idle(false).last,false);
  assert.equal(idle(false).status,'点此加固');
  assert.ok(game.wrap(0).ok);
  assert.equal(idle(false).status,'加固中');
  game.update(.41);
  assert.equal(crown(),true);
});

test('B30 轨道与包裹共用行程，跨停带末帧与提速波次同步', () => {
  const game = new Game(LEVELS[50],19);
  const item = { id:701,kind:'normal' as const,zone:0,progress:.1,belt:1,dragging:false,
    graced:false,revealed:true,scanningLeft:0 };
  game.belt.push(item);
  game.update(.04);
  const before = game.beltTravel;
  assert.ok(before>0);
  assert.ok(game.useProp('breath').ok);
  game.update(9.99);
  assert.equal(game.beltTravel,before);
  game.update(.03);
  assert.ok(Math.abs(game.beltTravel-before-.02/game.beltTime)<1e-8);
  for (let t=1;t<game.level.duration && !game.rushActive;t++) game.time=t;
  assert.ok(game.rushActive);
  const pos = game.beltTravel;
  game.update(.03);
  assert.ok(Math.abs(game.beltTravel-pos-.03/game.beltTime)<1e-8);
  assert.ok(Math.abs(item.progress-.1-game.beltTravel)<1e-8);
});

test('B31 分层店面随四档画幅定位，资源栏和柜台留在原触控区域外', () => {
  for (const key of ['street','van','stockroom','canopy','sign','vine','parcel_wings','coat','tail','head','ear',
    'counter','counter_top','counter_lip','dot','pill','mode_gold','mode_sky','mode_mint']) assert.ok(frames.home[key],key);
  for (const [w,h,desk,sy,sw,aw] of [[360,640,317,118,249,169],[390,845,438,154,311,247],
    [430,932,478,170,344,270],[360,840,428,147,297,248]]) {
    const f = makeFrame(w,h);
    const {brand:b,k} = f;
    assert.equal(Math.round(f.desk/k),desk);
    assert.deepEqual([b.signY,b.signW,b.actorW],[sy,sw,aw]);
    assert.ok(f.nav/k+b.resources<sy && sy+sw*.257+.78*aw<=desk);
    assert.ok(f.desk+18*k<f.modes[0].y);
    assert.ok(f.chapter>f.modes[0].y+f.modes[0].h && f.chapter<f.start.y);
    const host = makeFrame(w,h,{menuBottom:f.nav/k+10});
    assert.deepEqual([...f.modes,f.start,...f.entries],[...host.modes,host.start,...host.entries]);
    assert.ok(host.brand.signY+host.brand.signW*.257+.78*host.brand.actorW<=desk+.01);
  }
});

test('B31 阿柴眨眼、动耳、看箱、握持和回稳分段播放，减动静止', () => {
  assert.equal(homeIdle(1.91).blink,1);
  assert.equal(homeIdle(3.19).flick,1);
  assert.ok(homeIdle(6.12).look>0 && !homeIdle(6.12).headDip);
  assert.equal(homeIdle(7).grip*homeIdle(7).tilt,1);
  assert.ok(homeIdle(7.47).settle>0 && !homeIdle(7.47).tilt);
  assert.ok(homeIdle(7.62).tail>.99);
  for (const t of [1.91,3.19,7,7.62,10.8]) assert.deepEqual(homeIdle(t,true),homeIdle(0));
  assert.deepEqual(homeIdle(10.8),homeIdle(0));
});

test('B32 五主题面单按当前商品取帧，扫码前与目标分类无关', () => {
  const path = 'docs/美术预览/v0.0.2/分批制作预览/B32/r01/mapping.csv';
  const rows = readFileSync(path,'utf8').trim().split(/\r?\n/).slice(1);
  assert.equal(rows.length,81);
  const products = new Set<string>();
  for (const row of rows) {
    const [,column,category,itemName,file,key,...bounds] = row.split(',');
    const theme = getSortTheme(file.slice(file.lastIndexOf('/')+1,-4) as Parameters<typeof getSortTheme>[0]);
    assert.equal(file,dir+theme.id+'/'+theme.id+'.png');
    const zone = Number(column)-1;
    assert.equal(theme.zones[zone].name,category);
    if (theme.subItemMode) products.add(itemName);
    const pkg = {zone,itemName,revealed:true};
    for (const kind of ['normal','large','obscured','overweight','fragile','urgent'] as const) {
      assert.equal(parcelFace(theme,{...pkg,kind}),key);
    }
    assert.equal(parcelFace(theme,{...pkg,kind:'obscured',revealed:false}),'pkg_covered');
    assert.deepEqual(frames[theme.id][key].slice(0,4),bounds.map(Number));
  }
  assert.equal(products.size,66);
  for (const key of ['straps','cup','sleeve','guard','covered','tag','hand','video','desk']) {
    assert.ok(frames.common['pkg_'+key],key);
  }
});

test('B32 教学框贴合大件双格、缩格、末格及易碎加固的真实位置', () => {
  const zone = new Game(LEVELS[2],1,'challenge').zones[0];
  const item = {...zone.items[0],kind:'large' as const};
  zone.items = [];
  assert.deepEqual(guideRows(zone,item,0),{first:zone.slots-2,count:2});
  assert.deepEqual(guideRows(zone,item,1),{first:zone.slots-1,count:1});
  zone.slots = 2;
  zone.items.push({...item,kind:'fragile'});
  assert.deepEqual(guideRows(zone,undefined,0),{first:1,count:1});
  zone.items[0].wrapped = true;
  assert.deepEqual(guideRows(zone,item,0),{first:0,count:1});
});

test('B32 店员工牌不接收投放，设备下沿和教学卡不侵入彼此', () => {
  for (const [w,h] of [[360,640],[390,845],[430,932],[360,840]]) {
    const f = makeFrame(w,h);
    const {station,bin,k,props} = workbenchFrame(f,true);
    assert.equal(workbenchFrame(f,false),f);
    assert.ok(Math.abs((bin.x-station.x-station.w)/k-56)<.01);
    assert.ok(station.h>=48*k && bin.h>=48*k);
    assert.ok(bin.y+bin.h<props[0].y && props[0].y+props[0].h<f.bottom);
    assert.deepEqual(props,f.props);
  }
});

test('B34 两列即时清空，分签包括上架分，第二包倍率仍为 1.5', () => {
  const game = new Game(LEVELS[98],19,'challenge');
  const groups: Dispatch[] = [];
  game.time = game.level.duration*.25;
  for (const zone of [0,1]) {
    game.belt.push({id:900+zone,kind:'normal',zone,progress:.25,belt:0,dragging:true,graced:false,revealed:true,scanningLeft:0});
    const before = game.score;
    const result = game.place(900+zone,zone);
    assert.ok(result.packed);
    const event = game.packEvents[zone];
    assert.equal(event.placeGain,result.gain);
    assert.equal(event.gain,result.packGain);
    assert.equal(event.gain+event.placeGain!,game.score-before);
    assert.equal(game.zones[zone].items.length,0);
    collectDispatch(groups,event,zone*.1);
    game.time+=.1;
  }
  assert.equal(game.score,526);
  assert.equal(game.packEvents[1].multipliers.chain,1.5);
  assert.equal(groups.length,1);
  assert.equal(groups[0].points,526);
  assert.equal(groups[0].chain,2);
});

test('B34 第 56 关三笔合签按首笔计时，净增 8160，只触发一次落章', () => {
  const groups: Dispatch[] = [];
  const track = JSON.parse(readFileSync('art-review/B04/v0.0.1/pressure/source/tracks.json','utf8'));
  for (const e of track.rush.events) {
    if (!e.pack) continue;
    collectDispatch(groups,{...e.pack,placeGain:e.gain},e.t/1000);
  }
  assert.equal(groups.length,1);
  const [b] = groups;
  assert.equal(b.chain,3);
  assert.equal(b.points+48630,56790);
  assert.ok(b.alert && b.vip);
  assert.equal(b.born,1.21);
  for (const hz of [20,30,60]) {
    const sample = {...b};
    const hits = Array.from({length:hz},(_,i)=>strikeOnce(sample,b.born+i/hz));
    assert.equal(hits.filter(Boolean).length,1);
    assert.ok(hits[hz/5]);
  }
  assert.ok(!strikeOnce(b,1.409));
  assert.ok(strikeOnce(b,1.443));
  assert.ok(!strikeOnce(b,1.46));
});

test('B34 危急与 VIP 混组，250 ms 更新原签不重响，251 ms 独立成组', () => {
  const groups: Dispatch[] = [];
  const normal = {zone:1,at:0,gain:400,placeGain:13,chain:1,count:6,multipliers:{chain:1,combo:1,alert:2,flow:1}};
  const first = collectDispatch(groups,normal,.4);
  assert.ok(first.alert && strikeOnce(first,.6));
  const second = collectDispatch(groups,{...normal,zone:2,gain:450,placeGain:25,chain:2,vipBonus:150,
    multipliers:{...normal.multipliers,alert:1,chain:1.5}},.65);
  assert.equal(first,second);
  assert.equal(first.points,888);
  assert.equal(first.born,.4);
  assert.ok(!first.alert && first.vip && !strikeOnce(first,.65));
  const third = collectDispatch(groups,{...normal,zone:3,chain:3},.651);
  assert.equal(groups.length,2);
  assert.equal(third.points,413);
  assert.ok(!strikeOnce(third,.85) && strikeOnce(third,.851));
});

test('B34 分签为瞄准列与教学让位，剩余空间不足时不叠签', () => {
  const free = [false,true,true,true,false,true];
  assert.equal(reserveReceipt(free,0,2),1);
  assert.equal(reserveReceipt(free,0,2),-1);
  assert.equal(reserveReceipt(free,2,1),3);
  assert.deepEqual(free,[false,false,false,false,false,true]);
});

test('B34 落章木击有清晰音头，普通、危急、VIP 和连包尾音区分且不削波', () => {
  const cues = [stampPcm(1,false,false),stampPcm(1,false,true),stampPcm(1,true,false),stampPcm(2,true,false)];
  for (const pcm of cues) {
    assert.equal(pcm.length,16320);
    assert.ok(pcm.every(x=>Math.abs(x)<1));
    assert.ok(pcm.subarray(0,240).some(x=>Math.abs(x)>.2));
    assert.ok(pcm.subarray(-100).every(x=>Math.abs(x)<.01));
  }
  assert.equal(new Set(cues.map(s=>createHash('sha256').update(s).digest('hex'))).size,4);
});
