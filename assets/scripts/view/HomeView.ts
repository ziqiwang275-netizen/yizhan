import { english, uiText } from './localization';
import { type Node, UITransform } from 'cc';
import { MAX_STARS } from '../core/levels';
import type { Mode } from '../core/types';
import { totalStars, type SaveData } from '../platform/storage';
import { drawSparkle, type CatWidget } from './art';
import { dimensions, picture } from './clay';
import { reducedMotion } from './TapProxy';
import { makeEye } from './ActorView';
import { lobbyPose } from './actorMotion';
import type { Rect2D } from './coord';
import { DESIGN_W, type Frame } from './layout';
import {
  PAL, addGraphics, drawResourceValue, drawStartButton, fillRoundRect, patch,
  makeLabel, makeNode, setNodeAlpha, strokeRoundRect,
} from './style';

function entryIcon(parent: Node, key: string, x: number, y: number, size: number) {
  return picture(parent,'entry',key,x-size/2,y-size/2,size,size,'fit');
}

// 身体、爪子保留 440 × 396 原画布偏移。耳朵与头部的转轴从 1254 宽的母版换算。
function mascot(parent: Node, f: Frame): CatWidget {
  const {actorW, short} = f.brand;
  const w = actorW*f.k;
  const light=picture(parent,'home','glint',0,0,250*f.k,250*f.k);
  const leaf=picture(parent,'home','blade',0,0,18*f.k,10*f.k);
  light.active=leaf.active=false;
  const node = makeNode('mascotAChai', parent, DESIGN_W*.505-w/2, f.desk+(short ? 4 : 6)*f.k-w*.85);
  node.setScale(w/440,w/440,1);
  const u = 440/1254;
  const X = (x: number) => x*u-6.6;
  function layer(parent: Node, key: string, x = 0, y = 0) {
    const [,,width,height,dx,dy] = dimensions('home',key);
    return picture(parent,'home',key,dx-x,dy-y,width,height);
  }
  picture(node,'home','rack_shadow',89,347,241,14);
  const body = makeNode('breathing',node);
  const tail = makeNode('curl',body,120,320);
  layer(tail,'tail',120,320);
  picture(body,'home','torso',121,215,180,146);
  const shadow = picture(node,'home','rack_shadow',128,363,183,19);
  // 箱角为支点。袖口与爪子都在箱子局部坐标中，右腕另外绕关节旋转。
  const hold = makeNode('hold',node,158.4,374);
  layer(hold,'dog_parcel',158.4,374);
  const left = makeNode('leftPaw',hold);
  const right = makeNode('rightPaw',hold,285-158.4,309-374);
  const wrist = makeNode('wrist',right);
  layer(left,'dog_left',158.4,374);
  layer(wrist,'dog_right',285,309);
  layer(hold,'dog_cuffs',158.4,374);
  const head = makeNode('nod',node,X(630),607*u);
  const ear = makeNode('flick',head,(818-630)*u,(190-607)*u);
  picture(ear,'home','ear',(702-818)*u,(21-190)*u,235*u,285*u);
  picture(head,'home','head',(294-630)*u,(22-607)*u,699*u,629*u);
  const eyeL=makeEye(head,25,false,0),eyeR=makeEye(head,25,false,1);
  const deg=-180/Math.PI;
  let previous: ReturnType<typeof lobbyPose> | undefined;
  return {node, redraw(_mood, time) {
    const a=lobbyPose(time,reducedMotion());
    body.setPosition(0,-a.bob);
    tail.angle=deg*a.wag;
    head.setPosition(X(630)+a.shift,-607*u-a.dip);
    head.angle=deg*a.turn;
    if (previous?.ear !== a.ear) ear.angle=deg*a.ear;
    eyeL(182.6-X(630)+a.gx,133.9-607*u+a.gy,a.blink);
    eyeR(268.7-X(630)+a.gx,121-607*u+a.gy,a.blink);
    // 接箱动作只占待机循环的一小段，静止时不重复标脏整棵手臂和包裹节点。
    if (!previous || previous.tilt !== a.tilt || previous.land !== a.land || previous.lift !== a.lift) {
      hold.setPosition(158.4-4*a.tilt,-374+15*a.lift-2*a.land);
      hold.angle=deg*(-.108*a.tilt+.028*a.land);
    }
    if (!previous || previous.grip !== a.grip || previous.prep !== a.prep || previous.lift !== a.lift) {
      left.setPosition(4*a.grip,-2*a.prep);
      right.angle=deg*.16*a.lift;
      wrist.setPosition(-4*a.grip,-9*a.lift);
    }
    if (previous?.lift !== a.lift) {
      shadow.setScale(1-20*a.lift/183,1-8*a.lift/19,1);
      shadow.setPosition(219.5,-372.5+4*a.lift);
      setNodeAlpha(shadow,1-.49*a.lift);
    }
    previous = a;
    // 落叶始终止于柜台上沿，短屏也不穿过模式按钮。
    light.active=a.light>0;
    if(light.active){
      light.setPosition((53+37*a.light)*f.k,-f.desk+w*.19);
      setNodeAlpha(light,.25*a.light);
    }
    leaf.active=a.leaf>0;
    if(leaf.active){
      const wave=Math.sin(a.leafTime*.004);
      leaf.setPosition(DESIGN_W-(40-18*wave)*f.k,-f.desk+w*(.47-.43*a.fall));
      leaf.angle=deg*(.64+.95*wave);
      leaf.setScale(1,.2+.8*Math.abs(Math.cos(a.leafTime*.005)),1);
      setNodeAlpha(leaf,a.leaf);
    }
  }};
}

