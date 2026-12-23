import { uiText, english } from './localization';
import type { Game } from '../core/game';
import type { SortTheme } from '../core/categories';
import { reducedMotion } from './TapProxy';
import { buildWindow } from './WindowView';
import { dimensions, icon, picture } from './clay';
import { urgentClock } from './hudState';
import { Graphics, Label, Node, Sprite, UITransform } from 'cc';
import { binPose, easeSpan, packPose, parcelFace, type Dispatch } from './clayMotion';
import { SCAN_DURATION } from '../core/levels';
import type { Package, ScaleSlot } from '../core/types';
import type { Rect2D } from './coord';
import { beltX, DESIGN_W, ICON, TREAD_BOTTOM, TREAD_TOP, type Frame, type Layout } from './layout';
import {
  INK,
  PAL, patch,
  addGraphics,
  setDesignPos,
  col,
  fillPoly,
  fillRect,
  fillRoundRect,
  makeLabel,
  makeNode,
  setNodeAlpha,
  strokePoly,
  strokeRoundRect,
} from './style';

/** 教学的暂停键、带上目标和下方落点分属不同横带。逐带留空，避免半透明蒙版叠色。 */
export function drawSpotlight(g: Graphics, frame: Frame, source?: Rect2D, target?: Rect2D): void {
  const shade = (x: number, y: number, w: number, h: number) => {
    if (w>0 && h>0) fillRect(g,x,y,w,h,'#0f1e31',135);
  };
  let top = 0;
  for (const rect of [frame.pause,source,target]) {
    if (!rect) continue;
    const {x,y,w,h} = rect;
    shade(0,top,DESIGN_W,y-top);
    const start = Math.max(top,y);
    shade(0,start,x,y+h-start);
    shade(x+w,start,DESIGN_W-x-w,y+h-start);
    // 圆角跟随亮框，四角不与横带重叠。
    const r = Math.min((rect===frame.pause ? 14 : rect===source ? 11 : 9)*frame.k,w/2,(y+h-start)/2);
    for (const sx of [1,-1]) for (const sy of [1,-1]) {
      const cx = sx>0 ? x : x+w, cy = sy>0 ? start : y+h;
      fillPoly(g,[[cx,cy],[cx+r*sx,cy],[cx+r*.3*sx,cy+r*.3*sy],[cx,cy+r*sy]],'#0f1e31',135);
    }
    top = Math.max(top,y+h);
  }
  shade(0,top,DESIGN_W,frame.props[0].y-top);
}

export type CatMood = 'idle' | 'happy' | 'panic';

/** 室内基底和窗景都在传送带下方，色片不覆盖玩法层。 */
export function buildRoom(parent:Node,theme:SortTheme['id'],frame:Frame,shelfTop:number,evening=false) {
  const root=makeNode('room',parent);
  picture(root,theme,'window',0,0,DESIGN_W,shelfTop+5*frame.k);
  const y=shelfTop-7*frame.k;
  picture(root,theme,'worktop',0,y,DESIGN_W,frame.height-y);
  picture(root,'daylight',theme+'Desk',0,y,DESIGN_W,frame.height-y);
  return buildWindow(root,theme,frame,evening);
}

