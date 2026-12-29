import { assetManager, AudioClip, AudioSource, Node, game, Game, input, Input } from 'cc';
import { loadGameBundle } from './gameBundles';
import { cueGain, sfx, type Cue } from './sfx';
import { saveSound, soundEnabled, type SoundChannel } from './storage';

type Track = 'M01' | 'M02' | 'M03' | 'M04' | 'M05';
type Voice = { source: AudioSource; until: number };
type Pending = { id: Cue; at: number; expires: number };
// 每轮由引擎先完成内部重试。仍失败时，按前台运行时间再尝试两轮。
const musicRetryDelays = [1, 3];

/** 音轨、音效和偏好跟随 AppRoot，页面重绘不重复发声。 */
export class GameAudio {
  private readonly source: AudioSource;
  private readonly samples = new Map<Cue, AudioClip>();
  private readonly voices: Voice[] = [];
  private pending: Pending[] = [];
  private readonly last = new Map<Cue, number>();
  private target: Track | null = null;
  private platformMuted = false;

  setPlatformMuted(value: boolean): void {
    if (this.platformMuted === value) return;
    this.platformMuted = value;
    sfx.enabled = this.effects && !value;
    if (value) this.silence();
    this.syncMusic();
  }

  private paused = false;
  private hidden = false;
  private unlocked = false;
  private disposed = false;
  private loading = false;
  private sequence = 0;
  private musicLoading = false;
  private musicRetryAt = Infinity;
  private musicRetries = 0;
  private clock = 0;
  private duckUntil = 0;
  music = soundEnabled('music');
  effects = soundEnabled('effects');

  constructor(private readonly node: Node) {
    this.source = this.createSource('Music');
    sfx.enabled = this.effects && !this.platformMuted;
    sfx.sample = (id, delay) => this.enqueue(id, delay);
    input.on(Input.EventType.TOUCH_START, this.unlock, this);
    game.on(Game.EVENT_HIDE, this.hide, this);
    game.on(Game.EVENT_SHOW, this.show, this);
  }

  private createSource(name: string): AudioSource {
    const child = new Node(name);
    this.node.addChild(child);
    const source = child.addComponent(AudioSource);
    source.playOnAwake = false;
    return source;
  }

  private unlock(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    this.syncMusic();
    this.prepareSamples();
  }
  private hide(): void {
    this.hidden = true;
    this.silence();
    this.syncMusic();
  }
  private show(): void {
    if (!this.hidden) return;
    this.hidden = false;
    this.syncMusic();
  }

  toggle(channel: SoundChannel): void {
    this[channel] = !this[channel];
    saveSound(channel, this[channel]);
    if (channel === 'music') this.syncMusic();
    else {
      sfx.enabled = this.effects && !this.platformMuted;
      if (!this.effects) this.silence();
      else { this.prepareSamples(); sfx.cue('S04'); }
    }
  }

  prepareSamples(): void {
    if (!this.effects || this.loading || this.disposed) return;
    const ids = (Object.keys(cueGain) as Cue[]).filter(id => !this.samples.has(id));
    if (!ids.length) return;
    this.loading = true;
    void loadGameBundle('workshop').then(bundle => {
      if (this.disposed) { this.loading = false; return; }
      let left = ids.length;
      for (const id of ids) {
        bundle.load<AudioClip>(id, AudioClip, (err, clip) => {
          if (!err && clip && !this.disposed) { clip.addRef(); this.samples.set(id, clip); }
          if (--left === 0) this.loading = false;
        });
      }
    }, () => { this.loading = false; });
  }

  private enqueue(id: Cue, delay: number): boolean {
    if (this.disposed || this.hidden || !this.effects || !this.unlocked) return true;
    if (!this.loading && !this.samples.has(id)) return false;
    const at = this.clock + delay;
    // 同一帧的多个合签、漏件和高峰提示只响一次。
    if (at - (this.last.get(id) ?? -1) < .045) return true;
    this.last.set(id, at);
    if (!delay && this.samples.has(id)) this.play(id);
    else this.pending.push({id, at, expires: at + (id.startsWith('J') ? .65 : .12)});
    return true;
  }

