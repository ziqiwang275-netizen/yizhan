/**
 * 菜单界面触摸代理组件（@ccclass('TapProxy')）。
 *
 * Cocos Creator 要求每个脚本文件最多声明一个 Component，
 * 因此从 `AppFlow.ts` 独立拆出。
 */

import { _decorator, Component, EventTouch, Game, game, Input, input, Node, view } from 'cc';
import type { Point2D } from './coord';
import { touchToDesign } from './style';

const { ccclass } = _decorator;

@ccclass('TapProxy')
export class TapProxy extends Component {
  appRoot: Node | null = null;
  press?: (point: Point2D) => void;
  inside?: (point: Point2D) => boolean;
  handler?: (point: Point2D | null) => void;
  private pointer: number | null = null;

  override onEnable(): void {
    input.on(Input.EventType.TOUCH_START, this.startPress, this);
    input.on(Input.EventType.TOUCH_MOVE, this.move, this);
    game.on(Game.EVENT_HIDE, this.interrupt, this);
    view.on('canvas-resize', this.interrupt, this);
    input.on(Input.EventType.TOUCH_END, this.release, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.cancel, this);
  }

  override onDisable(): void {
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
    this.press?.(touchToDesign(e, this.appRoot));
  }

  private move(e: EventTouch): void {
    if (this.pointer !== (e.getID() ?? -1)) return;
    if (this.inside && !this.inside(touchToDesign(e, this.appRoot))) this.interrupt();
  }

  private interrupt(): void {
    if (this.pointer === null) return;
    this.pointer = null;
    this.handler?.(null);
  }

  private release(e: EventTouch): void {
    if (this.pointer !== (e.getID() ?? -1)) return;
    this.pointer = null;
    this.handler?.(touchToDesign(e, this.appRoot));
  }

  private cancel(e: EventTouch): void {
    if (this.pointer !== (e.getID() ?? -1)) return;
    this.pointer = null;
    this.handler?.(null);
  }
}
