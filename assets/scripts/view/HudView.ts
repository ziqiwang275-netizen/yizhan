import { Graphics, Node, UITransform } from 'cc';
import type { Game } from '../core/game';
import { FLOW_COMBO_STEP, FLOW_DURATION } from '../core/levels';
import { icon, picture } from './clay';
import { comboPulseScale } from './coord';
import { hudClock, overflowState } from './hudState';
import type { Frame } from './layout';
import {
  addGraphics, col, fillCircle, fillRect, fillRoundRect, makeLabel, makeNode,
  setDesignPos, strokePoly, type LabelHandle,
} from './style';

const ink = '#38271f', pine = '#125547', red = '#a11e1b', blue = '#124765', white = '#fffdf3';

function chip(g: Graphics, x: number, y: number, w: number, h: number, face = red, edge = '#791d18') {
  fillRoundRect(g,x,y+2,w,h-2,12,edge);
  fillRoundRect(g,x,y,w,h-3,12,face);
}

function bars(g: Graphics, x: number, y: number, size: number, color: string) {
  for (const side of [-1,1]) fillRoundRect(g,x+side*size*.29-size*.14,y-size/2,size*.28,size,1.5,color);
}

/** 以顶栏中线为原点。按逻辑像素排版，字体和九宫格按设计分辨率生成。 */
export class HudView {
  readonly root: Node;
  private readonly nav: Graphics;
  private readonly panel: Graphics;
  private readonly notice: Node;
  private readonly titleCaps: Node[];
  private readonly captionCap: Node;
  private readonly meter: Graphics;
  private readonly combo: Node;
  private readonly timer: Node;
  private readonly flame: Node;
  private readonly clock: Node;
  private readonly flow: Node;
  private readonly labels = new Map<string, LabelHandle>();
  private readonly scoreEnd: number;
  private readonly comboEnd: number;
  private readonly timeStart: number;
  private readonly frame: Frame;
  private navKey = '';
  private panelKey = '';
  private charge = -1;
  private lastSeconds: boolean;
  private pulseAt = -Infinity;
  private comboPopBorn = -Infinity;
  private big = false;
  private readonly reduced = (globalThis as { matchMedia?: (q: string) => { matches: boolean } })
    .matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(parent: Node, game: Game, f: Frame) {
    this.frame = f;
    const { k, width } = f;
    const center = f.pause.y + f.pause.h/2;
    this.root = makeNode('hudRoot', parent, 0, center);
    this.root.setScale(k,k,1);
    const left = width-58;
    this.scoreEnd = Math.round(left*.358);
    this.comboEnd = Math.round(left*.583);
    this.timeStart = left-(game.mode === 'daily' ? 68 : 57);
    this.lastSeconds = hudClock(game).last;

    const face = (key: string, x: number, y: number, w: number, h: number) => {
      const node = picture(this.root,'common',key,0,0,w*k,h*k,'slice');
      setDesignPos(node,x+w/2,y+h/2);
      node.setScale(1/k,1/k,1);
      return node;
    };
    const h = f.hud/k;
    face('cream',4,1-h/2,width-8,h);
    const size = f.compact ? 44 : 48;
    face('teal',width-32-size/2,-size/2,size,size);
    const bg = addGraphics(makeNode('dividers',this.root),width,h);
    bars(bg,width-32,-1,18,white);
    const dividers = [this.scoreEnd,this.comboEnd];
    if (game.mode !== 'relax') dividers.push(this.timeStart);
    for (const x of dividers) {
      fillRect(bg,x,10-h/2,1.2,h-20,'#d1a77c');
      fillRect(bg,x+1.2,10-h/2,1,h-20,white);
    }
    const top = (f.top-center)/k+5;
    this.titleCaps = [91,65].map(w => face('mint',9,top,w,34));
    this.captionCap = face(game.noFail?'sky':'cream',106,top,f.titleRight/k-106,34);
    this.nav = addGraphics(makeNode('status',this.root,0,top),width,34);
    this.notice = makeNode('urgentTimeout',this.root,width/2,h/2+15);
    chip(addGraphics(this.notice,268,26),-134,-13,268,26);
    this.panel = addGraphics(makeNode('readings',this.root),width,h);
    this.combo = makeNode('comboBadge',this.root,(this.scoreEnd+this.comboEnd)/2,0);
    this.meter = addGraphics(makeNode('meter',this.combo),64,48);
    this.flame = icon(this.combo,'flame',-16,-10,20);
    this.timer = makeNode('timeChip',this.root,(left+this.timeStart)/2,0);
    const plate = addGraphics(makeNode('lastTen',this.timer),51,48);
    chip(plate,-25.5,-23,51,48);
    this.clock = icon(this.timer,'clock',0,-12,21);
    this.flow = icon(this.nav.node,'flame',0,15,19);
    if (game.mode === 'relax') picture(this.root,'home','flowers',this.comboEnd+4,-16,36,32,'fit');
    this.sync(game,0);
  }