  private play(id: Cue): void {
    const clip = this.samples.get(id);
    if (!clip) return;
    let voice = this.voices.find(v => v.until <= this.clock && !v.source.playing);
    if (!voice) {
      if (this.voices.length >= 10) return;
      voice = {source: this.createSource('Effect'), until: 0};
      this.voices.push(voice);
    }
    voice.until = this.clock + clip.getDuration();
    const source = voice.source;
    source.clip = clip;
    source.volume = cueGain[id] * (this.voices.filter(v => v.until > this.clock).length > 4 ? .72 : 1);
    source.play();
    if (id.startsWith('P') || id.startsWith('A') || id.startsWith('J')) this.duckUntil = this.clock + .3;
  }

  update(dt: number): void {
    if (this.hidden || this.disposed) return;
    this.clock += dt;
    if (this.clock >= this.musicRetryAt && this.unlocked && this.music && !this.paused) {
      this.loadMusic();
    }
    if (this.pending.length) this.pending = this.pending.filter(item => {
      if (this.clock > item.expires) return false;
      if (item.at > this.clock || !this.samples.has(item.id)) return true;
      this.play(item.id);
      return false;
    });
    if (!this.source.playing) return;
    const level = (this.target === 'M04' ? .25 : .34) * (this.clock < this.duckUntil ? .7 : 1);
    const delta = level - this.source.volume;
    if (Math.abs(delta) > .001) this.source.volume += delta * Math.min(1, dt * (delta < 0 ? 26 : 9));
  }

  silence(): void {
    this.pending.length = 0;
    this.last.clear();
    this.duckUntil = 0;
    for (const v of this.voices) {
      v.until = 0;
      if (v.source.isValid) { v.source.stop(); v.source.clip = null; }
    }
  }

  setPaused(value: boolean): void {
    if (value === this.paused) return;
    this.paused = value;
    if (value) this.silence();
    this.syncMusic();
  }

  private syncMusic(): void {
    if (this.disposed) return;
    if (this.platformMuted || !this.unlocked || !this.music || this.hidden || this.paused) {
      if (this.source.clip) this.source.pause();
    } else if (!this.source.clip) {
      // 首次触摸、恢复前台、解除暂停或重开音乐时，允许重新发起一轮。
      if (!this.musicLoading) {
        this.musicRetries = 0;
        this.loadMusic();
      }
    } else if (!this.source.playing) this.source.play();
  }

  select(id: Track | null, preload = true): void {
    if (this.disposed) return;
    this.paused = false;
    if (id === this.target) { this.syncMusic(); return; }
    ++this.sequence;
    this.target = id;
    this.musicLoading = false;
    this.musicRetryAt = Infinity;
    this.musicRetries = 0;
    this.clear();
    if ((preload || this.unlocked) && this.music && !this.hidden) this.loadMusic();
  }

  private loadMusic(): void {
    const id = this.target;
    if (!id || this.disposed || this.musicLoading || this.source.clip) return;
    const ticket = this.sequence;
    this.musicLoading = true;
    this.musicRetryAt = Infinity;
    const failed = () => {
      this.musicLoading = false;
      if (this.musicRetries < musicRetryDelays.length) {
        this.musicRetryAt = this.clock + musicRetryDelays[this.musicRetries++];
      }
    };
    assetManager.loadBundle('music' + id, (error, bundle) => {
      if (ticket !== this.sequence) return;
      if (error || !bundle) { failed(); return; }
      bundle.load<AudioClip>(id, AudioClip, (err, clip) => {
        if (ticket !== this.sequence) return;
        if (err || !clip) { failed(); return; }
        this.musicLoading = false;
        clip.addRef(); this.source.clip = clip;
        this.source.loop = true;
        this.source.volume = 0;
        this.syncMusic();
      });
    });
  }

  private clear(): void {
    const clip = this.source.clip;
    if (!clip) return;
    this.source.stop();
    this.source.clip = null;
    clip.decRef();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    ++this.sequence;
    input.off(Input.EventType.TOUCH_START, this.unlock, this);
    game.off(Game.EVENT_HIDE, this.hide, this);
    game.off(Game.EVENT_SHOW, this.show, this);
    sfx.sample = undefined;
    this.silence();
    if (this.source.isValid) this.clear();
    this.samples.forEach(clip => clip.decRef());
    this.samples.clear();
  }
}