function storefront(root: Node, f: Frame) {
  const scene = makeNode('storefront',root);
  const {width:W,k} = f;
  const H = f.height/k, y = f.desk/k, foot = f.entries[0].y/k;
  const {signY,signW,short} = f.brand;
  const part = (key: string, x: number, top: number, w: number, h: number, fit = false) =>
    picture(scene,'home',key,x*k,top*k,w*k,h*k,fit ? 'fit' : 'stretch');
  const shadow = (cx: number, cy: number, w: number, h: number) =>
    picture(scene,'home','rack_shadow',(cx-w/2)*k,(cy-h/2)*k,w*k,h*k);
  const side = Math.max(W,y+12), room = W*.803, roof = signY+signW*.19;
  const van = short ? 65 : W*.191;
  part('street',W-side,y+12-side,side,side);
  part('leaf',-14,-13,short ? 111 : 126,short ? 111 : 126);
  shadow(W-van*.51,y-25,van*1.18,13);
  part('van',W-van*1.04,y-van*.89-25,van,van*.91);
  part('stockroom',-4,roof,room,Math.max(1,y+4-roof));
  part('canopy',-9,roof,room+26,short ? 44 : W*.146);
  const mid = W*.489, h = signW*.257;
  const sign = english()?makeNode('sign',scene,mid*k,(signY+h/2)*k):part('sign',mid-signW/2,signY,signW,h);
  if(english()){
    const a=signW*k,b=h*k;
    const board=addGraphics(sign,a,b);
    fillRoundRect(board,-a/2,-b*.43,a,b*.94,b*.36,'#984024');
    fillRoundRect(board,-a/2,-b*.5,a,b*.94,b*.36,'#ffb469');
    fillRoundRect(board,-a/2+4*k,-b*.5+4*k,a-8*k,b*.94-8*k,b*.32,'#de5b31');
    const word=makeLabel(sign,'Parcel Pal',0,b*.012,Math.round(a*.168),'#fff1c8',{lw:6,stroke:'#a74320',weight:700});
    word.label.enableShadow=true;
    word.label.shadowColor=word.label.outlineColor;
  }
  sign.angle = 1.2;
  const pin=(short?6:7)*k;
  for (const i of [-1,1]) picture(sign,'home','rack_rivet',i*signW*.459*k-pin/2,-pin/2,pin,pin);
  const d = signW*.26;
  part('parcel_wings',mid+6-d/2,signY+4-d/2,d,d,true);
  const spark = addGraphics(makeNode('shine',scene,(mid+6)*k,(signY+4)*k),d*k,d*k);
  drawSparkle(spark,d*.53*k,-3*k,d*.14*k,'#fffbe8');
  drawSparkle(spark,d*.62*k,5*k,d*.076*k,'#fffbe8');
  part('vine',mid-signW*.588,signY-8,signW*.238,signW*.317);
  picture(scene,'entry','mint',-3*k,(y+4)*k,(W+6)*k,(H-y)*k,'slice');
  picture(scene,'entry','cream',9*k,(y+12)*k,(W-18)*k,(H-y)*k,'slice');
  for (const x of [6,W-6]) for (const cy of [y+35,foot+7]) entryIcon(scene,'rack_rivet',x*k,cy*k,6*k);
  const wood = foot+(short ? 20 : 29);
  part('counter_top',0,wood,W,H-wood);
  part('counter',-2,foot+(short ? 17 : 24),W+4,short ? 22 : 28);
  part('counter_lip',0,H-15,W,16);
  const lip = short ? 23 : 32;
  part('counter',-6,y-lip*.44,W+12,lip);
  const actor = mascot(scene,f);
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
  const pills=makeNode('pills',root),symbols=makeNode('balances',root);
  let x = 12*k;
  ['cash','heart','star'].forEach((key,i) => {
    const w = available*weights[i];
    // 九宫格按源像素留边，统一到资源条高的 48%，避免高分辨率下圆角变方。
    const scale = h*.48/Math.round(dimensions('home','pill')[3]*.38);
    const pill = picture(pills,'home','pill',0,0,w/scale,h/scale,'slice');
    pill.setScale(scale,scale,1);
    pill.setPosition(x+w/2,-nav-h/2);
    entryIcon(symbols,key,x+cx,nav+h*.445,d);
    drawResourceValue(root,values[i],x+w-pad,nav+h*.44,w-pad-cx-d/2-3*k,
      Math.round((brand.short ? 19 : width>=420 ? 23 : 21)*k));
    x += w+7*k;
  });
}