  /** 仅在读数变化时排字。八位分数缩小后仍固定右边界。 */
  private text(parent: Node, name: string, value: string, x: number, y: number, size: number,
    color: string, width: number, right = false) {
    const k = this.frame.k;
    let handle = this.labels.get(name);
    if (!handle) {
      handle = makeLabel(parent,'',x,y,Math.round(size*k),color,{name,align:right?'right':'center'});
      this.labels.set(name,handle);
    }
    const { node, label } = handle;
    node.active = !!value;
    if (!value) { label.string = ''; return; }
    setDesignPos(node,x,y);
    label.string = value;
    label.color = col(color);
    label.fontSize = Math.round(size*k);
    label.lineHeight = Math.round(size*k*1.2);
    label.updateRenderData(true);
    const scale = Math.min(1/k,width/Math.max(1,node.getComponent(UITransform)!.width));
    node.setScale(scale,scale,1);
  }

  private syncNav(game: Game, risk: ReturnType<typeof overflowState>, stop: number, flow: number, timeout: boolean) {
    const urgent = game.belt.some(p => p.kind === 'urgent');
    const danger = risk === 'critical' || risk === 'failed' || timeout;
    const rule = game.sortTheme.id === 'region' ? '满列自动打包' : game.sortTheme.subItemMode ? '按大类归档' : '按商品归类';
    const title = game.mode === 'daily' ? '今日爆单' : game.mode === 'relax' ? '解压分拣' : `第 ${game.level.id} 关`;
    const caption = risk === 'failed' ? (game.canRevive ? '等待救场' : '已爆仓') :
      risk === 'critical' ? '再漏 1 件就爆仓' : risk === 'protected' ? '教学保护' :
      game.mode !== 'challenge' ? (game.level.label ?? title) : timeout ? '急件超时' : urgent ? '急件优先' :
      game.rushActive ? '爆单高峰' : rule;
    const key = [title,caption,stop,flow,game.reviveBreath].join('|');
    if (this.navKey === key) return;
    this.navKey = key;
    const g = this.nav, parent = g.node, busy = !!(stop || flow);
    const end = this.frame.titleRight/this.frame.k;
    const w = busy ? 65 : 91, x = w+14, unit = (end-x-5)/2;
    g.clear();
    this.titleCaps[0].active = !busy;
    this.titleCaps[1].active = busy;
    this.captionCap.active = !busy && !danger;
    this.text(parent,'level',title,9+w/2,15,busy?16:18,pine,w-5);
    this.flow.active = flow > 0;
    if (!busy) {
      if (danger) chip(g,x,0,end-x,34);
      this.text(parent,'caption',caption,(x+end)/2,15,16,danger?white:risk==='protected'?blue:ink,end-x-6);
      const effect = this.labels.get('effect');
      if (effect) effect.node.active = false;
      return;
    }
    if (stop) {
      chip(g,x,0,unit,34,'#b8e7fa','#74adc8');
      bars(g,x+12,15,11,blue);
    }
    this.text(parent,'caption',stop?`停带${stop}s`:'',x+unit/2+7,15,16,blue,unit-22);
    const ex = stop ? end-unit : x, ew = end-ex;
    chip(g,ex,0,ew,34,flow?'#ffcf6a':'#fff0ca',flow?'#d7882d':'#d3a87e');
    setDesignPos(this.flow,ex+ew/2-25,15);
    const effect = flow ? `×2  ${flow}s` : game.reviveBreath ? '救场成功' : '急件冻结';
    this.text(parent,'effect',effect,ex+ew/2+(flow?9:0),15,flow?17:15,flow?'#713611':pine,ew-(flow?22:6));
  }

