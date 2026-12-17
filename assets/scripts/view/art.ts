import { uiText, english } from './localization';
import type { Game } from '../core/game';
import type { SortTheme } from '../core/categories';
import { reducedMotion } from './TapProxy';
import { buildWindow } from './WindowView';
import { dimensions, icon, picture } from './clay';
import { urgentClock } from './hudState';
import { Graphics, Label, Node } from 'cc';
import { binPose, easeSpan, packPose, parcelFace, type Dispatch } from './clayMotion';
import { SCALE_DURATION, SCAN_DURATION } from '../core/levels';
import type { Package, ScaleSlot } from '../core/types';
import type { Rect2D } from './coord';
import { beltX, DESIGN_W, ICON, type Frame, type Layout } from './layout';
import {
  INK,
  PAL, patch,
  addGraphics,
  setDesignPos,
  col,
  fillCircle,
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
    if (w>0 && h>0) fillRect(g,x,y,w,h,'#142036',118);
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
    const r = Math.min((rect===frame.pause ? 14 : 9)*frame.k,w/2,(y+h-start)/2);
    for (const sx of [1,-1]) for (const sy of [1,-1]) {
      const cx = sx>0 ? x : x+w, cy = sy>0 ? start : y+h;
      fillPoly(g,[[cx,cy],[cx+r*sx,cy],[cx+r*.3*sx,cy+r*.3*sy],[cx,cy+r*sy]],'#142036',118);
    }
    top = Math.max(top,y+h);
  }
  shade(0,top,DESIGN_W,frame.height-top);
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

