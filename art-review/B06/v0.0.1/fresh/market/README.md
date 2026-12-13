# 《驿站不慌》B06b · 同城鲜活

2026-12-12 · v0.0.1 · 第 41–60 关 · 31 项已出样，待评审

[手机试拖与回放](index.html) · [三场原速视频](proofs/fresh.mp4) · [六类全图](proofs/overview.png) · [短屏三场](proofs/stages.png) · [最小尺寸对照](proofs/gray.png)

![六种挂牌与二十四件单品](proofs/overview.png)

### 建议先看

在手机上用 1× 观察，点左上「缩览」可换场景、画幅、商品和回放速度。白角仅用来指出可拖的试件。松手前只显示落点轮廓，错列显示叉并断连击，拖出取消保留连击，重抓后可再投。按「看回放」观察原速移动，打开「低动效」对比。试拖一次定格一件，底栏和设备只作构图参考。

| 原大画幅 | 重点 |
|---|---|
| [第 42 关 · 单带五列](proofs/single.png) | 试拖龙虾补齐生鲜列，确认最后一格、封箱和发货签的顺序。改选别类，比较普通入柜。 |
| [第 51 关 · 双带五列](proofs/lower.png) | 从下带抓起果汁盒。经过柜头时挂牌在前，停在接缝上时商品让开类名。 |
| [第 56 关 · 双带六列](proofs/twin.png) | 换选全部 24 件。下带并排对照玫瑰与向日葵，上带比较牛角包、饺子和便当。 |
| [灰阶](proofs/monochrome.png) · [临界警报](proofs/pressure.png) | 六列最窄时先看类名、花盘、褶边，再看仅余 9 秒、已漏两件时的仪表与抓取位置。 |

### 源稿与复用

本次新增 ENV-02、CAT-07–12 和 20 件单品。四件[先导](../README.md)沿用原稿。B06a 的箱体、前五列底板和纸边继续复用，第六列补杏色底板和纸边。环境中的花束和保温箱留在上窗，工作区仅放可辨认的面单。类名由预览实时绘制，单品不带文字。

- [窗景分层稿](source/window.ora)为 1080 × 2340，木柜、社区街道、配送窗、薄荷篷、花束与保温箱共五层。[窗景构图](source/window.cjs)按画幅调整。陈设有独立的[花束](signs/source/posy.ora)、[保温箱](signs/source/cooler.ora)与[配送车](signs/source/rider.ora)。
- 柜头分开绘制[图标](source/emblems.cjs)、底板和[类名](source/sign.js)。[装配记录](source/parts.json)列出源图和坐标。[母版](packages/)宽 360 高 321，图形框 184 × 184，带上锚点居中，柜内锚点在底边中央。
- 单品和挂牌主图均可编辑，512 × 512 母版、144 × 144 手机分件。[手机图集](mobile/fresh.webp)及[坐标](mobile/atlas.json)含 24 个包裹、6 个图标、6 块底板。1024 × 1024 无损 WebP 共 637,604 字节。每边 4 px 留量，内侧 2 px 做边缘扩展。独立校样会同时内嵌三关共 12 张场景底图，其体积不作小游戏包体依据。

| 挂牌源稿 | 单品 | 辨识依据 |
|---|---|---|
| [生鲜](signs/source/chilled.ora) | [龙虾、鲜鱼、牛排、草莓](pantry/compare.png) | 双钳卷尾、扇尾、脂边、叶萼 |
| [饮品](signs/source/sip.ora) | [奶茶、咖啡、果汁、茗茶](pantry/README.md) | 珍珠、杯把、折角盒、无柄盏 |
| [医药](signs/source/kit.ora) | [胶囊、创可贴、体温计、药剂](care/README.md) | 斜向双色、方垫、反向红刻度、量杯 |
| [鲜花](signs/source/floral.ora) | [玫瑰、向日葵、郁金香、花束](care/compare.png) | 卷瓣、放射花盘、三尖冠、束口纸 |
| [烘焙](signs/source/oven.ora) | [蛋糕、牛角包、甜甜圈、杯糕](kitchen/README.md) | 切面、弯角、圆孔、波纹托 |
| [热食](signs/source/hot.ora) | [拉面、饺子、披萨、便当](kitchen/sizes.png) | 筷子、褶边、三角切片、分格饭盒 |

### 复核记录

- [关卡对照](checks/levels.json)只读核对 20 关分类和布局。第 41–50 关单带五列，第 51–55 关双带五列，第 56–60 关双带六列。试件顺序、初始库存与仪表读数由校样设定。仅用于展示美术反馈。
- [绘制检查](checks/scenes.json)覆盖 360×640、390×845、430×932、360×840，三场共 256 种商品与画幅组合，4,096 个画面、2,048 组普通与低动效状态对照。最小列宽 55.28、类名字号 14、类图框 15.60、带上箱宽 40、柜内箱宽 35.67、柜内单品框宽 18.23，单位为逻辑像素。已检查图集 45,744 个扩边像素及挂牌与环境共 78 个图层的合成结果。商品分层校验另见各分组。
- 试拖定格时，错列仅断连，原件在原进度回带。首次取消才回退带程的 20%，再次取消不重复回退。拖动中切换系统减弱动效会撤销本次手势，旧触点松开不再投放。
- [桌面 Chrome 离线触摸模拟](checks/viewer.json)共 448 组手势，包括 316 次成功投放、60 次取消、48 次错列和 8 次跨带误触检查。取消含 12 次系统动效切换，成功含逐件分拣 256 次和 12 次连续错列后直接改投。另查 60 次节点跳转、48 个计时边界。[原大图与视频](proofs/exports.json)逐像素回读 12 屏，视频 1920×1080、60 fps、384 帧，含两个 3.2 秒片段。
- 尚未接入游戏。微信、抖音胶囊为模拟占位，未测真机帧率、随机来件和真实玩家辨识率。评审优先看玫瑰与向日葵、牛角包与饺子，另对比果汁盒与奶茶的轮廓。

### 重建

使用项目已有 Node、Canvas、sharp、jszip、Playwright、Chrome、FFmpeg 和 ffprobe。保留 B01–B05、大促及四件先导资源。商品改稿后先按各分组 README 重建分件，再在本目录运行。

```powershell
node source/emblems.cjs
node source/window.cjs
node source/parts.cjs
node source/plates.cjs
node source/render.cjs
node source/overview.cjs
node source/proofs.cjs
node source/check-scenes.cjs
node source/check-viewer.cjs
```
