/**
 * 程序化卡通音效引擎（纯 Web Audio API 合成，零外部音频资源依赖）。
 *
 * 设计目标：
 * - 上架音阶随连击数逐级升高（五声音阶 C5 → D5 → E5 → G5 → A5 → C6），越连击越上瘾
 * - 打包音效随打包链层层加厚和弦，制造强烈的清列爽感
 * - 缠泡泡纸清脆「啵啵啵」、顺手狂热升调和弦、爆单高峰警示音、失误滑稽弹回音
 * - 在 Node 单测或无音频环境下自动静默降级，绝不抛错
 */

interface MiniAudioContext {
  readonly currentTime: number;
  readonly state: string;
  readonly destination: unknown;
  resume(): Promise<void> | void;
  createOscillator(): {
    type: string;
    frequency: { setValueAtTime(v: number, t: number): void; exponentialRampToValueAtTime(v: number, t: number): void };
    connect(dest: unknown): void;
    start(t?: number): void;
    stop(t?: number): void;
  };
  createGain(): {
    gain: {
      setValueAtTime(v: number, t: number): void;
      linearRampToValueAtTime(v: number, t: number): void;
      exponentialRampToValueAtTime(v: number, t: number): void;
    };
    connect(dest: unknown): void;
  };
}

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

class CartoonSfx {
  private ctx: MiniAudioContext | null = null;
  enabled = true;

  private ensureCtx(): MiniAudioContext | null {
    if (!this.enabled) return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        try {
          void this.ctx.resume();
        } catch {
          // 忽略自动播放策略异常
        }
      }
      return this.ctx;
    }
    try {
      const g = globalThis as unknown as {
        AudioContext?: new () => MiniAudioContext;
        webkitAudioContext?: new () => MiniAudioContext;
      };
      const Ctor = g.AudioContext ?? g.webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: 'sine' | 'triangle' | 'square' | 'sawtooth',
    volume: number,
    delay = 0,
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // 忽略浏览器音频上下文限制
    }
  }

  /** 抓起包裹：轻快小气泡 pop。 */
  playGrab(): void {
    this.tone(360, 560, 0.065, 'sine', 0.12);
  }

  /** 成功上架：五声音阶随连击升高，极速手速加清亮高八度闪音。 */
  playPlace(combo: number, fast = false): void {
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, (combo - 1) % PENTATONIC_HZ.length));
    const octaveBoost = combo >= 16 ? 1.18 : 1;
    const base = PENTATONIC_HZ[idx] * octaveBoost;
    this.tone(base, base * 1.06, 0.11, 'triangle', 0.16);
    if (fast) {
      this.tone(base * 1.5, base * 1.58, 0.12, 'sine', 0.13, 0.045);
    }
  }

  /** 满列打包：清脆厚实和弦爆发，打包链越高越华丽。 */
  playPack(chain: number): void {
    const shift = 1 + Math.min(chain - 1, 4) * 0.12;
    this.tone(240 * shift, 160 * shift, 0.09, 'triangle', 0.22); // 封箱咔嚓低频质感
    this.tone(523.25 * shift, 523.25 * shift, 0.18, 'triangle', 0.18, 0.03);
    this.tone(659.25 * shift, 659.25 * shift, 0.2, 'triangle', 0.16, 0.08);
    this.tone(783.99 * shift, 880 * shift, 0.26, 'sine', 0.18, 0.13);
    if (chain >= 2) {
      this.tone(1046.5 * shift, 1174.66 * shift, 0.28, 'sine', 0.16, 0.18);
    }
  }

  /** 缠泡泡纸：连续清脆三连「啵啵啵」。 */
  playBubbleWrap(): void {
    this.tone(480, 920, 0.055, 'sine', 0.14, 0);
    this.tone(560, 1080, 0.055, 'sine', 0.14, 0.07);
    this.tone(660, 1280, 0.065, 'sine', 0.15, 0.14);
  }

  /** 顺手狂热开启：高能上升琶音。 */
  playFever(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((hz, i) => this.tone(hz, hz * 1.04, 0.22, 'triangle', 0.16, i * 0.055));
  }

  /** 爆单高峰来袭：紧凑双声警示音。 */
  playRush(): void {
    this.tone(620, 740, 0.12, 'sawtooth', 0.09, 0);
    this.tone(740, 920, 0.18, 'sawtooth', 0.1, 0.14);
  }

  /** 放错 / 弹回：幽默卡通低音噗咚。 */
  playWrong(): void {
    this.tone(260, 145, 0.16, 'sawtooth', 0.11);
  }

  /** 使用道具 / 复活救场：治愈闪光和弦。 */
  playProp(): void {
    this.tone(587.33, 880, 0.16, 'sine', 0.16, 0);
    this.tone(880, 1318.51, 0.22, 'triangle', 0.15, 0.09);
  }

  /** 金色 VIP 万能包裹登场：璀璨高音星光琶音。 */
  playVipSpawn(): void {
    const notes = [783.99, 987.77, 1174.66, 1567.98];
    notes.forEach((hz, i) => this.tone(hz, hz * 1.03, 0.18, 'sine', 0.14, i * 0.045));
  }

  /** 金色 VIP 万能包裹落位：厚实金币铃音和弦。 */
  playVipPlace(): void {
    this.tone(659.25, 987.77, 0.15, 'triangle', 0.18, 0);
    this.tone(987.77, 1318.51, 0.2, 'sine', 0.17, 0.055);
    this.tone(1567.98, 1760, 0.24, 'sine', 0.14, 0.11);
  }

  /** 街机连包大字呼号（DOUBLE / TRIPLE / QUADRA / UNSTOPPABLE）：重低音砸屏 + 霓虹铜管升调。 */
  playArcadeCallout(tier: number): void {
    const t = Math.max(1, Math.min(4, tier));
    const boost = 1 + (t - 1) * 0.14;
    this.tone(180 * boost, 95, 0.14, 'triangle', 0.24, 0);
    this.tone(523.25 * boost, 659.25 * boost, 0.16, 'sawtooth', 0.09, 0.03);
    this.tone(783.99 * boost, 1046.5 * boost, 0.24, 'triangle', 0.17, 0.08);
    if (t >= 3) {
      this.tone(1318.51 * boost, 1567.98 * boost, 0.28, 'sine', 0.16, 0.14);
    }
  }

  /** 连击里程碑斜向斩击播报（10 COMBO! / 20 ON FIRE!）：疾速激光斩击 + 亮星闪铃。 */
  playComboMilestone(tier: number): void {
    const t = Math.max(1, Math.min(4, tier));
    const boost = 1 + (t - 1) * 0.12;
    this.tone(420 * boost, 1480 * boost, 0.13, 'sine', 0.15, 0);
    this.tone(880 * boost, 1318.51 * boost, 0.19, 'triangle', 0.16, 0.06);
    this.tone(1318.51 * boost, 1760 * boost, 0.22, 'sine', 0.14, 0.12);
  }
}

export const sfx = new CartoonSfx();