function caption(root: Node, f: Frame, badge: string, text: string, challenge: boolean) {
  const {k,chapter:y} = f;
  const size = Math.round((f.brand.short ? 15 : 16)*k);
  const w = (challenge ? 76 : 84)*k;
  const x = (DESIGN_W-(english()?uiText(text).length*.58:text.length)*size-w-11*k)/2;
  const g = addGraphics(makeNode('chapter',root),DESIGN_W,f.height);
  fillRoundRect(g,x,y-11*k,w,22*k,11*k,'#185944');
  makeLabel(root,badge,x+w/2,y,size,'#fffbe7');
  makeLabel(root,text,x+w+11*k,y,size,'#694838',{align:'left'});
  for (const i of [-1,1]) {
    const end = x-16*k;
    fillRoundRect(g,i<0 ? 22*k : DESIGN_W-end,y-k,end-22*k,1.4*k,.7*k,'#dcb480');
    entryIcon(root,'rack_rivet',i<0 ? end : DESIGN_W-end,y,6*k);
  }
}

function languageSwitch(root:Node,f:Frame) {
  const k=f.k;
  const rect=f.rect(12,f.top/k,72,44);
  const holder=makeNode('language',root,rect.x+36*k,rect.y+22*k);
  const g=addGraphics(holder,72*k,44*k);
  fillRoundRect(g,-36*k,-16*k,72*k,32*k,16*k,'#155344');
  strokeRoundRect(g,-35*k,-15*k,70*k,30*k,15*k,'#fff6dc',1.5*k);
  makeLabel(holder,english()?'中文':'EN',0,-k,Math.round(16*k),'#fff6dc',{name:'languageText'});
  return {rect,setPressed(depth:number){
    holder.setPosition(rect.x+36*k,-rect.y-(22+depth*2)*k);
  }};
}

const modes = [
  ['clock','选择关卡','mode_gold','mode_map'], ['flame','今日爆单','mode_sky','mode_rush'], ['cup','解压分拣','mode_mint','mode_tea'],
];
const entries = [['upgrade','驿站升级'], ['book','包裹图鉴'], ['task','每日任务'], ['calendar','每日签到']];

