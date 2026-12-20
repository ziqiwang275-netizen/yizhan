import { english, uiText } from './localization';
import { Graphics, Node, UITransform } from 'cc';
import type { Game } from '../core/game';
import { FLOW_COMBO_STEP, FLOW_DURATION } from '../core/levels';
import { rewardedAdsEnabled } from '../platform/ad';
import { icon, picture } from './clay';
import { comboPulseScale } from './coord';
import { nextDailyTier } from '../core/daily';
import { modeGuide, hudClock, overflowState, scoreTrack } from './hudState';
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
  readonly header:Node;
  readonly title:Node;
  private readonly nav: Graphics;
  private readonly panel: Graphics;
  private readonly notice: Node;
  private readonly titleCaps: Node[];
  private readonly captionCap: Node;
  private readonly themeMark: Node;
  private readonly meter: Graphics;
  private readonly combo: Node;
  private readonly timer: Node;
  private readonly flame: Node;
  private readonly clock: Node;
  private readonly flow: Node;
  private readonly vehicle: Node;
  private readonly eventWidth: number;
  private readonly plates = new Map<string,Node>();
  private readonly bell: Node;
  private readonly orderMark: Node;
  private readonly freeze: Node;
  private readonly modeMark?: Node;
  private readonly state: Node;
  private readonly statePlate: Graphics;
  private lastState='';
  private readonly labels = new Map<string, LabelHandle>();
  private readonly scoreEnd: number;
  private readonly comboEnd: number;
  private readonly timeStart: number;
  private readonly frame: Frame;
  private navKey = '';
  private quietScore = false;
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

    const face = (key: string, x: number, y: number, w: number, h: number,parent=this.root) => {
      const node = picture(parent,'common',key,0,0,w*k,h*k,'slice');
      setDesignPos(node,x+w/2,y+h/2);
      node.setScale(1/k,1/k,1);
      return node;
    };
    const h = f.hud/k;
    face('cream',4,1-h/2,width-8,h);
    const size = f.compact ? 44 : 48;
    face('teal',width-32-size/2,-size/2,size,size);
    const top = (f.top-center)/k+5;
    this.header=makeNode('header',this.root);
    this.title=makeNode('titleBadge',this.header);
    const guide = modeGuide(game.mode,game.level.label);
    this.eventWidth = guide ? (english()?79:96) : (english()?72:80);
    const x = 13+this.eventWidth, span = f.titleRight/k-x;
    this.titleCaps = [91,65].map(w => face('mint',9,top,w,34,this.title));
    this.titleCaps.push(face(guide?'teal':'mint',8,top-1,this.eventWidth,36,this.title));
    this.captionCap = face(game.noFail?'sky':'cream',106,top,f.titleRight/k-106,34,this.header);
    this.captionCap.setSiblingIndex(0);
    // 营业状态切换时只开关对应的陶片，秒数变化不重建节点。
    const navPlate = (id:string, skin:string, left=x, width=span) => {
      this.plates.set(id,face(skin,left,top-1,width,36,this.header));
    };
    if (guide) navPlate('mode','cream');
    else {
      navPlate('urge','apricot');
      navPlate('order','mint');
    }
    if (game.mode!=='relax') {
      navPlate('stop','sky');
      const first = Math.min(english()?94:78,span-49);
      navPlate('freeze','sky',x,first-2);
      navPlate('double','apricot',x+first,span-first);
    }
    this.nav = addGraphics(makeNode('status',this.header,0,top),width,34);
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
    this.themeMark = guide ? icon(this.title,game.mode==='daily'?'flame':'cup',25,top+16,25)
      : picture(this.title,'daylight',game.sortTheme.id+'Badge',13,top+3,25,25,'fit');
    this.flow = icon(this.nav.node,'flame',0,15,19);
    this.vehicle = icon(this.nav.node,'eventVan',x+18,16,29);
    this.bell = picture(this.nav.node,'daylight','event_bell',x+3.5,1.5,29,29,'fit');
    this.bell.angle = 8;
    this.orderMark = icon(this.nav.node,'eventOrder',x+18,16,27);
    this.freeze = icon(this.nav.node,'breath',x+13,16,17);
    if (guide) {
      const group = game.mode==='daily' && guide.badge!=='rtnMail' ? 'tickets' : 'common';
      this.modeMark = picture(this.nav.node,group,guide.badge,x+4.5,2.5,27,27,'fit');
    }
    this.state=makeNode('pace',this.root,(this.scoreEnd+this.comboEnd)/2,0);
    this.statePlate=addGraphics(this.state,80,48);
    if (game.mode==='relax') icon(this.state,'clock',0,-10,20);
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
    label.string = uiText(value);
    label.color = col(color);
    const raster=name==='score'?60:name==='timer'||name==='combo'?42:32;
    label.fontSize = raster;
    label.lineHeight = Math.round(raster*1.2);
    label.updateRenderData(true);
    const scale = Math.min(size/raster,width/Math.max(1,node.getComponent(UITransform)!.width));
    node.setScale(scale,scale,1);
  }

  private syncNav(game: Game, risk: ReturnType<typeof overflowState>, stop: number, flow: number, timeout: boolean) {
    const urgent = game.belt.some(p => p.kind === 'urgent');
    const danger = risk === 'critical' || risk === 'failed' || timeout;
    const van=stop>0 && game.breakdownAge!==null;
    if (van) {
      const t=Math.min(1,game.breakdownAge!/.18);
      setDesignPos(this.vehicle,this.eventWidth+31,16+(this.reduced?.matches?0:Math.sin(t*Math.PI)*1.4));
    }
    const zone=game.zones.find(z=>game.isUrged(z.index));
    const urged=zone ? game.sortTheme.zones[zone.index].name+(game.sortTheme.id==='region'?'区':'')+
      '催件' : '';
    const seconds = zone ? Math.ceil(game.urgeRemaining(zone.index)) : 0;
    const last=game.packEvents[game.packEvents.length-1];
    const order=last?.groupOrder && game.time-last.at<.78;
    const title = game.mode === 'daily' ? '今日爆单' : game.mode === 'relax' ? '解压分拣' : `第 ${game.level.id} 关`;
    const nextTier=game.mode==='daily'?nextDailyTier(game.score):undefined;
    const dailyGoal=nextTier?nextTier.name+' '+nextTier.min:'已达最高段位';
    const caption = risk === 'failed' ? (rewardedAdsEnabled() && game.canRevive ? '等待救场' : '已爆仓') :
      risk === 'critical' ? '再漏 1 件就爆仓' : risk === 'protected' ? '教学保护' :
      timeout ? '急件超时' : urged || (game.mode==='relax' ? game.level.label+'档' :
      game.mode==='daily' ? (game.time<4?game.level.label??title:dailyGoal) : order ? '团购发货' :
      urgent ? '急件优先' : game.rushActive ? '爆单高峰' : '');
    const key = [title,caption,seconds,stop,flow,van,game.reviveBreath].join('|');
    if (this.navKey === key) return;
    this.navKey = key;
    const g = this.nav, parent = g.node, busy = !!(stop || flow);
    const end = this.frame.titleRight/this.frame.k;
    const daily = game.mode==='daily';
    const paired = !!(stop && flow && (van || daily));
    const event = van || (daily && stop) ? 'stop' : busy || danger ? '' :
      urged ? 'urge' : order ? 'order' : this.modeMark ? 'mode' : '';
    const compact = busy && !event;
    const w = event ? this.eventWidth : compact ? 65 : 91;
    const x = w+(event?13:14), space = end-x, unit = (space-5)/2;
    g.clear();
    this.titleCaps.forEach((plate,i)=>plate.active=i===(event?2:compact?1:0));
    this.captionCap.active = !!caption && !event && !busy && !danger;
    for (const [id,plate] of this.plates) plate.active = paired ? id==='freeze' || id==='double' : id===event;
    this.themeMark.active = !compact;
    this.vehicle.active = van;
    this.bell.active = event==='urge';
    this.orderMark.active = event==='order';
    this.freeze.active = event==='stop' && !van;
    if (this.modeMark) this.modeMark.active = event==='mode';
    this.flow.active = flow>0 && !event;
    this.text(this.title,'level',title,(event?8:9)+w/2+(compact?0:event?12.5:13),(event?16:15)-parent.position.y,
      16,event && this.modeMark ? white : pine,w-(compact?5:30));
    for (const key of ['eventSeconds','effect']) {
      const item = this.labels.get(key);
      if (item) item.node.active = false;
    }
    if (event==='stop' && (paired || !van)) {
      const first = paired ? Math.min(english()?94:78,space-49) : space;
      const value = van ? stop+'s' : (english()?'Freeze ':'停带')+stop+'s';
      this.text(parent,'caption',value,x+first/2+(van?16:9),16,van?17:14,blue,first-(van?36:26));
      if (paired) this.text(parent,'effect','×2 '+flow+'s',(x+first+end)/2,16,16,'#752412',space-first-6);
      return;
    }
    if (event==='urge' || van) {
      const width = van?35:40;
      this.text(parent,'caption',van?'货车抛锚':urged,x+33+(space-37-width)/2,16,16,
        van?blue:'#682b10',space-width-43);
      fillRoundRect(g,end-width-4,4,width,24,8,van?'#154f66':'#953417');
      this.text(parent,'eventSeconds',(van?stop:seconds)+'s',end-4-width/2,16,17,white,width-3);
      return;
    }
    if (event==='mode' || event==='order') {
      this.text(parent,'caption',caption,x+(space+26)/2,16,game.mode==='relax'?19:16,daily?ink:pine,space-37);
      return;
    }
    if (!busy) {
      if (danger) chip(g,x,0,end-x,34);
      else if (game.rushActive && game.mode==='challenge' && !urgent && !order)
        chip(g,x,0,end-x,34,'#ffb18b','#cc6449');
      this.text(parent,'caption',caption,(x+end)/2,15,16,danger?white:risk==='protected'?blue:ink,end-x-6);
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
    const key = [risk,game.overflow,game.overflowLimit,busy,this.quietScore,game.mode,game.mode==='challenge' ? game.score : 0,game.manualHandled>0].join('|');
    if (this.panelKey === key) return;
    this.panelKey = key;
    const g = this.panel, start = this.comboEnd, span = this.timeStart-start;
    const x = start+span/2, warning = risk === 'critical', compact = warning && busy;
    g.clear();
    // 固定分隔线和风险底图共用顶栏坐标，合为一次绘制。连击和计时仍独立缩放。
    const h = this.frame.hud/this.frame.k;
    bars(g,this.frame.width-32,-1,18,white);
    const dividers = this.quietScore ? [this.comboEnd] : [this.scoreEnd,this.comboEnd];
    if (game.mode !== 'relax') dividers.push(this.timeStart);
    for (const x of dividers) {
      fillRect(g,x,10-h/2,1.2,h-20,'#d1a77c');
      fillRect(g,x+1.2,10-h/2,1,h-20,white);
    }
    if (game.mode==='daily') fillRoundRect(g,16,5,this.scoreEnd-27,18,8,pine);
    if(game.mode==='challenge'){
      const track=scoreTrack(game);
      const w=this.quietScore?this.comboEnd-24:this.scoreEnd-18,y=this.frame.compact?18:21;
      fillRoundRect(g,11,y,w,3.5,1.7,'#c9ad87');
      if(track.ratio>0)fillRoundRect(g,11,y,Math.max(3.5,w*track.ratio),3.5,1.7,'#16725a');
      for(const mark of track.marks){
        fillRoundRect(g,10+w*mark.at,y-1,2.5,5.5,1,mark.lit?'#ffe582':'#8b6241');
      }
    }
    let title = '溢出', sub = '', color = ink, cx = x, cy = -10, width = span-4;
    if (risk === 'relax') {
      title = '不会失败';
      cy = -1;
      cx = (start+this.frame.width-58)/2;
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
    if (notice && this.labels.get('penalty')?.label.string !== uiText(notice))
      this.text(this.notice,'penalty',notice,0,-1,15,white,255);
    this.syncNav(game,risk,stop,flow,!!notice);
    // 无连击时合并读数区。营业事件和连包需要空间时恢复双栏。
    const quiet=game.mode==='challenge'&&!game.combo&&game.chain<2&&!stop&&!flow&&!game.rushActive;
    const reflow=quiet!==this.quietScore;
    this.quietScore=quiet;
    this.syncRisk(game,risk,!!(stop || flow));
    const short = this.frame.compact, sx = this.scoreEnd-7;
    const score = String(game.score);
    if (reflow || this.labels.get('score')?.label.string !== score)
      this.text(this.root,'score',score,quiet?this.comboEnd*.32:sx,quiet?-4:short?-11:-12,
        quiet?35:short?29:33,pine,quiet?this.comboEnd*.28:sx-6,true);
    const track=scoreTrack(game);
    const detail = game.mode === 'daily' ? `第 ${game.dailyWave} 波` :
      game.mode === 'relax' ? '分拣得分' : track.label;
    if(reflow||this.labels.get('target')?.label.string!==uiText(detail)){
      const challenge=game.mode==='challenge';
      if (game.mode==='daily') this.text(this.root,'target',detail,(this.scoreEnd+5)/2,14,14.5,white,this.scoreEnd-32);
      else if(quiet)this.text(this.root,'target',detail,this.comboEnd-14,-2,16,track.passed?pine:'#614028',this.comboEnd*.57,true);
      else this.text(this.root,'target',detail,sx,challenge?(short?8:10):14,challenge?15:16,
        track.passed&&challenge?pine:ink,sx-6,true);
    }

    const pace = game.mode==='relax' ? '不计时' : stop ? '停带' :
      risk!=='critical' && !failed && game.rushActive ? '加速' : '';
    // 速度变化时连击数仍在。短提示只替换「连击」位置。
    const replace=game.mode==='relax'||!!pace&&game.combo===0&&game.chain<2;
    this.combo.active=!replace&&!quiet;
    this.state.active=!!pace;
    // 常态下给英文使用整行。连包把左半行留给数字，右侧改用短单位。
    const unitWidth=english()&&game.chain<2?this.comboEnd-this.scoreEnd-8:28;
    const paceKey=pace+'-'+replace+'-'+(game.chain>=2);
    if (this.lastState!==paceKey) {
      this.lastState=paceKey;
      const w=this.comboEnd-this.scoreEnd-6, calm=game.mode==='relax';
      this.statePlate.clear();
      if (!calm && replace) chip(this.statePlate,-w/2,-19,w,38,stop?'#b8e7fa':'#ffb18b',stop?'#74adc8':'#cc6449');
      const inline=!replace&&game.chain>=2;
      this.text(this.state,'paceText',pace,inline?18:0,calm?11:replace?-1:inline?-10:8,calm?14:replace?16:13,calm?pine:stop?blue:ink,replace?w-4:unitWidth);
    }
    const chain = game.chain >= 2 ? game.chain+' 连包' : '';
    const combo = String(game.combo),unit=pace?'':flow?'加倍':chain&&english()?'Hits':'连击';
    if (this.labels.get('combo')?.label.string !== combo || this.labels.get('chain')?.label.string !== uiText(chain) ||
      this.labels.get('comboUnit')?.label.string !== uiText(unit)) {
      this.flame.active = !chain;
      this.text(this.combo,'combo',combo,chain?-13:10,-10,chain?18:21,ink,chain?34:40);
      this.text(this.combo,'comboUnit',unit,chain?18:0,chain?-10:8,chain?13:14,pace?blue:ink,unitWidth);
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
    const scale = reduced ? 1 : 1+(comboPulseScale(now-this.comboPopBorn,this.big ? .32 : .2)-1)*(this.big ? .36 : .19);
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
