import { modeGuide } from './hudState';
import { english, uiText } from './localization';
import { type Node, Sprite, UITransform } from 'cc';
import type { Game } from '../core/game';
import { BREATH_DURATION, HELPER_COUNT } from '../core/levels';
import type { PropKind } from '../core/types';
import { canClaimFreeBreath, type SaveData } from '../platform/storage';
import { deskActor } from './ActorView';
import { createHelper, createReturnBin, createScaleStation } from './art';
import { icon, picture } from './clay';
import { propBadgeInfo } from './coord';
import { DESIGN_W, type Layout } from './layout';
import { col, patch, INK, makeLabel, makeNode, PAL, setNodeAlpha } from './style';

export const PROP_LABEL: Record<PropKind, string> = { breath:'喘息', clear:'清仓', helper:'帮手' };
const TINT = {breath:'sky',clear:'apricot',helper:'mint'};

function propCard(parent: Node, labels:Node, layout: Layout, b: Layout['frame']['props'][number]) {
  const {k,compact} = layout.frame;
  const {key,w,h} = b;
  const root = makeNode(key,parent,b.x,b.y);
  const tile = picture(root,'common',TINT[key],0,0,w,h,'slice');
  const text=makeNode(key,labels,b.x,b.y);
  const off=patch(root,0,0,w,h,'#d0c7bd',14*k);
  const size = Math.min(w*.6,h*(compact ? .37 : .43));
  const symbol = makeNode('symbol',root,w/2-3*k,h*.219);
  const body = makeNode('content',symbol,0,-size*53/90);
  body.setScale(size/90,size/90,1);
  const helper = key==='helper' ? createHelper(body,0) : undefined;
  if (!helper) icon(body,key,0,53,90);
  makeLabel(text,PROP_LABEL[key],w/2,h*.55,Math.round((compact ? 16 : 18)*k),INK,{name:'name'});
  const desc = makeLabel(text,'',w/2,h*.80,Math.round((compact ? 12 : 14)*k),INK,{name:'desc'}).label;
  const tag = makeNode('badge',root,w-13*k,11*k);
  const badge=patch(tag,-12*k,-11*k,24*k,22*k,'#145743',11*k);
  const video = icon(tag,'pkg_video',0,0,18*k);
  const count = makeLabel(text,'',0,0,Math.round(14*k),PAL.white,{name:'count'}).label;
  let previous = '';
  return (now: number, game: Game, stock: number, free: boolean, selecting: boolean) => {
    const helping = helper ? game.helperLeft : 0;
    helper?.(now,helping>0);
    const info = propBadgeInfo(key,game.propLeft(key),stock,free);
    const state = [info.mode,info.text,helping,selecting].join('|');
    if (previous===state) return;
    previous = state;
    const ad = info.mode==='ad';
    const used = info.mode==='empty' && !helping;
    tile.active = !used;
    off.active = used;
    setNodeAlpha(symbol,used ? .62 : 1);
    video.active = ad;
    count.string = ad ? '' : uiText(info.text);
    const bw = !ad && count.string.length>1 ? Math.min(56,10+count.string.length*8) : 24;
    tag.setPosition(w-bw*k/2-k,-11*k);
    count.node.setPosition(tag.position);
    badge.getComponent(UITransform)!.setContentSize(bw*k/badge.scale.x,22*k/badge.scale.y);
    badge.getComponent(Sprite)!.color=col(info.mode==='empty' ? '#534858' : ad ? '#8e3928' : '#145743');
    desc.string = uiText(helping ? '还剩 '+helping+' 件' : used ? '本局已用尽'
      : key==='clear' ? (selecting ? '点货架外取消' : '指定列打包')
      : helper ? '自动处理 '+HELPER_COUNT+' 件'
      : '停带 '+BREATH_DURATION+' 秒');
  };
}

/** 短屏按实际字宽收进各自的格子。数字位数变化时才重新测量。 */
function deskText(parent: Node, name: string, text: string, x: number, y: number,
  size: number, width: number, color: string) {
  const {label,node} = makeLabel(parent,'',x,y,Math.round(size),color,{name});
  const update = (value: string) => {
    const translated = uiText(value);
    if (label.string===translated) return;
    label.string = translated;
    label.updateRenderData(true);
    const scale = Math.min(1,width/Math.max(1,node.getComponent(UITransform)!.width));
    node.setScale(scale,scale,1);
  };
  update(text);
  return update;
}

