import { uiText, english } from './localization';
import { type Node, Sprite, UITransform } from 'cc';
import type { SortTheme } from '../core/categories';
import { occupiedSlots } from '../core/shelf';
import { WRAP_DURATION } from '../core/levels';
import type { Zone } from '../core/types';
import { icon, picture } from './clay';
import type { shelfState } from './clayMotion';
import { DESIGN_W, type Layout, type ZoneRect } from './layout';
import {
  addGraphics, col, patch, fillRect, fillRoundRect, makeLabel, makeNode, PAL, setDesignPos, strokeRoundRect,
} from './style';

const signs: Record<string,string[]> = {
  promo: ['beauty','food','digital','clothing','gift'],
  fresh: ['chilled','sip','kit','floral','oven','hot'],
  night: ['beauty','digital','play','wear','pets','tunes'],
  mega: ['beauty','meal','digital','clothing','bookpen','pets'],
};

export function shelfStackMetrics(rect: ZoneRect, slots: number) {
  const stackTop = rect.stackTop-rect.y;
  return { stackTop, rowH:rect.rowH, bottom:stackTop+rect.rowH*slots };
}

/** 层板与侧板使用同一套坐标。静态木料只在建局、窗口变化时建立。 */
export function buildRack(parent: Node, layout: Layout, zones: Zone[], theme: SortTheme) {
  const { shelfTop:y, shelfEnd, frame, zones:rects } = layout;
  const { k, compact } = frame;
  const n = zones.length, sparse = n <= 3, dense = n >= 5;
  const bar = (sparse ? 8 : 5)*k, margin = rects[0].x;
  const { stackTop:top, rowH, bottom } = shelfStackMetrics(rects[0],zones[0].slots);
  const body = makeNode('cabinet',parent,0,y);
  picture(body,'common','mint',3*k,0,DESIGN_W-6*k,shelfEnd-y,'slice');
  picture(body,'daylight',theme.id+'Rim',5*k,2*k,DESIGN_W-10*k,shelfEnd-y-7*k);
  if (n === 2) {
    for (const x of [13*k,DESIGN_W-13*k]) {
      for (let j=0;j<4;j++) icon(body,'rack_rivet',x,23*k+j*(shelfEnd-y-51*k)/3,7*k);
    }
  }
  const slots = makeNode('slots',parent);
  // 将所有格内渐变相邻绘制，木隔板、类名、反馈和实物保持自身颜色。
  const light = makeNode('cellLight',parent,0,y);
  const wood = makeNode('boards',parent,0,y);
  const shade=addGraphics(makeNode('recess',parent,0,y),DESIGN_W,shelfEnd-y);
  const frames = makeNode('frames',parent);
  const plaques=makeNode('plaques',parent);
  const signsLayer = makeNode('signs',parent);
  const goods = makeNode('items',parent);
  const locks = makeNode('locks',parent);
  const innerW = DESIGN_W-2*margin;
  for (let j=0;j<=zones[0].slots;j++) {
    picture(wood,'common','rack_board',margin-bar/2,bottom-j*rowH-bar*.82,innerW+bar,bar);
  }
  for (let i=0;i<=n;i++) {
    const x = i === 0 ? margin : i === n ? DESIGN_W-margin : rects[i].x-3*k;
    picture(wood,'common','rack_post',x-bar/2,top-4*k,bar,bottom-top+6*k);
  }

  return zones.map((zone,i) => {
    const { w, x, h } = rects[i], m = w/2;
    const name = 'zone'+i;
    const cells = makeNode(name,slots,x,y);
    for (let j=0;j<zone.slots;j++) {
      const sy=bottom-(j+1)*rowH;
      picture(cells,'common','rack_back',-3*k,sy,w+6*k,rowH);
      picture(light,'daylight',theme.id+'Cell',x-3*k,sy,w+6*k,rowH);
    }
    const fx = makeNode(name,frames,x,y);
    for (let j=0;j<zone.slots;j++) {
      const sy = top+j*rowH;
      for (let band=0;band<4;band++) {
        const alpha = 66-band*15;
        fillRect(shade,x-k,sy+band*rowH*.055,w+2*k,rowH*.056,'#56230f',alpha);
        for (const edge of [band*k,w-(band+1)*k]) fillRect(shade,x+edge,sy,k,rowH-bar*.82,'#693313',alpha);
      }
    }
    const graphics = addGraphics(makeNode('feedback',fx),w,h);
    const overlay = makeNode(name,locks,x,y);
    const lock = icon(overlay,'lock',m,0,32*k);
    const progress = addGraphics(makeNode('wrap',overlay),w,4*k);
    const crown = icon(fx,'rack_crown',m,top+11*k,26*k);
    const check = icon(fx,'rack_check',m,0,18*k);
    const plate=makeNode(name,plaques,x,y);
    const sign = makeNode(name,signsLayer,x,y);
    const header = makeNode('category',plate), title = makeNode('category',sign);
    const sw=Math.min(w+k,Math.max(58*k,w*.75));
    const backing=patch(plate,m-sw/2,top-20*k,sw,17*k,'#fff1d2',6*k).getComponent(Sprite)!;
    const minTab=Math.min(w-4*k,64*k);
    const tab=patch(plate,m-minTab/2,top-k,minTab,16*k,'#ffe4a1',6*k);
    const capH = top-8*k;
    const region = theme.id === 'region', stack = !region && dense && !compact;
    const six = n===6 && !region;
    if (six) picture(header,'common','rack_plaque'+i,-.5*k,k,w+k,top-5*k,'slice');
    else picture(header,'common','rack_plaque'+i,-.6*k,4*k,w+1.2*k,capH,'slice');
    const label = theme.zones[i].name+(region?'区':'');
    let textX = m, textY = 4*k+capH*.45;
    let font = (compact?21:24)*k;
    if (six) {
      const size = (compact?18:26)*k;
      icon(header,'rack_'+signs[theme.id][i],m,(compact?3:6)*k+size/2,size);
      const pt = english() ? (compact?14:15) : (compact?15:16);
      const {node,label:word} = makeLabel(title,label,m,top-(compact?15:19)*k,Math.round(pt*k),'#2f201c',{name:'sign'});
      word.enableWrapText = false;
      word.updateRenderData(true);
      const scale = Math.min(1,(w-3*k)/Math.max(1,node.getComponent(UITransform)!.width));
      node.setScale(scale,scale,1);
    } else if (region) {
      for (const px of [9*k,w-9*k]) icon(header,'rack_rivet',px,textY,6*k);
    } else {
      font = (dense && compact ? 16 : 18)*k;
      if (stack) textY = capH-10*k;
      else textX += (dense?8:12)*k;
      const key = signs[theme.id][i];
      // 五列短屏仍沿用原来的单行英文布局。
      const showIcon=!english()||stack||!dense;
      if (english()) {
        const space=stack||!showIcon ? w-5*k : w-26*k;
        font=Math.min((dense?13:16)*k,space/(uiText(label).length*.61));
        textX=m+(stack||!showIcon?0:10*k);
        if(stack)textY=capH-9*k;
      }
      if (key&&showIcon) icon(header,'rack_'+key,stack?m:english()?12*k:m-font-k,stack?18*k:textY,
        (stack?19:english()?18:dense?16:23)*k);
    }
    if (!six) makeLabel(title,label,textX,textY,Math.floor(english()?(region?17*k:font):Math.min(font,(w-50)/2)),PAL.text,{name:'sign'});
    const status = makeLabel(sign,'',m,top-12*k,Math.round(14*k),PAL.text,{name:'status'});
    const urge = makeNode('urge',overlay,m,top+20*k);
    const bell = picture(urge,'daylight','event_bell',-17*k,-17*k,34*k,34*k);
    const arrows = picture(urge,'daylight','event_arrows',-4*k,-1*k,21*k,17*k);
    const ring = (seconds:number,locked:boolean,empty:number,low:boolean) => {
      urge.active=seconds>0;
      if (!urge.active) return;
      const angle=low||seconds<9.54?0:Math.sin((10-seconds)/.46*Math.PI*3)*(seconds-9.54)/.46;
      bell.angle=-14*angle;
      const s=locked?.86:1;
      bell.setScale(s,s,1);
      setDesignPos(bell,locked?-3*k:0,locked?-2*k:0);
      arrows.active=locked;
      const small=empty<=1;
      const size=small?.5:1;
      urge.setScale(size,size,1);
      setDesignPos(urge,small?w-10*k:m,top+(small?11:20)*k);
    };
    const itemsLayer = makeNode(name,goods,x,y);
    // 仅操作提示占用列头下沿，货格和命中框始终不动。
    let reserved=false;
    const reserve=(needed:boolean)=>{
      if(reserved===needed)return;
      reserved=needed;
      const sy=needed?(top-20*k)/top:1;
      header.setScale(1,sy,1);
      title.setPosition(0,needed?(six||stack?12:9)*k:0);
    };
    return { backing, tab, graphics, lock, progress, crown, check, status, ring, itemsLayer, reserve };
  });
}

