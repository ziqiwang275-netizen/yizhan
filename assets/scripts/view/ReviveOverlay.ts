import type { Node } from 'cc';
import { REVIVE_BREATH_DURATION } from '../core/levels';
import type { Game } from '../core/game';
import { getAdBackend, rewardedAdsEnabled } from '../platform/ad';
import { Dialog } from './Dialog';
import type { Frame } from './layout';
import { ink, pine, wine } from './MetaSurface';
import { rescueHint } from './resultLayout';

export class ReviveOverlay extends Dialog {
  constructor(parent:Node,frame:Frame) { super(parent,frame,'reviveOverlay'); }
  open(g:Game,cb:{onRevive:()=>void;onGiveUp:()=>void}) {
    if(!rewardedAdsEnabled())return;
    const daily=g.mode==='daily';
    const caption=(daily?'今日爆单':'第 '+g.level.id+' 关')+'  ·  '+g.score+' 分';
    const {action,txt,icon,c,base,ax,aw,info,tiny}=this.draw('revive',2,'receipt_buoy','爆仓了',caption);
    // 爆单模式没有通关线，保留说明只出现一次。
    if(!daily)txt(rescueHint(false,g.timeLeft,g.score,g.level.targetScore),c,base+14,tiny?16:18,wine,aw-4);
    const cell=aw/3,h=info-(daily?32:60),y=base+(daily?0:28);
    ['清空带上包裹','溢出归零','停带 '+REVIVE_BREATH_DURATION+' 秒'].forEach((label,i)=>{
      const x=ax+i*cell;
      icon(['sweep','reset','stop'][i],x+cell/2,y+h*.351,Math.min(h*.60,56));
      txt(label,x+cell/2,y+h*.812,15,ink,cell-5);
    });
    txt('货架、分数和连击保留   ·   每局 1 次',c,base+info-9,15,pine,aw-3);
    action('video','看视频复活'+(getAdBackend().isMock?' · 模拟':''),cb.onRevive,'coral','video');
    action('quit','放弃，进入结算',cb.onGiveUp);
  }
}
