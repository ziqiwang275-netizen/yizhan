/**
 * 游戏入口组件（@ccclass('Boot')）。
 *
 * ## 在 Cocos Creator 编辑器中的挂载方式
 *
 * 1. 打开工程 `yizhan-buhuang/`，确认设计分辨率为 `1080×2340`
 * 2. 新建 2D 场景 `assets/scenes/Main.scene`（含默认 Canvas）
 * 3. 在 `Canvas` 下新建空节点 `Boot`（位置 0,0,0）并挂载本组件，或直接挂在 `Canvas` 上
 * 4. 保存并点击预览运行
 *
 * 本组件不依赖任何预制体 UUID——全部界面节点由代码创建并严格挂载在 `AppRoot` 下。
 */

import { _decorator, Component, game, Game, Layers, Node, sys, Vec3 } from 'cc';
import { setAdBackend } from './platform/ad';
import { setStorageBackend, type KVBackend } from './platform/storage';
import { createTapLogin, type TapLogin } from './platform/tapLogin';
import { AppFlow } from './view/AppFlow';
import { APP_ROOT_OFFSET } from './view/coord';
import { DESIGN_H, DESIGN_W } from './view/layout';
import { ensureTransform } from './view/style';

const { ccclass } = _decorator;

@ccclass('Boot')
export class Boot extends Component {
  private flow: AppFlow | null = null;
  private login?: TapLogin;

  override onLoad(): void {
    // 当前版本所有平台均关闭激励广告。
    // Creator probes with a write. A full browser store may still be readable.
    try {
      setStorageBackend(sys.isBrowser ? (globalThis as unknown as {localStorage:KVBackend}).localStorage : sys.localStorage);
    }
    catch { setStorageBackend(null); }
    setAdBackend(null);

    // 2. 创建统一设计稿根节点：将 (0, 0) 对齐到居中 Canvas 的左上角 (-540, +1170)
    const root = new Node('AppRoot');
    root.layer = Layers.Enum.UI_2D;
    this.node.addChild(root);
    const tf = ensureTransform(root);
    tf.setContentSize(DESIGN_W, DESIGN_H);
    tf.setAnchorPoint(0, 1);
    root.setPosition(new Vec3(APP_ROOT_OFFSET.x, APP_ROOT_OFFSET.y, 0));

    // 3. 启动全局界面状态机
    this.flow = root.addComponent(AppFlow);
    this.flow.begin(root);

    // 本地存档与登录独立，网络异常不阻塞首页和关卡。
    this.login = createTapLogin();
    if (this.login) {
      game.on(Game.EVENT_SHOW, this.refreshLogin, this);
      this.refreshLogin();
    }
  }

  private refreshLogin(): void {
    void this.login?.refresh();
  }

  override onDestroy(): void {
    if (this.login) {
      game.off(Game.EVENT_SHOW, this.refreshLogin, this);
      this.login.dispose();
    }
    this.flow = null;
  }
}
