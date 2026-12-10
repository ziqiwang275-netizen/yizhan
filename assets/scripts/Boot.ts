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

import { _decorator, Component, Layers, Node, sys, Vec3 } from 'cc';
import { MOCK_AD_BACKEND, setAdBackend } from './platform/ad';
import { setStorageBackend } from './platform/storage';
import { AppFlow } from './view/AppFlow';
import { APP_ROOT_OFFSET } from './view/coord';
import { DESIGN_H, DESIGN_W } from './view/layout';
import { ensureTransform } from './view/style';

const { ccclass } = _decorator;

@ccclass('Boot')
export class Boot extends Component {
  private flow: AppFlow | null = null;

  override onLoad(): void {
    // 1. 注入平台后端（本地存储 + 激励广告模拟后端；上线前替换广告后端为微信/抖音 SDK）
    setStorageBackend(sys.localStorage);
    setAdBackend(MOCK_AD_BACKEND);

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
  }

  override onDestroy(): void {
    this.flow = null;
  }
}