/** 轨道、履板与端口共享公共图集。行程只跟随游戏，停带后仍可切换告警。 */
export function conveyor(parent: Node, layout: Layout) {
  const k = layout.frame.k, h = layout.railHeight/k, width = layout.frame.width;
  const step = h*.47, radius = h*.105;
  const door = Math.min(h*1.035,54), right = width-door-.033*h;
  const treadCenter = (TREAD_TOP+TREAD_BOTTOM)*h/2;
  const lanes = layout.railTops.map(top => {
    const root = makeNode('track',parent,0,top);
    root.setScale(k,k,1);
    picture(root,'common','beltRail',.36*h,-.012*h,width-.76*h,.966*h);
    // 一块履板的左右斜边各占 12/64 个节距，交叠处透出底槽。
    const slats = Array.from({length:Math.ceil(width/step)},() =>
      picture(root,'common','beltTread',0,TREAD_TOP*h,step*76/64,(TREAD_BOTTOM-TREAD_TOP)*h));
    const arrows = Array.from({length:Math.ceil(width/83)},() =>
      picture(root,'common','beltArrow',0,.255*h,.326*h,.287*h).getComponent(Sprite)!);
    const rollers: Node[] = [];
    const span = width-h*2.265, count = Math.max(3,Math.round(span/(.8*h)));
    for (let i=0;i<=count;i++) {
      const x = 1.045*h+span*i/count;
      icon(root,'beltWheel',x,.76*h,.265*h);
      rollers.push(patch(root,x-.061*h,.744*h,.122*h,.032*h,'#7e4224',0,255,'common','axle'));
    }
    const outlets = ['beltOutlet','beltAlarm'].map(key =>
      picture(root,'common',key,.023*h,-.02*h,.88*h,1.01*h));
    const inlets = ['beltInlet','beltBoost','beltStop'].map(key =>
      picture(root,'common',key,right,-.187*h,door,1.16*h));
    return { rollers, slats, arrows, outlets, inlets };
  });
  let previous = -1, previousMode = -1;
  return (travel: number, rush: boolean, stop: boolean, critical: boolean) => {
    const distance = (beltX(0)-beltX(1))*travel/k;
    const inlet = stop ? 2 : rush ? 1 : 0;
    const mode = inlet + (critical ? 3 : 0);
    if (distance === previous && mode === previousMode) return;
    for (const { rollers, slats, arrows, outlets, inlets } of lanes) {
      if (distance !== previous) {
        const angle = (distance/radius+.56)*180/Math.PI%360;
        for (const shaft of rollers) shaft.angle = angle;
        // 首尾在端口后换位，不使用逐帧裁切或蒙版。
        slats.forEach((node,i) => {
          const x = .38*h+i*step-distance%step;
          node.active = x>=.16*h && x<=right+door*.26;
          node.setPosition(x+step*38/64,-treadCenter);
        });
        arrows.forEach(({node},i) => {
          const x = 1.395*h+i*83-distance%83;
          node.active = x>.45*h && x<right+door*.55;
          node.setPosition(x,-.398*h);
        });
      }
      if (mode !== previousMode) {
        outlets.forEach((n,i)=>n.active = i===Number(critical));
        inlets.forEach((n,i)=>n.active = i===inlet);
        const tint = col(stop ? '#d7ffff' : rush ? '#ffcb60' : '#fff4cf');
        for (const arrow of arrows) arrow.color = tint;
      }
    }
    previous = distance;
    previousMode = mode;
  };
}

export function createBoxNode(parent: Node, name: string, pkg: Package, theme: SortTheme,
  size = ICON, heightSlots = 1): Node {
  const n = makeNode(name, parent);
  const stored = name.startsWith('shelfPkg_');
  const h = stored ? size*(heightSlots===2 ? 2 : .891) : size;
  if (stored) {
    picture(n,theme.id,'rack_shadow',-size*.538,h*.5-size*.07,size*1.12,size*.135);
  }
  const key = parcelFace(theme,pkg,english());
  const hidden = key==='pkg_covered';
  if (hidden || key==='rtnMail' || key==='crVIP') {
    if (key==='crVIP') picture(n,'common',key,-size/2,-size/2,size,size);
    else icon(n,key,0,0,size);
    if (hidden) {
      picture(n,'common','scanBeam',-size*.49,-size*.10,size*.98,size*.20).active = false;
    }
  } else if (stored && pkg.kind === 'large') {
    picture(n,'common','rack_shell',-size/2,-h/2,size,h,'slice');
    const side = size * .92;
    const centerY = size * .026;
    picture(n,theme.id,key+'_label',-side/2,centerY-side/2,side,side);
  } else if (pkg.kind==='large' || pkg.kind==='fragile' || pkg.kind==='overweight') {
    const heavy = pkg.kind==='overweight';
    const shell = heavy ? 'pkg_guard' : pkg.kind==='large' ? 'pkg_straps' :
      pkg.wrapped ? 'pkg_sleeve' : 'fragGuard';
    icon(n,shell,0,0,size);
    // 按 B44 分件的 256 单位画布定位，厚底件抬高面单为底梁留空。
    const u = size/256;
    picture(n,theme.id,key+'_label',-96*u,(heavy ? -84 : -81)*u,192*u,(heavy ? 177 : 192)*u);
    if (heavy) picture(n,'common','weighHeavy',-128*u,-128*u,96*u,102*u);
    if (pkg.kind==='fragile') {
      if (pkg.wrapped) picture(n,'common','pkg_ready',-128*u,-123*u,86*u,86*u);
      else picture(n,'common','pkg_cup',36*u,-125*u,92*u,90*u);
    }
  } else {
    picture(n,theme.id,key,-size/2,-size/2,size,size,'fit');
    if (pkg.kind==='urgent' && stored) icon(n,'rushBolt',size*.32,-size*.25,size*.42);
  }
  if (pkg.kind === 'urgent' && !stored) {
    const badge = makeNode('urgentBadge',n);
    addGraphics(badge,58,26);
    icon(badge,'rushBolt',0,0,20);
    makeLabel(badge,'',0,0,48,INK,{name:'urgentSeconds'});
  }
  if (pkg.kind === 'vip' || hidden) {
    addGraphics(makeNode('progressBar', n), size + 48, size + 56);
  }
  return n;
}

