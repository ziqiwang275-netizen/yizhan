import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { getSortTheme } from '../assets/scripts/core/categories';
import { DAILY_THEMES, buildDailyLevel } from '../assets/scripts/core/daily';
import { LEVELS, RELAX_TIERS, relaxLevel } from '../assets/scripts/core/levels';
import { FACILITIES, CODEX_ENTRIES, NO_BUFFS } from '../assets/scripts/core/meta';
import { arrivalTime, binPose, flightLift, guidePath, guideRows, heldPose, landingSquash, returnPose, RETURN_TIME, ButtonPress, homeIdle, parcelFace, PACK_TIME, packPose, remaining, shelfHint, shelfState } from '../assets/scripts/view/clayMotion';
import { DESIGN_W, TREAD_TOP, TREAD_BOTTOM, makeFrame, computeLayout, hitZone, modalBounds, workbenchFrame, guideSource, urgentBadges } from '../assets/scripts/view/layout';
import { hudClock, modeGuide, overflowState, urgentClock } from '../assets/scripts/view/hudState';
import { Game } from '../assets/scripts/core/game';

import { collectDispatch, reserveReceipt, strikeOnce, type Dispatch } from '../assets/scripts/view/clayMotion';
import { stampPcm } from '../assets/scripts/platform/sfx';

const dir = 'assets/resources/clay/';
const frames: Record<string, Record<string, number[]>> = JSON.parse(readFileSync(dir+'frames.json','utf8'));

test('R03 中英界面和模板均有正文轮廓，数字等宽，B27 原字形不变', () => {
  execFileSync(process.execPath, ['tools/check-fonts.cjs']);
  assert.deepEqual(frames.common.wrapBubbles.slice(2,4), [64,64]);
});

