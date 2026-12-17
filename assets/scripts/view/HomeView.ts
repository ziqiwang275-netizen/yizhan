import type { Node } from 'cc';
import { MAX_STARS } from '../core/levels';
import type { Mode } from '../core/types';
import { totalStars, type SaveData } from '../platform/storage';
import { drawSparkle, type CatWidget } from './art';
import { dimensions, icon, picture } from './clay';
import { reducedMotion } from './TapProxy';
import { homeIdle } from './clayMotion';
import type { Rect2D } from './coord';
import { DESIGN_W, type Frame } from './layout';
import {
  PAL, addGraphics, drawResourceValue, drawStartButton, fillCircle, fillRoundRect,
  makeLabel, makeNode, strokePoly, strokeRoundRect,
} from './style';

// 身体、爪子保留 440 × 396 原画布偏移。耳朵与头部的转轴从 1254 宽的母版换算。
function mascot(parent: Node, f: Frame, reduced: boolean): CatWidget {
  const {actorW, short} = f.brand;
  const w = actorW*f.k;
  const node = makeNode('mascotAChai', parent, DESIGN_W*.505-w/2, f.desk+(short ? 4 : 6)*f.k-w*.85);
  node.setScale(w/440,w/440,1);
  const u = 440/1254;
  const X = (x: number) => x*u-6.6;
  function layer(parent: Node, key: string, x = 0, y = 0) {
    const [,,width,height,dx,dy] = dimensions('home',key);
    return picture(parent,'home',key,dx-x,dy-y,width,height);
  }
  picture(node,'common','rack_shadow',89,347,241,14);
  const body = makeNode('breathing',node);
  const tail = makeNode('curl',body,120,320);
  layer(tail,'tail',120,320);
  layer(body,'coat');
  const head = makeNode('nod',node,X(630),607*u);
  const ear = makeNode('flick',head,(818-630)*u,(190-607)*u);
  picture(ear,'home','ear',(702-818)*u,(21-190)*u,235*u,285*u);
  picture(head,'home','head',(294-630)*u,(22-607)*u,699*u,629*u);
  const eyes = makeNode('gaze',head);
  const pupils = layer(eyes,'dog_eyes',X(630),607*u);
  const closed = makeNode('blink',eyes);
  const lids = addGraphics(closed,120,44);
  for (const [x,y] of [[540,381],[786,345]]) {
    const cx = (x-630)*u, cy = (y-607)*u;
    strokePoly(lids,[[cx-10,cy+2],[cx-5,cy-1],[cx+3,cy-2],[cx+10,cy-1]],'#4b2d1c',3,false);
  }
  closed.active = false;
  const shadow = picture(node,'common','rack_shadow',128,363,183,19);
  const hold = makeNode('hold',node,158.4,374);
  layer(hold,'dog_parcel',158.4,374);
  const left = makeNode('leftPaw',hold);
  const right = makeNode('rightPaw',hold);
  layer(left,'dog_left',158.4,374);
  layer(right,'dog_right',158.4,374);
  const cuffs = makeNode('sleeves',node);
  layer(cuffs,'dog_cuffs');
  return {node, redraw(_mood, time) {
    if (reduced) return;
    const a = homeIdle(time);
    const dy = (-6*a.breath+2*a.headDip+3*a.settle)*u;
    body.setPosition(0,-dy);
    cuffs.setPosition(0,-dy);
    tail.angle = -6*a.tail;
    head.setPosition(X(630),-(607-14*a.breath+9*a.headDip)*u);
    head.angle = .6*a.breath-2.5*a.headDip;
    ear.angle = -6*a.flick;
    eyes.setPosition(0,-6*u*a.look);
    closed.active = a.blink>.72;
    pupils.active = !closed.active;
    pupils.setScale(1,1-a.blink,1);
    hold.angle = 3.4*a.tilt;
    left.setPosition((5*a.grip+9*a.tilt)*.44,-dy);
    right.setPosition((-8*a.grip+9*a.tilt)*.44,-dy);
    shadow.setScale(1-.3*a.tilt,1-.09*a.settle,1);
    shadow.setPosition(219.5-30*a.tilt,-372.5);
  }};
}

