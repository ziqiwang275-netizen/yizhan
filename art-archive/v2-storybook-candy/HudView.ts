/**
 * 局内动态 HUD 视图（零节点泄漏：所有 Label 与 Graphics 常驻复用，仅状态变化时更新）。
 *
 * 覆盖策划案 9.2 全部局内信息：
 * - 分数与目标分 / 解压模式标签
 * - 连击徽章（10/20 分档变色）
 * - 打包链倍率提示
 * - 顺手充能条（15 连击充能 / 6 秒顺手倒计时）
 * - 挑战模式 3 格溢出条与倒计时（≤10s 变红）；解压模式隐藏溢出与计时，显示「不会失败」
 * - 右上暂停按钮
 * - 爆仓警报滚动警示条 + 脉冲横幅
 */

import { Graphics, Node } from 'cc';
import type { Game } from '../core/game';
import { FLOW_COMBO_STEP, FLOW_DURATION } from '../core/levels';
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

  constructor(parent: Node, game: Game) {
    this.root = makeNode('hudRoot', parent);

    // 1. 静态晴空蓝绘本店招横梁（与下方蓝白波浪店篷浑然一体）
    const bgNode = makeNode('hudStatic', this.root);
    const bg = addGraphics(bgNode, DESIGN_W, HUD_H + 40);
    panel(bg, 0, 0, DESIGN_W, HUD_H, {
      fill: PAL.sky,
      shade: PAL.skyDark,
      light: '#8CD4FF',
      r: 0,
      lw: 0,
      shadow: 6,
      hi: 0.16,
      lo: 0.24,
    });
    // 顶部柔白高光条 + 四角小星铆钉
    fillRect(bg, 0, 10, DESIGN_W, 4, PAL.white, 130);
    for (const rx of [16, DESIGN_W - 16]) {
      for (const ry of [18, HUD_H - 22]) {
        fillCircle(bg, rx, ry, 4.5, PAL.white);
        strokeCircle(bg, rx, ry, 4.5, INK, 2);
      }
    }
    fillRect(bg, 0, HUD_H - 5, DESIGN_W, 6, INK);

    // 分数牌底板 + 金星奖章图标
    panel(bg, 26, 24, 306, 86, {
      fill: PAL.white,
      shade: '#E3EEF8',
      light: PAL.white,
      r: 24,
      lw: 5,
      shadow: 5,
      gloss: true,
    });
    badge(bg, 68, 67, 24, PAL.gold, { lw: 4, shadow: 3, light: '#FFF2A6' });
    star(bg, 68, 67, 15, true);

    // 暂停按钮
    const pb = PAUSE_BUTTON_RECT;
    panel(bg, pb.x, pb.y, pb.w, pb.h, {
      fill: PAL.gold,
      shade: PAL.goldDark,
      light: '#FFE78A',
      r: 22,
      lw: 5,
      shadow: 5,
      gloss: true,
    });
    fillRoundRect(bg, pb.x + 23, pb.y + 20, 12, 36, 5, INK);
    fillRoundRect(bg, pb.x + 45, pb.y + 20, 12, 36, 5, INK);

    // 2. 动态图形层（连击底板、顺手充能条、溢出 3 格、时间牌底板）
    const dynNode = makeNode('hudDynamic', this.root);
    this.dynamicGraphics = addGraphics(dynNode, DESIGN_W, HUD_H + 20);

    // 3. 常驻文字层
    this.scoreText = makeLabel(this.root, '0', 202, 67, 46, INK, { name: 'score' });
    const tag = game.mode === 'relax' ? '解压 · 不计时不失败' : `目标 ${game.level.targetScore}`;
    this.targetText = makeLabel(this.root, tag, 179, 138, 24, PAL.white, { name: 'target', lw: 7 });

    this.comboText = makeLabel(this.root, '', 445, 68, 40, PAL.white, { name: 'combo', lw: 7 });
    this.comboText.node.active = false;

    this.chainText = makeLabel(this.root, '', 445, 134, 28, PAL.gold, { name: 'chain', lw: 7 });
    this.chainText.node.active = false;

    this.overflowTitle = makeLabel(this.root, '溢出', 596, 68, 26, PAL.white, {
      name: 'overflowTitle',
      lw: 6,
    });
    this.overflowTitle.node.active = game.mode === 'challenge';

    this.relaxBadge = makeLabel(this.root, '不会失败', 760, 68, 34, PAL.secondary, {
      name: 'relaxBadge',
      lw: 8,
    });
    this.relaxBadge.node.active = game.mode === 'relax';

    this.timerText = makeLabel(this.root, '', 921, 68, 38, INK, { name: 'timer' });
    this.timerText.node.active = game.mode === 'challenge';

    // 4. 爆仓警报层（紧贴 HUD 下沿）
    this.alertNode = makeNode('alertBanner', this.root);
    this.alertGraphics = addGraphics(this.alertNode, DESIGN_W, 120);
    this.alertText = makeLabel(
      this.alertNode,
      '爆仓警报 · 打包 ×2',
      DESIGN_W / 2,
      HUD_H + 66,
      38,
      PAL.danger,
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
    const timeLeftCeil = game.mode === 'challenge' ? Math.max(0, Math.ceil(game.timeLeft)) : -1;
    const alertOn = game.mode === 'challenge' && game.alert;
    const inFlow = game.inFlow;
    const flowRatio = Math.min(
      1,
      Math.max(0, inFlow ? game.flowLeftTime / FLOW_DURATION : (combo % FLOW_COMBO_STEP) / FLOW_COMBO_STEP),
    );
    const flowQuantized = Math.round(flowRatio * 40);

    if (score !== this.lastScore) {
      this.scoreText.label.string = `${score}`;
      this.lastScore = score;
    }

    const needsGraphicsRedraw =
      combo !== this.lastCombo ||
      overflow !== this.lastOverflow ||
      timeLeftCeil !== this.lastTimeSec ||
      alertOn !== this.lastAlert ||
      inFlow !== this.lastInFlow ||
      flowQuantized !== this.lastFlowRatio;

    if (needsGraphicsRedraw) {
      this.redrawDynamicGraphics(game, timeLeftCeil, alertOn, inFlow, flowRatio);
      this.lastCombo = combo;
      this.lastOverflow = overflow;
      this.lastTimeSec = timeLeftCeil;
      this.lastAlert = alertOn;
      this.lastInFlow = inFlow;
      this.lastFlowRatio = flowQuantized;
    }

    // 连击文字
    if (combo > 0) {
      this.comboText.node.active = true;
      this.comboText.label.string = `${combo} 连击`;
    } else {
      this.comboText.node.active = false;
    }

    // 打包链文字
    if (chain !== this.lastChain) {
      this.lastChain = chain;
      if (chain >= 2) {
        const mult = 1 + 0.5 * Math.min(chain - 1, 4);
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
      hazard(this.alertGraphics, 0, HUD_H, DESIGN_W, 26, 40, (timeSec * 50) % 80);
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 9);
      setNodeAlpha(this.alertText.node, pulse);
    }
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

    // 连击底板
    if (game.combo > 0) {
      const hot = game.combo >= 20;
      const warm = game.combo >= 10;
      panel(g, 350, 28, 190, 78, {
        fill: hot ? PAL.danger : warm ? PAL.primary : PAL.secondary,
        shade: hot ? PAL.dangerDark : warm ? PAL.primaryDark : PAL.secondaryDark,
        light: hot ? '#FF98A2' : warm ? '#FFB47B' : '#7AEAD0',
        r: 24,
        lw: 5,
        shadow: 5,
        gloss: true,
      });
    }

    // 顺手充能条（带白色高光带）
    const flowW = 192;
    const fx = 445 - flowW / 2;
    panel(g, fx, 150, flowW, 22, { fill: '#DFF0FF', shade: '#BBDDF7', r: 11, lw: 4, shadow: 0 });
    if (flowRatio > 0) {
      const barW = Math.max(14, (flowW - 8) * flowRatio);
      fillRoundRect(g, fx + 4, 154, barW, 14, 7, inFlow ? PAL.flow : '#B8A1FF');
      fillRoundRect(g, fx + 8, 156, Math.max(6, barW - 8), 4, 2, PAL.white, 150);
    }

    // 挑战模式：溢出格（晴空冰蓝空槽 / 珊瑚红警示满槽）+ 倒计时牌
    if (game.mode === 'challenge') {
      this.overflowTitle.label.string = alertOn ? '警报' : '溢出';
      this.overflowTitle.label.color = col(alertOn ? PAL.danger : PAL.white);

      const slots = game.overflowLimit;
      const maxSpan = 200;
      const gap = slots > 3 ? 6 : 10;
      const boxW = Math.min(54, Math.floor((maxSpan - gap * (slots - 1)) / slots));
      for (let i = 0; i < slots; i++) {
        const on = i < game.overflow;
        const bx = 638 + i * (boxW + gap);
        panel(g, bx, 42, boxW, 52, {
          fill: on ? PAL.danger : '#E6F4FF',
          shade: on ? PAL.dangerDark : '#C4E0F5',
          light: on ? '#FF929C' : PAL.white,
          r: 13,
          lw: 5,
          shadow: 4,
        });
        if (on) {
          fillRoundRect(g, bx + boxW / 2 - 3.5, 53, 7, 17, 3, PAL.white);
          fillCircle(g, bx + boxW / 2, 79, 4, PAL.white);
        }
      }

      const urgent = timeLeftCeil <= 10;
      panel(g, 866, 28, 110, 78, {
        fill: urgent ? PAL.danger : PAL.white,
        shade: urgent ? PAL.dangerDark : '#DDEAF5',
        light: urgent ? '#FF98A2' : PAL.white,
        r: 22,
        lw: 5,
        shadow: 5,
        gloss: true,
      });
      this.timerText.label.string = `${timeLeftCeil}s`;
      this.timerText.label.color = col(urgent ? PAL.white : INK);
    }
  }

  /** 更新目标文字（解压模式切换档位时可调用）。 */
  setTargetText(text: string): void {
    this.targetText.label.string = text;
  }
}
