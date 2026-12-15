import { icon } from './clay';
/**
 * 局内动态 HUD 视图（零节点泄漏：所有 Label 与 Graphics 常驻复用，仅状态变化时更新）。
 *
 * 覆盖策划案 9.2 全部局内信息：
 * - 分数与目标分 / 解压模式标签
 * - 连击徽章（10/20 分档变色）
 * - 打包链倍率提示
 * - 顺手充能条（按实际连击步长与剩余时长显示）
 * - 挑战模式 3 格溢出条与倒计时（≤10s 变红）；解压模式隐藏溢出与计时，显示「不会失败」
 * - 右上暂停按钮
 * - 爆仓警报滚动警示条 + 脉冲横幅
 */

import { Graphics, Node, Vec3 } from 'cc';
import type { Game } from '../core/game';
import { chainMultiplier, FLOW_COMBO_STEP, FLOW_DURATION } from '../core/levels';
import { comboPulseScale } from './coord';
import { DESIGN_W, HUD_H, PAUSE_BUTTON_RECT } from './layout';
import {
  INK,
  PAL,
  addGraphics,
  badge,
  col,
  fillCircle,
  fillRect,
  fillRoundRect,
  hazard,
  makeLabel,
  makeNode,
  panel,
  setNodeAlpha,
  star,
  strokeCircle,
  type LabelHandle,
} from './style';

export class HudView {
  readonly root: Node;
  private readonly dynamicGraphics: Graphics;
  private readonly comboBadgeNode: Node;
  private readonly comboBadgeGraphics: Graphics;
  private readonly alertNode: Node;
  private readonly alertGraphics: Graphics;
  private readonly alertText: LabelHandle;

  private readonly scoreText: LabelHandle;
  private readonly targetText: LabelHandle;
  private readonly comboText: LabelHandle;
  private readonly chainText: LabelHandle;
  private readonly overflowTitle: LabelHandle;
  private readonly relaxBadge: LabelHandle;
  private readonly timerText: LabelHandle;

  // 脏检查缓存，减少无意义的 Graphics 重绘
  private lastScore = -1;
  private lastCombo = -1;
  private lastChain = -1;
  private lastOverflow = -1;
  private lastTimeSec = -1;
  private lastAlert = false;
  private lastFlowRatio = -1;
  private lastInFlow = false;
  private lastDailyWave = -1;
  private comboPopBorn = -999;
  private comboPopAmp = 1;