type Guide = NonNullable<ReturnType<typeof modeGuide>>;

function relaxDesk(parent: Node, layout: Layout, game: Game, guide: Guide) {
  const {frame:f,shelfEnd} = layout, {k,compact} = f;
  const h = (compact ? 104 : 132)*k, size = h*.49;
  const card = makeNode('relaxCard',parent,0,(shelfEnd+f.bottom-h)/2);
  picture(card,'common','cream',12*k,0,DESIGN_W-24*k,h,'slice');
  icon(card,guide.icon,28*k+size/2,h*.30,size).angle = 6;
  deskText(card,'relaxHint',guide.hint,(DESIGN_W+size+10*k)/2,h*.30,21*k,DESIGN_W-size-62*k,'#104f41');
  const w = (DESIGN_W-62*k)/2, y = h*.735;
  const counters = ['已上架','已打包'].map((title,i)=>{
    const x = 27*k+i*(w+8*k);
    patch(card,x,y-17*k,w,34*k,'#e6bb80',11*k);
    patch(card,x,y-15.5*k,w,33*k,'#fff3cc',11*k);
    icon(card,i ? 'packTable' : 'shelf',x+19*k,y,27*k);
    deskText(card,'statTitle',title,x+w*.44,y,15*k,w*.41,INK);
    return deskText(card,i ? 'packs' : 'stats','',x+w*.80,y,23*k,w*.31,'#104f41');
  });
  let placed = -1, packs = -1;
  return () => {
    if (placed!==game.placed) counters[0](String(placed=game.placed));
    if (packs!==game.packs) counters[1](String(packs=game.packs));
  };
}

function dailyDesk(parent: Node, layout: Layout, game: Game, guide: Guide, tag: string) {
  const {station,bin,k,compact} = layout.frame;
  const single = game.hasOverweight || game.hasReturn;
  const side = game.hasOverweight ? bin : station;
  const w = single ? side.w : Math.min(DESIGN_W-28*k,369*k);
  const h = (compact ? 48 : 56)*k, size = single ? 38*k : Math.min(h-6*k,46*k);
  const card = makeNode('dailyCard',parent,single ? side.x : (DESIGN_W-w)/2,station.y+station.h/2);
  picture(card,'common','cream',0,-h/2,w,h,'slice');
  picture(card,guide.icon==='dual_turbo' ? 'tickets' : 'common',guide.icon,
    7*k,-size/2-k,size,size,'fit').angle = 4;
  if (single) {
    const x = (w+size+6*k)/2, room = w-size-17*k;
    deskText(card,'dailyTheme',guide.hint,x,-10*k,16*k,room,'#104f41');
    deskText(card,'dailySeed','种子 '+tag,x,9*k,14*k,room,INK);
    return;
  }
  const split = w-72*k, begin = size+7*k;
  for (let y=-h/2+7*k; y<h/2-8*k; y+=4.5*k) patch(card,split,y,k,2*k,'#ae7648',0,153);
  deskText(card,'seedTitle','种子',split+36*k,-10*k,13*k,65*k,'#7a4827');
  deskText(card,'dailySeed',tag,split+36*k,8*k,16*k,65*k,INK);
  const x = (begin+split)/2, room = split-begin-9*k;
  if (english() && guide.badge==='night_rush') {
    deskText(card,'dailySubject','Fragile items',x,-11*k,15*k,room,'#104f41');
    deskText(card,'dailyTheme','Tap the shelf to wrap',x,7*k,16*k,room,'#104f41');
    return;
  }
  const hint = deskText(card,'dailyTheme',guide.hint,x,-k,16.5*k,room,'#104f41');
  // 双带同时显示停带和加倍时，题名在工作台保留。
  if (guide.badge==='dual_turbo') return () => hint(game.stalled || game.flowLeftTime>0 ? game.level.label! : guide.hint);
}