/** 用同一份排版结果定位秒牌和教学亮区。绘制单位为逻辑像素，不随包裹缩放。 */
export function syncUrgent(node: Node, pkg: Package, rect: Rect2D, k: number, stopped: boolean, lesson: boolean) {
  const badge = node.getChildByName('urgentBadge');
  if (!badge || !pkg.urgentTotal || pkg.urgentLeft === undefined) return;
  const { seconds, ratio, late } = urgentClock(pkg.urgentLeft,pkg.urgentTotal);
  const w = rect.w/k, h = rect.h/k;
  badge.setScale(k/node.scale.x,k/node.scale.y,1);
  badge.setPosition((rect.x+rect.w/2-node.position.x)/node.scale.x,(-node.position.y-rect.y)/node.scale.y);
  const g = badge.getComponent(Graphics)!;
  const half = w/2, cy = (h-4.5)/2, color = late?'#fffbee':'#382316';
  g.clear();
  fillRoundRect(g,-half,.5,w,h-.5,7,late?'#6b181e':'#81421b');
  fillRoundRect(g,.65-half,0,w-1.3,h-1.45,6.4,late?'#b52120':'#ffce5e');
  fillRoundRect(g,1-half,.4,w-2,cy+2,5,late?'#d74935':'#ffe9a9',150);
  strokeRoundRect(g,.65-half,0,w-1.3,h-1.45,6.4,late?'#ffbb88':'#fff6c1',.85);
  const compact = stopped && w<45;
  const sym = lesson?20:stopped?13:w<42?12:h<=20.1?15:17;
  const bolt = badge.getChildByName('rushBolt')!;
  bolt.active = !compact;
  bolt.setScale(sym/20,sym/20,1);
  bolt.setPosition((lesson?14:stopped||w<42?8:10)-half,-cy-.25);
  const text = badge.getChildByName('urgentSeconds')!;
  const font = lesson?19:h<=20.1?16:17;
  text.setScale(font/48,font/48,1);
  text.setPosition(compact?-5:stopped ? .55:(sym+1)/2,.2-cy);
  const label = text.getComponent(Label)!;
  label.string = seconds+'s';
  label.color = col(color);
  if (stopped) for (const dx of [10,6]) fillRoundRect(g,half-dx,cy-4.4,2.5,8.8,1.1,color);
  fillRoundRect(g,4-half,h-3.5,w-8,2.2,1.1,late?'#601821':'#6e3419');
  fillRoundRect(g,4-half,h-3.5,Math.max(2,(w-8)*ratio),2.2,1.1,late?'#ffdc69':'#fffdea');
  if (late) for (const dx of [6,10,14]) fillRoundRect(g,half-dx,h-3.85,1.5,2.85,.65,'#fff6d0');
}

