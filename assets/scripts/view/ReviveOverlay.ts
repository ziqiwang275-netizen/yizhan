import type { Node } from 'cc';
import { REVIVE_BREATH_DURATION } from '../core/levels';
import type { Game } from '../core/game';
import { getAdBackend } from '../platform/ad';
import { Dialog } from './Dialog';
import type { Frame } from './layout';
import { ink, pine, wine } from './MetaSurface';
import { rescueHint } from './resultLayout';

export class ReviveOverlay extends Dialog {
  constructor(parent:Node,frame:Frame) { super(parent,frame,'reviveOverlay'); }
  open(g:Game,cb:{onRevive:()=>void;onGiveUp:()=>void}) {
    const daily=g.mode==='daily';
    const caption=(daily?'今日爆单':'第 '+g.level.id+' 关')+'  ·  '+g.score+' 分';
    const {action,txt,line,icon,c,base,ax,aw,info,tiny}=this.draw('revive',2,'alert','爆仓了，继续吗？',caption);
    txt(rescueHint(daily,g.timeLeft,g.score,g.level.targetScore),c,base+21,17,wine,aw-10);
    line(ax+12,base+40,ax+aw-12,base+40);
    ['清空带上包裹','溢出归零','停带 '+REVIVE_BREATH_DURATION+' 秒'].forEach((label,i)=>{
      const x=ax+aw/6*(1+2*i);
      icon(['sweep','reset','stop'][i],x,base+info*.49,tiny?36:46);
      txt(label,x,base+info-43,14,ink,aw/3-3);
    });
    txt('货架、分数和连击保留   ·   每局 1 次',c,base+info-17,14,pine,aw-6);
    action('video','看视频复活'+(getAdBackend().isMock?' · 模拟':''),cb.onRevive,'coral','video');
    action('quit','放弃，进入结算',cb.onGiveUp);
  }
}
