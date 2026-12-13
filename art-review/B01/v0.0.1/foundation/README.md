# 驿站不慌 · B01 通用美术补全 v0.0.1

2026-12-12 · 微信／抖音手机竖屏 · 新增稿待评审 · 未接入游戏

[打开离线预览](index.html)　[任务四屏](task.png)　[局内四屏](play.png)　[暂停四屏](pause.png)　[控件与徽记](components.png)　[图标与色板](icons/proof.png)　[材质与光影](lighting/proof.png)

[首轮通过的四件](../mobile/README.md)保持原稿。此次补齐剩余九项，并补做 BASE-05 次按钮和 BASE-12 台面。B01 的 13 行均已有样稿。主按钮与货架已获确认，两项新增配套件单独待评。清单和主计划分别见[资源追踪](../../../../docs/美术重制资源清单_v0.0.1.csv)和[批次进度](../../../../docs/美术重制分批制作计划_v0.0.1.md)。

## 如何看四屏

离线页可单文件打开，嵌有 2× WebP。可切换任务、局内、暂停，独立显示安全区、平台占位、热区和灰度。四种匹配的手机窗口默认原大显示。上滑访问工具，关闭「原大 1×」进行缩览，缩览不作命中尺寸依据。看细节和透明边缘请用 PNG。

| 竖屏窗口 | 任务卡片 | 局内读数与提示 | 暂停弹窗 | 关注点 |
|---|---|---|---|---|
| 短屏 360 × 640 | [1×](screens/task/360x640.png) · [3×](hd/task/360x640.png) | [1×](screens/play/360x640.png) · [3×](hd/play/360x640.png) | [1×](screens/pause/360x640.png) · [3×](hd/pause/360x640.png) | 三行任务与进度同屏，主操作留在手势区上方 |
| 基准屏 390 × 845 | [1×](screens/task/390x845.png) · [3×](hd/task/390x845.png) | [1×](screens/play/390x845.png) · [3×](hd/play/390x845.png) | [1×](screens/pause/390x845.png) · [3×](hd/pause/390x845.png) | 深咖字、薄荷次按钮、主操作与飞翼徽记的层次 |
| 宽屏 430 × 932 | [1×](screens/task/430x932.png) · [3×](hd/task/430x932.png) | [1×](screens/play/430x932.png) · [3×](hd/play/430x932.png) | [1×](screens/pause/430x932.png) · [3×](hd/pause/430x932.png) | 分隔线、两端圆角、边缘列和弹窗热区 |
| 长屏 360 × 840 | [1×](screens/task/360x840.png) · [3×](hd/task/360x840.png) | [1×](screens/play/360x840.png) · [3×](hd/play/360x840.png) | [1×](screens/pause/360x840.png) · [3×](hd/pause/360x840.png) | 窗景延展、读数避让胶囊、柜台接触位置 |

[独立按钮层](../source/contact.js)可试按任务页返回、领取、签到、局内暂停与暂停页三项操作。暂停和继续可切换页面，其余只提示名称。按钮文字、图标、红点同时移动，固定热区不缩小。低动效原位描边，拖出即取消。四屏局部见[模拟触摸截取](../feedback.png)。

三个画面用于共用组件的组合评审。任务名称取自[每日任务配置](../../../../assets/scripts/core/meta.ts)，暂停按钮沿用[挑战暂停流程](../../../../assets/scripts/view/PauseOverlay.ts)。局内用第 2 关三列构图观察读数、徽标、悬浮影和气泡。任务进度、分数和剩余时间为示例值。场景复用上一轮展示底景，实际奖励、完整菜单、传送带、道具和页面流程按所属批次制作。本轮没有改变关卡或触控逻辑。

## 本次资源

| 编号 | 新增内容 | 可编辑文件与检查图 |
|---|---|---|
| BASE-01 | 奶油陶、薄荷边、浅木、蜜橙纸箱、封带与面单，左上主光与日夜对照 | [镜头与光照](lighting/README.md) · [日夜小样](lighting/mobile.png) |
| BASE-02 | 首页与局内参考内容框，独立场景与安全层，三份 1080 × 2340 分层模板 | [首页 SVG](templates/home.svg) · [局内 SVG](templates/sorting.svg) · [布局示意](templates/frames.png) |
| BASE-03 | 15 种基础色、6 种列色，7 种状态符号与 2 枚反白变体 | [色板](icons/palette.json) · [路径](icons/shapes.cjs) |
| BASE-04 | 标题、正文、角标、片区字，等宽得分、计时、倍率和进度读数 | [字号与字宽](source/type.json) · [试读图](details/typography.png) |
| BASE-05 配套 | 次按钮抬起、按下、选中、禁用、等待五态。共用固定区域，选中配实勾，禁用写明原因 | [五态与进度](details/widgets.png) · [生成源稿](source/kit.cjs) |
| BASE-06 | 纸卡、薄荷框、木牌、胶囊、标签、分隔条、独立投影、铆钉 | [组件](png) · [九宫格参数](source/components.json) |
| BASE-07 | 遮罩、消息条、气泡及可换向尾部、角标、红点、数量圆标、进度槽与填充 | [独立 PNG](png) · [组合校样](details/widgets.png) |
| BASE-08 | 翻页、返回、关闭、重试、视频、双倍、领取和已领取共 9 枚 | [状态和导航说明](icons/README.md) · [24 像素试读](icons/proof.png) |
| BASE-10 | 飞翼包裹、奶油爪印、章面蒙版与印章图形。完整印章留给发货，动作与时间轴归 B04 | [品牌小样](details/brand.png) · [飞翼原图](source/winged_parcel.png) · [浮雕路径](source/kit.cjs) |
| BASE-12 配套 | 木质台面可横向续接，整条或顶面加前沿二选一 | [台面](lighting/png/counter.png) · [拼片源稿](lighting/source/parts.cjs) |
| BASE-13 | 贴地短影、悬浮影、脚边高光、远景暗角。拿起时软影替换接触影 | [光影组件](lighting/png) · [校样](lighting/proof.png) |