export function updateBoxOverlay(node: Node, pkg: Package, size: number, timeSec: number, game: Game, layout: Layout): void {
  if (pkg.kind === 'urgent') {
    // 拖起、回带时跟随实际姿态；带上的半透明占位不重复显示秒牌。
    const { k,nav,hud } = layout.frame;
    const w = (game.stalled?54:48)*k, h = 23*k;
    const x = Math.max(2*k,Math.min(DESIGN_W-w-2*k,node.position.x-w/2));
    const y = Math.max(nav+hud+2*k,-node.position.y-size*node.scale.y*.44-h+k);
    return syncUrgent(node,pkg,{x,y,w,h},k,game.stalled,false);
  }
  const barNode = node.getChildByName('progressBar');
  if (!barNode) return;
  const g = barNode.getComponent(Graphics);
  if (!g) return;
  g.clear();

  const half = size / 2;
  if (pkg.kind === 'vip') {
    if (reducedMotion()) timeSec=0;
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8.5);
    const pad = 6 + 5 * pulse;
    strokeRoundRect(
      g,
      -half - pad,
      -half - pad,
      size + pad * 2,
      size + pad * 2,
      30,
      PAL.gold,
      Math.round(5 + 3 * pulse),
      Math.round(145 + 100 * pulse),
    );
    drawSparkle(g, -half - 8, -half - 4 + Math.sin(timeSec * 7) * 5, 10 + 3 * pulse, '#FFF8B8');
    drawSparkle(g, half + 8, half - 6 + Math.cos(timeSec * 7) * 5, 9 + 3 * pulse, PAL.gold);
  } else if (pkg.kind === 'obscured' && pkg.scanningLeft > 0) {
    const ratio = Math.max(0, Math.min(1, 1 - pkg.scanningLeft / SCAN_DURATION));
    const scanY = -half + 12 + (size - 24) * ratio;
    const beam = node.getChildByName('scanBeam')!;
    beam.active = true;
    beam.setPosition(0, -scanY);
    fillRoundRect(g, -half + 6, -half - 20, size - 12, 13, 6.5, INK, 225);
    fillRoundRect(g, -half + 8, -half - 18, Math.max(8, (size - 16) * ratio), 9, 4.5, PAL.secondary);
  }
}

// ---------- 4b. 磅秤台与异常箱 ----------

/** 设备取 B42 的局部坐标。承重物与自动上架起点共用同一组尺寸。 */
function stationArt(rect: Rect2D) {
  return {cx:rect.w*.18,cy:rect.h*.46,s:Math.min(rect.h*.865,rect.w*.302)};
}

function station(parent: Node, name: string, rect: Rect2D, k: number, isBin: boolean, copy: Node) {
  const {x,y,w,h} = rect;
  const root = makeNode(name,parent,x,y);
  const accent = isBin ? '#65437b' : '#144b65';
  const {cx,cy,s} = stationArt(rect);
  picture(root,'common','cream',0,0,w,h,'slice');
  picture(root,'common',isBin?'rtnFace':'weighDeck',cx-w*.165,cy-(h-8*k)/2,w*.33,h-8*k);
  const rim = addGraphics(makeNode('focus',root),w,h);
  let last = '';
  const focus = (color: string) => {
    if (color === last) return;
    last = color;
    rim.clear();
    if (color) strokeRoundRect(rim,k,k,w-2*k,h-5*k,13*k,color,2*k);
  };
  const mx = w*.668;
  const caption = makeNode(name+'Caption',copy,x,y);
  const heading=makeLabel(caption,isBin ? '退货' : '称重',mx,h*.47,Math.round((h/k<52 ? 16 : 18)*k),accent,{name:isBin?'returnTitle':'scaleTitle'});
  const status = makeLabel(caption,'',mx,h*.676,Math.round((w/k<150 || h/k<52 ? 13 : 14)*k),INK,
    {name:isBin ? 'returnCount' : 'scaleStatus'}).label;
  const describe=(value:string)=>{
    status.node.active=!!value;
    heading.node.setPosition(mx,-h*(value ? .29 : .47));
    status.string=uiText(value);
  };
  return {root,focus,status,describe,cx,cy,s};
}

