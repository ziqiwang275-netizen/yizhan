# 《驿站不慌》工程架构说明

## 1. 分层边界

```text
Boot.ts (@ccclass)
  ├── platform/ (可注入后端：KVBackend、AdBackend、RunAdQuota)
  └── view/     (Cocos Creator 3.8 视图层：AppFlow → GameView + HudView + PauseOverlay + PropModal)
        └── core/ (纯 TypeScript 规则层：零引擎依赖、确定性 RNG、可被 Node 测试与校准器直接驱动)
```

| 层级 | 允许依赖 | 禁止依赖 | 测试方式 |
|---|---|---|---|
| `core/` | 仅同层模块 | `cc`、DOM、`localStorage`、平台 SDK | `tests/game.test.ts`、`shelf.test.ts` + `tools/calibrate.mjs` |
| `platform/` | `core/` | `cc`、视图层 | `tests/storage.test.ts`、`view-math.test.ts` |
| `view/coord.ts` & `layout.ts` | `core/types` | `cc` | `tests/view-math.test.ts` |
| `view/*.ts` (渲染与组件) | `cc`、`core/`、`platform/` | 直接调用 `wx`/`tt` 原生接口 | `npm run typecheck` + 编辑器实机预览 |

## 2. 统一坐标系不变式（`view/coord.ts`）

旧版迁移骨架存在 4 个叠加的坐标系错误（Canvas 居中未偏移、嵌套 `makeNode` 重复加 `DESIGN_H`、`Graphics.rect` 上下颠倒、触摸 Y 轴反转）。本独立工程通过以下单一不变式根治：

1. `Boot` 创建 `AppRoot` 并将其定位在居中 `Canvas` 的局部坐标 `(-DESIGN_W / 2, +DESIGN_H / 2)`，使 `AppRoot` 原点 `(0, 0)` 对应设计稿左上角 `(0, 0)`。
2. `AppRoot` 下**任意层级节点**的设计稿偏移 `(dx, dy)`（+Y 向下）统一映射到 Cocos 局部坐标 `(dx, -dy)`（+Y 向上），满足线性叠加。
3. 所有 `Graphics` 矩形先经 `toLocalRect(x, y, w, h)` 换算为 `{ x, y: -(y + h), w, h }`，确保投影在下、高光在上。
4. 所有 `EventTouch` 统一经 `touchToDesign(e, appRoot)` 换算回设计稿坐标（优先通过 `AppRoot` 的 `UITransform.convertToNodeSpaceAR`，天然适配宽屏/刘海屏留白）。

## 3. 节点生命周期与性能约束

* **零重复 `UITransform`**：统一走 `ensureTransform(node)`，绝不在已有 `UITransform` 上二次 `addComponent`。
* **零每帧 `Label` 泄漏**：
  * `HudView` 所有数字与文本为常驻 `LabelHandle`，仅在脏检查命中时更新 `.string` 与 `.color`。
  * `GameView` 的每个货架列持有常驻招牌/状态/催件 `LabelHandle` 与按 `pkg.id` 索引的堆叠节点表，只在 `renderKey` 变化时重绘 `Graphics` 或增删包裹节点。
  * 飘字（`1.1s`）、飞箱（`0.7s`）超时后均调用 `node.destroy()` 彻底释放；Toast 为单节点复用并自动淡出隐藏。

## 4. 后续迭代扩展点

1. **接入微信 / 抖音小游戏 SDK**：在 `Boot.ts` 中判断 `typeof wx !== 'undefined'` 或 `typeof tt !== 'undefined'`，将 `setAdBackend(...)` 替换为真实激励视频实现（保留 `RunAdQuota` 额度池不变）。
2. **矢量美术 → Sprite 图集平滑替换**：只需替换 `art.ts` 内部实现（`buildRoom`、`createBoxNode`、`createCatWidget`、`drawShelfFrame`），无需改动 `GameView` 与 `core/`。
3. **新增中后期装置（第 14–60 关）**：按「先改 `core/types.ts` + `game.ts` + `levels.ts` → 补单测 → 跑 `npm run calibrate` 重标定 → 再在 `art.ts` / `GameView.ts` 补表现」的顺序推进。
