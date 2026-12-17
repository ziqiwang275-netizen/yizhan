/**
 * 程序化卡通音效引擎（纯 Web Audio API 合成，零外部音频资源依赖）。
 *
 * 设计目标：
 * - 上架音阶随连击数逐级升高（五声音阶 C5 → D5 → E5 → G5 → A5 → C6），越连击越上瘾
 * - 发货按合签首笔落章播放木击，连包和赏金改变尾音
 * - 缠泡泡纸清脆「啵啵啵」、顺手狂热升调和弦、爆单高峰警示音、失误滑稽弹回音
 * - 在 Node 单测或无音频环境下自动静默降级，绝不抛错
 */

interface MiniAudioContext {
  readonly currentTime: number;
  readonly state: string;
  readonly destination: unknown;
  resume(): Promise<void> | void;
  createBuffer(channels: number, length: number, rate: number): {getChannelData(i: number): Float32Array};
  createBufferSource(): {buffer: unknown; connect(dest: unknown): void; start(time: number): void};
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

export function stampPcm(chain: number, vip: boolean, alert: boolean): Float32Array {
  const data = new Float32Array(16320);
  const note = chain>=2 ? 784 : alert ? 587.33 : 659.25;
  let seed = 314;
  for (let i=0; i<data.length; i++) {
    const t=i/48000, phase=2*Math.PI*t;
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    const hit = .48*Math.sin(phase*(142+110*Math.exp(-t*55)))*Math.exp(-t*32)
      +.19*Math.sin(phase*492)*Math.exp(-t*68)+.23*(seed/2147483648-1)*Math.exp(-t*170);
    const ring = (.14*Math.sin(phase*note)+.07*Math.sin(phase*note*1.5)+(vip ? .085*Math.sin(phase*note*2) : 0))
      *(1-Math.exp(-t*115))*Math.exp(-t*(vip ? 13 : 18));
    data[i]=(hit+ring)*Math.min(1,(.34-t)*100);
  }
  return data;
}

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

  /** 与 B34 校样同源的短木击。尾音共用包络，整组只触发一次。 */
  playPack(chain: number, vip = false, alert = false): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const buffer = ctx.createBuffer(1,16320,48000);
      buffer.getChannelData(0).set(stampPcm(chain,vip,alert));
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(ctx.currentTime);
    } catch {
      // 平台若仅支持振荡器，仍在接触帧保留短击。
      this.tone(250,142,.09,'triangle',.24);
      this.tone(chain>1 ? 784 : alert ? 587 : 659,660,.22,'sine',.14);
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