function scaleLoad(rect: Rect2D, k: number) {
  const {cx,cy,s} = stationArt(rect);
  const size = s*.39;
  // 盘面高于台面，利用上缘空隙，但不压住最后一排货物。
  return {x:cx,y:Math.max(cy-s*.56,size/2-7*k),size,depth:s*14/256};
}

/** 自动上架从秤盘上当前包裹的位置起飞。 */
export function scaleOrigin(rect: Rect2D, k: number) {
  const {x,y,size,depth} = scaleLoad(rect,k);
  return {x:rect.x+x,y:rect.y+y+(reducedMotion()?0:depth),size};
}

export function createScaleStation(parent: Node, rect: Rect2D, theme: SortTheme, k: number, copy: Node) {
  const {root,focus,status,describe,cx,cy,s} = station(parent,'scaleStation',rect,k,false,copy);
  const unit = s/256, load = scaleLoad(rect,k);
  icon(root,'weighDial',cx,cy,s);
  const pivot = makeNode('needle',root,cx,cy+13*unit);
  picture(pivot,'common','weighHand',-26*unit,-77*unit,52*unit,112*unit);
  const pan = makeNode('pan',root,cx,cy);
  picture(pan,'common','weighPan',-s/2,-s/2,s,72*unit);
  const progress = addGraphics(makeNode('progress',root,rect.w*.668,rect.h-8*k),70*k,3*k);
  let weight: Node | undefined, id: number | undefined;
  let release = -1, last = 0, idle = false;
  return (now: number, slot: ScaleSlot | null, hover: boolean) => {
    if (!hover && !slot && idle) return;
    if (weight && id !== slot?.pkg.id) {
      weight.destroy();
      weight = undefined;
      release = now;
    }
    const age = now-release;
    idle = !hover && !slot && age>=.18;
    const elapsed = slot ? slot.total-slot.timeLeft : 0;
    if (slot) last = Math.min(1,elapsed/Math.max(.01,slot.total));
    const sink = reducedMotion() ? 0 : slot ? easeSpan(elapsed,0,.085) : 1-easeSpan(age,0,.125);
    const reading = slot ? last : last*(1-easeSpan(age,0,.175));
    pivot.angle = reducedMotion()?0:(.74-1.67*reading)*180/Math.PI;
    pan.setPosition(cx,-cy-load.depth*sink);
    if (slot && !weight) {
      id = slot.pkg.id;
      weight = createBoxNode(pan,'weighing',slot.pkg,theme,load.size);
      weight.setPosition(0,cy-load.y);
    }
    const waiting = slot && slot.timeLeft<=0;
    focus(slot ? '#144b65' : hover ? '#f29b34' : '');
    status.color = col(waiting ? '#a11e1b' : INK);
    describe(slot ? waiting ? '等待'+theme.zones[slot.pkg.zone].name+'解锁'
      : '称重中 '+(Math.ceil(slot.timeLeft*10)/10).toFixed(1)+'s'
      : hover ? '松手称重' : '');
    progress.clear();
    if (slot && !waiting) {
      fillRoundRect(progress,-35*k,0,70*k,3*k,k,'#b0b7ab');
      if (last>.03) fillRoundRect(progress,-35*k,0,70*k*last,3*k,k,'#185944');
    }
  };
}

