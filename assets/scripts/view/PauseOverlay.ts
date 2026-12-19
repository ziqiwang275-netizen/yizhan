import type { Node } from 'cc';
import type { Game } from '../core/game';
import { RELAX_TIERS } from '../core/levels';
import { nextDailyTier } from '../core/daily';
import { Dialog } from './Dialog';
import { scoreTrack } from './hudState';
import type { Frame } from './layout';
import { ink, pine, wine } from './MetaSurface';

export interface PauseCallbacks {
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
  onSwitchRelaxTier: () => void;
  onEndRelax: () => void;
}

export class PauseOverlay extends Dialog {
  constructor(parent: Node,frame:Frame) { super(parent,frame,'pauseOverlay'); }
  open(g:Game,tier:string,tag:string,cb:PauseCallbacks) {
    const z=g.mode==='relax',d=g.mode==='daily';
    const caption=z?'解压分拣  ·  '+tier:d?'今日爆单  '+tag:'挑战  ·  第 '+g.level.id+' 关';
    const {box,txt,c,base,ax,aw,info,action}=this.draw('pause',3,'receipt_pause','已暂停',caption);
    const next=RELAX_TIERS[(RELAX_TIERS.findIndex(t=>t.label===tier)+1)%RELAX_TIERS.length].label;
    const clock=[Math.floor(g.time/60),Math.floor(g.time%60)].map(v=>String(v).padStart(2,'0')).join(':');
    box(ax,base,aw,info+3,12,'#d8eed7');
    const tierGoal=nextDailyTier(g.score);
    const promotion=tierGoal?'距'+tierGoal.name+'还差 '+(tierGoal.min-g.score)+' 分':'已达最高段位';
    txt(z?'换档会重新开始整理':d?promotion:'本局还剩 '+Math.ceil(g.timeLeft)+' 秒',c,base+17,18,z?wine:pine,aw-15);
    txt(z?'已上架 '+g.placed+' 件   ·   打包 '+g.packs+' 次':d?g.level.label+'   ·   已用时 '+clock:
      '当前 '+g.score+' 分   ·   '+scoreTrack(g).label,c,base+42,15,ink,aw-12);
    action('resume','继续分拣',cb.onResume,'coral','play');
    action(z?'tier':'again',z?'切换到'+next:d?'重开今日 · 同一题':'重开本关',z?cb.onSwitchRelaxTier:cb.onRestart,'mint','retry');
    action(z?'end':'back',z?'结束整理':d?'返回每日爆单榜':'返回关卡列表',z?cb.onEndRelax:cb.onExit,'quiet',z?'':'back');
  }
}
