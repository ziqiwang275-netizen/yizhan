// Module-local browser types keep the mini-game typecheck independent of lib.dom.
interface Canvas { style: {touchAction:string}; dispatchEvent(e: unknown): void; setPointerCapture(id:number): void }
interface Pointer {type:string; target:unknown; isTrusted:boolean; isPrimary:boolean; pointerType:string; pointerId:number; button:number; buttons:number; clientX:number; clientY:number}
interface Frame {
  parent: Frame;
  postMessage(message: object, origin: string): void;
  addEventListener(type: string, listener: (e: never) => void, capture?: boolean): void;
  removeEventListener(type: string, listener: (e: never) => void, capture?: boolean): void;
}
declare const window: Frame, location: {origin:string;search:string}, innerWidth:number, innerHeight:number;
declare const document: {hidden:boolean;documentElement:{lang:string};getElementById(id:string):Canvas|null};
declare const MouseEvent: new (action:string, options:object) => unknown;
// Ordinary play, Bridge 1.0. PLAYER_POINTER has a separate delivery nonce, no seq.
export function parentOrigin(origin: string): string | undefined {
  if (origin === 'https://parcel-pal.buzzogame.com') return 'https://buzzogame.com';
  if (origin === 'https://preview-parcel-pal.buzzogame.com') return 'https://preview.buzzogame.com';
  const port = /^http:\/\/parcel-pal\.localhost:(\d+)$/.exec(origin)?.[1];
  if (port && +port >= 1024 && +port <= 65535) return 'http://localhost:' + port;
}

interface Adapter {
  start(language: 'zh' | 'en'): 'zh' | 'en';
  sync(held: boolean, silent: boolean): void;
  cancel(): void;
  destroy(): void;
}
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const size = (n: number) => Number.isSafeInteger(n) && n > 0 && n <= 16384;

export class BuzzoGame {
  static connect(adapter: Adapter): BuzzoGame | undefined {
    if (typeof window === 'undefined' || window.parent === window) return;
    const site = parentOrigin(location.origin);
    const canvas = document.getElementById('GameCanvas');
    if (site && canvas) return new BuzzoGame(site, canvas, adapter);
  }

  private session = '';
  private received = 0;
  private sent = 0;
  private closed = false;
  private ready = false;
  private interacted = false;
  private measuring = false;
  private muted = true;
  private round = false;
  private manual = false;
  private forwarded = false;
  private native: number | null = null;
  private lastTouch = -Infinity;
  private delivery = new URLSearchParams(location.search).get('delivery');
  private readonly events = ['mousedown','mousemove','mouseup','touchstart','touchmove','touchend','touchcancel'];
  held = true;
  private get running() { return this.round && !this.manual && !this.held; }

  private constructor(private site: string, private canvas: Canvas, private adapter: Adapter) {
    canvas.style.touchAction = 'none';
    window.addEventListener('message', this.receive);
    window.addEventListener('blur', this.blur);
    window.addEventListener('resize', this.cancel);
    window.addEventListener('pagehide', this.leave);
    window.addEventListener('error', this.error);
    for (const type of this.events) window.addEventListener(type, this.gate, true);
    for (const type of ['pointerdown','pointermove','pointerup','pointercancel'])
      window.addEventListener(type, this.input, true);
    window.parent.postMessage({version:1, type:'BRIDGE_READY',
      capabilities:['PAUSE','RESUME','DESTROY','RESIZE','SET_MUTED','SET_ACTIVITY','PLAYER_POINTER']}, site);
  }

  private send(type: string, fields: object = {}) {
    if (!this.closed && this.session)
      window.parent.postMessage({version:1,session:this.session,seq:++this.sent,type,...fields}, this.site);
  }
  private error = () => this.send('GAME_ERROR');
  private blur = () => {
    this.cancel();
    if (this.ready) this.send('FRAME_BLUR');
  };
  private leave = (event: {persisted:boolean}) => { if (!event.persisted) this.dispose(); };

  playable() {
    if (this.ready || this.closed) return;
    this.ready = true;
    this.send('GAME_READY');
  }
  failed() { if (!this.ready) this.send('FAILED'); }
  begin() {
    if (!this.ready || this.round || this.closed) return;
    this.round = true;
    this.send('GAME_START');
    if (!this.running) this.send('GAME_PAUSED');
  }
  end(result: 'abandoned' | 'win' | 'lose' | 'completed') {
    if (!this.round) return;
    if (result !== 'abandoned') this.pauseDialog(false);
    this.send('GAME_END',{result});
    this.round = this.manual = false;
  }
  pauseDialog(value: boolean) {
    if (!this.round || value === this.manual) return;
    this.manual = value;
    if (!this.held) this.send(value ? 'GAME_PAUSED' : 'GAME_RESUMED');
  }
  private hold(value: boolean) {
    const previous = this.running;
    if (value) this.cancel();
    this.held = value;
    this.adapter.sync(value, value || this.muted);
    if (previous !== this.running) this.send(this.running ? 'GAME_RESUMED' : 'GAME_PAUSED');
  }