export function buildWorkbench(parent: Node, layout: Layout, game: Game, dailyTag = '') {
  const {frame:f,shelfEnd} = layout;
  const {k,station,bin,compact} = f;
  const y = f.props[0].y;
  const mid = station.y+station.h/2;
  const clerk = game.buffs.clerkInterval>0;
  picture(parent,'home','counter_top',0,shelfEnd,DESIGN_W,f.height-shelfEnd);
  picture(parent,'home','counter',0,y-30*k,DESIGN_W,29*k);
  picture(parent,'daylight',game.sortTheme.id+'Desk',0,shelfEnd,DESIGN_W,f.height-shelfEnd);
  const captions=makeNode('stationLabels',parent);
  const scale = game.hasOverweight ? createScaleStation(parent,station,game.sortTheme,k,captions) : null;
  const returns = game.hasReturn ? createReturnBin(parent,bin,game.returnsHandled,k,captions) : null;
  const guide = modeGuide(game.mode,game.level.label);
  if (game.mode==='relax' && guide) {
    return {scale,returns,actor:null,tiles:makeNode('propTiles',parent),sync:relaxDesk(parent,layout,game,guide)};
  }
  const both = scale && returns;
  const single = scale || returns;
  if (!single && game.mode!=='daily') {
    if (!clerk) picture(parent,'home','tape',DESIGN_W-59*k,mid-21*k,42*k,42*k,'fit');
  }
  if (clerk) {
    const cx = single ? DESIGN_W/2 : DESIGN_W-38*k;
    const badge = makeNode('clerkTag',parent,cx,mid);
    picture(badge,'common','pkg_tag',-21*k,-21.5*k,42*k,43*k);
    makeLabel(badge,'店员',0,11.6*k,Math.round(12.4*k),'#fff9e8');
  }
  let actor: ReturnType<typeof deskActor> | null = null;
  let progress:ReturnType<typeof makeLabel>|undefined;
  let updateDaily: (() => void) | undefined;
  if (!both && game.mode==='daily' && guide) {
    updateDaily = dailyDesk(parent,layout,game,guide,dailyTag);
  } else if (!both) {
    // 只占用空闲台面。单设备时摘要在同侧分两行，保留原设备和工牌触点。
    const side = scale ? bin : station;
    const size = Math.min((compact ? 54 : 68)*k,(y-shelfEnd-10*k)*950/850);
    const ax = scale ? side.x+side.w-size/2 : side.x+size/2;
    actor = deskActor(parent,ax,y-9*k,size);
    const w = single ? side.w-size-4*k : 192*k;
    const cx = single ? (scale ? side.x+w/2 : side.x+side.w-w/2) : DESIGN_W/2;
    picture(parent,'common','cream',cx-w/2,mid-21*k,w,42*k,'slice');
    const theme = {region:'片区派送',promo:'大促',fresh:'鲜活',night:'夜市',mega:'云仓'}[game.sortTheme.id];
    if(single) {
      makeLabel(parent,theme,cx,mid-k,Math.round(15*k),'#145743',{name:'summary'});
    } else progress=makeLabel(parent,'',cx,mid-k,Math.round(15*k),'#145743',{name:'summary'});
  }
  picture(parent,'common','cream',-2*k,y-7*k,DESIGN_W+4*k,f.props[0].h+17*k,'slice');
  const tiles = makeNode('propTiles',parent);
  const faces=makeNode('faces',tiles),labels=makeNode('labels',tiles);
  // 台面与道具区文字合批，设备自身动画仍留在原坐标系。
  captions.setSiblingIndex(parent.children.length-1);
  const cards = f.props.map(b=>propCard(faces,labels,layout,b));
  return {
    scale, returns, tiles, actor,
    sync(now: number, save: SaveData | null, selecting: boolean) {
      updateDaily?.();
      if(progress)progress.label.string=uiText('上架 '+game.placed+' 件  ·  打包 '+game.packs+' 次');
      const free = !!save && canClaimFreeBreath(save);
      for (const update of cards) update(now,game,save?.breathStock ?? 0,free,selecting);
    },
  };
}