/** 两端固定，带面与轴心读取本局累计行程。停带后只更新入口状态。 */
export function conveyor(parent: Node, layout: Layout) {
  const k = layout.frame.k, h = layout.railHeight/k, width = layout.frame.width;
  const step = h*.39, radius = h*.105;
  const lanes = layout.beltYs.map(y => {
    const root = makeNode('track',parent,0,y-layout.railHeight/2);
    root.setScale(k,k,1);
    const bg = addGraphics(makeNode('bed',root),width,h);
    fillRoundRect(bg,9,1,width-16,h*.94,h*.29,'#315b50');
    fillRoundRect(bg,9,-1,width-16,h*.87,h*.29,'#91c8a6');
    fillRoundRect(bg,11,h*.08,width-22,h*.61,h*.23,'#31525a');
    fillRect(bg,16,h*.13,width-32,h*.5,'#788fad');
    fillRect(bg,16,h*.23,width-32,h*.21,'#93a9c4');
    fillRoundRect(bg,14,h*.62,width-37,h*.29,h*.1,'#589a84');
    fillRoundRect(bg,14,h*.62,width-37,h*.17,h*.08,'#94ccaa');
    fillRect(bg,18,h*.63,width-46,1.8,'#edffdb');
    const rollers: Node[] = [];
    for (let x=53;x<width-43;x+=36) {
      fillCircle(bg,x,h*.79,radius+1,'#376e63');
      fillCircle(bg,x,h*.79,radius,'#ffdb9b');
      fillCircle(bg,x,h*.8,radius*.82,'#dda460');
      const shaft = patch(root,x-radius*.65,h*.79-.85,radius*1.3,1.7,'#6d4831',0,255,'common','axle');
      rollers.push(shaft);
    }
    const slats = Array.from({length:Math.ceil(width/step)},() => {
      const tread=makeNode('tread',root);
      // 与原斜线使用相同端点和行程，随转轴、箭头一次提交。
      const length=Math.hypot(4,h*.47),y=h*.375-length/2;
      const angle=-Math.atan2(4,h*.47)*180/Math.PI;
      patch(tread,-.6,y,1.2,length,'#374867').angle=angle;
      patch(tread,.6,y,.8,length,'#c9deed').angle=angle;
      return tread;
    });
    const arrows = Array.from({length:Math.ceil(width/83)},() => icon(root,'beltArrow',0,h*.39,h*.41));
    const ports = addGraphics(makeNode('ports',root),width,h);
    return { rollers, slats, arrows, ports };
  });
  let previous = -1, previousMode = '';
  return (travel: number, rush: boolean, stop: boolean, critical: boolean) => {
    const distance = (beltX(0)-beltX(1))*travel/k;
    const mode = [rush,stop,critical].join('/');
    if (distance === previous && mode === previousMode) return;
    for (const { rollers, slats, arrows, ports:g } of lanes) {
      if (distance !== previous) {
        for (const shaft of rollers) shaft.angle = distance/radius*180/Math.PI%360;
        slats.forEach((node,i) => {
          const x = 21+i*step-distance%step;
          node.active = x>16 && x<width-16;
          node.setPosition(x,0);
        });
        arrows.forEach((node,i) => {
          const x = 26+i*83-distance%83;
          node.active = x>18 && x<width-18;
          node.setPosition(x,-h*.39);
        });
      }
      if (mode === previousMode) continue;
      g.clear();
      const outlet = h*.75, m = 6+outlet/2;
      const lip = (inset: number, y: number, color: string) => {
        const l=3+inset, r=outlet+9-inset;
        fillPoly(g,[[l,h*.06+y],[r,h*.06+y],[r-2,h*.54+y],[r-9,h*.93+y],
          [l+9,h*.93+y],[l+2,h*.54+y]],color);
      };
      lip(0,2,critical?'#812417':'#884122');
      lip(0,0,critical?'#e84030':'#ffb45b');
      lip(3,-2,'#452823');
      fillRoundRect(g,4,h*.27,3,h*.43,1.5,'#ffdf96');
      fillRoundRect(g,m-outlet*.3,h*.82,outlet*.6,h*.1,2,critical?'#ff6558':'#ffcb6b');
      if (critical) {
        fillRoundRect(g,m-2,h*.2,4,h*.25,2,'#fff7cf');
        fillCircle(g,m,h*.56,2.2,'#fff7cf');
      } else for (const a of [.29,.44]) {
        strokePoly(g,[[m-h*.14,h*a],[m,h*(a+.11)],[m+h*.14,h*a]],'#ffde91',2.6,false);
      }
      const door = Math.min(h*.89,48), x = width-6-door;
      fillRoundRect(g,x-2,-h*.105,door+6,h*.98,h*.22,'#286555');
      fillRoundRect(g,x-2,-h*.21,door+6,h*.96,h*.33,'#94d3af');
      fillRoundRect(g,x+3,h*.015,door-4,h*.71,h*.15,'#23564c');
      fillRoundRect(g,x+6,h*.068,door-10,h*.58,h*.1,'#253d40');
      fillRoundRect(g,x+5,-h*.19,door-8,h*.17,h*.085,stop?'#cbe9ff':rush?'#ffbd4c':'#fff1c3');
      fillRoundRect(g,x+door-6,h*.03,9,h*.75,4,'#80bf9d');
      fillCircle(g,x+door-1,h*.63,2.6,'#236859');
      fillCircle(g,x+door-1,h*.62,1.8,'#ffd582');
      if (stop) {
        for (const offset of [-6,2]) fillRoundRect(g,x+door*.5+offset,h*.18,4,h*.32,1.6,'#deffff');
      } else for (let j=0;j<(rush?3:2);j++) {
        const dx=x+door*.48+7*(j-(rush?1:.5));
        strokePoly(g,[[dx+3,h*.23],[dx-2,h*.35],[dx+3,h*.47]],rush?'#ffc75c':'#e7ffcf',2.8,false);
      }
    }
    previous = distance;
    previousMode = mode;
  };
}