function storefront(root: Node, f: Frame, reduced: boolean) {
  const scene = makeNode('storefront',root);
  const {width:W,k} = f;
  const H = f.height/k, y = f.desk/k, foot = f.entries[0].y/k;
  const {signY,signW,short} = f.brand;
  const part = (key: string, x: number, top: number, w: number, h: number, fit = false) =>
    picture(scene,'home',key,x*k,top*k,w*k,h*k,fit ? 'fit' : 'stretch');
  const shadow = (cx: number, cy: number, w: number, h: number) =>
    picture(scene,'common','rack_shadow',(cx-w/2)*k,(cy-h/2)*k,w*k,h*k);
  const side = Math.max(W,y+12), room = W*.803, roof = signY+signW*.19;
  const van = short ? 65 : W*.191;
  part('street',W-side,y+12-side,side,side);
  part('leaf',-14,-13,short ? 111 : 126,short ? 111 : 126);
  shadow(W-van*.51,y-25,van*1.18,13);
  part('van',W-van*1.04,y-van*.89-25,van,van*.91);
  part('stockroom',-4,roof,room,Math.max(1,y+4-roof));
  part('canopy',-9,roof,room+26,short ? 44 : W*.146);
  const mid = W*.489, h = signW*.257;
  const sign = part('sign',mid-signW/2,signY,signW,h);
  sign.angle = 1.2;
  for (const i of [-1,1]) icon(sign,'rack_rivet',i*signW*.459*k,0,(short ? 6 : 7)*k);
  const d = signW*.26;
  part('parcel_wings',mid+6-d/2,signY+4-d/2,d,d,true);
  const spark = addGraphics(makeNode('shine',scene,(mid+6)*k,(signY+4)*k),d*k,d*k);
  drawSparkle(spark,d*.53*k,-3*k,d*.14*k,'#fffbe8');
  drawSparkle(spark,d*.62*k,5*k,d*.076*k,'#fffbe8');
  part('vine',mid-signW*.588,signY-8,signW*.238,signW*.317);
  picture(scene,'common','mint',-3*k,(y+4)*k,(W+6)*k,(H-y)*k,'slice');
  picture(scene,'common','cream',9*k,(y+12)*k,(W-18)*k,(H-y)*k,'slice');
  for (const x of [6,W-6]) for (const cy of [y+35,foot+7]) icon(scene,'rack_rivet',x*k,cy*k,6*k);
  const wood = foot+(short ? 20 : 29);
  part('counter_top',0,wood,W,H-wood);
  part('counter',-2,foot+(short ? 17 : 24),W+4,short ? 22 : 28);
  part('counter_lip',0,H-15,W,16);
  const lip = short ? 23 : 32;
  part('counter',-6,y-lip*.44,W+12,lip);
  const actor = mascot(scene,f,reduced);
  const s = short ? .76 : W/390;
  shadow(W*.114,y+4,58*s,9*s);
  part('flowers',W*.114-34*s,y-63.5*s,68*s,73*s,true);
  shadow(W*.842,y+5,68*s,9*s);
  part('tape',W*.842-31*s,y-46*s,62*s,62*s,true);
  return actor;
}

function resources(root: Node, f: Frame, save: SaveData) {
  const {width,k,nav,brand} = f;
  const values = [String(save.cash),String(save.praise),totalStars(save)+'/'+MAX_STARS];
  const dense = values[0].length>=8 || values[1].length>=7;
  const h = brand.resources*k;
  const available = (width-38)*k;
  const weights = dense ? [.345,.345,.31] : [.355,.302,.343];
  const d = dense ? 19*k : Math.min(width<=360 ? 23*k : 29*k,h*.79);
  const cx = (dense ? 13 : 17)*k;
  const pad = (dense ? 6 : 9)*k;
  let x = 12*k;
  ['cash','heart','star'].forEach((key,i) => {
    const w = available*weights[i];
    // 九宫格按源像素留边，统一到资源条高的 48%，避免高分辨率下圆角变方。
    const scale = h*.48/Math.round(dimensions('home','pill')[3]*.38);
    const pill = picture(root,'home','pill',0,0,w/scale,h/scale,'slice');
    pill.setScale(scale,scale,1);
    pill.setPosition(x+w/2,-nav-h/2);
    icon(root,key,x+cx,nav+h*.445,d);
    drawResourceValue(root,values[i],x+w-pad,nav+h*.44,w-pad-cx-d/2-3*k,
      Math.round((brand.short ? 19 : width>=420 ? 23 : 21)*k));
    x += w+7*k;
  });
}

function caption(root: Node, f: Frame, badge: string, text: string, challenge: boolean, count: number) {
  const {k,chapter:y} = f;
  const size = Math.round((f.brand.short ? 15 : 16)*k);
  const w = (challenge ? 76 : 84)*k;
  const x = (DESIGN_W-text.length*size-w-11*k)/2;
  const g = addGraphics(makeNode('chapter',root),DESIGN_W,f.height);
  fillRoundRect(g,x,y-11*k,w,22*k,11*k,'#185944');
  makeLabel(root,badge,x+w/2,y,size,'#fffbe7');
  makeLabel(root,text,x+w+11*k,y,size,'#694838',{align:'left'});
  const bottom = f.bottom-12*k;
  for (const i of [-1,1]) {
    const end = x-16*k;
    fillRoundRect(g,i<0 ? 22*k : DESIGN_W-end,y-k,end-22*k,1.4*k,.7*k,'#dcb480');
    icon(root,'rack_rivet',i<0 ? end : DESIGN_W-end,y,6*k);
    const cx = DESIGN_W/2+i*78*k;
    fillRoundRect(g,cx-13*k,bottom,26*k,1.3*k,.65*k,'#ad703f');
    icon(root,'rack_rivet',cx-i*14*k,bottom,5*k);
  }
  makeLabel(root,'已收集 '+count+' 种包裹',DESIGN_W/2,bottom,Math.round(14*k),'#53311f');
}