test('基础资源沿用 B27 字库和许可，主键与导航分件可用', () => {
  const source = 'docs/美术预览/v0.0.2/分批制作预览/B27/r01/';
  const spec = JSON.parse(readFileSync(source + 'typeface.json', 'utf8'));
  const font = readFileSync(source + 'yizhan-round-b27.ttf');
  assert.equal(createHash('sha256').update(readFileSync(dir + 'round.ttf')).digest('hex'),
    'eea5884d23042e6a10c532f25852823a65e041dcb6d46d0d3e6e06297daeaae9');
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

test('B41 大件面单与箱面逐一配对，四个片区另有英文方向', () => {
  const index = JSON.parse(readFileSync('docs/美术预览/v0.0.2/分批制作预览/B41/r01/parts/faces.json','utf8'));
  const labels: string[] = [];
  for (const theme of ['region','promo','fresh','night','mega']) {
    const atlas = frames[theme];
    for (const key of Object.keys(atlas).filter(k=>/^box_\d+_\d+$/.test(k))) {
      for (const suffix of theme==='region' ? ['', '_en'] : ['']) {
        const id = key+suffix;
        const frame = atlas[id+'_label'];
        assert.ok(frame && frame[2]===frame[3], theme+'/'+id);
        labels.push(theme+'/'+id);
      }
    }
  }
  assert.equal(labels.length,85);
  assert.deepEqual(labels.sort(),Object.keys(index).sort());
  assert.ok(frames.common.pkg_tag && frames.common.rtnMail);
});

test('B42 单双带、两种出口和三种入口均使用常驻机械分件', () => {
  const keys = ['beltRail','beltTread','beltArrow','beltWheel','axle',
    'beltOutlet','beltAlarm','beltInlet','beltBoost','beltStop',
    'weighDeck','weighDial','weighPan','weighHand','rtnFace','rtnBed','rtnLid'];
  for (const key of keys) assert.ok(frames.common[key],key);
  for (const group of [['beltOutlet','beltAlarm'],['beltInlet','beltBoost','beltStop']]) {
    for (const key of group.slice(1)) {
      assert.deepEqual(frames.common[key].slice(2,4),frames.common[group[0]].slice(2,4));
    }
  }
});

test('B44 特殊件分件齐全，遮挡、退货和万能件不透露分类', () => {
  for (const themeId of ['region','promo','fresh','night','mega'] as const) {
    const theme = getSortTheme(themeId);
    for (const [kind,key] of [['obscured','pkg_covered'],['vip','crVIP'],['return','rtnMail']] as const) {
      assert.equal(parcelFace(theme,{kind,zone:-1,revealed:false},true),key);
      assert.ok(frames.common[key]);
    }
  }
  for (const key of ['pkg_straps','fragGuard','pkg_cup','pkg_sleeve','pkg_ready','pkg_guard','weighHeavy']) {
    assert.ok(frames.common[key],key);
  }
});

test('B46 每日五题和解压三档匹配模式标记与操作示意件', () => {
  const badges = new Set<string>();
  for (const theme of DAILY_THEMES) {
    const guide = modeGuide('daily',theme.title)!;
    assert.equal(guide.badge,theme.id==='return_storm' ? 'rtnMail' : theme.id);
    assert.ok(guide.hint && (frames.common[guide.icon] || frames.tickets[guide.icon]));
    assert.ok(frames.common[guide.badge] || frames.tickets[guide.badge]);
    badges.add(guide.badge);
  }
  for (const tier of RELAX_TIERS) {
    const guide = modeGuide('relax',tier.label)!;
    assert.ok(guide.hint && frames.common[guide.icon] && frames.common[guide.badge]);
    badges.add(guide.badge);
  }
  assert.equal(badges.size,8);
  assert.equal(modeGuide('challenge',DAILY_THEMES[0].title),null);
  assert.ok(frames.common.eventOrder && frames.common.eventVan && frames.daylight.event_bell);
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
    assert.equal(game.stallLeftTime,5);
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
    game.update(4.02);
    assert.equal(Math.ceil(game.flowLeftTime),2);
    assert.equal(Math.ceil(game.stallLeftTime),1);
    assert.equal(game.belt[0].urgentLeft,1.26);
    game.update(1.4);
    assert.ok(game.inFlow && !game.stalled);
    assert.equal(Math.ceil(game.belt[0].urgentLeft!),1);
    game.update(.85);
    assert.equal(game.flowLeftTime,0);
    assert.equal(game.belt.some(p => p.id === 1000),false);
    assert.deepEqual([game.combo,game.overflow,game.score],[0,1,Math.max(0,score-50)]);
    assert.equal(game.log.find(l => l.urgentLoss !== undefined)?.urgentLoss,Math.min(score,50));
  }
});

test('传送带各画幅的包裹底边落在履板内，秒牌和包裹不跨带遮挡', () => {
  for(const w of [320,360,375,390,393,414,430]) {
    for(let h=640;h<=940;h+=5) {
      const f=makeFrame(w,h);
      for(const belts of [1,2] as const){
        const {railTops,railHeight,beltYs,beltParcelSize:size,shelfTop}=computeLayout(6,6,belts,f);
        const items=beltYs.map((y,lane)=>({x:540,y,size,lane,lesson:false}));
        const clocks=urgentBadges(f,items,false);
        assert.equal(beltYs.length,belts);
        for(const {item:{lane,y},rect} of clocks){
          const top=railTops[lane],bottom=y+size/2;
          assert.ok(bottom>top+TREAD_TOP*railHeight && bottom<top+TREAD_BOTTOM*railHeight);
          assert.ok(bottom<top+.63*railHeight && top+railHeight<=shelfTop);
          assert.ok(y-size/2>f.nav+f.hud && rect.y>=f.nav+f.hud);
          assert.ok(rect.y+rect.h<y,`秒牌遮住面单中心 ${w}x${h}`);
          if(lane)assert.ok(rect.y>beltYs[lane-1]+size/2,`下带秒牌侵入上带 ${w}x${h}`);
        }
      }
    }
  }
});

test('B43 急件教学完整照亮秒牌和箱体，双带引导不压住货架', () => {
  for (const [w,h] of [[360,640],[390,845],[430,932],[360,840]]) {
    const f=makeFrame(w,h);
    for (const belts of [1,2] as const) {
      const layout=computeLayout(4,6,belts,f);
      const item={x:690,y:layout.beltYs[belts-1],lane:belts-1,size:layout.beltParcelSize,lesson:true};
      const timer=belts===1?urgentBadges(f,[item],false)[0].rect:undefined;
      const box=guideSource(f,item,timer);
      assert.ok(box.y>=f.nav+f.hud && box.y+box.h<layout.shelfTop);
      assert.ok(box.y+box.h>item.y+item.size/2);
      if (timer) {
        assert.equal(timer.w,58*f.k);
        assert.ok(box.y<timer.y && box.x<timer.x && box.x+box.w>timer.x+timer.w);
      }
    }
  }
});

test('B43 同带秒牌在边缘和回带重合时错开，停带标识与上下两带独立', () => {
  const f=makeFrame(360,640), {beltYs}=computeLayout(6,6,2,f);
  const items=[70,70,190,1010,1010].map(x=>({x,lane:0,y:beltYs[0],size:120,lesson:false}));
  for (const stopped of [false,true]) {
    const badges=urgentBadges(f,[...items,{...items[0],lane:1,y:beltYs[1]}],stopped);
    for (const [i,{rect}] of badges.entries()) {
      assert.ok(rect.x>=2*f.k && rect.x+rect.w<=DESIGN_W-2*f.k);
      assert.ok(rect.y>=f.nav+f.hud && rect.h===20*f.k);
      if (i>0 && i<items.length) {
        const a=badges[i-1].rect;
        assert.ok(a.x+a.w+3*f.k<=rect.x);
      }
    }
    const lower=badges[items.length].rect;
    assert.equal(lower.w,(stopped?54:48)*f.k);
    assert.ok(lower.y>badges[0].rect.y+badges[0].rect.h);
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

test('B30 普通悬停不预判分类，大件按剩余格预览，锁列不亮皇冠', () => {
  const game = new Game(LEVELS[2],19);
  const zone = game.zones[0];
  const item = { id:700,kind:'normal' as const,zone:0,progress:.5,belt:0,dragging:false,
    graced:false,revealed:true,scanningLeft:0 };
  zone.items = [item];
  const aim = (pkg: typeof game.belt[number]) =>
    shelfState(zone,pkg,true,false,false,false,false);
  assert.deepEqual(aim(item),aim({...item,zone:1}));
  assert.equal(aim(item).tone,'aim');
  for (const kind of ['large','urgent','fragile','obscured'] as const) {
    assert.deepEqual(aim({...item,kind}),aim({...item,kind,zone:1}));
  }
  assert.equal(aim({...item,kind:'return'}).status,'投异常箱');
  assert.equal(aim({...item,kind:'large'}).landing,2);
  zone.items = Array.from({length:zone.slots-1},(_,id)=>({...item,id}));
  assert.equal(aim({...item,kind:'large'}).landing,1);
  const idle = (critical:boolean) => shelfState(zone,null,false,critical,false,false,false);
  assert.equal(idle(false).last,true);
  assert.equal(idle(true).last,false);
  const vip = {...item,kind:'vip' as const,zone:-1};
  const crown = () => shelfState(zone,vip,false,false,false,false,false).crown;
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
  game.update(4.99);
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

test('B48 结算与弹窗分件随票券加载，保留局内暂停和重试图标', () => {
  for(const key of ['medal','buoy','overflow','pause','cap','retry']) {
    assert.ok(frames.tickets['receipt_'+key],key);
  }
  assert.ok(frames.tickets.pause && frames.tickets.retry);
});

test('B47 三种模式插图和入口底牌可在首屏独立加载，锁定票在共享包', () => {
  for (const key of ['mode_map','mode_rush','mode_tea','menu_tag','menu_rim','menu_go','menu_disk']) {
    assert.ok(frames.home[key],key);
  }
  assert.ok(frames.common.locked_ticket && frames.common.menu_disk);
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

test('B32 / B44 五主题中英文面单按当前商品取帧，扫码前与目标分类无关', () => {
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
      const en = parcelFace(theme,{...pkg,kind},true);
      assert.equal(en,theme.id==='region' ? key+'_en' : key);
      assert.deepEqual(frames[theme.id][en].slice(2,4),[138,123]);
      assert.deepEqual(frames[theme.id][en+'_label'].slice(2,4),[88,88]);
    }
    assert.equal(parcelFace(theme,{...pkg,kind:'obscured',revealed:false}),'pkg_covered');
    assert.deepEqual(frames[theme.id][key].slice(0,4),bounds.map(Number));
  }
  assert.equal(products.size,66);
  for (const key of ['straps','cup','sleeve','guard','covered','tag','hand','video','desk']) {
    assert.ok(frames.common['pkg_'+key],key);
  }
});

test('B32 教学框贴合大件双格、末格及易碎加固的真实位置', () => {
  const zone = new Game(LEVELS[2],1,'challenge').zones[0];
  const item = {...zone.items[0],kind:'large' as const};
  zone.items = [];
  assert.deepEqual(guideRows(zone,item),{first:zone.slots-2,count:2});
  zone.slots = 2;
  zone.items.push({...item,kind:'fragile'});
  assert.deepEqual(guideRows(zone,undefined),{first:1,count:1});
  zone.items[0].wrapped = true;
  assert.deepEqual(guideRows(zone,item),{first:0,count:1});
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

test('Web 拖动包裹连续穿过列头，触点投放与减动模式均保留', () => {
  for (const [w,h] of [[393,800],[360,688],[384,712]]) {
    for (const belts of [1,2] as const) {
      const layout = computeLayout(2,3,belts,makeFrame(w,h));
      const { k } = layout.frame, zone = layout.zones[0];
      const down = {x:zone.x+zone.w/2,y:layout.beltY,size:layout.beltParcelSize,angle:0,sy:1};
      for (const low of [true,false]) {
        let last = down.y;
        for (let i=1; i<=300; i++) {
          const at = {x:down.x,y:down.y+i*k};
          const pose = heldPose(at,down,down,i/240,layout,low,true);
          const step = (pose.y-last)/k;
          assert.ok(step>0 && step<=1.001, `Web ${w}×${h} 第 ${i} 步偏移 ${step}`);
          last = pose.y;
        }
        const touch = {x:down.x,y:zone.stackTop};
        const held = heldPose(touch,down,down,.3,layout,low,true);
        assert.ok(held.size<140);
        assert.equal(hitZone(layout,touch.x,touch.y),0);
        if (low) assert.equal(held.angle,0);
      }
    }
  }
});

test('B45 拖动经过列头时让出图标和数量，深入货架后恢复跟手', () => {
  for (const [w,h] of [[360,640],[390,845],[430,932],[360,840]]) {
    for (const belts of [1,2] as const) {
      const layout = computeLayout(6,6,belts,makeFrame(w,h));
      const {k} = layout.frame, r = layout.zones[1];
      const down = {x:700,y:layout.beltY,size:120,angle:0,sy:1};
      for (const low of [true,false]) {
        for (const y of [r.y,r.y+18*k,r.stackTop,r.stackTop+r.rowH]) {
          const touch = {x:r.x+r.w/2,y};
          const pose = heldPose(touch,down,down,.3,layout,low);
          assert.ok(pose.y+pose.size*.451+8.99*k<=r.y);
          assert.equal(hitZone(layout,touch.x,touch.y),1);
          assert.equal(hitZone(layout,pose.x,pose.y),-1);
        }
        const deep = heldPose({x:280,y:layout.shelfEnd},down,down,.6,layout,low);
        assert.ok(deep.y-deep.size*.451>r.stackTop);
        assert.ok(deep.size>=140);
      }
    }
  }
});

test('B45 回执锁定第二个清空列，落印后合入新分数不改列，飞箱不越界', () => {
  const events: Dispatch[] = [];
  const pack = {at:0,zone:0,gain:100,count:4,chain:1,multipliers:{chain:1,combo:1,flow:1,alert:1}};
  const group = collectDispatch(events,pack,0);
  collectDispatch(events,{...pack,zone:1,chain:2},.1);
  assert.ok(strikeOnce(group,.2));
  collectDispatch(events,{...pack,zone:2,chain:3},.24);
  assert.equal(group.receiptZone,1);
  assert.equal(group.points,300);
  const next = collectDispatch(events,{...pack,zone:4},.26);
  assert.ok(strikeOnce(next,.46));
  assert.equal(next.receiptZone,4);
  for (const room of [0,28,160]) {
    let last = 0;
    for (let i=0;i<=48;i++) {
      const p = packPose(i/100);
      const lift = flightLift(p.depart,32,room);
      assert.ok(lift>=last && lift<=room);
      if (i<=26) assert.equal(lift,0);
      last = lift;
    }
    assert.equal(last,Math.min(room,32*2.42));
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

test('教学连线贴合包裹并穿过列缝，短距离拖动不丢起点', () => {
  for (const frame of [makeFrame(320,568),makeFrame(390,844),makeFrame(430,932)]) {
    for (const columns of [2,3,4,5,6]) {
      const layout = computeLayout(columns,3,1,frame);
      const spot = guideSource(frame,{x:850,y:layout.beltY,size:layout.beltParcelSize});
      for (const z of layout.zones) {
        const x = z.x+z.w/2, y = z.stackTop+z.rowH/2;
        const path = guidePath(layout,850,spot.y+spot.h,x,y);
        assert.deepEqual(path[0],[850,spot.y+spot.h]);
        assert.deepEqual(path.at(-1),[x,y]);
        const crossing = path.filter(p=>p[1]>=layout.shelfTop && p[1]<=z.stackTop+3*frame.k);
        assert.ok(crossing.length>=2);
        for (const [cx] of crossing) assert.ok(layout.zones.every(r=>cx<r.x || cx>r.x+r.w));
        assert.deepEqual(guidePath(layout,850,y+1,x,y),[[850,y+1],[x,y]]);
      }
    }
  }
});
