/**
 * 菜单界面触摸代理组件（@ccclass('TapProxy')）。
 *
 * Cocos Creator 要求每个脚本文件最多声明一个 Component，
 * 因此从 `AppFlow.ts` 独立拆出。
 */

import { _decorator, Component, EventTouch, Input, input, Node } from 'cc';
import type { Point2D } from './coord';
import { touchToDesign } from './style';

const { ccclass } = _decorator;

@ccclass('TapProxy')
export class TapProxy extends Component {
  appRoot: Node | null = null;
  handler: ((p: Point2D) => void) | null = null;

  override onLoad(): void {
    input.on(Input.EventType.TOUCH_START, this.onTouch, this);
  }

  override onDestroy(): void {
    input.off(Input.EventType.TOUCH_START, this.onTouch, this);
  }

  private onTouch(e: EventTouch): void {
    if (!this.handler) return;
    this.handler(touchToDesign(e, this.appRoot));
  }
}