  constructor(parent: Node, game: Game) {
    this.root = makeNode('hudRoot', parent);

    // 1. 静态星夜靛蓝街机控制台横梁（金铜底边 + 四角星灯铆钉 + 发光金星分数牌）
    const bgNode = makeNode('hudStatic', this.root);
    const bg = addGraphics(bgNode, DESIGN_W, HUD_H + 40);
    panel(bg, 0, 0, DESIGN_W, HUD_H, {
      fill: '#245E54',
      shade: '#183F36',
      light: '#498979',
      r: 0,
      lw: 0,
      shadow: 8,
      hi: 0.14,
      lo: 0.24,
    });
    // 顶部星光细线 + 底部暖金铜装饰边
    fillRect(bg, 0, 8, DESIGN_W, 3, '#9ADEBA', 120);
    fillRect(bg, 0, HUD_H - 11, DESIGN_W, 7, PAL.gold);
    for (const rx of [16, DESIGN_W - 16]) {
      for (const ry of [18, HUD_H - 24]) {
        fillCircle(bg, rx, ry, 4.5, PAL.gold);
        strokeCircle(bg, rx, ry, 4.5, INK, 2);
      }
    }
    fillRect(bg, 0, HUD_H - 4, DESIGN_W, 5, INK);

    // 分数牌底板 + 金星奖章图标
    panel(bg, 26, 22, 306, 86, {
      fill: PAL.paper,
      shade: '#E6DFF2',
      light: PAL.white,
      r: 24,
      lw: 5,
      shadow: 5,
      gloss: true,
    });
    badge(bg, 68, 65, 24, PAL.gold, { lw: 4, shadow: 3, light: '#FFF2A6' });
    star(bg, 68, 65, 15, true);

    // 暂停按钮
    const hit = PAUSE_BUTTON_RECT;
    const pb = { x: hit.x+24, y: hit.y+22, w: hit.w-48, h: hit.h-48 };
    panel(bg, pb.x, pb.y, pb.w, pb.h, {
      fill: PAL.gold,
      shade: PAL.goldDark,
      light: '#FFE78A',
      r: 22,
      lw: 5,
      shadow: 5,
      gloss: true,
    });
    icon(this.root, 'meterPause', pb.x+pb.w/2, pb.y+pb.h/2, 68);

    // 2. 动态图形层（顺手充能条、溢出格、时间牌底板）
    const dynNode = makeNode('hudDynamic', this.root);
    this.dynamicGraphics = addGraphics(dynNode, DESIGN_W, HUD_H + 20);

    // 2b. 独立常驻连击徽章容器（中心位于 (445, 67)，供里程碑与升档时弹性放大脉冲）
    this.comboBadgeNode = makeNode('comboBadge', this.root, 445, 67);
    this.comboBadgeGraphics = addGraphics(this.comboBadgeNode, 240, 120);
    this.comboText = makeLabel(this.comboBadgeNode, '', 0, 1, 34, PAL.white, { name: 'combo', lw: 7 });
    this.comboBadgeNode.active = false;

    // 3. 常驻文字层
    this.scoreText = makeLabel(this.root, '0', 202, 67, 46, INK, { name: 'score' });
    const tag =
      game.mode === 'relax'
        ? '解压 · 不计时不失败'
        : game.mode === 'daily'
          ? `🔥 无尽 · 第 ${game.dailyWave} 波`
          : game.level.type === 'boss'
            ? `👑 Boss · 目标 ${game.level.targetScore}`
            : game.level.type === 'rush'
              ? `⚡ 冲分 · 目标 ${game.level.targetScore}`
              : `目标 ${game.level.targetScore}`;
    const tagColor =
      game.mode === 'daily' || game.level.type === 'boss'
        ? PAL.gold
        : game.level.type === 'rush'
          ? '#6BFFEA'
          : PAL.white;
    this.targetText = makeLabel(this.root, tag, 179, 138, 24, tagColor, {
      name: 'target',
      lw: 7,
    });

    this.chainText = makeLabel(this.root, '', 445, 134, 28, PAL.gold, { name: 'chain', lw: 7 });
    this.chainText.node.active = false;

    const hasRisk = game.mode === 'challenge' || game.mode === 'daily';
    this.overflowTitle = makeLabel(this.root, '溢出', 581, 68, 25, PAL.white, {
      name: 'overflowTitle',
      lw: 6,
    });
    this.overflowTitle.node.active = hasRisk;

    this.relaxBadge = makeLabel(this.root, '不会失败', 760, 68, 34, PAL.secondary, {
      name: 'relaxBadge',
      lw: 8,
    });
    this.relaxBadge.node.active = game.mode === 'relax';

    this.timerText = makeLabel(this.root, '', 839, 68, game.mode === 'daily' ? 28 : 35, INK, { name: 'timer' });
    this.timerText.node.active = hasRisk;

    // 4. 爆仓警报层（紧贴 HUD 下沿）
    this.alertNode = makeNode('alertBanner', this.root);
    this.alertGraphics = addGraphics(this.alertNode, DESIGN_W, 120);
    this.alertText = makeLabel(
      this.alertNode,
      '爆仓警报 · 打包 ×2',
      DESIGN_W / 2,
      HUD_H + 36,
      30,
      PAL.white,
      { name: 'alertText', lw: 8 },
    );
    this.alertNode.active = false;

    this.sync(game, 0);
  }