export function createReturnBin(parent: Node, rect: Rect2D, count: number, k: number, copy: Node) {
  const {root,focus,describe,cx,cy,s} = station(parent,'returnBin',rect,k,true,copy);
  const box = makeNode('bin',root,cx,cy);
  const unit = s/256;
  icon(box,'rtnBed',0,0,s);
  const lid = makeNode('lid',box,-115*unit,-60*unit);
  picture(lid,'common','rtnLid',-13*unit,-68*unit,s,96*unit);
  const mail = icon(box,'rtnMail',0,0,s*.5);
  // 箱体自带回转箭头，仅在确认收件时覆盖勾选回执。
  const check = makeNode('received',box,0,24*unit);
  patch(check,-70*unit,-45*unit,140*unit,90*unit,'#fff6e1',14*unit);
  icon(check,'rtnCheck',0,0,80*unit);
  let born = -1, open = false, changed = -1, from = 0, angle = 0, idle = false;
  return (now: number, handled: number, hover: boolean) => {
    if (handled > count) born = now;
    if (idle && !hover && handled === count) return;
    count = handled;
    const age = now-born;
    const pose = binPose(age,hover);
    if (open !== hover) {
      open = hover;
      changed = now;
      from = angle;
    }
    const t = easeSpan(now-changed,0,.1);
    angle = from+(pose.lid-from)*t;
    focus(hover ? '#f29b34' : pose.check ? '#185944' : '');
    lid.angle = reducedMotion()?0:21*angle;
    box.setScale(1,reducedMotion()?1:1-.05*pose.press,1);
    mail.active = hover || (!reducedMotion() && pose.mail);
    if (mail.active) {
      // 袋子从开启的盖子前方落入箱口，收件时沿用原有的下落进度。
      const drop = hover ? 0 : pose.drop;
      const scale = 1-.8*drop;
      mail.setPosition(s*(.18-.12*drop),s*(.60-.40*drop));
      mail.setScale(scale,scale,1);
    }
    check.active = pose.check && !hover;
    describe(hover ? '松手收件' : check.active ? '已收 '+count+' 件' : '');
    idle = !hover && t===1 && age>=.42;
  };
}

/** 平面内先旋转，再沿 Y 轴投影成椭圆。停机后不再更新节点。 */
export function createHelper(parent: Node, cx: number) {
  const idle = icon(parent, 'helper', cx, 53, 90);
  const drone = makeNode('drone', parent, cx, 53);
  drone.active = false;
  picture(drone, 'common', 'crewHull', -41, -16, 82, 44);
  const blades = [-1, 1].map(side => {
    const hub = makeNode('hub', drone, side*31, -20);
    picture(hub, 'common', 'crewRim', -24, -8, 48, 22);
    const disc = makeNode('disc', hub);
    disc.setScale(1, 0.32, 1);
    const blade = picture(disc, 'common', 'crewBlade', -22, -8, 44, 16);
    icon(hub, 'crewPin', 0, 0, 13);
    return blade;
  });
  return (now: number, flying: boolean) => {
    if (!flying && !drone.active) return;
    idle.active = !flying;
    drone.active = flying;
    if (!flying) return;
    drone.setPosition(cx, -51+(reducedMotion()?0:Math.sin(now*7)*5));
    blades[0].angle = reducedMotion()?0:now*790 % 360;
    blades[1].angle = -blades[0].angle;
  };
}

/** 七个裁切件保留同一套 440 × 396 的局部坐标。 */
export interface CatWidget {
  node: Node;
  redraw: (mood: CatMood, timeSec: number) => void;
}

export function createCatWidget(parent: Node, x: number, y: number, scale = 1): CatWidget {
  const node = makeNode('mascotAChai', parent, x, y);
  node.setScale(scale, scale, 1);
  const body = makeNode('breathing', node);
  function part(p: Node, name: string): Node {
    const key = 'dog_' + name;
    const [, , w, h, dx, dy] = dimensions('home', key);
    return picture(p, 'home', key, dx-220, dy-198, w, h);
  }
  part(body, 'body');
  const head = makeNode('nod', body);
  part(head, 'head');
  const eyes = part(head, 'eyes');
  const arms = makeNode('hold', body);
  for (const k of ['parcel', 'left', 'right', 'cuffs']) part(arms, k);
  return { node, redraw(mood, t) {
    const beat = Math.sin(t * (mood === 'idle' ? 2.6 : 7));
    body.setPosition(0, beat * 2);
    head.setPosition(0, beat * 3);
    head.angle = mood === 'panic' ? Math.sin(t*23)*4 : beat * (mood === 'happy' ? 4 : 1.2);
    eyes.setScale(1, Math.min(1, 0.08 + Math.abs((t % 3.6)-3.2)*14), 1);
    arms.setPosition(0, mood === 'happy' ? (beat+1)*7 : beat*1.6);
  } };
}

