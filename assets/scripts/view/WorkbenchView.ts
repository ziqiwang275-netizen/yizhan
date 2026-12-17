import type { Node } from 'cc';
import type { Game } from '../core/game';
import { BREATH_DURATION, HELPER_COUNT } from '../core/levels';
import type { PropKind } from '../core/types';
import { canClaimFreeBreath, type SaveData } from '../platform/storage';
import { createHelper, createReturnBin, createScaleStation } from './art';
import { icon, picture } from './clay';
import { propBadgeInfo } from './coord';
import { DESIGN_W, type Layout } from './layout';
import { addGraphics, fillRoundRect, INK, makeLabel, makeNode, PAL, setNodeAlpha } from './style';

export const PROP_LABEL: Record<PropKind, string> = { breath:'喘息', clear:'清仓', helper:'帮手' };
const TINT = {breath:'sky',clear:'apricot',helper:'mint'};

function propCard(parent: Node, layout: Layout, b: Layout['frame']['props'][number]) {
  const {k,compact} = layout.frame;
  const {key,w,h} = b;
  const root = makeNode(key,parent,b.x,b.y);
  const tile = picture(root,'common',TINT[key],0,0,w,h,'slice');
  const off = addGraphics(makeNode('used',root),w,h);
  fillRoundRect(off,0,0,w,h,14*k,'#d0c7bd');
  const size = Math.min(w*.6,h*(compact ? .37 : .43));
  const symbol = makeNode('symbol',root,w/2-3*k,h*.219);
  const body = makeNode('content',symbol,0,-size*53/90);
  body.setScale(size/90,size/90,1);
  const helper = key==='helper' ? createHelper(body,0) : undefined;
  if (!helper) icon(body,key,0,53,90);
  makeLabel(root,PROP_LABEL[key],w/2,h*.55,Math.round((compact ? 16 : 18)*k),INK,{name:'name'});
  const desc = makeLabel(root,'',w/2,h*.80,Math.round((compact ? 12 : 14)*k),INK,{name:'desc'}).label;
  const tag = makeNode('badge',root,w-13*k,11*k);
  const badge = addGraphics(tag,36*k,22*k);
  const video = icon(tag,'pkg_video',0,0,18*k);
  const count = makeLabel(tag,'',0,0,Math.round(14*k),PAL.white,{name:'count'}).label;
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
    off.node.active = used;
    setNodeAlpha(symbol,used ? .62 : 1);
    video.active = ad;
    count.string = ad ? '' : info.text;
    const bw = !ad && info.text.length>1 ? Math.min(58,12+info.text.length*11) : 24;
    tag.setPosition(w-bw*k/2-k,-11*k);
    badge.clear();
    fillRoundRect(badge,-bw*k/2,-11*k,bw*k,22*k,11*k,info.mode==='empty' ? '#534858' : ad ? '#8e3928' : '#145743');
    desc.string = helping ? '还剩 '+helping+' 件' : used ? '本局已用尽'
      : key==='clear' ? (selecting ? '点货架外取消' : '指定列打包')
      : helper ? '自动处理 '+HELPER_COUNT+' 件'
      : free && !stock ? '今日免费' : stock ? '点击使用' : '停带 '+BREATH_DURATION+' 秒';
  };
}

export function buildWorkbench(parent: Node, layout: Layout, game: Game) {
  const {frame:f,shelfEnd} = layout;
  const {k,station,bin,compact} = f;
  const y = f.props[0].y;
  const mid = station.y+station.h/2;
  const clerk = game.buffs.clerkInterval>0;
  picture(parent,'home','counter_top',0,shelfEnd,DESIGN_W,f.height-shelfEnd);
  picture(parent,'home','counter',0,y-30*k,DESIGN_W,29*k);
  const scale = game.hasOverweight ? createScaleStation(parent,station,game.sortTheme,k) : null;
  const returns = game.hasReturn ? createReturnBin(parent,bin,game.returnsHandled,k) : null;
  const both = scale && returns;
  const single = scale || returns;
  if (!single) {
    const d = (compact ? 52 : 65)*k;
    picture(parent,'common','pkg_desk',6*k,mid-d*.46,d,d*.89,'fit');
    if (!clerk) picture(parent,'home','tape',DESIGN_W-59*k,mid-21*k,42*k,42*k,'fit');
  }
  if (clerk) {
    const cx = single ? DESIGN_W/2 : DESIGN_W-38*k;
    const badge = makeNode('clerkTag',parent,cx,mid);
    fillRoundRect(addGraphics(badge,42*k,43*k),-21*k,-21*k,42*k,43*k,10*k,'#145743');
    icon(badge,'pkg_tag',0,-9*k,28*k);
    makeLabel(badge,'店员',0,12*k,Math.round(13*k),PAL.white);
  }
  if (!both) {
    const side = scale ? bin : station;
    const cx = single ? side.x+side.w/2 : DESIGN_W/2;
    const w = single ? Math.min(146*k,side.w) : 192*k;
    picture(parent,'common','cream',cx-w/2,mid-21*k,w,42*k,'slice');
    const theme = {region:'片区派送',promo:'大促',fresh:'鲜活',night:'夜市',mega:'云仓'}[game.sortTheme.id];
    const title = game.mode==='challenge' ? '第 '+game.level.id+' 关 · '+theme
      : game.mode==='daily' ? '每日无尽' : '解压 · '+game.level.label;
    makeLabel(parent,title,cx,mid-k,Math.floor(Math.min(15*k,(w-10*k)/title.replace(/ /g,'').length)),'#145743',{name:'summary'});
  }
  picture(parent,'common','cream',-2*k,y-7*k,DESIGN_W+4*k,f.props[0].h+17*k,'slice');
  const tiles = makeNode('propTiles',parent);
  const cards = game.mode==='relax' ? [] : f.props.map(b=>propCard(tiles,layout,b));
  const relax = game.mode==='relax' ? makeLabel(parent,'',DESIGN_W*.44,y+f.props[0].h/2,15*k,INK,{name:'relaxHint'}).label : null;
  return {
    scale, returns, tiles,
    sync(now: number, save: SaveData | null, selecting: boolean) {
      if (relax) {
        relax.string = '打包 '+game.packs+' 次 · 已上架 '+game.placed+' 件';
        return;
      }
      const free = !!save && canClaimFreeBreath(save);
      for (const update of cards) update(now,game,save?.breathStock ?? 0,free,selecting);
    },
  };
}