  /** 每帧同步状态（仅在数值变动时重绘动态图形，警报开启时更新动画）。 */
  sync(game: Game, timeSec: number): void {
    const score = game.score;
    const combo = game.combo;
    const chain = game.chain;
    const overflow = game.overflow;
    const hasRisk = game.mode === 'challenge' || game.mode === 'daily';
    const timeValSec =
      game.mode === 'challenge'
        ? Math.max(0, Math.ceil(game.timeLeft))
        : game.mode === 'daily'
          ? Math.floor(game.time)
          : -1;
    const alertOn = hasRisk && game.alert;
    const inFlow = game.inFlow;
    const flowRatio = Math.min(
      1,
      Math.max(0, inFlow ? game.flowLeftTime / FLOW_DURATION : (combo % FLOW_COMBO_STEP) / FLOW_COMBO_STEP),
    );
    const flowQuantized = Math.round(flowRatio * 40);

    if (game.mode === 'daily' && game.dailyWave !== this.lastDailyWave) {
      this.lastDailyWave = game.dailyWave;
      this.targetText.label.string = `🔥 无尽 · 第 ${game.dailyWave} 波`;
    }

    if (score !== this.lastScore) {
      this.scoreText.label.fontSize = Math.min(46, Math.floor(322 / String(score).length));
      this.scoreText.label.string = String(score);
      this.lastScore = score;
    }

    const needsGraphicsRedraw =
      combo !== this.lastCombo ||
      overflow !== this.lastOverflow ||
      timeValSec !== this.lastTimeSec ||
      alertOn !== this.lastAlert ||
      inFlow !== this.lastInFlow ||
      flowQuantized !== this.lastFlowRatio;

    if (needsGraphicsRedraw) {
      this.redrawDynamicGraphics(game, timeValSec, alertOn, inFlow, flowRatio);
      this.lastCombo = combo;
      this.lastOverflow = overflow;
      this.lastTimeSec = timeValSec;
      this.lastAlert = alertOn;
      this.lastInFlow = inFlow;
      this.lastFlowRatio = flowQuantized;
    }

    // 连击徽章文字与弹性放大脉冲
    if (combo > 0) {
      this.comboBadgeNode.active = true;
      this.comboText.label.fontSize = combo < 10 ? 36 : combo < 100 ? 32 : combo < 1000 ? 28 : 24;
      this.comboText.label.string = `${combo}连击`;
      const age = timeSec - this.comboPopBorn;
      const baseScale = comboPulseScale(age, this.comboPopAmp > 0.7 ? 0.32 : 0.2);
      // 将徽章限制在分数牌与溢出文字之间。
      const s = 1 + Math.min(0.11, (baseScale - 1)*this.comboPopAmp*0.35);
      this.comboBadgeNode.setScale(new Vec3(s, s, 1));
    } else {
      this.comboBadgeNode.active = false;
      this.comboBadgeNode.setScale(new Vec3(1, 1, 1));
    }

    // 打包链文字
    if (chain !== this.lastChain) {
      this.lastChain = chain;
      if (chain >= 2) {
        const mult = chainMultiplier(chain);
        this.chainText.node.active = true;
        this.chainText.label.string = `打包链 ×${mult.toFixed(1)}`;
      } else {
        this.chainText.node.active = false;
      }
    }

    // 爆仓警报动画
    this.alertNode.active = alertOn;
    if (alertOn) {
      this.alertGraphics.clear();
      hazard(this.alertGraphics, 0, HUD_H, DESIGN_W, 12, 40, (timeSec * 50) % 80);
      fillRoundRect(this.alertGraphics, 306, HUD_H+10, 468, 50, 22, PAL.dangerDark);
      setNodeAlpha(this.alertText.node, 0.92 + 0.08 * Math.sin(timeSec * 9));
    }
  }

  /** 触发连击徽章「砰」地弹性放大（big=true 用于 10/20/30/50 连击里程碑强脉冲）。 */
  triggerComboPop(timeSec: number, big = false): void {
    this.comboPopBorn = timeSec;
    this.comboPopAmp = big ? 1.15 : 0.35;
  }