/** 以箱宽 100、脚线 y=50 为局部坐标，合盖绕两侧铰链转动，落章时箱底贴地。 */
export function createPackFlyNode(parent: Node) {
  const node = makeNode('packFly',parent);
  const contact = picture(node,'common','contact',-55,47,110,6);
  const box = makeNode('package',node,0,50);
  picture(box,'common','seal_body',-50,-85,100,85);
  const lids = [-1,1].map(() => picture(box,'common','seal_flap',-25,-12,50,24));
  const tape = picture(box,'common','seal_tape',-11.5,-20.5,23,41);
  const label = picture(box,'common','seal_label',-27.5,-55.5,55,42);
  const ink = picture(box,'common','seal_ink',-20.75,-51.8,41.5,33.6);
  const stamp = makeNode('stamp',node);
  picture(stamp,'common','seal_handle',-22.5,-79.5,45,61);
  picture(stamp,'common','seal_block',-33.5,-22.95,67,39.5);
  return { node, animate(age: number, lead: boolean, low: boolean) {
    const p = packPose(age);
    const a = (1-p.close)*1.24;
    for (let i=0; i<2; i++) {
      const side = i===0 ? -1 : 1;
      lids[i].angle = -side*a*180/Math.PI;
      lids[i].setPosition(side*(47-23.6*Math.cos(a)),74+23.6*Math.sin(a));
    }
    tape.active = p.tape>0;
    tape.setScale(1,p.tape,1);
    tape.setPosition(0,86.5-20.5*p.tape);
    label.setScale(p.close,p.close,1);
    ink.active = p.marked;
    ink.setScale(p.ink,p.ink,1);
    box.setScale(p.size*(low ? 1 : p.sx),p.size*(low ? 1 : p.sy),1);
    stamp.active = lead && !low && p.stampAlpha>0;
    if (stamp.active) {
      stamp.setPosition(0,113-137*p.seal+14*p.release);
      stamp.angle = (.14*(1-p.seal)-.33*p.release)*180/Math.PI;
      setNodeAlpha(stamp,p.stampAlpha);
    }
    contact.setScale(1-.65*p.depart/1.1,1,1);
    setNodeAlpha(node,p.alpha);
    return p;
  } };
}

/** 两张常驻回执，标题、分数、风险和冠标各自占一行，只在内容变化时量字。 */
export function createReceipt(parent: Node, k: number) {
  const node = makeNode('receipt',parent);
  const bg = addGraphics(node,150*k,80*k);
  const head = makeLabel(node,'',0,11*k,13*k,'#fff8d8',{name:'dispatchTitle'});
  const amount = makeLabel(node,'',0,33*k,19*k,'#45240e',{name:'netGain'});
  const danger = makeLabel(node,'危急 ×2',0,53*k,12*k,'#fffce6');
  const crown = icon(node,'rack_crown',0,0,34*k);
  node.active = false;
  let previous = '';
  function fit(label: Label, width: number) {
    label.updateRenderData(true);
    const scale = Math.min(1,width/Math.max(1,label.node.getComponent(UITransform)!.width));
    label.node.setScale(scale,scale,1);
  }
  return {node, show(x: number, y: number, width: number, points: number, group?: Dispatch) {
    node.active = true;
    setDesignPos(node,x,y);
    const order = group?.orderZone!==undefined && !group.vip && !group.alert && group.chain===1;
    const key = [width,points,order,group?.vip,group?.chain,group?.alert].join('/');
    if (key===previous) return;
    previous = key;
    const w = Math.min(width,(group ? 112 : 76)*k);
    const h = (group?.alert ? 63 : 46)*k;
    head.node.active = !!group;
    danger.node.active = !!group?.alert;
    crown.active = !!group?.vip;
    bg.clear();
    amount.label.string = '+'+points;
    amount.label.color = col(!group ? '#fff5d9' : '#45240e');
    amount.label.fontSize = Math.floor((order ? 18 : group ? 19 : 16)*k);
    setDesignPos(amount.node,0,(order ? 35 : group ? 33 : 11)*k);
    fit(amount.label,w-5*k);
    if (!group) {
      fillRoundRect(bg,-w/2,0,w,23*k,8*k,'#6d3b21');
      return;
    }

    head.label.string = uiText(order ? (english()?'Sent':'已发货') : group.chain>1 ? group.chain+' 连包' : group.vip ? 'VIP 发货' : '已发货');
    head.label.fontSize = Math.floor((order ? 13.5 : 13)*k);
    head.label.lineHeight = Math.round((order ? 17 : 15)*k);
    setDesignPos(head.node,0,(order ? 12 : 11)*k);
    fit(head.label,w-6*k);
    if (order) {
      fillRoundRect(bg,-w/2,0,w,49*k,7*k,'#edaa48');
      fillRoundRect(bg,-w/2+k,k,w-2*k,46*k,6*k,'#fff7df');
      fillRoundRect(bg,-w/2+2*k,2*k,w-4*k,20*k,5*k,'#104f41');
      return;
    }
    fillRoundRect(bg,-w/2-k,0,w+2*k,h+2*k,7*k,'#703512');
    fillRoundRect(bg,-w/2,0,w,h,6*k,group.chain>1 ? '#ffc04c' : '#edb275');
    fillRoundRect(bg,-w/2+1.5*k,1.5*k,w-3*k,h-3*k,5*k,'#fff7db');
    fillRoundRect(bg,-w/2+2*k,2*k,w-4*k,18*k,4*k,'#0f5e49');
    if (group.alert) {
      fillRoundRect(bg,-w/2+2*k,h-19*k,w-4*k,17*k,4*k,'#ae351d');
      fit(danger.label,w-6*k);
    }
  }};
}