// 英文片区面单与箱体共用同一图集的纯色片，问号件保持原样。
function compass(n:Node,zone:number,size:number,storedLarge=false){
  if(!english())return;
  const plate=makeNode('direction',n,0,size*(storedLarge?.105:.09));
  const group=storedLarge?'common':'region';
  const bar=(x:number,y:number,w:number,h:number,angle=0,fill='#3a271e')=>{
    const p=patch(plate,(x-w/2)*size,(y-h/2)*size,w*size,h*size,fill,0,255,group,storedLarge?'flat':'stripe');
    p.angle=angle;
  };
  bar(0,0,.49,.39,0,'#fffbf1');
  const vertical=(x:number)=>bar(x,0,.065,.305);
  const horizontal=(y:number)=>bar(0,y,.225,.061);
  if(zone===0){
    vertical(-.09);horizontal(-.123);horizontal(.123);horizontal(0);
  }else if(zone===1){
    bar(-.122,0,.059,.31,11);bar(.122,0,.059,.31,-11);
    bar(-.046,.035,.055,.235,-19);bar(.046,.035,.055,.235,19);
  }else if(zone===2){
    horizontal(-.123);horizontal(0);horizontal(.123);
    bar(-.086,-.061,.06,.14);bar(.086,.061,.06,.14);
  }else{
    vertical(-.098);vertical(.098);bar(0,0,.057,.344,34);
  }
}

export function createBoxNode(parent: Node, name: string, pkg: Package, theme: SortTheme,
  size = ICON, heightSlots = 1): Node {
  const n = makeNode(name, parent);
  const stored = name.startsWith('shelfPkg_');
  const h = stored ? size*(heightSlots===2 ? 2 : .891) : size;
  if (stored) {
    picture(n,theme.id,'rack_shadow',-size*.538,h*.5-size*.07,size*1.12,size*.135);
  }
  const key = parcelFace(theme,pkg);
  const hidden = key==='pkg_covered';
  if (hidden || key==='rtnMail' || key==='crVIP') {
    icon(n,key,0,0,size);
    if (pkg.kind === 'return') {
      const rim = addGraphics(makeNode('returnRim',n),size,size);
      strokeRoundRect(rim,-size*.48,-size*.43,size*.96,size*.86,size*.15,'#582e69',size*.024);
    }
    if (hidden) {
      const rim = addGraphics(makeNode('scanRim',n),size,size);
      strokeRoundRect(rim,-size*.37,-size*.21,size*.74,size*.60,size*.1,'#fff5cf',size*.02);
      picture(n, 'common', 'scanBeam', -size*0.49, -size*0.10, size*0.98, size*0.20).active = false;
    }
  } else {
    if (stored && pkg.kind === 'large') {
      // 只伸展捆带箱壳，东、西、南使用独立面单。其他主题保留实际商品。
      picture(n,'common','rack_shell',-size/2,-h/2,size,h,'slice');
      if (theme.id === 'region' && pkg.zone < 3) {
        picture(n,'common','rack_face'+pkg.zone,-size*.342,-size*.17,size*.684,size*.558,'fit');
      } else {
        picture(n,theme.id,key,-size*.39,-size*.32,size*.78,size*.695,'fit');
      }
      if(theme.id==='region')compass(n,pkg.zone,size,true);
      if (pkg.shrunk) picture(n,'common','bigClasp',-size*.4,-h/2,size*.8,size*.26);
      return n;
    }
    picture(n, theme.id, key, -size/2, -size/2, size, size, 'fit');
    if(theme.id==='region')compass(n,pkg.zone,size);
    if (pkg.kind === 'large') {
      picture(n,'common','pkg_straps',-size*.435,-size*.445,size*.87,size*.89);
      picture(n,'common','bigClasp',-size*.49,-size*.435,size*.98,size*.25);
    } else {
      const tint = ['#ffd4c5','#cbe7fb','#fbe5a8','#e4d6f5','#cdeedc','#f6d6b2'][pkg.zone];
      for (const x of [-.34,.29]) patch(n,x*size,-.1*size,.05*size,.38*size,tint,0,255,theme.id,'stripe');
    }
    if (pkg.kind === 'fragile') {
      icon(n,'fragGuard',0,0,size);
      icon(n,'pkg_cup',size*.32,-size*.29,size*.34);
      if (pkg.wrapped) {
        icon(n,'pkg_sleeve',0,0,size);
        icon(n,'rack_check',-size*.34,-size*.26,size*.27);
      }
    }
    if (pkg.kind === 'urgent') icon(n,'rushBolt',size*.32,-size*.25,size*.42);
    // A 方案保留商品，厚底和左上秤标仅表示还需称重。
    if (pkg.kind === 'overweight') {
      icon(n,'pkg_guard',0,0,size);
      icon(n,'weighHeavy',-size*.29,-size*.24,size*.47);
    }
  }
  if (pkg.kind === 'urgent' && !stored) {
    const badge = makeNode('urgentBadge',n);
    addGraphics(badge,65,25);
    icon(badge,'rushBolt',-16,10,19);
    const seconds = makeLabel(badge,'',8,10,48,INK,{name:'urgentSeconds'});
    seconds.node.setScale(1/3,1/3,1);
  }
  if (pkg.kind === 'vip' || hidden) {
    addGraphics(makeNode('progressBar', n), size + 48, size + 56);
  }
  return n;
}