  private redrawDynamicGraphics(
    game: Game,
    timeLeftCeil: number,
    alertOn: boolean,
    inFlow: boolean,
    flowRatio: number,
  ): void {
    const g = this.dynamicGraphics;
    g.clear();

    // 连击底板（绘制在独立的 comboBadgeGraphics 上以跟随缩放脉冲）
    this.comboBadgeGraphics.clear();
    if (game.combo > 0) {
      const hot = game.combo >= 20;
      const warm = game.combo >= 10;
      panel(this.comboBadgeGraphics, -87, -39, 174, 78, {
        fill: hot ? PAL.danger : warm ? PAL.primary : PAL.secondary,
        shade: hot ? PAL.dangerDark : warm ? PAL.primaryDark : PAL.secondaryDark,
        light: hot ? '#FF98A2' : warm ? '#FFB47B' : '#7AEAD0',
        r: 24,
        lw: 5,
        shadow: 5,
        gloss: true,
      });
    }

    // 顺手充能条（深空底槽 + 霓虹紫金能量条）
    const flowW = 192;
    const fx = 445 - flowW / 2;
    panel(g, fx, 148, flowW, 22, { fill: '#151836', shade: '#0E1026', r: 11, lw: 4, shadow: 0 });
    if (flowRatio > 0) {
      const barW = Math.max(14, (flowW - 8) * flowRatio);
      fillRoundRect(g, fx + 4, 152, barW, 14, 7, inFlow ? PAL.gold : PAL.flow);
      fillRoundRect(g, fx + 8, 154, Math.max(6, barW - 8), 4, 2, PAL.white, 175);
    }

    // 挑战 / 每日无尽模式：溢出格（深空霓虹空槽 / 炽热红警满槽）+ 计时牌
    if (game.mode === 'challenge' || game.mode === 'daily') {
      this.overflowTitle.label.string = alertOn ? '警报' : '溢出';
      this.overflowTitle.label.color = col(alertOn ? PAL.danger : '#FFE599');

      const slots = game.overflowLimit;
      const maxSpan = 148;
      const gap = slots > 3 ? 6 : 10;
      const boxW = Math.min(54, Math.floor((maxSpan - gap * (slots - 1)) / slots));
      for (let i = 0; i < slots; i++) {
        const on = i < game.overflow;
        const bx = 619 + i * (boxW + gap);
        panel(g, bx, 40, boxW, 52, {
          fill: on ? PAL.danger : '#353C6E',
          shade: on ? PAL.dangerDark : '#252B54',
          light: on ? '#FF92A8' : '#535C99',
          r: 13,
          lw: 4.5,
          shadow: 4,
        });
        if (on) {
          fillRoundRect(g, bx + boxW / 2 - 3.5, 51, 7, 17, 3, PAL.white);
          fillCircle(g, bx + boxW / 2, 77, 4, PAL.white);
        }
      }

      if (game.mode === 'daily') {
        const mins = Math.floor(timeLeftCeil / 60);
        const secs = timeLeftCeil % 60;
        panel(g, 784, 26, 110, 78, {
          fill: '#E8FCFF',
          shade: '#BCEFF7',
          light: PAL.white,
          r: 22,
          lw: 5,
          shadow: 5,
          gloss: true,
        });
        this.timerText.label.fontSize = mins < 100 ? 28 : 23;
        this.timerText.label.string = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        this.timerText.label.color = col(INK);
      } else {
        const urgent = timeLeftCeil <= 10;
        panel(g, 784, 26, 110, 78, {
          fill: urgent ? PAL.danger : PAL.paper,
          shade: urgent ? PAL.dangerDark : '#E2DAF0',
          light: urgent ? '#FF92A8' : PAL.white,
          r: 22,
          lw: 5,
          shadow: 5,
          gloss: true,
        });
        this.timerText.label.string = `${timeLeftCeil}s`;
        this.timerText.label.color = col(urgent ? PAL.white : INK);
      }
    }
  }

  /** 更新目标文字（解压模式切换档位时可调用）。 */
  setTargetText(text: string): void {
    this.targetText.label.string = text;
  }
}