  private activity() {
    if (!this.interacted) {
      this.interacted = true;
      this.send('FIRST_INTERACTION');
    }
    if (this.measuring && this.running) this.send('PLAY_ACTIVITY');
  }
  private gate = (e: Event) => {
    // Keep native touch in Creator. Suppress only its compatibility mouse stream.
    if (this.held || !this.ready || document.hidden || (e.isTrusted && (this.forwarded ||
        (e.type.startsWith('mouse') && performance.now()-this.lastTouch < 650)))) e.stopImmediatePropagation();
  };
  private input = (e: Pointer) => {
    if (!e.isTrusted || !e.isPrimary || this.held || !this.ready || document.hidden || this.forwarded) return;
    // A cross-origin frame may never receive the release. Reconcile on re-entry.
    if (e.pointerType === 'mouse' && this.native === e.pointerId &&
        (e.type === 'pointerdown' || (e.type === 'pointermove' && !(e.buttons & 1)))) this.cancel();
    if (e.type === 'pointermove') return;
    if (e.pointerType === 'touch') this.lastTouch = performance.now();
    else if (e.pointerType === 'mouse' && e.type === 'pointerdown') this.lastTouch = -Infinity;
    if (e.type === 'pointerdown') {
      if (e.target !== this.canvas || e.button !== 0 || this.native !== null) return;
      // Keep the release inside this frame even when the mouse crosses the iframe edge.
      if (e.pointerType === 'mouse') this.canvas.setPointerCapture(e.pointerId);
      this.native = e.pointerId;
      this.activity();
    } else if (e.pointerId === this.native) {
      this.native = null;
      const outside = e.pointerType === 'mouse' &&
        (e.clientX < 0 || e.clientY < 0 || e.clientX >= innerWidth || e.clientY >= innerHeight);
      if (e.type === 'pointercancel' || outside) this.adapter.cancel();
      else this.activity();
    }
  };
  private cancel = () => {
    this.native = null;
    this.adapter.cancel();
    if (this.forwarded) this.dispatch('mouseup',-1,-1);
  };
  private dispatch(action: string, x: number, y: number) {
    this.forwarded = action !== 'mouseup';
    this.canvas.dispatchEvent(new MouseEvent(action,{view:window,bubbles:true,cancelable:true,
      clientX:x,clientY:y,buttons:this.forwarded ? 1 : 0}));
  }
  private pointer(c: {delivery:string;action:string;x:number;y:number}) {
    const {delivery,action,x,y} = c;
    if (!this.ready || this.held || document.hidden || this.native !== null ||
        !this.delivery || this.delivery !== delivery || !uuid.test(delivery) ||
        !['mousedown','mousemove','mouseup'].includes(action) ||
        (action === 'mousedown' ? this.forwarded : !this.forwarded)) return;
    if (action === 'mouseup' && x === -1 && y === -1) return this.cancel();
    if (!Number.isFinite(x) || !Number.isFinite(y) || x<0 || y<0 || x>=innerWidth || y>=innerHeight) return;
    if (action !== 'mousemove') this.activity();
    this.dispatch(action,x,y);
  }

  private receive = (event: {source:unknown;origin:string;data:any}) => {
    const c = event.data;
    if (this.closed || event.source !== window.parent || event.origin !== this.site || !c) return;
    if (c.type === 'PLAYER_POINTER') return this.pointer(c);
    if (c.version !== 1 || c.seq !== this.received+1 || typeof c.session !== 'string' ||
        !uuid.test(c.session) || (this.session ? c.session !== this.session : c.type !== 'INIT')) return;
    this.session = c.session;
    ++this.received;
    let state: object | undefined;
    try {
      switch (c.type) {
        case 'INIT': {
          if (c.seq !== 1 || !size(c.width) || !size(c.height) || typeof c.muted !== 'boolean' ||
              typeof c.blocked !== 'boolean' || !['zh-CN','en'].includes(c.language)) break;
          this.muted = c.muted;
          this.hold(c.blocked);
          const lang = this.adapter.start(c.language === 'en' ? 'en' : 'zh');
          const language = lang === 'en' ? 'en' : 'zh-CN';
          document.documentElement.lang = language;
          state = {initialized:true,language,blocked:this.held,muted:this.muted};
          break;
        }
        case 'PAUSE':
          if (!['background','menu'].includes(c.reason)) break;
          if (c.reason === 'background') this.muted = true;
          this.hold(true);
          state = {running:false,blocked:true,muted:true};
          break;
        case 'RESUME':
          if (c.requested !== undefined && typeof c.requested !== 'boolean') break;
          this.hold(false);
          state = {running:this.running,blocked:false};
          break;
        case 'SET_MUTED':
          if (typeof c.muted !== 'boolean') break;
          this.muted = c.muted;
          this.adapter.sync(this.held,this.held || this.muted);
          state = {muted:this.muted};
          break;
        case 'SET_ACTIVITY':
          if (typeof c.enabled !== 'boolean') break;
          this.measuring = c.enabled;
          state = {activity:this.measuring};
          break;
        case 'RESIZE':
          if (!size(c.width) || !size(c.height)) break;
          state = {width:innerWidth,height:innerHeight};
          break;
        case 'DESTROY':
          this.round = false;
          this.hold(true);
          this.adapter.destroy();
          state = {destroyed:true};
          break;
      }
    } catch { state = undefined; }
    this.send(state ? 'ACK' : 'NACK',{replyTo:c.seq,state});
    if (c.type === 'DESTROY' || (!state && c.seq === 1)) this.dispose(c.type !== 'DESTROY');
  };

  dispose(stop = true) {
    if (this.closed) return;
    this.closed = true;
    window.removeEventListener('message', this.receive);
    window.removeEventListener('blur', this.blur);
    window.removeEventListener('resize', this.cancel);
    window.removeEventListener('pagehide', this.leave);
    window.removeEventListener('error', this.error);
    for (const type of this.events) window.removeEventListener(type, this.gate, true);
    for (const type of ['pointerdown','pointermove','pointerup','pointercancel'])
      window.removeEventListener(type, this.input, true);
    if (stop) this.adapter.destroy();
  }
}
