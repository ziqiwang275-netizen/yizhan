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
    const {action,txt,box,icon,c,base,ax,aw,info,tiny}=this.draw('revive',2,'receipt_buoy','爆仓了，继续吗？',caption);
    box(ax,base,aw,info,14,'#fff5db');
    txt(rescueHint(daily,g.timeLeft,g.score,g.level.targetScore),c,base+16,tiny?16:17,wine,aw-4);
    const cell=(aw-12)/3,h=info-64,y=base+34;
    ['清空带上包裹','溢出归零','停带 '+REVIVE_BREATH_DURATION+' 秒'].forEach((label,i)=>{
      const x=ax+i*(cell+6);
      box(x,y,cell,h,10,['#ffe6ad','#d8efcd','#d4ecf5'][i]);
      icon(['sweep','reset','stop'][i],x+cell/2,y+h*.351,Math.min(h*.56,47));
      txt(label,x+cell/2,y+h*.791,14,ink,cell-5);
    });
    txt('货架、分数和连击保留   ·   每局 1 次',c,base+info-10,14,pine,aw-3);
    action('video','看视频复活'+(getAdBackend().isMock?' · 模拟':''),cb.onRevive,'coral','video');
    action('quit','放弃，进入结算',cb.onGiveUp);
  }
}