type Column = ReturnType<typeof buildRack>[number];

export function drawColumn(view: Column, layout: Layout, zone: Zone,
  state: ReturnType<typeof shelfState>, flash: number, wrap: number, urged: boolean, rescue: number, imprint:boolean) {
  const { graphics:g, lock, progress, crown, check, status } = view;
  const { tone, last, landing, locked } = state;
  const { k } = layout.frame, rect = layout.zones[zone.index];
  const { stackTop:top, rowH, bottom } = shelfStackMetrics(rect,zone.slots);
  const w = rect.w, m = w/2, bar = (layout.zones.length<=3 ? 8 : 5)*k;
  const dark = tone !== 'idle' && tone !== 'last';
  const bg = tone === 'locked' || tone === 'blocked' ? '#a32c21' : tone === 'clear' ? '#63358d' :
    tone === 'aim' ? '#245e88' : '#14624f';
  const sw = Math.min(w+k,Math.max(58*k,w*.75));
  g.clear();
  // 余量只贴在列头，虚线格专用于手势瞄准。
  view.reserve(dark);
  view.backing.node.active=dark;
  status.node.active=dark||last;
  view.tab.active=last;
  if(dark)view.backing.color=col(bg);
  const label=status.node.active?state.status:'';
  const text=uiText(label);
  const changed=status.label.string!==text;
  if(status.node.active)setDesignPos(status.node,m,last?top+7*k:top-12*k);
  status.label.string=text;
  status.label.fontSize=Math.floor(Math.min((last?13:14)*k,(sw-2*k)/Math.max(1,label.replace(/ /g,'').length)));
  // 邻列同时发货时，按英文实际字宽留出间距。状态切换后恢复原比例。
  if (changed && label && english()) {
    status.label.updateRenderData(true);
    const scale = Math.min(1,(sw-5*k)/Math.max(1,status.node.getComponent(UITransform)!.width));
    status.node.setScale(scale,scale,1);
  }
  status.label.color = col(dark?PAL.white:PAL.text);
  if (imprint || (urged && !landing && !crown.active))
    strokeRoundRect(g,2*k,top+2*k,w-4*k,bottom-top-4*k,5*k,imprint?'#fff3ab':'#f9db8c',2*k);
  lock.active = locked && tone !== 'clear';
  crown.active = state.crown;
  check.active = tone === 'accept';
  if (flash>0) fillRoundRect(g,0,top,w,bottom-top,5*k,PAL.gold,Math.round(125*flash));
  if (dark || crown.active) {
    const accent = crown.active ? '#f9c24c' : bg;
    strokeRoundRect(g,0,top,w,bottom-top,4*k,accent,(landing ? 3 : 2)*k);
    if (landing) strokeRoundRect(g,2*k,top+2*k,w-4*k,bottom-top-4*k,3*k,'#fffbe4',k);
  }
  if (crown.active) fillRoundRect(g,m-13*k,top+3*k,26*k,17*k,6*k,'#784821');
  progress.node.active = lock.active && (wrap>0 || urged);
  if (lock.active) {
    // 最后一格也可能是易碎件。此时把锁放在箱角，进度条仍在柜内。
    const empty = zone.slots-occupiedSlots(zone);
    const height = empty*rowH;
    if (height>0) fillRect(g,k,top+k,w-2*k,height-2*k,'#552518',110);
    const size = Math.min(32*k,empty ? height*.65 : 15*k);
    lock.setScale(size/(32*k),size/(32*k),1);
    setDesignPos(lock,empty?m:10*k,top+(empty?height/2:10*k));
    if (progress.node.active) {
      progress.clear();
      const y = top+(empty?Math.min(height-6*k,height/2+size*.45):k);
      fillRoundRect(progress,m-w*.34,y,w*.68,4*k,2*k,'#67231c');
      fillRoundRect(progress,m-w*.34,y,Math.max(k,w*.68*(wrap>0?1-wrap/WRAP_DURATION:rescue)),4*k,k,'#a1f9cd');
    }
  }
  if (landing) {
    const b = top+state.free*rowH-bar*.8-k;
    const y = top+(state.free-landing)*rowH+2*k;
    const accent = tone==='aim' ? '#633c23' : bg;
    const dashColor = tone==='aim' ? '#ffdf62' : '#fff9cb';
    fillRoundRect(g,3*k,y,w-6*k,b-y,3*k,'#ffefb4',88);
    strokeRoundRect(g,3*k,y,w-6*k,b-y,3*k,accent,3*k);
    const dash = 4*k;
    for (let x=5*k;x<w-6*k;x+=dash+3*k) {
      for (const dy of [y,b]) fillRect(g,x,dy-.75*k,Math.min(dash,w-5*k-x),1.5*k,dashColor);
    }
    for (let dy=y+2*k;dy<b-2*k;dy+=dash+3*k) {
      for (const x of [3*k,w-3*k]) fillRect(g,x-.75*k,dy,1.5*k,Math.min(dash,b-k-dy),dashColor);
    }
    if (check.active) setDesignPos(check,m,b-10*k);
  }
}