/** 秒牌跟随箱体。双带压缩到各自轨道上沿，拖起后恢复标准大小。 */
function syncUrgent(node: Node, pkg: Package, size: number, game: Game, layout: Layout) {
  const badge = node.getChildByName('urgentBadge');
  if (!badge || !pkg.urgentTotal || pkg.urgentLeft === undefined) return;
  const { seconds, ratio, late } = urgentClock(pkg.urgentLeft,pkg.urgentTotal);
  const { k, nav, hud } = layout.frame;
  const moving = node.name !== 'dragPkg', stopped = game.stalled;
  const dual = layout.beltYs.length === 2 && moving;
  const w = stopped ? 65 : 54, half = w/2;
  let scale = k*(dual ? .68 : 1);
  if (moving) {
    for (const other of game.belt) {
      if (other.id === pkg.id || other.kind !== 'urgent' || other.dragging || other.belt !== pkg.belt) continue;
      const gap = Math.abs(beltX(pkg.progress)-beltX(other.progress));
      scale = Math.min(scale,Math.max(k*.66,(gap-12)/w));
    }
  }
  const x = Math.min(DESIGN_W-half*scale-2,Math.max(half*scale+2,node.position.x));
  const top = dual ? layout.beltYs[pkg.belt]-layout.railHeight/2-7*k : nav+hud+k;
  const y = Math.max(top,-node.position.y-size*.43-22*scale);
  badge.setScale(scale/node.scale.x,scale/node.scale.y,1);
  badge.setPosition((x-node.position.x)/node.scale.x,(-node.position.y-y)/node.scale.y);
  const g = badge.getComponent(Graphics)!;
  g.clear();
  fillRoundRect(g,-half,1,w,24,8,late?'#791d18':'#a95419');
  fillRoundRect(g,-half,0,w,22,8,late?'#a11e1b':'#ffdc7e');
  badge.getChildByName('rushBolt')!.setPosition(11-half,-10);
  const t = badge.getChildByName('urgentSeconds')!;
  t.setPosition(stopped?0:8,-10);
  const label = t.getComponent(Label)!;
  label.string = seconds+'s';
  label.color = col(late?PAL.white:INK);
  if (stopped) for (const x of [16,21]) fillRoundRect(g,x,5,3,10,1,late?PAL.white:INK);
  fillRoundRect(g,5-half,19,w-10,4,2,'#522a1f');
  fillRoundRect(g,5-half,19,Math.max(2,(w-10)*ratio),4,2,late?'#ffdf85':'#fff8cc');
  if (late) for (const x of [9,14,19]) fillRect(g,half-x,18,2,6,PAL.white);
}

