import type { Node } from 'cc';
import type { Game } from '../core/game';
import { RELAX_TIERS } from '../core/levels';
import { nextDailyTier } from '../core/daily';
import { Dialog } from './Dialog';
import { scoreTrack } from './hudState';
import type { Frame } from './layout';
import { pine, wine } from './MetaSurface';

export interface PauseCallbacks {
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
  onSwitchRelaxTier: () => void;
  onEndRelax: () => void;
}

export class PauseOverlay extends Dialog {
  constructor(parent: Node,frame:Frame) { super(parent,frame,'pauseOverlay'); }
  open(g:Game,tier:string,_tag:string,cb:PauseCallbacks) {
    const z=g.mode==='relax',d=g.mode==='daily';
    const caption=z?'解压分拣  ·  '+tier:d?'今日爆单':'第 '+g.level.id+' 关 · 剩 '+Math.ceil(g.timeLeft)+' 秒';
    const {txt,c,base,aw,info,action}=this.draw('pause',3,'receipt_pause','已暂停',caption);
    const next=RELAX_TIERS[(RELAX_TIERS.findIndex(t=>t.label===tier)+1)%RELAX_TIERS.length].label;
    const tierGoal=d?nextDailyTier(g.score):null;
    const promotion=tierGoal?'距'+tierGoal.name+'还差 '+(tierGoal.min-g.score)+' 分':'已达最高段位';
    const note=z?'换档会重新开始整理':d?promotion:'当前 '+g.score+' 分   ·   '+scoreTrack(g).label;
    txt(note,c,base+info/2+2,18,z?wine:pine,aw-8);
    action('resume','继续分拣',cb.onResume,'coral','play');
    action(z?'tier':'again',z?'切换到'+next:d?'重开今日 · 同一题':'重开本关',z?cb.onSwitchRelaxTier:cb.onRestart,'cream','retry');
    action(z?'end':'back',z?'结束整理':d?'返回每日爆单榜':'返回关卡列表',z?cb.onEndRelax:cb.onExit,'quiet',z?'':'back');
  }
}
