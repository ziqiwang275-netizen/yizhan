# 《驿站不慌》B05 特殊包裹与设备分层交付

2026-12-13 · 规范 v0.0.1 · 微信与抖音竖屏 · SPEC-01–24 待评审 · 未接入游戏

2026-12-14 · 主线 `b32d589`。一键喘息、清仓选列、帮手获取和冲分关 VIP 时机以[新版交互校样](../opening/README.md)为准。

[交叉复核](../cross/README.md)后，四档匹配手机视口默认原大显示。向下滑到画面下方点「缩览」可把更多控件收进同一屏。播放时点画面可暂停，切后台暂停回放。

[分层预览](index.html) · [轻量预览包](B05-preview-v0.0.1.zip) · [完整离线包](B05-v0.0.1.zip) · [24 项复核表](flow.csv) · [预览页截图](proof/viewer.png)

**先看称重，再看锁列。** 打开预览，选 360 × 640。默认停在上秤后 0.4 秒，得分仍为零。点「转入」看包裹离开秤盘，切到「称完先留在秤上」看锁扣和秤盘上的旧件。关闭「称重台」或「锁列标记」可分别核对。点「仅底景」保留空柜和静物，再点「全部显示」恢复。回放支持时间轴、关键帧和低动效。

![称重、等解锁、急件与退货](proof/stations.png)

## 交付内容

轻量包约 9.1 MiB，含 38 段离线回放、分层开关和复核表。完整包约 117.7 MiB，另含 ORA、视频、四屏图与复核数据。完整解压后打开 index.html。两包都按需读取同一份去重分件。仓库里的原稿路径供复建追溯。

| 分层总览 | 双倍像素 ORA 母稿 | 核对重点 |
|---|---|---|
| [特殊包裹](proof/parcels.png) | [大件](masters/special-large.ora) · [易碎](masters/wrap-manual.ora) · [扫码](masters/special-scan.ora) · [VIP](masters/dispatch-gold.ora) | 双格展开、锁扣、遮挡揭示与满列合签 |
| [设备反馈](proof/stations.png) | [磅秤](masters/stations-weigh.ora) · [锁列](masters/stations-lock.ora) · [急件](masters/stations-rush.ora) · [异常箱](masters/stations-returns.ora) | 称重与计分时机、手持读秒与筐口回执 |
| [道具与事件](proof/events.png) | [喘息](masters/dispatch-breath.ora) · [帮手](masters/dispatch-helper.ora) · [团购](masters/dispatch-group.ora) · [每日救场](masters/dispatch-daily.ora) | 多计时、夹取、锁列避让和救场遮罩 |
| [教学引导](proof/lessons.png) | [首件](masters/lessons-first.ora) · [满列](masters/lessons-pack.ora) · [下带](masters/lessons-lower.ora) · [上带](masters/lessons-upper.ora) | 教学时停、指向、落点和双带遮挡 |

[母稿索引](masters/index.json)记录 16 份 780 × 1690 静帧，共 383 个有画面的图层。每份从 390 × 845 画幅二倍输出，保留单层坐标、校验值和逐层复合误差。每日救场预览从推荐提示开始，母稿选 1180 ms 确认面板。面板仅作离线模拟。瞬时锁扣、手势等只在相应时刻出现，开关列出这一段回放会用到的层。

[四屏对照目录](proof/phones/)有 15 张对照图，含[锁列等待](proof/phones/stations-lock.png)、[超时撤影](proof/phones/stations-delay.png)、[退货入筐](proof/phones/stations-returns.png)和[每日救场](proof/phones/dispatch-daily.png)。短片均为短屏 720 × 1280、30 fps 原速静音录制，详见[特殊包裹 14.1 秒](proof/parcels.mp4)、[设备 19.2 秒](proof/stations.mp4)、[事件 18.9 秒](proof/events.mp4)和[视频回读](movie.json)。

分层页只重放离线动作。手动试拖继续使用原[易碎件](../../../../B05/v0.0.1/index.html)、[大件与扫码](../../../../B05/v0.0.1/special/index.html)、[设备](../../../../B05/v0.0.1/stations/index.html)、[道具与事件](../../../../B05/v0.0.1/dispatch/index.html)、[教学](../../../../B05/v0.0.1/lessons/index.html)校样。

## 资源和预算

- [参考去向](resolution.csv)按原文件摘要匹配 40 张场景底图和 4 条工作台静物。大件与易碎件复用柜体，各自保留独立来件顺序、间距和时序。地区街景按 B05 原箱宽重新定位路面与小货车。列牌底座和各列图字分开，拖动穿过列牌时仅重绘相交前景。
- [工作清单](manifest.json)保留五组源稿映射。[交付依赖](delivery.json)与[纹理明细](textures.csv)含 409 张按摘要去重的实际用图，合计 9,163,850 字节，其中 112 张复用 B03、B04、B07、B13。预览不加载原整屏底图。
- 40 张底景逐张相加，静态 RGBA8 从 202,097,600 降至 157,673,968 字节，降约 22%。此口径不跨场景去重，不含静物条或动画。[分轨预算](budgets.csv)最高为易碎件教学 430 × 932 的 13.59 MiB。画布单列，未计图集、解码临时区、缓存与切换开销。

## 检查与复建

- [对照记录](verification.json)涵盖 38 段动作 × 4 屏。每段代表时刻以普通和低动效各做一倍、二倍输出，共 608 组。原稿和分层版的状态返回一致，透明度一致，单组 RGB 平均绝对差最高 1.95068／255。按 16 ms 步长补关键点共采样 80,472 次，追踪所需纹理及可见绘制层。采样不衡量帧率。
- [关键状态](states.json)检查 18 个时刻 × 4 屏 × 2 档动效，确认相应图层确有像素变化，隐藏图层不改变状态。[Chrome 记录](browser.json)包含 152 个组合、812 次关键帧跳转、56 次隐藏和复原。四档为 360 × 640、390 × 845、430 × 932、360 × 840。
- [完整包校验](package-check.json)与[轻量包校验](preview-check.json)记录 CRC、摘要及只读包内文件的浏览器检查。两包分别重放 152 个组合。微信与抖音真机性能、玩家试读与美术签收仍待安排。

在本目录使用已有 Node、Sharp、Canvas、JSZip、Playwright、Chrome、FFmpeg 与 ffprobe，按以下顺序复建。保留此前各批次源文件及相对路径。

```sh
node build.cjs
node runtime.cjs
node delivery.cjs
node masters.cjs
node proofs.cjs
node movie.cjs
node check.cjs
node pack.cjs
node preview.cjs
```

[制作计划](../../../../../docs/美术重制分批制作计划_v0.0.1.md) · [底景导出](build.cjs) · [绘制边界](runtime.cjs) · [图层绘制](draw.js) · [复核脚本](proofs.cjs) · [打包](pack.cjs)