function menuEntry(root: Node, f: Frame, rect: Rect2D, dot: boolean) {
  const {k,brand:{short}} = f;
  const {x,y,w,h} = rect;
  const index = f.modes.indexOf(rect);
  const card = index>=0;
  const inset = 4*k, plateH = h-7*k;
  const slot = card ? index : f.entries.indexOf(rect);
  const [key,title,tile,art] = card ? modes[slot] : entries[slot];
  const visual = makeNode(key,root,x,y);
  const r = (card ? short ? 14 : 18 : 12)*k;
  if (card) patch(visual,k,inset+2*k,w-2*k,plateH+k,'#703517',r,38,'home','menu_rim');
  const d = h*(card ? .65 : .674);
  if (!card) picture(visual,'entry','rack_shadow',(w-d)/2,h*.63-5*k,d,10*k);
  const face = makeNode('face',visual);
  const plate = card ? picture(face,'home',tile,0,inset,w,plateH) : null;
  const size = card ? short ? 16 : 18.5 : short ? 14.5 : 16;
  const ty = card ? h*.756 : h*.823-k;
  if (card) {
    picture(face,'home',art,(w-d)/2,h*.32-d/2,d,d).angle=[5,-3,0][slot];
    // 三个入口点击即跳转。右箭头明确去向，当前主键的模式由章签说明。
    picture(face,'home','menu_go',w-21.5*k,inset+4.5*k,17*k,17*k);
  } else {
    entryIcon(face,key,w/2,h*.33,d).angle=slot%2?-3.4:3.4;
    picture(face,'home','menu_tag',0,ty-11*k,w,26*k);
  }
  const caption = makeLabel(face,title,w/2,ty,Math.round(size*k),PAL.text);
  caption.label.updateRenderData(true);
  const fit = Math.min(1,(w-(card?10:7)*k)/caption.node.getComponent(UITransform)!.width);
  caption.node.setScale(fit,fit,1);
  if (dot) {
    const notice = makeNode('notice',visual,w/2+d*.45,7*k);
    const radius = (short ? 7 : 8)*k;
    const rim=radius+1.5*k;
    patch(notice,-rim,-rim,rim*2,rim*2,'#fff5d6',0,255,'home','menu_disk');
    picture(notice,'home','dot',-radius,-radius,2*radius,2*radius);
  }
  const edge = makeNode('pressed',visual);
  strokeRoundRect(addGraphics(edge,w,h),k,k,w-2*k,h-2*k,r,'#6e3a25',2*k);
  edge.active = false;
  return (depth: number) => {
    edge.active = reducedMotion() && depth>0;
    const dip = edge.active ? 0 : depth*2*k;
    face.setPosition(0,-dip);
    plate?.setScale(1,1-dip/plateH,1);
    plate?.setPosition(w/2,-inset-(plateH-dip)/2);
  };
}

export function drawHome(root: Node, f: Frame, save: SaveData, mode: Mode, chapter: number,
  chapterName: string, tier: string) {
  const actor = storefront(root,f);
  resources(root,f,save);
  const selected = mode==='daily' ? 1 : mode==='relax' ? 2 : 0;
  caption(root,f,['第 '+chapter+' 章','今日榜','不计时'][selected],
    [chapterName,'每日无尽',tier][selected],selected===0);
  const language=languageSwitch(root,f);
  let invite: ((t:number)=>void)|undefined;
  return {
    language,
    actor:{node:actor.node,redraw(mood,time) {
      actor.redraw(mood,time);
      invite?.(time);
    }} as CatWidget,
    entry: (rect: Rect2D, dot: boolean) => menuEntry(root,f,rect,dot),
    start(title: string) {
      const {x,y,w,h} = f.start;
      const visual=makeNode('start',root,x+w/2,y+h/2);
      const press=drawStartButton(visual,title,DESIGN_W,f.k,f.brand.short,reducedMotion);
      const arrow=visual.getChildByName('play')!;
      const anchor=arrow.position.x;
      let held=false;
      invite=t=>{
        // 仅播放符号做一次向右的邀请，底板、文字和热区都静止。
        const phase=t%3.8;
        const dx=held||reducedMotion()||phase<1.4||phase>2.1 ? 0 : Math.sin((phase-1.4)/.7*Math.PI)**2*2.8*f.k;
        arrow.setPosition(anchor+dx,arrow.position.y);
      };
      return (depth:number)=>{held=depth>0;press(depth);};
    },
  };
}