### 分层与尺寸

- 三份 OpenRaster 文件分别为[任务卡片](templates/task.ora)、[局内提示](templates/play.ora)和[暂停弹窗](templates/pause.ora)。可切换画面分组，每份额外保留 5 个默认隐藏的视口、安全区、微信菜单、抖音菜单和热区图层。文字在 ORA 中为栅格校样，更换文案请改[排版源稿](source/layout.cjs)。[模板坐标](templates/coordinates.json)采用 360 × 780 逻辑单位，乘 3 对应设计画布。
- 两份 SVG 另有可开关的图层和内容位置，保留首页三模式与四入口、分拣来件与下方设备区。[预留矩形](templates/slots.json)供后续拼装，画框内色块只标示布局。
- [四档布局数据](source/windows.json)的坐标从左上角起算，矩形按 x、y、宽、高。短、基准、宽、长屏的顶／底占位分别是 28／20、48／34、54／34、37／28。微信与抖音胶囊示意分别为 90 × 32、102 × 34。暂用保守假设，实际位置等接入后从宿主窗口取值。
- 字体按 Noto Sans SC、Microsoft YaHei、设备系统黑体回退。本次仅在本机排版，无字体文件随包分发。数字逐位落在固定宽度单元中，正文 14、辅助 12、主操作至少 16 逻辑像素。六列密排与移动来件可对照[已确认的双带预览](../mobile/index.html)。
- [逐件清单](inventory.json)登记了 PNG 的导出尺寸、用途编号、建议显示宽、归一化锚点、文件与解码体积。透明边距按左、上、右、下排列，阈值 Alpha ≥ 8/255。品牌符号与图标等比缩放，保留整个轮廓。可变宽控件按 [slice](source/components.json) 保护四边，先拼好面板再投一次阴影。文字、状态图形、进度和数量都与底板分离。

### 来源与验证

- 按[手机规范](../../../../docs/美术制作规范_v0.0.1.md#手机优先)与已确认的[图 01](../../../../docs/美术预览/v0.0.1/01-游戏首页.png)、[图 02](../../../../docs/美术预览/v0.0.1/02-局内分拣.png)制作。飞翼包裹由内置 imagegen 参照图 01 独立生成，保留[提示词](source/winged_parcel_prompt.txt)和透明原图。其余组件使用本地可编辑绘制脚本与已确认母版。
- 26 张控件及徽记、18 张图标、7 张材质与光影组件，共 **51 张 PNG**，合计 2,785,960 字节。全量同时解码 RGBA8 约 12.87 MiB，台面去除重复分片后约 12.40 MiB。只统计本次独立导出件，未含上一轮母版、引擎、图集扩边和评审图。不能直接按此估算游戏包体，正式接入还需裁减重复状态、核定分包与压缩。
- [文件检查](source/check.cjs)回读了 24 张整屏 PNG、3 份 ORA、51 张组件文件。三份 ORA 可见层重组后与内嵌合成图逐像素一致。四档三画面共 40 个示意区域，最小 48 × 48，均避开模拟菜单和上下安全区。柜体按整列标注。另完成离线 Chrome 12 种画面组合、原大、灰度、两端占位和重置检查。另按四屏逐个复查 28 个按钮实例的试按与取消，12 个柜列仅作标注。未做游戏拖拽、性能、正式包体或真机验收。
- 拥有本机现成 Node、中文字体、`@napi-rs/canvas`、`sharp`、`jszip`、`pngjs` 时，可在此目录按顺序运行 `node source/layout.cjs`、`node source/details.cjs`、`node source/frames.cjs`、`node source/check.cjs`。重建会覆盖评审导出。仅更新 HTML 时可执行 `node source/layout.cjs --viewer`，模拟触摸检查用 `node ../source/check-contact.cjs`。图标和木纹的独立重建分别见 [icons](icons/README.md) 和 [lighting](lighting/README.md)。

