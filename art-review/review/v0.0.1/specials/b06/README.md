# 《驿站不慌》B06 主题场景拆层与交付

2026-12-13 · 美术制作规范 v0.0.1 · 微信与抖音竖屏独立校样 · 90 项待评审 · 未接入游戏

2026-12-14 · 主线 `b32d589`。第 99 关双列预置、抛锚与三波加速时机以[新版交互校样](../opening/README.md)为准。

[交叉复核](../cross/README.md)后，四档匹配手机视口默认原大显示。向下滑到画面下方点「缩览」可把更多控件收进同一屏。播放时点画面可暂停，切后台暂停回放。

[打开分层预览](index.html) · [轻量离线版](B06-preview-v0.0.1.zip) · [完整离线版](B06-v0.0.1.zip) · [90 项复核表](flow.csv) · [预览截图](proof/viewer.png)

**先从短屏双带检查商品辨识度。** 选 360 × 640 和「双带 · 六列满铺」，用试件菜单切换郁金香、花束和便当。点对位、落位、回执，对照列牌和包裹。单击图层按钮隐藏，再点恢复。「仅底景」保留固定家具及列牌。每日与解压场景的下拉框可以切换入口、暂停和结束卡，播放或拖动时间轴返回分拣。

![大促、鲜活、夜市和云仓](proof/themes.png)

## 范围和母稿

新增 44 份参考，电商大促 12、同城鲜活 12、超级云仓 8、解压三档 12。夜市潮玩和五种每日挑战另有 24 份已经计入 B13 第二阶段。本次在同一套分层预览内复核，原有 B13 交付保留。共 68 份源底图，22 段回放按画幅形成 88 个组合。场景与来源对应见[底图清单](resolution.csv)。

| 分层组 | 核对重点 | ORA 示例 |
|---|---|---|
| [四主题营业窗](proof/themes.png) | 胶带、薄荷篷、灯串、取货臂 | [大促](masters/promo-five.ora) · [鲜活](masters/fresh-twin.ora) · [夜市](masters/night-open.ora) · [云仓](masters/mega-arrival.ora) |
| [四列到双带](proof/shelves.png) | 货架与带身独立，商品回执对齐投放列 | [食品急件](masters/promo-dense.ora) · [下带饮品](masters/fresh-lower.ora) |
| [扫码与末关](proof/peak.png) | 揭示前不露答案，警报时背景静止 | [夜市扫码](masters/night-scan.ora) · [末关发货](masters/mega-finale.ora) |
| [每日挑战](proof/daily.png) | 暮色灯光、锁扣、磅秤和异常箱 | [加固](masters/modes-night_rush.ora) · [退货](masters/modes-return_storm.ora) |
| [解压三档与双带](proof/relax.png) | 社区、大促、云仓的三种节奏，双带警报 | [社区悠闲](masters/modes-easy.ora) · [双带鲜活](masters/modes-dual_turbo.ora) |
| [模式卡](proof/cards.png) | 遮罩、底板、插画、标题、按钮与提示分别查看 | [舒缓暂停](masters/modes-mild-pause.ora) · [轻快结束](masters/modes-brisk-end.ora) |

[母稿索引](masters/index.json)列出 24 份 780 × 1690 的 ORA，共 679 层。以 390 × 845 双倍输出，母稿为代表静帧。回放和层开关在 JS 中保留。原画幅有 360 × 640、390 × 845、430 × 932、360 × 840。[四档对照目录](proof/phones/)含每段各一张。原速短片为 [四主题 13.2 秒](proof/themes.mp4)、[每日挑战 17 秒](proof/daily.mp4)、[解压 10.2 秒](proof/relax.mp4)，均为 720 × 1280、30 fps、静音，见[视频回读](movie.json)。

## 商品与动效

[商品图录](proof/goods.png)和[图集坐标](goods.csv)列出 66 款、72 个位置。同城鲜活、夜市潮玩与超级云仓各 24 个位置，六款跨主题复用。按当前列数开放可用商品。第 6 项品类编号沿用清单预留。每日种子和日期沿用原离线样本，无线上活动含义。

沿用 [B12 营业节奏](../b12/compare/README.md)和原动作坐标。在原有匹配窗景复用 B12 局部动作，普通警报和低动效保持静景，急件减弱。退货风暴和模式页三档解压保留源稿静景。社区驿站落叶仍在 B12 的独立对照中。B06 不另造第五套社区动作。原版手动试拖入口见[电商大促](../../../../B06/v0.0.1/index.html)、[同城鲜活](../../../../B06/v0.0.1/fresh/market/index.html)、[夜市潮玩](../../../../B06/v0.0.1/night/index.html)、[超级云仓](../../../../B06/v0.0.1/mega/index.html)。

## 预算与验证

- [实际依赖](delivery.json)与[纹理明细](textures.csv)按 SHA-256 去重，共 468 张、17,106,212 字节。原底图只作对照。新拆 44 份逐张相加，静态底景解码 RGBA8 从 222,307,360 降至 163,904,500 字节，减少 26.3%。文件字节从 11,007,534 降至 8,325,686。其中 360 × 640 轻快模式单档分件文件多 4,906 字节，解码占用降低。
- [逐轨预算](budgets.csv)保留每轨全部选项的并集。实际分拣、低动效、入口、暂停和结束改用[分状态预算](../cross/modes.csv)。430 × 932 分拣最高为每日夜市 25.74 MiB，暂停卡最高为每日双带鲜活 31.94 MiB。包含一块双倍显示画布和已知局部缓冲，未计缓存和 GPU 副本。三条临界轨道不再预取环境补片。大促揭面从扫码起点 600 ms 退让，780 ms 时上窗归静，代表母稿少一层可见动作。
- [画面对照](verification.json)覆盖普通与低动效、一倍与双倍。基础 352 组与附加卡面 384 组合计 736 组。关闭营业动效后与原稿对比，最大单组 RGB 平均绝对差 1.87156／255，透明度和状态返回一致。另按 16 ms 步长补关键点，追踪 37,968 个时间样本的资源读取和粒子数。此项不测帧率。
- [商品复核](states.json)检查 576 次落位、列名和回执。[营业动效复核](wind.json)检查 216 组普通、低动效和落位对照，核对动效区域边界、临界警报静止与操作状态一致。 
- [Chrome 离线检查](browser.json)涵盖 88 个组合、560 次关键帧跳转、784 次商品选择和 96 次卡面切换。部分缩放截图在浏览器分块绘制时有 1 色阶差异。固定软件合成并关闭局部重绘后，56 次图层切换复原的截图逐像素一致。包内检查另行直接比较双倍画布像素。
- [完整包回读](package-check.json) · [轻量包回读](preview-check.json)。解压后直接打开 index.html。仅完整包包含母稿、四屏图、短片与预算。签收、真机耗时与实际内存仍待验收。

## 工程复建

保留原始目录位置及已有 Node、Canvas、Sharp、JSZip、Playwright、Chrome、FFmpeg 和 ffprobe。按以下顺序从本目录运行。按组导出母稿以释放画布。轻量包从已通过校验的完整包提取。

```sh
node build.cjs
node runtime.cjs
node --expose-gc delivery.cjs
node masters.cjs
node --expose-gc proofs.cjs
node --expose-gc movie.cjs
node check.cjs
node pack.cjs
node preview.cjs
```

[制作计划](../../../../../docs/美术重制分批制作计划_v0.0.1.md) · [底景绘制](build.cjs) · [动作分层](runtime.cjs) · [组合绘制](draw.js) · [母稿导出](masters.cjs) · [打包](pack.cjs)