export function updateBoxOverlay(node: Node, pkg: Package, size: number, timeSec: number, game: Game, layout: Layout): void {
  if (pkg.kind === 'urgent') return syncUrgent(node,pkg,size,game,layout);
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

function station(parent: Node, name: string, rect: Rect2D, k: number, isBin: boolean, copy: Node) {
  const {x,y,w,h} = rect;
  const root = makeNode(name,parent,x,y);
  const accent = isBin ? '#65437b' : '#144b65';
  picture(root,'common','cream',0,0,w,h,'slice');
  patch(root,3*k,3*k,w*.33,h-9*k,isBin ? '#d7bfef' : '#a6dcef',10*k);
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
  makeLabel(caption,isBin ? '异常箱' : '磅秤',mx,h*.29,Math.round((h/k<52 ? 16 : 18)*k),accent,{name:isBin?'returnTitle':'scaleTitle'});
  const status = makeLabel(caption,'',mx,h*.676,Math.round((w/k<150 || h/k<52 ? 13 : 14)*k),INK,
    {name:isBin ? 'returnCount' : 'scaleStatus'}).label;
  return {root,focus,status,cx:w*.18,cy:h*.48,s:Math.min(h*.84,w*.29)};
}

/** 自动上架从秤盘上当前包裹的位置起飞。 */
export function scaleOrigin(rect: Rect2D, k: number) {
  const s = Math.min(rect.h*.84,rect.w*.29);
  return {x:rect.x+rect.w*.18,y:rect.y+rect.h*.48-s*.48+4*k,size:s*.39};
}

export function createScaleStation(parent: Node, rect: Rect2D, theme: SortTheme, k: number, copy: Node) {
  const {root,focus,status,cx,cy,s} = station(parent,'scaleStation',rect,k,false,copy);
  icon(root,'weighDial',cx,cy+s*.12,s*.69);
  const pivot = makeNode('needle',root,cx,cy+s*.12);
  picture(pivot,'common','weighHand',-s*.048,-s*.247,s*.096,s*.32);
  const pan = makeNode('pan',root,cx,cy-s*.25);
  picture(pan,'common','weighPan',-s*.47,-s*.085,s*.94,s*.17);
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
    pivot.angle = reducedMotion()?0:46-103*(slot ? last : last*(1-easeSpan(age,0,.175)));
    pan.setPosition(cx,-cy+s*.25-4*k*sink);
    if (slot && !weight) {
      id = slot.pkg.id;
      weight = createBoxNode(pan,'weighing',slot.pkg,theme,s*.39);
      weight.setPosition(0,s*.23);
    }
    const waiting = slot && slot.timeLeft<=0;
    focus(slot ? '#144b65' : hover ? '#f29b34' : '');
    status.color = col(waiting ? '#a11e1b' : INK);
    status.string = uiText(slot ? waiting ? '等待'+theme.zones[slot.pkg.zone].name+'解锁'
      : '称重中 '+(Math.ceil(slot.timeLeft*10)/10).toFixed(1)+'s'
      : hover ? '松手称重' : '超重件 · '+SCALE_DURATION+'s');
    progress.clear();
    if (slot && !waiting) {
      fillRoundRect(progress,-35*k,0,70*k,3*k,k,'#b0b7ab');
      if (last>.03) fillRoundRect(progress,-35*k,0,70*k*last,3*k,k,'#185944');
    }
  };
}