  private syncRisk(game: Game, risk: ReturnType<typeof overflowState>, busy: boolean) {
    const key = [risk,game.overflow,game.overflowLimit,busy,game.mode].join('|');
    if (this.panelKey === key) return;
    this.panelKey = key;
    const g = this.panel, start = this.comboEnd, span = this.timeStart-start;
    const x = start+span/2, warning = risk === 'critical', compact = warning && busy;
    g.clear();
    let title = '溢出', sub = '', color = ink, cx = x, cy = -10, width = span-4;
    if (risk === 'relax') {
      title = '不计时';
      sub = '不会失败';
      cx = (start+this.frame.width-58)/2+16;
      color = pine;
      width = this.frame.width-58-start-38;
    } else if (risk === 'protected') {
      title = `已漏 ${game.overflow} 件`;
      sub = '不会爆仓';
      color = blue;
    } else if (risk === 'failed') {
      chip(g,start+3,-22,span-6,46);
      title = '已爆仓';
      color = white;
      cy = -1;
    } else {
      if (warning) {
        fillRoundRect(g,start+2,-23,span-4,46,10,'#ffd7bf');
        title = compact ? '再漏 1 件' : '剩 1 格';
        sub = compact ? '就爆仓' : '';
        color = '#791d18';
      }
      const count = game.overflowLimit, step = Math.min(16,(span-10)/count), r = Math.min(6,step*.433);
      for (let i=0;i<count;i++) {
        const px = x+(i-(count-1)/2)*step, py = compact?15:10, used = i<game.overflow;
        fillCircle(g,px,py,r,used?red:'#8e613f');
        if (!used) fillCircle(g,px,py,r-1.4,white);
        else for (const d of [-1.8,1.8]) strokePoly(g,[[px-1.8,py-d],[px+1.8,py+d]],white,1.45,false);
      }
    }
    this.text(this.root,'overflowTitle',title,cx,compact?-14:cy,compact?14:16,color,width);
    this.text(this.root,'riskNote',sub,cx,compact?1:10,risk==='relax'?16:14,compact?color:risk==='relax'?ink:pine,width);
  }

  triggerComboPop(timeSec: number, big: boolean): void {
    this.comboPopBorn = timeSec;
    this.big = big;
  }

  sync(game: Game, now: number, notice = ''): void {
    const risk = overflowState(game), failed = risk === 'failed';
    const stop = failed ? 0 : Math.ceil(game.stallLeftTime), flow = failed ? 0 : Math.ceil(game.flowLeftTime);
    this.notice.active = !!notice;
    if (notice && this.labels.get('penalty')?.label.string !== notice)
      this.text(this.notice,'penalty',notice,0,-1,15,white,255);
    this.syncNav(game,risk,stop,flow,!!notice);
    this.syncRisk(game,risk,!!(stop || flow));
    const short = this.frame.compact, sx = this.scoreEnd-7;
    const score = String(game.score);
    if (this.labels.get('score')?.label.string !== score)
      this.text(this.root,'score',score,sx,short?-10:-12,short?32:35,pine,sx-6,true);
    const detail = game.mode === 'daily' ? `第 ${game.dailyWave} 波` :
      game.mode === 'relax' ? '分拣得分' : '目标 '+game.level.targetScore;
    if (this.labels.get('target')?.label.string !== detail)
      this.text(this.root,'target',detail,sx,short?12:14,16,ink,sx-5,true);

    const chain = game.chain >= 2 ? game.chain+' 连包' : '';
    const combo = String(game.combo);
    if (this.labels.get('combo')?.label.string !== combo || this.labels.get('chain')?.label.string !== chain) {
      this.flame.active = !chain;
      this.text(this.combo,'combo',combo,chain?-13:10,-10,chain?18:21,ink,chain?34:40);
      this.text(this.combo,'comboUnit','连击',chain?18:0,chain?-10:8,chain?13:14,ink,28);
      this.text(this.combo,'chain',chain,0,12,15,white,this.comboEnd-this.scoreEnd-11);
      this.charge = -1;
    }
    const charge = chain ? 0 : Math.round(44*(flow ? game.flowLeftTime/FLOW_DURATION :
      (game.combo%FLOW_COMBO_STEP)/FLOW_COMBO_STEP));
    if (charge !== this.charge) {
      this.charge = charge;
      this.meter.clear();
      const w = this.comboEnd-this.scoreEnd-8;
      if (chain) fillRoundRect(this.meter,-w/2,2,w,20,8,'#1b6351');
      else {
        fillRoundRect(this.meter,-22,17,44,4,2,'#cbac83');
        if (charge) fillRoundRect(this.meter,-22,17,charge,4,2,flow?'#ac4a07':'#176e54');
      }
    }
    const reduced = this.reduced?.matches;
    const scale = reduced ? 1 : 1+(comboPulseScale(now-this.comboPopBorn,this.big ? .32 : .2)-1)*(this.big ? .25 : .12);
    this.combo.setScale(scale,scale,1);
    const { text, last } = hudClock(game);
    this.timer.active = !!text;
    if (!text) return;
    if (last && !this.lastSeconds && !reduced) this.pulseAt = now;
    this.lastSeconds = last;
    const pulse = reduced ? 1 : 1+(comboPulseScale(now-this.pulseAt,.14)-1)*.13;
    this.timer.setScale(pulse,pulse,1);
    if (this.labels.get('timer')?.label.string === text) return;
    const daily = game.mode === 'daily';
    this.clock.active = !daily && !last;
    this.timer.getChildByName('lastTen')!.active = last;
    this.text(this.timer,'clockTitle',daily?'用时':last?'剩余':'',0,-11,daily?14:13,daily?blue:white,48);
    this.text(this.timer,'timer',text,0,9,daily?18:last?23:20,last?white:ink,daily?62:51);
  }
}
