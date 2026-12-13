# 驿站不慌 · B07 第一组 · 章节选关

2026-12-12 · 美术制作规范 v0.0.1 · FLOW-01–03 已出样，待评审

[离线试按](index.html) · [14.2 秒原速视频](proofs/levels.mp4) · [章节门槛](proofs/gates.png) · [十章站牌](proofs/chapters.png) · [配送单、灰度与按压](proofs/states.png)

![首章、星夜大促与终章](proofs/overview.png)

## 从哪里开始看

- [首章进行中](index.html#route)有 14 枚星章。第 7 关立起小旗，点过关卡可试重选。翻到第二章，星章已够，还需要通过第 10 关。翻章不消耗星章。
- [第二章缺一星](index.html#gate)已通过第 10 关，累计 11 星，页脚显示本章需 12 星和仍缺 1 星。[刚好达标](index.html#exact)同样通过第 10 关，累计 12 星，只有第 11 关可以开始。
- [驿站之巅](index.html#final)比较第 98 和第 99 关，终章皇冠、关号、目标和回执各自占位。再看[满星重玩](index.html#perfect)，确认第 99 关的 S 章与三星不挤占目标分。

站牌两侧箭头切换章节。手机按原大展示，向上滑动可看下方评审选项。桌面可用 Tab 聚焦、空格或回车确认。点选关卡在原卡和页脚提示去向，返回也只显示目的地。按下后移出或触摸中断不提交。试排区可独立切换 S、A、B、C 与 0–3 星，不改变主画面记录。

## 四种手机窗口

每张图按原大排列 360 × 640、390 × 845、430 × 932、360 × 840，建议按 100% 查看。九个进度都是按规则构造的静态样例，彼此独立。

| 进度 | 原大图 | 主要复看点 |
|---|---|---|
| 初次开业 | [第 1 章](proofs/new.png) | 教学关和不可用的上章箭头 |
| 首章进行中 | [第 1 章](proofs/route.png) | 小旗、锁扣与成绩，关号与右联位置固定 |
| 还差一星 | [第 2 章](proofs/gate.png) | 章节未开、所需和缺少星数 |
| 刚好达标 | [第 2 章](proofs/exact.png) | 未通过上一关时的逐关锁定 |
| 双十一分拣 | [第 3 章](proofs/promo.png) | 大促章、品类分拣和冲分标签 |
| 同城急送 | [第 5 章](proofs/fresh.png) | 鲜活高窗和本章进度 |
| 星夜大促 | [第 7 章](proofs/night.png) | 夜市章、六位目标与三位秒数 |
| 第 99 关待挑战 | [第 10 章](proofs/final.png) | 通栏皇冠与当前标识，停止向后翻章 |
| 全关满星 | [第 10 章](proofs/perfect.png) | 累计 297 星，终章通栏回执 |

## 设计与源稿

- **FLOW-01 章节选关**　[环境分层](room/README.md)沿用 B02 的驿站与阿柴、B06 的四套主题窗景和五枚识别章。固定站牌下方的薄荷布告板展示五行配送单。[布局](source/layout.cjs)使用 B01 的手机窗口及两套胶囊位置。底栏常驻返回、进度或当前未开放原因。
- **FLOW-02 关卡卡片**　[分件绘制](source/skins.cjs)将柔软厚底、暖色纸面、回执联、切口和压痕分层。[13 份底板源稿](source/masters/)为基准屏三倍尺寸。[小旗、锁扣与皇冠](marks/README.md)随卡片状态组合，关号、类型、秒数和目标分由[画面绘制器](source/scene.js)排版。普通卡和终章通栏共用交互时序。
- **FLOW-03 成绩章**　[字母章与星章](awards/README.md)提供分层稿、透明手机图、灰阶和轮廓对照。空星保留透孔，评级和星数由独立字段绘制。现有[流程](../../../../assets/scripts/view/AppFlow.ts)只在通过时保存挑战成绩。未通过不会写成 C 级记录。独立的「未过」配送单与 C 级零星是组件校样，只在状态图和成绩试排里查看。
- **光照与文字**　翻章和返回键沿左上边缘受光，去掉白色点状反光。配送单只在切角处补暖光，保留中央的干净纸面。主字、辅助字和锁定文字分别使用规范的深咖、可可棕和轨道蓝灰。
- **资源组织**　合计 23 个 ORA、104 层，另保留可重建源代码。[四档图集](source/atlas.json)共 246,014 字节，每档 13 个底板，最大边 1,600 像素。每件 4 像素外沿中，内侧 2 像素复制边色及透明度，外侧 2 像素保留透明。切片坐标不变，相邻分件间距至少 8 像素。见 [B09 图集复测和对照图](../../../review/v0.0.1/specials/b09-atlas/README.md)。20 张 2× 预览底图、整屏校样和 HTML 仅作合成与审稿，不能据此估算小游戏包体。

## 已核对的范围

1. [数据构建](source/data.cjs)读取[关卡目标](../../../../assets/scripts/core/levels.ts)、[章节分类](../../../../assets/scripts/core/categories.ts)和章名，借用[解锁函数](../../../../assets/scripts/platform/storage.ts)计算九套样例。只在内存中传入构造记录，未加载玩家存档。
2. [布局和画面检查](checks/scenes.json)覆盖九种进度、十章和四档尺寸，共 360 个页面组合、3,564 个卡片实例，检查了 912 组常规与减弱动效对照。各档独立热区不小于 48 × 48，相邻间距不小于 10 逻辑像素。交叉试排 16 种字母与星数组合。
3. [Chrome 离线触摸检查](checks/viewer.json)含四档 556 组模拟触摸，其中 396 次为满星进度逐关试按，另有 72 次连续翻章、24 次禁用试按，以及取消和移出再移回。桌面检查九个入口、键盘确认和提示过期。触点释放立即决定结果，按下约 70 ms，回弹 110 ms，站牌翻页 220 ms，减弱动效改用静态描边。
4. [导出回读](checks/video.json)核对九张四屏图的 36 个原大视口，视频为 1920 × 1080、60 fps、852 帧，抽检 15 帧。未接入正式游戏，未验证微信或抖音真机的安全区、低端机帧率及手指遮挡。活动页面上的点击只供试按，完整转场和结算仍由后续批次处理。

## 重建

使用项目现有 Node 环境、Canvas、sharp、JSZip、Playwright、Chrome、FFmpeg 和 ffprobe。按 [room](room/README.md)、[marks](marks/README.md)、[awards](awards/README.md) 的说明重建分件后，在本目录执行以下命令。

```powershell
node source/data.cjs
node source/plates.cjs
node source/skins.cjs
node source/render.cjs
node source/overview.cjs
node source/proofs.cjs
node source/check-scenes.cjs
node source/check-viewer.cjs
```

[返回 B07](../README.md) · [分批制作计划](../../../../docs/美术重制分批制作计划_v0.0.1.md) · [逐项校对](../../../review/v0.0.1/alignment/items.md)