const modes = [
  ['clock','闯关挑战','mode_gold'], ['flame','今日爆单','mode_sky'], ['cup','解压分拣','mode_mint'],
];
const entries = [['upgrade','驿站升级'], ['book','包裹图鉴'], ['task','每日任务'], ['calendar','每日签到']];

function menuEntry(root: Node, f: Frame, rect: Rect2D, selected: number, dot: boolean) {
  const {k,width,brand:{short}} = f;
  const {x,y,w,h} = rect;
  const index = f.modes.indexOf(rect);
  const card = index>=0;
  const [key,title,tile] = card ? modes[index] : entries[f.entries.indexOf(rect)];
  const visual = makeNode(key,root,x,y);
  const r = (card ? short ? 15 : 20 : 12)*k;
  if (card) {
    const rim = addGraphics(makeNode('rim',visual),w,h);
    fillRoundRect(rim,-k,k,w+2*k,h+3*k,r+k,'#703517',22);
    fillRoundRect(rim,0,2*k,w,h+k,r,'#703517',34);
    if (index===selected) {
      fillRoundRect(rim,-2*k,-2*k,w+4*k,h+5*k,r+2*k,'#267359');
      fillRoundRect(rim,-.5*k,-.5*k,w+k,h+k,r,'#fff4c8');
    }
  }
  const d = Math.min(w*.88,h*.79);
  const sy = (short ? 44 : width>=420 ? 59 : 54)*k;
  if (!card) picture(visual,'common','rack_shadow',0,sy*.855-5*k,w,10*k);
  const face = makeNode('face',visual);
  const plate = card ? picture(face,'home',tile,0,0,w,h) : null;
  if (card) icon(face,key,w/2,h*.317,h*.58);
  else picture(face,'common',key,(w-d)/2,d*.37-sy/2,d,sy,'fit');
  const size = card ? short ? 18 : width>=420 ? 22 : 20 : short ? 16 : 17;
  makeLabel(face,title,w/2,card ? h*.765 : h-13*k,Math.round(Math.min(size*k,(w-4*k)/4)),PAL.text);
  if (index===selected) {
    const radius = (short ? 9 : 11)*k;
    const tick = addGraphics(makeNode('check',visual,w-11*k,11*k),26*k,26*k);
    fillCircle(tick,0,0,radius+1.8*k,'#fffbe7');
    fillCircle(tick,0,0,radius,'#198461');
    strokePoly(tick,[[-.48*radius,0],[-.13*radius,.33*radius],[.52*radius,-.37*radius]],'#ffffff',radius*.25,false);
  }
  if (dot) {
    const notice = makeNode('notice',visual,w/2+d*.401,3*k);
    const radius = (short ? 7 : 8)*k;
    fillCircle(addGraphics(notice,20*k,20*k),0,0,radius+1.5*k,'#fff5d6');
    picture(notice,'home','dot',-radius,-radius,2*radius,2*radius);
  }
  const edge = makeNode('pressed',visual);
  strokeRoundRect(addGraphics(edge,w,h),k,k,w-2*k,h-2*k,r,'#6e3a25',2*k);
  edge.active = false;
  return (depth: number) => {
    edge.active = reducedMotion() && depth>0;
    const dip = edge.active ? 0 : depth*2*k;
    face.setPosition(0,-dip);
    plate?.setScale(1,1-dip/h,1);
    plate?.setPosition(w/2,-(h-dip)/2);
  };
}

export function drawHome(root: Node, f: Frame, save: SaveData, mode: Mode, chapter: number,
  chapterName: string, tier: string) {
  const reduced = reducedMotion();
  const actor = storefront(root,f,reduced);
  resources(root,f,save);
  const selected = mode==='daily' ? 1 : mode==='relax' ? 2 : 0;
  caption(root,f,['第 '+chapter+' 章','今日榜','不计时'][selected],
    [chapterName,'每日无尽',tier][selected],selected===0,save.codexUnlocked.length);
  return {
    actor,
    entry: (rect: Rect2D, dot: boolean) => menuEntry(root,f,rect,selected,dot),
    start(title: string) {
      const {x,y,w,h} = f.start;
      return drawStartButton(makeNode('start',root,x+w/2,y+h/2),title,DESIGN_W,f.k,f.brand.short,reducedMotion);
    },
  };
}
