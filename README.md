# 《驿站不慌》独立主工程（Cocos Creator 3.8.8）

> **美术分支换机接续**　请先看[跨设备交接](docs/美术跨设备交接.md)、[迭代总览](docs/美术迭代总览.md)和 [B31 首页对比](docs/美术预览/v0.0.2/分批制作预览/B31/r01/overview.png)。本分支已有 10 章 99 关、三种模式与五套主题。下文的 60 关、双模式及场景创建步骤为早期说明，现有场景见 [Main.scene](assets/scenes/Main.scene)。

面向 **微信小游戏 / 抖音小游戏** 的竖屏休闲分拣 + 轻经营项目，采用 **Cocos Creator 3.8.8 + TypeScript**，为当前唯一主开发工程。

## 核心特性（当前基线）

* **双模式彻底分离**：
  * **挑战模式**：6 章 60 关（全量落表并按真人吞吐完成校准），星章解锁章节（12/30/55/85/120）、限时 + 溢出 3 格失败、S/A/B/C 评级、开局预置列把首次打包压到 1.8–2.5 秒。
  * **解压模式**：无压沙盒（无关卡、不计时、不失败、无道具栏），3 档节奏可随时切换，独立存档统计。
* **完整局内闭环**：
  * 卡通矢量美术（室内背景/吊灯/海报、动态斜纹传送带、木质货架与进度点、纸箱面单/贴纸/地区码徽章、三表情橘猫「旺财」、打包飞箱动画）
  * 零泄漏动态 HUD（分数、目标、连击、打包链、顺手充能条、溢出条、倒计时、暂停按钮、爆仓警报横幅）
  * 暂停菜单（含解压模式节奏切换与结束整理）
  * 道具获取弹窗（喘息库存 / 今日免费 / 50 好评兑换 / 共享额度池激励视频模拟）
  * 结算页（评级徽章、3 卡通星、「就差一点」钩子、本关通关率、11 项明细、章节首通好评提示）

## 目录结构

```text
yizhan-buhuang/
├── assets/
│   ├── scenes/                 # 在编辑器中创建 Main.scene 并挂载 Boot
│   ├── resources/              # 预留静态资源（后续替换图集/音效）
│   └── scripts/
│       ├── Boot.ts             # @ccclass('Boot') 入口：对齐设计稿左上角 + 注入平台后端
│       ├── core/               # 纯规则层（零引擎依赖，可脱离编辑器跑单测与校准）
│       ├── platform/           # 平台适配层（storage.ts / ad.ts）
│       └── view/               # 视图层（coord / layout / style / art / HudView / PauseOverlay / PropModal / GameView / AppFlow）
├── docs/
│   ├── GDD.md                  # 游戏策划案（v3.4）
│   ├── audit-report.md         # 策划案审计报告
│   └── architecture.md         # 架构设计、坐标系不变式与扩展指南
├── settings/v2/packages/       # Cocos 设计分辨率配置（1080×2340）
├── tests/                      # Node 单元测试（core + platform + 坐标/广告额度）
└── tools/                      # 60 关校准器、难度模拟与道具影响评测脚本
```

## 快速命令

```bash
npm run typecheck    # 基于引擎真实 cc.d.ts 的严格类型检查
npm test             # 编译并运行全部单元测试（node --test）
npm run simulate     # 批量模拟各档位通关率
npm run calibrate    # 60 关重新校准（要求 RUNS>=60；调试请用 DRY_RUN=1）
npm run prop-impact  # 测量局内道具对各档位得分与失败率的影响
```

## 在 Cocos Creator 3.8.8 中运行

1. 使用 **Cocos Dashboard** 打开本目录（`yizhan-buhuang/`）。
   * 若在 Windows 上遇到编辑器日志 `EBUSY` 锁定错误，请将本工程目录（建议放到无空格/无中文路径，如 `D:\yizhan-buhuang`）加入 Windows Defender 实时保护排除项后重试。
2. 确认项目设置设计分辨率为 `1080 × 2340`（已预置在 `settings/v2/packages/project.json`）。
3. 新建 2D 场景并保存为 `assets/scenes/Main.scene`（保留默认 `Canvas`）。
4. 在 `Canvas` 节点下新建空节点 `Boot`（Position 保持 `0, 0, 0`），挂载组件 **`Boot`**。
5. 保存场景并点击预览即可运行全流程。
