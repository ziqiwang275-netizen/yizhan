import type { Node } from 'cc';
import type { SortTheme } from '../core/categories';
import { occupiedSlots } from '../core/shelf';
import { WRAP_DURATION } from '../core/levels';
import type { Zone } from '../core/types';
import { icon, picture } from './clay';
import type { shelfState } from './clayMotion';
import { DESIGN_W, type Layout, type ZoneRect } from './layout';
import {
  addGraphics, col, fillRect, fillRoundRect, makeLabel, makeNode, PAL, setDesignPos, strokeRoundRect,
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
  if (n === 2) {
    for (const x of [13*k,DESIGN_W-13*k]) {
      for (let j=0;j<4;j++) icon(body,'rack_rivet',x,23*k+j*(shelfEnd-y-51*k)/3,7*k);
    }
  }
  const slots = makeNode('slots',parent);
  const wood = makeNode('boards',parent,0,y);
  const frames = makeNode('frames',parent);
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
      picture(cells,'common','rack_back',-3*k,bottom-(j+1)*rowH,w+6*k,rowH);
    }
    const fx = makeNode(name,frames,x,y);
    const shade = addGraphics(makeNode('recess',fx),w,h);
    for (let j=0;j<zone.slots;j++) {
      const sy = top+j*rowH;
      for (let band=0;band<4;band++) {
        const alpha = 66-band*15;
        fillRect(shade,-k,sy+band*rowH*.055,w+2*k,rowH*.056,'#56230f',alpha);
        for (const edge of [band*k,w-(band+1)*k]) fillRect(shade,edge,sy,k,rowH-bar*.82,'#693313',alpha);
      }
    }
    const graphics = addGraphics(makeNode('feedback',fx),w,h);
    const overlay = makeNode(name,locks,x,y);
    const lock = icon(overlay,'lock',m,0,32*k);
    const progress = addGraphics(makeNode('wrap',overlay),w,4*k);
    const crown = icon(fx,'rack_crown',m,top+11*k,26*k);
    const check = icon(fx,'rack_check',m,0,18*k);
    const sign = makeNode(name,signsLayer,x,y);
    const capH = top-23*k;
    picture(sign,'common','rack_plaque'+i,-.6*k,4*k,w+1.2*k,capH,'slice');
    const region = theme.id === 'region', stack = !region && dense && !compact;
    const label = theme.zones[i].name+(region?'区':'');
    let textX = m, textY = 4*k+capH*.45;
    let font = (compact?21:24)*k;
    if (region) {
      for (const px of [9*k,w-9*k]) icon(sign,'rack_rivet',px,textY,6*k);
    } else {
      font = (dense && compact ? 16 : 18)*k;
      if (stack) textY = capH-10*k;
      else textX += (dense?8:12)*k;
      const key = signs[theme.id][i];
      if (key) icon(sign,'rack_'+key,stack?m:m-font-k,stack?14*k:textY,(stack?19:dense?16:23)*k);
    }
    makeLabel(sign,label,textX,textY,Math.floor(Math.min(font,(w-50)/2)),PAL.text,{name:'sign'});
    const status = makeLabel(sign,'',m,top-12*k,Math.round(14*k),PAL.text,{name:'status'});
    const urge = makeLabel(sign,'催件中',m,h-5*k,Math.round(10*k),PAL.gold,{name:'urge',lw:4});
    const itemsLayer = makeNode(name,goods,x,y);
    return { graphics, lock, progress, crown, check, status, urge, itemsLayer };
  });
}

type Column = ReturnType<typeof buildRack>[number];

export function drawColumn(view: Column, layout: Layout, zone: Zone,
  state: ReturnType<typeof shelfState>, flash: number, wrap: number, urged: boolean) {
  const { graphics:g, lock, progress, crown, check, status, urge } = view;
  const { tone, last, landing, locked } = state;
  const { k } = layout.frame, rect = layout.zones[zone.index];
  const { stackTop:top, rowH, bottom } = shelfStackMetrics(rect,zone.slots);
  const w = rect.w, m = w/2, bar = (layout.zones.length<=3 ? 8 : 5)*k;
  const dark = tone !== 'idle' && tone !== 'last';
  const bg = tone === 'locked' || tone === 'blocked' ? '#a32c21' : tone === 'clear' ? '#63358d' :
    tone === 'aim' ? '#245e88' : dark ? '#14624f' : last ? '#ffda73' : '#fff1d2';
  const sw = Math.min(w+k,Math.max(58*k,w*.75));
  g.clear();
  fillRoundRect(g,m-sw/2,top-20*k,sw,17*k,6*k,bg);
  status.label.string = state.status;
  status.label.fontSize = Math.floor(Math.min(14*k,(sw-2*k)/state.status.replace(/ /g,'').length));
  status.label.color = col(dark?PAL.white:PAL.text);
  urge.node.active = urged;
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
  progress.node.active = lock.active && wrap>0;
  if (lock.active) {
    // 最后一格也可能是易碎件。此时把锁放在箱角，进度条仍在柜内。
    const empty = zone.slots-occupiedSlots(zone);
    const height = empty*rowH;
    if (height>0) fillRect(g,k,top+k,w-2*k,height-2*k,'#552518',110);
    const size = Math.min(32*k,empty ? height*.65 : 15*k);
    lock.setScale(size/(32*k),size/(32*k),1);
    setDesignPos(lock,empty?m:10*k,top+(empty?height/2:10*k));
    if (wrap>0) {
      progress.clear();
      const y = top+(empty?Math.min(height-6*k,height/2+size*.45):k);
      fillRoundRect(progress,m-w*.34,y,w*.68,4*k,2*k,'#67231c');
      fillRoundRect(progress,m-w*.34,y,Math.max(k,w*.68*(1-wrap/WRAP_DURATION)),4*k,k,'#a1f9cd');
    }
  }
  if (landing || last) {
    const b = top+state.free*rowH-bar*.8-k;
    const y = top+(state.free-(landing||1))*rowH+2*k;
    const accent = last ? '#a65e18' : tone==='aim' ? '#633c23' : bg;
    const dashColor = tone==='aim' ? '#ffdf62' : '#fff9cb';
    fillRoundRect(g,3*k,y,w-6*k,b-y,3*k,last?'#ffe682':'#ffefb4',88);
    strokeRoundRect(g,3*k,y,w-6*k,b-y,3*k,accent,3*k);
    const dash = 4*k;
    for (let x=5*k;x<w-6*k;x+=dash+3*k) {
      for (const dy of [y,b]) fillRect(g,x,dy-.75*k,Math.min(dash,w-5*k-x),1.5*k,dashColor);
    }
    for (let dy=y+2*k;dy<b-2*k;dy+=dash+3*k) {
      for (const x of [3*k,w-3*k]) fillRect(g,x-.75*k,dy,1.5*k,Math.min(dash,b-k-dy),dashColor);
    }
    if (last) fillRoundRect(g,m-9*k,b-6*k,18*k,3*k,1.5*k,'#fff7b0');
    if (check.active) setDesignPos(check,m,b-10*k);
  }
}