export function drawSparkle(g: Graphics, cx: number, cy: number, r: number, hex: string): void {
  const inner = r * 0.32;
  const pts: Array<[number, number]> = [
    [cx, cy - r],
    [cx + inner, cy - inner],
    [cx + r, cy],
    [cx + inner, cy + inner],
    [cx, cy + r],
    [cx - inner, cy + inner],
    [cx - r, cy],
    [cx - inner, cy - inner],
  ];
  fillPoly(g, pts, hex);
  strokePoly(g, pts, INK, 2.5, true);
}

/** 箭头顺着末段方向，光点按整条路径的长度匀速移动。 */
export function drawFlowArrow(g: Graphics, points: Array<[number,number]>, k: number, dot: Node) {
  const end = points.length-1;
  const [x,y] = points[end], [px,py] = points[end-1];
  const length = Math.hypot(x-px,y-py);
  if (!length) return;
  const dx = (x-px)*7*k/length, dy = (y-py)*7*k/length;
  for (const [color,width] of [['#613414',7],['#ffe67c',3.6]] as const) {
    strokePoly(g,points,color,width*k,false);
    strokePoly(g,[[x-dx-dy,y-dy+dx],[x,y],[x-dx+dy,y-dy-dx]],color,width*k,false);
  }
  const distances = [0];
  for (let i=1;i<=end;i++) {
    const [a,b] = points[i-1], [c,d] = points[i];
    distances.push(distances[i-1]+Math.hypot(c-a,d-b));
  }
  // 路径不动时只移动光点，复用折线、箭头和累计距离。
  return (phase: number) => {
    dot.active = phase > 0;
    if (!dot.active) return;
    const at = distances[end]*(.04+.87*phase);
    const i = distances.findIndex(distance=>distance>=at);
    const t = (at-distances[i-1])/(distances[i]-distances[i-1]);
    const [a,b] = points[i-1], [c,d] = points[i];
    dot.setPosition(a+(c-a)*t, -(b+(d-b)*t));
  };
}

export function drawGuideSlot(g: Graphics, x: number, y: number, w: number, h: number, k: number) {
  fillRoundRect(g,x,y,w,h,6*k,'#ffdd59',89);
  strokeRoundRect(g,x,y,w,h,6*k,'#613314',3.7*k);
  for (let i=4*k;i<w-4*k;i+=11*k) {
    for (const dy of [0,h]) fillRect(g,x+i,y+dy-k,Math.min(7*k,w-4*k-i),2*k,'#ffe169');
  }
  for (let i=4*k;i<h-4*k;i+=11*k) {
    for (const dx of [0,w]) fillRect(g,x+dx-k,y+i,2*k,Math.min(7*k,h-4*k-i),'#ffe169');
  }
}