export function createReturnBin(parent: Node, rect: Rect2D, count: number, k: number, copy: Node) {
  const {root,focus,status,cx,cy,s} = station(parent,'returnBin',rect,k,true,copy);
  const box = makeNode('bin',root,cx,cy);
  picture(box,'common','rtnBed',-s*.5,-s*.155,s,s*.55);
  const lid = makeNode('lid',box,-s*.48,-s*.15);
  picture(lid,'common','rtnLid',-s*.02,-s*.085,s,s*.17);
  const mail = icon(box,'rtnMail',0,0,s*.5);
  patch(box,-s*.31,-.04*s,.62*s,s*.32,'#fff6e1',4*k);
  const turn = icon(box,'rtnArrow',0,s*.12,s*.45);
  const check = icon(box,'rtnCheck',0,s*.12,s*.3);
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
    mail.setPosition(s*.18,cy+s*.06-(hover ? 0 : pose.drop*s*.65));
    check.active = pose.check && !hover;
    turn.active = !check.active;
    status.string = uiText(hover ? '松手收件' : check.active ? '已收 '+count+' 件' : '退货 · '+count+' 件');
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

/** 局部原点在箱心，脚线在 y=77。手柄、纸箱和落印共用同一个采样时刻。 */
export function createPackFlyNode(parent: Node) {
  const node = makeNode('packFly', parent);
  picture(node,'common','contact',-103,62,206,30);
  const box = makeNode('package',node);
  picture(box,'common','seal_body',-86,-77,172,154);
  const lids = [-1,1].map(side => picture(box,'common','seal_flap',side*43-43,-77,86,23));
  const tape = picture(box,'common','seal_tape',-19,-78,38,38);
  const rim = addGraphics(makeNode('goldRim',box),126,99);
  fillRoundRect(rim,-62,-25,124,98,15,'#ffca42');
  const shine = addGraphics(makeNode('edgeShine',box),26,7);
  fillRoundRect(shine,-13,-3,26,6,3,'#fffce3');
  const label = picture(box,'common','seal_label',-56,-20,112,87);
  const ink = icon(box,'seal_ink',0,23,80);
  const stamp = makeNode('stamp',node);
  picture(stamp,'common','seal_block',-49,-68,98,70);
  picture(stamp,'common','seal_handle',-29,-138,60,77);
  return { node, animate(age: number, lead: boolean, strong: boolean, low: boolean) {
    const p = packPose(age);
    for (let i=0; i<2; i++) {
      const side = i===0 ? -1 : 1;
      const a = (1-p.close)*.8;
      lids[i].angle = -side*a*180/Math.PI;
      lids[i].setPosition(side*(86-43*Math.cos(a)),66+43*Math.sin(a));
    }
    tape.active = p.tape>0;
    tape.setScale(1,p.tape,1);
    tape.setPosition(0,78-19*p.tape);
    const on = easeSpan(age,.034,.099);
    label.setScale(on,on,1);
    rim.node.active = strong && on>0;
    rim.node.setScale(on,on,1);
    shine.node.active = strong && lead && !low && age>=.2 && age<.36;
    if (shine.node.active) {
      const u = (age-.2)/.16;
      shine.node.setPosition((u-.5)*93,22);
      setNodeAlpha(shine.node,Math.sin(u*Math.PI));
    }
    ink.active = p.marked;
    const press = low ? 0 : Math.sin(Math.PI*easeSpan(age,.2,.33));
    const size = (lead ? strong ? 1.04 : .95 : .8)*(1+.1*press);
    ink.setScale(size,size,1);
    const sy = low ? 1 : p.sy;
    box.setScale(low ? 1 : p.sx,sy,1);
    box.setPosition(0,77*(sy-1));
    stamp.active = lead && !low && p.stampAlpha>0;
    if (stamp.active) {
      stamp.setPosition(0,54*sy-77+122*(1-p.seal));
      stamp.setScale(1+.05*p.seal,1-.05*p.seal,1);
      setNodeAlpha(stamp,p.stampAlpha);
    }
    setNodeAlpha(node,low ? 1 : p.alpha*easeSpan(age,.024,.061));
    return p;
  } };
}

/** 两张常驻分签。复用同一层级的文字与图标，只有内容变化时重绘底板。 */
export function createReceipt(parent: Node, k: number) {
  const node = makeNode('receipt',parent);
  const bg = addGraphics(node,280*k,75*k);
  const head = makeLabel(node,'',0,12*k,Math.round(15*k),'#fff7da',{name:'dispatchTitle'});
  const amount = makeLabel(node,'',0,35*k,Math.round(26*k),'#42291d',{name:'netGain'});
  const danger = makeLabel(node,'危急 ×2',0,56*k,Math.round(14*k),'#fff7da');
  const crown = icon(node,'rack_crown',0,12*k,20*k);
  node.active = false;
  let previous = '';
  return {node, show(x: number, y: number, width: number, points: number, group?: Dispatch) {
    node.active = true;
    setDesignPos(node,x,y);
    const order = group?.orderZone!==undefined && !group.vip && !group.alert && group.chain===1;
    const key = [width,points,order,group?.vip,group?.chain,group?.alert].join('/');
    if (key===previous) return;
    previous = key;
    const w = Math.min(width,(group ? 143 : 76)*k);
    const h = (group?.alert ? 68 : 49)*k;
    const r = 10*k;
    head.node.active = !!group;
    danger.node.active = !!group?.alert;
    crown.active = !!group?.vip;
    bg.clear();
    const score = '+'+points;
    amount.label.string = score;
    amount.label.color = col(group ? '#42291d' : '#fff5d9');
    amount.label.fontSize = Math.floor(Math.min((group ? 26 : 16)*k,(w-6*k)/(.63*score.length)));
    setDesignPos(amount.node,0,(group ? 35 : 11)*k);
    head.label.color = col(order ? '#145743' : '#fff7da');
    if (order) {
      fillRoundRect(bg,-w/2,2*k,w,68*k,r,'#623119',155);
      fillRoundRect(bg,-w/2,0,w,68*k,r,'#fff3d5');
      setDesignPos(head.node,0,23*k);
      head.label.string = uiText('团购\n发货');
      head.label.fontSize = Math.floor(15*k);
      head.label.lineHeight = Math.round(17*k);
      setDesignPos(amount.node,0,52*k);
      amount.label.fontSize = Math.floor(Math.min(19*k,(w-4*k)/(.63*score.length)));
      amount.label.color = col('#85241c');
      return;
    }
    if (!group) {
      fillRoundRect(bg,-w/2,0,w,23*k,8*k,'#6d3b21');
      return;
    }
    fillRoundRect(bg,-w/2,3*k,w,h,r,'#632c18',156);
    fillRoundRect(bg,-w/2,0,w,h,r,group.vip || group.chain>1 ? '#ffca48' : '#eab370');
    fillRoundRect(bg,-w/2+2*k,2*k,w-4*k,h-4*k,8*k,'#fff5d9');
    fillRoundRect(bg,-w/2+3*k,3*k,w-6*k,19*k,7*k,'#105441');
    if (group.alert) fillRoundRect(bg,-w/2+5*k,48*k,w-10*k,16*k,6*k,'#982f25');
    setDesignPos(crown,-w/2+16*k,12*k);
    setDesignPos(head.node,group.vip ? 10*k : 0,12*k);
    head.label.string = uiText(group.chain>1 ? group.chain+' 连包' : group.vip ? 'VIP 发货' : '已发货');
    const units = group.chain>1 ? 2.3+.59*String(group.chain).length : group.vip ? 4.2 : 3;
    head.label.fontSize = Math.floor(Math.min(15*k,(w-(group.vip ? 36 : 10)*k)/units));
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

/** 引导从列牌下方进入，短距离用直线，箭头收在实际落格或设备上缘。 */
export function drawFlowArrow(g: Graphics, x: number, y: number, toX: number, toY: number, k: number, phase=0) {
  const points: Array<[number,number]> = [];
  const dx = toY-y<38*k ? 0 : x-toX;
  for (let i=0;i<=20;i++) {
    const t = i/20;
    points.push([toX+dx*(1-t*t*(3-2*t)),y+(toY-y)*t]);
  }
  for (const [color,width] of [['#613414',7],['#ffe67c',3.6]] as const) {
    strokePoly(g,points,color,width*k,false);
    strokePoly(g,[[toX-7*k,toY-7*k],[toX,toY],[toX+7*k,toY-7*k]],color,width*k,false);
  }
  if(phase>0){
    const t=.04+.87*phase;
    const sx=toX+dx*(1-t*t*(3-2*t)),sy=y+(toY-y)*t;
    fillCircle(g,sx,sy,5*k,'#955923');
    fillCircle(g,sx,sy,3.6*k,'#fffde9');
  }
}

export function drawGuideSlot(g: Graphics, x: number, y: number, w: number, h: number, k: number) {
  fillRoundRect(g,x,y,w,h,5*k,'#ffde68',46);
  strokeRoundRect(g,x,y,w,h,5*k,'#774b26',4*k);
  for (let i=4*k;i<w-4*k;i+=11*k) {
    for (const dy of [0,h]) fillRect(g,x+i,y+dy-k,Math.min(7*k,w-4*k-i),2*k,'#ffe36d');
  }
  for (let i=4*k;i<h-4*k;i+=11*k) {
    for (const dx of [0,w]) fillRect(g,x+dx-k,y+i,2*k,Math.min(7*k,h-4*k-i),'#ffe36d');
  }
}
