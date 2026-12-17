import { uiText } from './localization';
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
  if (game.mode === 'relax') {
    const tier=game.level.label;
    const hint=tier==='悠闲'?'慢慢来，轻松整理':tier==='舒缓'?'留心大件包裹':'遇到易碎件，点列加固';
    const card=makeNode('relaxCard',parent,0,(shelfEnd+f.bottom)/2);
    const h=(compact?98:125)*k, size=(compact?54:66)*k, cx=(DESIGN_W+67*k)/2;
    picture(card,'common','cream',13*k,-h/2,DESIGN_W-26*k,h,'slice');
    picture(card,'daylight',game.sortTheme.id+'Badge',60*k-size/2,-size/2,size,size,'fit');
    makeLabel(card,'解压分拣  ·  '+tier,cx,-21*k,Math.round(21*k),'#145743');
    makeLabel(card,hint,cx,5*k,Math.round(16*k),INK,{name:'relaxHint'});
    const stats=makeLabel(card,'',cx,29*k,Math.round(14*k),'#145743',{name:'stats'}).label;
    return {scale,returns,actor:null,tiles:makeNode('propTiles',parent),sync(){
      stats.string=uiText('已上架 '+game.placed+' 件    ·    打包 '+game.packs+' 次');
    }};
  }
  const both = scale && returns;
  const single = scale || returns;
  if (!single && game.mode!=='daily') {
    if (!clerk) picture(parent,'home','tape',DESIGN_W-59*k,mid-21*k,42*k,42*k,'fit');
  }
  if (clerk) {
    const cx = single ? DESIGN_W/2 : DESIGN_W-38*k;
    const badge = makeNode('clerkTag',parent,cx,mid);
    patch(badge,-21*k,-21*k,42*k,43*k,'#145743',10*k);
    icon(badge,'pkg_tag',0,-9*k,28*k);
    makeLabel(badge,'店员',0,12*k,Math.round(13*k),PAL.white);
  }
  let actor: ReturnType<typeof deskActor> | null = null;
  let progress:ReturnType<typeof makeLabel>|undefined;
  if (!both && game.mode==='daily') {
    const side=scale?bin:station;
    const cx=single?side.x+side.w/2:DESIGN_W/2;
    const w=single?side.w:DESIGN_W*.56;
    picture(parent,'common','cream',cx-w/2,mid-22*k,w,44*k,'slice');
    makeLabel(parent,game.level.label ?? '今日爆单',cx,mid-10*k,Math.round(15*k),'#145743',{name:'dailyTheme'});
    makeLabel(parent,'种子 '+dailyTag,cx,mid+8*k,Math.round(14*k),INK,{name:'dailySeed'});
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
      if(progress)progress.label.string=uiText('上架 '+game.placed+' 件  ·  打包 '+game.packs+' 次');
      const free = !!save && canClaimFreeBreath(save);
      for (const update of cards) update(now,game,save?.breathStock ?? 0,free,selecting);
    },
  };
}
