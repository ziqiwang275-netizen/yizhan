/**
 * 菜单界面触摸代理组件（@ccclass('TapProxy')）。
 *
 * Cocos Creator 要求每个脚本文件最多声明一个 Component，
 * 因此从 `AppFlow.ts` 独立拆出。
 */

import { _decorator, Component, EventTouch, Game, game, Input, input, Node, view } from 'cc';
import { ButtonPress } from './clayMotion';
import type { Point2D } from './coord';
import { touchToDesign } from './style';

type Signal = {
  addEventListener?: (type: string, fn: () => void) => void;
  removeEventListener?: (type: string, fn: () => void) => void;
};
const host = globalThis as Signal & { matchMedia?: (q: string) => Signal & { matches: boolean } };
const motion = host.matchMedia?.('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => !!motion?.matches;
export function watchGestureChanges(cancel: () => void, leave = cancel) {
  host.addEventListener?.('blur',leave);
  host.addEventListener?.('pagehide',leave);
  motion?.addEventListener?.('change',cancel);
  return () => {
    host.removeEventListener?.('blur',leave);
    host.removeEventListener?.('pagehide',leave);
    motion?.removeEventListener?.('change',cancel);
  };
}

const { ccclass } = _decorator;

@ccclass('TapProxy')
export class TapProxy extends Component {
  appRoot: Node | null = null;
  press?: (point: Point2D) => void;
  inside?: (point: Point2D) => boolean;
  handler?: (point: Point2D | null) => void;
  private pointer: number | null = null;
  private movedOutside = false;

  readonly feedback = new ButtonPress();
  private unwatch?: () => void;

  override update(dt: number): void { this.feedback.update(dt); }

  override onEnable(): void {
    this.unwatch = watchGestureChanges(() => this.interrupt());
    input.on(Input.EventType.TOUCH_START, this.startPress, this);
    input.on(Input.EventType.TOUCH_MOVE, this.move, this);
    game.on(Game.EVENT_HIDE, this.interrupt, this);
    view.on('canvas-resize', this.interrupt, this);
    input.on(Input.EventType.TOUCH_END, this.release, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.cancel, this);
  }

  override onDisable(): void {
    this.unwatch?.();
    this.feedback.clear();
    input.off(Input.EventType.TOUCH_START, this.startPress, this);
    input.off(Input.EventType.TOUCH_MOVE, this.move, this);
    game.off(Game.EVENT_HIDE, this.interrupt, this);
    view.off('canvas-resize', this.interrupt, this);
    input.off(Input.EventType.TOUCH_END, this.release, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.cancel, this);
    this.pointer = null;
  }

  private startPress(e: EventTouch): void {
    if (this.pointer !== null) return;
    this.pointer = (e.getID() ?? -1);
    this.movedOutside = false;
    this.press?.(touchToDesign(e, this.appRoot));
  }

  private move(e: EventTouch): void {
    if (this.pointer !== (e.getID() ?? -1)) return;
    // 滑出即复位视觉，但在首指抬起前不能把同一手势交给第二指。
    if (!this.movedOutside && this.inside && !this.inside(touchToDesign(e, this.appRoot))) {
      this.movedOutside = true;
      this.handler?.(null);
    }
  }

  private interrupt(): void {
    if (this.pointer !== null && !this.movedOutside) this.handler?.(null);
    this.pointer = null;
    this.feedback.clear();
  }

  private release(e: EventTouch): void {
    if (this.pointer !== (e.getID() ?? -1)) return;
    this.pointer = null;
    if (!this.movedOutside) this.handler?.(touchToDesign(e, this.appRoot));
  }

  private cancel(e: EventTouch): void {
    if (this.pointer === (e.getID() ?? -1)) this.interrupt();
  }
}
