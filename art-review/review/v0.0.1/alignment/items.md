# 逐项校对记录

2026-12-12 · [返回本轮结论](README.md) · [筛选表](items.csv) · [文件像素和透明边距](files.csv) · [逻辑热区](targets.csv) · [包裹与货架](parcels.csv)

每行对应主清单一项。默认尺寸单位为手机逻辑像素，母版、导出、画布与纹理使用文件像素。制作状态沿用清单，含待评配套件的两项单独注明。校对范围限独立预览。

## B01

| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |
|---|---|---|---|
| BASE-01 · [材质与镜头基准](../../../../art-review/B01/v0.0.1/foundation/lighting/source/proof.cjs)<br>待评审 | 核对左上主光下的六种材质，日夜同幅 1170×720，面单和阿柴保持白色。 | 保留同镜头与锚点，夜灯只改环境光，核心识别色不受影响。 | [查看](../../../../art-review/B01/v0.0.1/foundation/lighting/proof.png) |
| BASE-02 · [画布与分层模板](../../../../art-review/B01/v0.0.1/foundation/source/layout.cjs)<br>待评审 | 回读 3 份 1080×2340 分层模板，合成零差异。四档 40 个示意区避开上下安全区及两端菜单。 | 匹配四档窗口时首屏原大显示，工具置于画面下方，缩览与原大分开核对。 | [查看](../../../../art-review/B01/v0.0.1/foundation/inventory.json) |
| BASE-03 · [色板与状态符号](../../../../art-review/B01/v0.0.1/foundation/icons/shapes.cjs)<br>待评审 | 核对 15 个基础色、6 个片区色、7 种状态图形和 2 个反白变体。 | 片区保留字形，确认、错误、锁定与等待各有独立符号，灰度下仍能区分。 | [查看](../../../../art-review/B01/v0.0.1/foundation/icons/proof.png) |
| BASE-04 · [文字和数值样式](../../../../art-review/B01/v0.0.1/foundation/source/type.json)<br>待评审 | 核对正文 14、辅助 12、操作 19、倒计时 19，分数与计时数字每位宽 0.617 em。 | 保留等宽数格和系统字体回退，原大时不再随工具栏高度缩字。 | [查看](../../../../art-review/B01/v0.0.1/foundation/source/type.json) |
| BASE-05 · [圆角按钮](../../../../art-review/B01/v0.0.1/source/base_05_button.ora)<br>待评审，仅配套件 | 四档主按钮 255×67 至 328×86，领取 96×48 起，暂停页主次按钮另有固定热区。 | 将文字、图标、红点与底板一起独立。约 70 ms 压下、110 ms 回位，拖出不提交，低动效改原位内沿。 | [查看](../../../../art-review/B01/v0.0.1/feedback.png) |
| BASE-06 · [挂牌与卡片](../../../../art-review/B01/v0.0.1/foundation/source/kit.cjs)<br>待评审 | 核对夹板、纸卡、木牌、胶囊、分隔与铆钉。短屏任务保留 3 行和进度，签到热区 257.76×54。 | 保留原九宫格和接触影，移出可操作层，按按钮时夹板、文字与进度保持原位。 | [查看](../../../../art-review/B01/v0.0.1/foundation/screens/task/360x640.png) |
| BASE-07 · [提示和层级](../../../../art-review/B01/v0.0.1/foundation/source/kit.cjs)<br>待评审 | 复查提示层、角标、红点与 0/15、8/15、15/15 三档进度。 | 领取红点随控件按下，暂停与继续互切，遮罩后方无可提交的按钮。单次试按仅给一次结果。 | [查看](../../../../art-review/B01/v0.0.1/foundation/index.html) |
| BASE-08 · [导航符号](../../../../art-review/B01/v0.0.1/foundation/icons/shapes.cjs)<br>待评审 | 9 枚导航和奖励图标按 24×24 试读。任务返回和局内暂停热区至少 48×48。 | 图标保留轮廓，实际热区改为固定矩形。返回只提示，暂停可切换，离开原区域不触发。 | [查看](../../../../art-review/B01/v0.0.1/foundation/icons/proof.png) |
| BASE-09 · [阿柴统一造型](../../../../art-review/B01/v0.0.1/source/base_09_achai.ora)<br>美术通过 | 核对已确认的抱箱与探头轮廓。四屏抱箱头宽 87 至 175，短屏双带收起角色。 | 保留原白斑、帽徽和爪部，保持抱箱比例，密排时优先保住货架和操作区。 | [查看](../../../../art-review/B01/v0.0.1/mobile/overview.png) |
| BASE-10 · [爪印和飞翼包裹](../../../../art-review/B01/v0.0.1/foundation/source/kit.cjs)<br>待评审 | 核对飞翼箱、奶油爪印与印章轮廓在深浅底的缩小结果，暂停页飞翼宽 104 起。 | 保留品牌标识和发货印章的区分，暂停弹窗不叠发货动作。 | [查看](../../../../art-review/B01/v0.0.1/foundation/details/brand.png) |
| BASE-11 · [普通纸箱](../../../../art-review/B01/v0.0.1/source/base_11_box.ora)<br>美术通过 | 双带箱宽 40 至 47.67，入柜 35.67 至 42.67，另查条码与六区大字。 | 保留小尺寸净面，低动效默认停止双带来件，支持手动播放与暂停。 | [查看](../../../../art-review/B01/v0.0.1/mobile/detail.png) |
| BASE-12 · [货架与柜台拼件](../../../../art-review/B01/v0.0.1/source/base_12_shelf.ora)<br>待评审，仅配套件 | 六列整列宽 54.44 至 65.03，台面 864×144，顶面高 100、前沿高 44。 | 核对台面拼缝和首末列后保留原图，热区按列标示，与独立按钮分开。 | [查看](../../../../art-review/B01/v0.0.1/mobile/dense.png) |
| BASE-13 · [光影与接触](../../../../art-review/B01/v0.0.1/foundation/lighting/source/parts.cjs)<br>待评审 | 短影 512×96、悬浮影 512×128，峰值不透明度分别 171/255、91/255。 | 保留贴地与悬浮影互换。按钮投影跟随完整按钮，避免静态底图留下第二层阴影。 | [查看](../../../../art-review/B01/v0.0.1/foundation/lighting/mobile.png) |

## B02

| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |
|---|---|---|---|
| HOME-01 · [门外街景](../../../../art-review/B02/v0.0.1/source/art/street.png)<br>待评审 | 核对 1254×1254 街景与叶片、花藤的四屏裁幅。长屏延展天空和街景净空。 | 保留远景层次和主体比例，匹配手机首屏回到原大，工具不压住画面。 | [查看](../../../../art-review/B02/v0.0.1/overview.png) |
| HOME-02 · [薄荷配送三轮车](../../../../art-review/B02/v0.0.1/source/atlas.cjs)<br>待评审 | 近车 483×438、远车 192×174，车身、车轮、货斗与车标均有独立可见像素。 | 保留远近两档、原车色和爪印，不放大远景与主角争抢视线。 | [查看](../../../../art-review/B02/v0.0.1/edges.png) |
| HOME-03 · [门店立面](../../../../art-review/B02/v0.0.1/source/art/frontage.png)<br>待评审 | 核对条纹雨篷 1243×202 和内架 1489×961，短屏雨篷宽约 340.2。 | 木柱、雨篷和前沿留在独立层，耳部和店招字面在四档中未互挡。 | [查看](../../../../art-review/B02/v0.0.1/edges.png) |
| HOME-04 · [驿站不慌店招](../../../../art-review/B02/v0.0.1/source/atlas.cjs)<br>待评审 | 店招母版 1075×305，四字均有独立图层和可见像素，短屏显示宽 239.4。 | 保留既有字形和飞翼徽记，避免被工具区挤小，启动后直接按原大试读。 | [查看](../../../../art-review/B02/v0.0.1/source/inventory.json) |
| HOME-05 · [店铺内景与前台](../../../../art-review/B02/v0.0.1/source/home.cjs)<br>待评审 | 短屏前台台面起点 y=329，模式卡从 y=360 开始，开始按钮从 y=468 开始。 | 保留柜台、按钮、前沿三层关系，按住按钮只动其本体。 | [查看](../../../../art-review/B02/v0.0.1/screens/360x640.png) |
| HOME-06 · [日常小物](../../../../art-review/B02/v0.0.1/tokens/source/slice.cjs)<br>待评审 | 雏菊 282×325、胶带座 322×266，浅底 52 与 24、深底 24 试读。 | 保留桌面陈设的独立透明件，不做成可点控件，避免与模式和道具混淆。 | [查看](../../../../art-review/B02/v0.0.1/tokens/proof.png) |
| HOME-07 · [抱箱阿柴](../../../../art-review/B02/v0.0.1/actor/source/build.cjs)<br>待评审 | 抱箱阿柴由 9 件组装，四屏绘制宽约 180.28 至 300.26，核对爪尖、条码和脚影。 | 单弧闭眼，先看纸箱再收爪。箱体绕左下角轻抬，落稳后卷尾跟随。325 帧中 975 条扫描线均保留 13 根条码。 | [查看](../../../../art-review/B02/v0.0.1/actor/motion.png) |
| HOME-08 · [资源栏](../../../../art-review/B02/v0.0.1/source/home.cjs)<br>待评审 | 检查常规、零值、大数和三枚资源图标，短屏胶囊高 25，四档距模拟菜单最近 8、8、8、14。 | 维持数值字号与招牌位置，单独下移资源条。保留微信、抖音真机复核项。 | [查看](../../../../art-review/B02/v0.0.1/states/large.png) |
| HOME-09 · [模式入口](../../../../art-review/B02/v0.0.1/source/home.cjs)<br>待评审 | 短屏三张模式卡各 106×77，卡间距 9，切换挑战、每日名次或种子、解压。 | 修正透明热区四角与矩形标注不一致，拖出及时释放捕获，第二触点不替首触提交。 | [查看](../../../../art-review/B02/v0.0.1/feedback.png) |
| HOME-10 · [开始分拣](../../../../art-review/B02/v0.0.1/source/home.cjs)<br>待评审 | 开始按钮 270.72×57 至 323.36×81.22，三种去向分别为选关、今日榜、直接解压。 | 匹配四档时默认原大，消除工具区缩小主按钮的问题。保持短按补帧、取消和低动效描边。 | [查看](../../../../art-review/B02/v0.0.1/source/press-checks.json) |
| HOME-11 · [底部四入口](../../../../art-review/B02/v0.0.1/tokens/source/slice.cjs)<br>待评审 | 短屏四入口各 79×62，间隔 9，复查红点开关、图鉴数量、文字和图标同步按压。 | 统一固定直角命中边界，按住后切页或改尺寸撤销旧输入，保留底栏原位置。 | [查看](../../../../art-review/B02/v0.0.1/feedback.png) |
| HOME-12 · [首页整屏复原](../../../../art-review/B02/v0.0.1/source/home.ora)<br>待评审 | 回读 28 层首页母版，18 层可见，合成一致。四档各 8 个热区，启动显示矩形匹配整屏。 | 四档手机首屏原大完整显示，可向上滑到缩览及试读工具，桌面保留适应窗口。 | [查看](../../../../art-review/B02/v0.0.1/source/native-checks.json) |
| HOME-13 · [首页待机](../../../../art-review/B02/v0.0.1/actor/idle.js)<br>待评审 | 核对 10.8 秒的眨眼、耳动、扶箱和叶影，离线页检查暂停、播放和系统减少动态偏好。 | 保留独立叶影及角色时钟，低动效固定姿态，按钮沿用原位反馈，不重新生成已认可动作。 | [查看](../../../../art-review/B02/v0.0.1/actor/idle.js) |

## B03

| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |
|---|---|---|---|
| PLAY-01 · [社区工作台](../../../../art-review/B03/v0.0.1/source/bench.cjs)<br>待评审 | 三关四屏的街景、气窗、柜台和底部前檐，3 份 1080 × 2340 母版均有 16 层，重合成像素与默认可见层一致。 | 保留浅木和窗景的明暗层次。双带关的花束、配送车移至上方气窗，与 B06b 共用薄荷篷及六个图文牌。 | [查看](../../../../art-review/B03/v0.0.1/levels.png) |
| PLAY-02 · [单带与进出口](../../../../art-review/B03/v0.0.1/source/atlas.cjs)<br>待评审 | 核对单带入口罩、左侧缺口和运动方向。360 宽单带箱宽 53，轨道两端各保留 207 个母图像素。 | 修复运行试拖时只有箱子在移动的问题。沿用原带面和滚轮，复用 B04 的带身绘制，抓件、停带和回带时两者同步冻结。 | [查看](../../../../art-review/B03/v0.0.1/index.html) |
| PLAY-03 · [双带布局](../../../../art-review/B03/v0.0.1/source/motion.cjs)<br>待评审 | 第 56 关短屏上下带间距 54，最近跨带中心距 66.71，抓取直径 62.67。双带四屏共检查 34,560 个几何点。 | 下带留影变宽变淡，消除回位途中循环跳到另一端的风险。原速片中的倾斜收至 4°，松手取消约 130 ms 回原带。 | [查看](../../../../art-review/B03/v0.0.1/double.mp4) |
| PLAY-04 · [可变货架](../../../../art-review/B03/v0.0.1/shelf/draw.cjs)<br>待评审 | 2–6 列、3–6 格五种空间共 100 种排布，最窄柜内箱宽 35.67，整列接收宽 55.28。 | 保留从下往上的堆放、无投放功能的装饰抽屉和整列判定。拖至六列柜时缩小手中件，避免越过窄格边缘。 | [查看](../../../../art-review/B03/v0.0.1/shelf/inventory.json) |
| PLAY-05 · [挂牌与彩边面单](../../../../art-review/B03/v0.0.1/shelf/draw.cjs)<br>待评审 | 六色挂牌、常规面单、紧凑面单共 18 件。挂牌 408 × 150，面单为 152 × 120 和 120 × 96。 | 保留列色、白面与图形三重线索。最窄格用商品轮廓区分，按实际宽度使用紧凑面单。 | [查看](../../../../art-review/B03/v0.0.1/shelf/short.png) |
| PLAY-06 · [片区字组](../../../../art-review/B03/v0.0.1/shelf/draw.cjs)<br>待评审 | 东、西、南、北、中、郊的单字及区名，52 和 36 逻辑像素两档对照。 | 保留深咖圆头笔画和大字居中。中、郊只校验字形，未加入主线关卡。 | [查看](../../../../art-review/B03/v0.0.1/shelf/proof.png) |
| PLAY-07 · [货架状态层](../../../../art-review/B03/v0.0.1/shelf/draw.cjs)<br>待评审 | 核对八种格位状态，第 56 关四屏共 16 处检查列名和落点四边像素，悬停无勾叉。 | 修复停在列牌交界时面单被截住的问题。保留触点判列，停稳后让面单避开列牌。放错时明确提示正确目的地。 | [查看](../../../../art-review/B03/v0.0.1/drag-feedback.png) |
| PLAY-08 · [顶部仪表](../../../../art-review/B03/v0.0.1/hud/draw.cjs)<br>待评审 | 挑战、每日无尽与解压三种仪表，四档各 8 个样例。另核对 48 × 48 播放键、6 位分数和 10 秒警戒。 | 试拖中原暂停键现在可以停带与恢复。沿用 B04 的 70 ms 按下、110 ms 回弹和低动效内沿，拖出、触摸取消不提交。 | [查看](../../../../art-review/B03/v0.0.1/source/drag-checks.json) |
| PLAY-09 · [底部工作区](../../../../art-review/B03/v0.0.1/source/bench.cjs)<br>待评审 | 工作区无设备、仅秤、仅异常箱、双设备和解压共 5 个版式。短屏双设备每块 150 × 46，左右相隔 20。 | 保留先留出投放区再布景的次序。双设备移除阿柴和摆件，解压隐藏道具。复用 B05 两台设备的空闲姿态。 | [查看](../../../../art-review/B03/v0.0.1/workbench.png) |
| PLAY-10 · [值班阿柴](../../../../art-review/B03/v0.0.1/actor/source/build.cjs)<br>待评审 | 值班阿柴趴台、简化半身和头像各两种视线，原稿依次为 900 × 799、390 × 346、240 × 186。 | 深浅底校样中帽徽和白脸轮廓清晰，保留紧凑版收尾巴、缩小围裙细节的处理。 | [查看](../../../../art-review/B03/v0.0.1/actor/proof.png) |
| PLAY-11 · [爪印发货章](../../../../art-review/B03/v0.0.1/actor/source/stamp.cjs)<br>待评审 | 原章 294 × 424，红柄 184 × 234，木章身 294 × 212，另查 300 × 260 落印和独立投影。 | 保留常驻章与 B04 压章共用的轮廓。普通悬停和错放不盖章。 | [查看](../../../../art-review/B03/v0.0.1/actor/inventory.json) |
| PLAY-12 · [喘息](../../../../art-review/B03/v0.0.1/source/art/props.png)<br>待评审 | 沙漏透明件 288 × 385，浅蓝卡初始 2 次，使用中示例上方剩 1 次、下方停带 8 秒。 | 沙漏剪影和独立暂停键区分清楚，保留玻璃与盖的亮暗关系。仅检查图标和状态排版。 | [查看](../../../../art-review/B03/v0.0.1/tools.png) |
| PLAY-13 · [清仓](../../../../art-review/B03/v0.0.1/source/art/props.png)<br>待评审 | 封箱器与纸箱透明件 367 × 367，初始 1 次，待选列仍显示 1 次。 | 保留桃橙卡和胶带座，状态文案提示选列，避免提前表现已消耗或丢弃。 | [查看](../../../../art-review/B03/v0.0.1/source/dock.json) |
| PLAY-14 · [帮手](../../../../art-review/B03/v0.0.1/source/atlas.cjs)<br>待评审 | 帮手 445 × 336，机身、左右旋翼、左右夹爪共 5 层，可见像素重合成一致。 | 保留低位夹爪和脸屏。初始 2 次，工作示例 1 次库存与自动 4 件分开。未验飞行动作。 | [查看](../../../../art-review/B03/v0.0.1/parts.png) |
| PLAY-15 · [道具底栏](../../../../art-review/B03/v0.0.1/source/bench.cjs)<br>待评审 | 三卡常态、用尽、提示与使用中共 6 组。短屏常规卡 104 × 63，双带卡 107.33 × 50，横向间距 10。 | 喘息启用态共用天空蓝陶面、薄荷扣边和双竖条。读秒、余量与库存分开。用尽时仍显示名称与 0，静态校样不触发道具。 | [查看](../../../../art-review/B03/v0.0.1/tools.png) |
| PLAY-16 · [局内基础合成](../../../../art-review/B03/v0.0.1/source/play.cjs)<br>待评审 | 三关四屏 12 组、116 次模拟触屏拖放。另以四种匹配窗口验证 1× 整屏、最远两列、多指、失焦、页面退出、低动效和尺寸切换。 | 四档匹配手机首次即为 1× 停带试拖，左上 64 × 44 缩览键退回静态稿。抓件先压后抬至 1.07 倍，快速划动立即跟手，切换动效或尺寸撤销旧手势。 | [查看](../../../../art-review/B03/v0.0.1/trial.png) |

## B04

| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |
|---|---|---|---|
| FX-01 · [按钮反馈](../../../../art-review/B04/v0.0.1/buttons/source/motion.js)<br>待评审 | 四档原大按钮各 4 个，最小 106 × 52，最窄间距 9。按下 70 ms、回位 110 ms，等待 1,080 ms，检查连点、多指、触摸中断与低动效。 | 按压结束立即释放指针捕获。主预览和双带高峰共用同指确认与拖出取消，匹配四屏时默认原大。 | [查看](../../../../art-review/B04/v0.0.1/source/alignment-checks.json) |
| FX-02 · [传送带运行](../../../../art-review/B04/v0.0.1/belt/belt.js)<br>待评审 | 四档各测单带、双带，共 12 条带。核对纹理向左位移、停带静止和恢复，喘息停带 10 秒。 | 保留来件和辊轮共同位移，出口警示与右侧提速分开，暂停时无反向漂移。 | [查看](../../../../art-review/B04/v0.0.1/belt/checks.json) |
| FX-03 · [抓取与悬停](../../../../art-review/B04/v0.0.1/source/scene.js)<br>待评审 | 四档试拖核对 60 ms 轻压、160 ms 抬起、水平倾角上限 4°、停下 80 ms 回正，触点命中整列。 | 试拖切换低动效或原大时撤销旧手势。暂停键在拖动期间不接受第二指，暂停后不能误抓。 | [查看](../../../../art-review/B04/v0.0.1/index.html) |
| FX-04 · [落位与极速](../../../../art-review/B04/v0.0.1/source/scene.js)<br>待评审 | 核对普通落位 70 ms 压实、150 ms 回弹、280 ms 收稳及极速上架 160 ms 星弧。 | 保留底边为支点的压实与回弹，满列沿用同一落位并接封箱，不补第二次触点。 | [查看](../../../../art-review/B04/v0.0.1/landing.png) |
| FX-05 · [取消与拒绝](../../../../art-review/B04/v0.0.1/source/scene.js)<br>待评审 | 四种回带分别为放错 190 ms、锁住 190 ms、取消 130 ms、教学偏离 145 ms。低动效 125 ms，四屏合计 96 次释放判定。 | 修正东区锁定提示反转。普通错放断连，锁列与教学不扣分，触摸中断只撤销当前手势。 | [查看](../../../../art-review/B04/v0.0.1/source/core-checks.json) |
| FX-06 · [确认与危险符号](../../../../art-review/B04/v0.0.1/source/scene.js)<br>待评审 | 检查末格预热、黄虚线、成功勾、错放叉和锁扣在四种回带状态下的主次。 | 保留悬停仅显示指向，松手后才显示勾叉和目的地。锁列提示与实际开关同步。 | [查看](../../../../art-review/B04/v0.0.1/responses.png) |
| FX-07 · [封箱动作部件](../../../../art-review/B04/v0.0.1/seal/parts.cjs)<br>待评审 | 按第 1、2、56 关四档共 12 个布局核对单件、三件、六件收拢和左右箱盖、封签、爪印。 | 胶带回卷处补右下短影，封签补纸张厚度。单件发货及六列小格均通过封箱触点检查。 | [查看](../../../../art-review/B04/v0.0.1/seal/sizes.png) |
| FX-08 · [四拍发货](../../../../art-review/B04/v0.0.1/seal/pack.js)<br>待评审 | 落章 300 ms，340 ms 抬起，620 ms 收尾。核验 1,212 个封箱样本与 40 组同列续放底格像素。 | 保留四拍和即时清格，新件出现即让出旧演出，低动效仅保留压印与退场。 | [查看](../../../../art-review/B04/v0.0.1/seal/timing.png) |
| FX-09 · [奖励粒子库](../../../../art-review/B04/v0.0.1/seal/pack.js)<br>待评审 | 极速普通落位 2 颗，普通发货 8 颗，高档最多 14 颗，双带高峰合签重拍 6 颗，低动效 0 颗。 | 单次只弹纸屑，二、三连包加两颗小星，四连包或 VIP 加厚爪印，金边扫光一次。 | [查看](../../../../art-review/review/v0.0.1/polish/dispatch.png) |
| FX-10 · [分数和原因提示](../../../../art-review/B04/v0.0.1/reward/ticket.js)<br>待评审 | 上架与发货同笔一次飘分，三列同发合计 +905，高峰合计 +8160。普通场景最多 2 张签。 | 总分在首笔落章时放大一次，合签省去末笔倍率。同列补件时旧签让位。 | [查看](../../../../art-review/B04/v0.0.1/source/checks.json) |
| FX-11 · [连击里程碑](../../../../art-review/B04/v0.0.1/reward/ticket.js)<br>待评审 | 核对 10、20、30、50、75、100、150、200、250 连击和断连，覆盖普通与低动效。 | 顶部留在原读数区，连击与发货次数分开，低动效数字不做位移。 | [查看](../../../../art-review/B04/v0.0.1/reward/checks.json) |
| FX-12 · [连包发货签](../../../../art-review/B04/v0.0.1/reward/ticket.js)<br>待评审 | 四档单列签宽 95.97–116.73，核对 1 至 5+ 连包、爪印、VIP 和危急加成，合签只露出共有加成。 | 连包签字号 14，高压时一张合签和一次主章。低动效在 32 ms 同步留印，取消数字放大。 | [查看](../../../../art-review/B04/v0.0.1/reward/windows.png) |
| FX-13 · [顺手狂热](../../../../art-review/B04/v0.0.1/meter/meter.js)<br>待评审 | 第 12 连击触发狂热 7 秒。喘息触发 6 秒加倍、10 秒停带，挑战总时钟独立推进。 | 高压时把加倍率与读秒放到连击下方，保留右侧警报和红色倒计时。 | [查看](../../../../art-review/B04/v0.0.1/pressure/source/record-checks.json) |
| FX-14 · [爆单与换波](../../../../art-review/B04/v0.0.1/meter/meter.js)<br>待评审 | 双带片段 1.40 秒速度由 1.04 变为 1.40。每日累计 02:00 时第 4 波翻到第 5 波，保持高峰标记。 | 保留右侧双箭头与局部翻牌，避免波次和左侧漏件警示争用位置。 | [查看](../../../../art-review/B04/v0.0.1/pressure/peak.mp4) |
| FX-15 · [溢出与警报](../../../../art-review/B04/v0.0.1/meter/meter.js)<br>待评审 | 四屏仪表测 12 种状态、152 次绘制。警报、最后 10 秒、狂热与急件末段同屏，暂停热区 48 × 48。 | 匹配设备首次按原大展示，缩览键 64 × 44。警报和急件秒牌字号 16，漏件提示 15–16，低动效暂停保留静止描边。 | [查看](../../../../art-review/B04/v0.0.1/native.png) |
| FX-16 · [值班表演](../../../../art-review/B04/v0.0.1/actor/shift.js)<br>待评审 | 值班角色分为 9 件。189 帧母版、四屏各两档共 72 帧核对面部、抬爪、尾部与服装拼接。 | 眼睑沿单弧合拢，连发不重复压爪。保留警报优先，拖动时收小表演。四档未发现破洞和游离部件。 | [查看](../../../../art-review/B04/v0.0.1/actor/checks.json) |
| FX-17 · [并发及低动效版](../../../../art-review/B04/v0.0.1/pressure/source/scene.js)<br>待评审 | 六段压力回放、四档、普通和低动效共 48 组 752 帧，主章最多 1 枚，飘签最多 1 张，粒子峰值 8。 | 保留三列 200 ms 内合并，修正暂停和缩览手势互抢风险。低动效保留合签、计时和警报。双带急件增加双短翼与闪电角标，328 个实例逐一检查。 | [查看](../../../../art-review/B04/v0.0.1/pressure/source/frame-checks.json) |

## B05

| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |
|---|---|---|---|
| SPEC-01 · [大件](../../../../art-review/B05/v0.0.1/large/source/build.cjs)<br>待评审 | 四档带上件宽 41.76–49.88，柜内件宽 46.16–65.90。三区单格、双格和有扣缩格共九张组合稿。 | 普通大件在柜内向上展开，双带与字面不纵向拉长。临时压入末格并封箱，只在打包台缩格成功后出现横扣。 | [查看](../../../../art-review/B05/v0.0.1/large/proof.png) |
| SPEC-02 · [易碎件](../../../../art-review/B05/v0.0.1/fragile/source/build.cjs)<br>待评审 | 三区六张透明整件均为 360×321，单独校样最窄 35.67 逻辑像素。第 4 关带上件宽 41.76–49.88，短屏相邻中心约 44.76。 | 保留蓝护角、杯形标与高对比面单。修正抓起时直接放大到柜内件大小的突跳，横移倾角上限 4°，停住约 80 ms 回正。 | [查看](../../../../art-review/B05/v0.0.1/fragile/proof.png) |
| SPEC-03 · [遮挡件](../../../../art-review/B05/v0.0.1/scan/source/sticker.ora)<br>待评审 | 以 360×321 来件试读问号和取景角。四个分区在显形前的画面经离线 Chrome 14,448 次比对一致。 | 遮挡贴下使用无分区信息的底纸。等显形后才显示字与色带，自动件直接用完整面单。 | [查看](../../../../art-review/B05/v0.0.1/scan/sizes.png) |
| SPEC-04 · [超重件](../../../../art-review/B05/v0.0.1/weigh/source/build.cjs)<br>待评审 | 超重件厚底、加固角与表盘。带上 41.76–49.88，盘上 34.50–41.21。 | 称重前隐藏主题与去向，盘上 128 组目标画面对比一致。 | [查看](../../../../art-review/B05/v0.0.1/weigh/sizes.png) |
| SPEC-05 · [急件](../../../../art-review/B05/v0.0.1/urgent/source/build.cjs)<br>待评审 | 双短翼、闪电、上沿剩余条与独立秒牌。检查 3,112 个拖动位置。 | 4.552 秒样件在 1.5932 秒时保留棕色，再少 0.0001 秒改深红并露出双刻线。 | [查看](../../../../art-review/B05/v0.0.1/urgent/phones.png) |
| SPEC-06 · [退货件](../../../../art-review/B05/v0.0.1/returns/source/mail.ora)<br>待评审 | 淡紫邮袋 360×321，带上宽度与普通箱一致。 | 翻盖箭头与收件筐方向相同，退字居中，入筐时不再叠加分区字。 | [查看](../../../../art-review/B05/v0.0.1/returns/proof.png) |
| SPEC-07 · [VIP 万能件](../../../../art-review/B05/v0.0.1/crown/source/build.cjs)<br>待评审 | 皇冠、丝带、金星与普通面单在四档带上和柜内对照。 | 冠尖只在到货时亮一次。拖动显示未锁空位，锁列退回，连击不变。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/vip.png) |
| SPEC-08 · [磅秤](../../../../art-review/B05/v0.0.1/weigh/device.js)<br>待评审 | 四档左下设备 150×50 至 179.17×62.11。短屏与右筐相隔 20。 | 称重中看进度，等锁时保留包裹和目标。秤忙和只称超重件能分辨。 | [查看](../../../../art-review/B05/v0.0.1/weigh/proof.png) |
| SPEC-09 · [异常箱](../../../../art-review/B05/v0.0.1/returns/source/bin.ora)<br>待评审 | 退货筐口、盖板、底槽与计数分件，四档 1,772 个设备状态检查。 | 入筐 123–134 ms 期间限制下沉深度，避免穿出筐底。拒绝时不合盖、不增加件数。 | [查看](../../../../art-review/B05/v0.0.1/returns/sizes.png) |
| SPEC-10 · [加固与解锁](../../../../art-review/B05/v0.0.1/source/scene.js)<br>待评审 | 满列和未满列、手动 400 ms、狂热 200 ms、自动与临界点按等七段。常规与低动效抽查 584 帧。 | 把加固指令与自动计时分成两行，主操作 16、计时 13 逻辑像素起。低动效的锁扣保持原位，深色内沿反馈接触。 | [查看](../../../../art-review/B05/v0.0.1/proofs/compare.mp4) |
| SPEC-11 · [扫码显形](../../../../art-review/B05/v0.0.1/scan/parcel.js)<br>待评审 | 检查 600 ms 跟箱移动与揭贴，核对 599、600 ms 两侧的提示和 752 ms 收尾。 | 手动扫描过程中隐藏落点。低动效保留定点光条和进度，不卷贴。自动显形跳过扫码。 | [查看](../../../../art-review/B05/v0.0.1/scan/scan.mp4) |
| SPEC-12 · [称重与转入](../../../../art-review/B05/v0.0.1/stations/source/scene.js)<br>待评审 | 比较投秤、800 ms 揭示、等解锁、转入、误投。 | 成功入列后才计分。转入演出 280 ms，低动效省略飞行。 | [查看](../../../../art-review/B05/v0.0.1/stations/proofs/weigh.png) |
| SPEC-13 · [急件与退货反馈](../../../../art-review/B05/v0.0.1/stations/source/scene.js)<br>待评审 | 检查带停时冻结、恢复后超时撤影、收件与拒收。 | 超时显示实际损失和溢出。退货 +10 标在筐上方，件数加一，不盖章。退回跟随空位，避开相邻面单。 | [查看](../../../../art-review/B05/v0.0.1/stations/proofs/compare.mp4) |
| SPEC-14 · [VIP 奖励](../../../../art-review/B05/v0.0.1/dispatch/source/scene.js)<br>待评审 | 对比西区上架 +50 和东区满列 +451。 | 沿用 B04 发货签，金边与冠角说明含赏金 134，整笔只报一次。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/overview.png) |
| SPEC-15 · [喘息生效](../../../../art-review/B05/v0.0.1/dispatch/source/ui.js)<br>待评审 | 停带 10 秒与加倍 6 秒分开。比较急件秒牌、扫码、称重及挑战计时。 | 沙漏沿用 B03 陶面和双竖条，次数独立。带轮及急件停下，600 ms 显形、800 ms 称完。停倍后再等 4 秒走带。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/timers.mp4) |
| SPEC-16 · [清仓选列](../../../../art-review/B05/v0.0.1/dispatch/source/scene.js)<br>待评审 | 非空列含锁列可发货。检查空列取消、二次点按与滑出。 | 清仓保留杏色陶面、薄荷选中边和次数。三枚封条沿用列热区。选西区解除占位，取消保留次数，不落章。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/clear.png) |
| SPEC-17 · [帮手出勤](../../../../art-review/B05/v0.0.1/crew/source/drone.ora)<br>待评审 | 五件连取与双旋翼、夹爪开合、目标、余量和收爪退场。 | 用薄荷陶面分列标明次数与余件。前三件送到饮品、鲜花和异常箱。避开玩家手中的烘焙件。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/actions.mp4) |
| SPEC-18 · [常驻店员](../../../../art-review/B05/v0.0.1/crew/source/tag.ora)<br>待评审 | 围裙、工牌与普通件入柜，对照限次帮手。 | 跳过大件，工牌只随接件摆一次。西区增加 10 分，保持 3 连击。 | [查看](../../../../art-review/B05/v0.0.1/crew/proof.png) |
| SPEC-19 · [催件](../../../../art-review/B05/v0.0.1/crown/art.js)<br>待评审 | 铃铛和双箭头只在指定列出现，自动加固提速持续 10 秒。 | 西区自动加固 1.59 秒，南区 3.18 秒。两列均可点按主动加固。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/timers.mp4) |
| SPEC-20 · [抛锚](../../../../art-review/B05/v0.0.1/crown/art.js)<br>待评审 | 进件口停驶与复驶，对照主动喘息。 | 抛锚亮扳手，停带 3 秒。挑战计时继续，保留道具次数，无狂热提示。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/actions.mp4) |
| SPEC-21 · [团购](../../../../art-review/B05/v0.0.1/dispatch/source/scene.js)<br>待评审 | 对比有效团购、锁列，另查空列结果。 | 非空未锁列共用发货章，锁列及空列无打包。不新增来源角标。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/actions.mp4) |
| SPEC-22 · [时停教学组件](../../../../art-review/B05/v0.0.1/lessons/source/guide.js)<br>待评审 | 9 关 11 步均已出样。补第 1、2、51 关目标聚光、步骤牌和时停。 | 底部卡片避开目标和暂停。前 8 步另见 guide/teach.js、mark/teach.js 与 stations/source/guide.js。 | [查看](../../../../art-review/B05/v0.0.1/lessons/overview.png) |
| SPEC-23 · [教学手势](../../../../art-review/B05/v0.0.1/lessons/source/scene.js)<br>待评审 | 9 关 11 步均已出样。补首件、满列及上下带切换，含首关两种结果。 | 放偏重试与多指取消。第 51 关引导下带，上带为可选练习，不增记一步。 | [查看](../../../../art-review/B05/v0.0.1/lessons/checks/viewer.json) |
| SPEC-24 · [救场提示](../../../../art-review/B05/v0.0.1/dispatch/source/ui.js)<br>待评审 | 挑战与每日的临界推荐、爆仓、放弃、等待、成功和恢复。 | 沿用单层遮罩、纸夹与珊瑚主键。爆仓后撤下临界提示，等待期间保留积压。模拟成功后清带、溢出归零并停带 6 秒。保留货架、分数和每日波次。 | [查看](../../../../art-review/B05/v0.0.1/dispatch/proofs/rescue.png) |

## B06

| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |
|---|---|---|---|
| ENV-01 · [电商大促](../../../../art-review/B06/v0.0.1/afternoon/source/afternoon.ora)<br>待评审 | 第 21、33、36 关三种柜型，午后天窗、备货箱、薄荷篷与封箱带。 | 新增陈设不带面单，避开带尾及胶囊。四档入画位置见分层稿。 | [查看](../../../../art-review/B06/v0.0.1/afternoon/sizes.png) |
| ENV-02 · [同城鲜活](../../../../art-review/B06/v0.0.1/fresh/market/source/window.ora)<br>待评审 | 清晨窗景、薄荷篷、保温箱与配送车。 | 分开陈设和传送带。第 42、51、56 关对照四档胶囊与仪表净空。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/stages.png) |
| ENV-03 · [夜市潮玩](../../../../art-review/B06/v0.0.1/night/source/window.ora)<br>待评审 | 夜市双带，靛蓝窗外、暖灯串、摊位和工作台。 | 窗外灯光和工作区分层，灯泡避开胶囊与仪表，保留自然箱色和白面单。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/stages.png) |
| ENV-04 · [超级云仓](../../../../art-review/B06/v0.0.1/mega/source/window.ora)<br>待评审 | 云仓六列双带与解压三列单带共用天窗、远柜和取货臂。 | 机械臂保持在仪表上方，周转筐不加面单。解压隐藏双设备和道具。 | [查看](../../../../art-review/B06/v0.0.1/mega/proofs/stages.png) |
| ENV-05 · [主题识别章](../../../../art-review/B06/v0.0.1/modes/badges/source/design.cjs)<br>待评审 | 片区、大促、鲜活、夜市与云仓五枚主题章。 | 选关小标、题头和局内共用手机图，24 像素下优先复看鲜活与云仓的剪影。 | [查看](../../../../art-review/B06/v0.0.1/modes/badges/contexts.png) |
| ENV-06 · [每日主题卡](../../../../art-review/B06/v0.0.1/modes/daily/source/card.js)<br>待评审 | 每日五题复用四种分类，含两种大促光色和双带鲜活。 | 夜色只画在窗外，室内木框与备货箱保持暖光。年货只设磅秤，售后只设异常箱。扫码前不露商品，重开保留当日题目。 | [查看](../../../../art-review/B06/v0.0.1/modes/proofs/devices.png) |
| ENV-07 · [解压三档](../../../../art-review/B06/v0.0.1/modes/relax/source/card.js)<br>待评审 | 悠闲、舒缓、轻快三档切换，片区、大促、云仓同步更新。 | 叶片数量提示节奏，切换前说明重新开始。隐藏倒计时、溢出警报和救场道具。 | [查看](../../../../art-review/B06/v0.0.1/modes/proofs/tiers.png) |
| CAT-01 · [美妆](../../../../art-review/B06/v0.0.1/goods/source/beauty.ora)<br>待评审 | 斜切口红与圆粉盒，带上和桃粉挂牌同图。 | 第 21 关最后一格发货，保留美妆名和主图，合并上架与打包签。 | [查看](../../../../art-review/B06/v0.0.1/proofs/four.png) |
| CAT-02 · [食品](../../../../art-review/B06/v0.0.1/goods/source/food.ora)<br>待评审 | 带提手的汉堡纸袋与水蓝挂牌，对照急件秒牌。 | 第 33 关读秒不遮住食品面单与挂牌。 | [查看](../../../../art-review/B06/v0.0.1/proofs/dense.png) |
| CAT-03 · [数码](../../../../art-review/B06/v0.0.1/goods/source/digital.ora)<br>待评审 | 竖屏手机与遮挡件并排，检查扫码前后 600 ms 临界帧。 | 揭开前隐藏手机与目标色带。图形不用扫码角标或问号。 | [查看](../../../../art-review/B06/v0.0.1/proofs/readability.png) |
| CAT-04 · [服饰](../../../../art-review/B06/v0.0.1/goods/source/clothing.ora)<br>待评审 | 短袖、领口和小口袋的形状与薰衣草色挂牌配对。 | 四档对照原大、灰阶、取消与错放后重抓。 | [查看](../../../../art-review/B06/v0.0.1/proofs/gray.png) |
| CAT-05 · [礼盒](../../../../art-review/B06/v0.0.1/goods/source/gift.ora)<br>待评审 | 第 36 关第五列，蝴蝶结与 VIP 皇冠金星同宽比较。 | 紫色普通礼盒有固定去向，保留青豆底色和两字列名。 | [查看](../../../../art-review/B06/v0.0.1/proofs/five.png) |
| CAT-07 · [生鲜](../../../../art-review/B06/v0.0.1/fresh/market/signs/source/chilled.ora)<br>待评审 | 生鲜挂牌，类名、主图、底板三层独立。 | 冰块留一条宽反光，叉形尾鳍出框。与整条鲜鱼区分。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/single.png) |
| CAT-08 · [饮品](../../../../art-review/B06/v0.0.1/fresh/market/signs/source/sip.ora)<br>待评审 | 饮品挂牌，类名、主图、底板三层独立。 | 宽杯盖与弯吸管配叶标，单品另靠杯把、珍珠和方盒辨认。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/lower.png) |
| CAT-09 · [医药](../../../../art-review/B06/v0.0.1/fresh/market/signs/source/kit.ora)<br>待评审 | 医药挂牌，类名、主图、底板三层独立。 | 提手加十字扣的药箱，与小药瓶和斜放的胶囊区分。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/monochrome.png) |
| CAT-10 · [鲜花](../../../../art-review/B06/v0.0.1/fresh/market/signs/source/floral.ora)<br>待评审 | 鲜花挂牌，类名、主图、底板三层独立。 | 三朵花汇在交叉茎上。商品花束保留外层包纸。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/twin.png) |
| CAT-11 · [烘焙](../../../../art-review/B06/v0.0.1/fresh/market/signs/source/oven.ora)<br>待评审 | 烘焙挂牌，类名、主图、底板三层独立。 | 盘托切面配顶果，区别于带波纹纸托的单个杯糕。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/pressure.png) |
| CAT-12 · [热食](../../../../art-review/B06/v0.0.1/fresh/market/signs/source/hot.ora)<br>待评审 | 热食挂牌，类名、主图、底板三层独立。 | 双股蒸汽露在碗外。拉面面单使用挑起的面条和筷子。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/twin.png) |
| CAT-13 · [潮玩](../../../../art-review/B06/v0.0.1/night/signs/source/play.ora)<br>待评审 | 潮玩挂牌，图标、类名和底板独立。 | 正面薄荷握把和深色方向键，区别于倾斜的深蓝商品手柄。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/scan.png) |
| CAT-14 · [穿搭](../../../../art-review/B06/v0.0.1/night/signs/source/wear.ora)<br>待评审 | 穿搭挂牌，图标、类名和底板独立。 | 浅紫低帮鞋朝左，橘色高帮单品朝右。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/open.png) |
| CAT-15 · [萌宠](../../../../art-review/B06/v0.0.1/night/signs/source/pets.ora)<br>待评审 | 萌宠挂牌，图标、类名和底板独立。 | 爪垫探出食盆上沿，和猫罐的耳标、狗粮袋的狗脸区分。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/rush.png) |
| CAT-16 · [影音](../../../../art-review/B06/v0.0.1/night/signs/source/tunes.ora)<br>待评审 | 影音挂牌，图标、类名和底板独立。 | 珊瑚色吉他旁保留独立音符。单品使用琥珀色琴身。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/monochrome.png) |
| CAT-17 · [美食](../../../../art-review/B06/v0.0.1/mega/signs/source/meal.ora)<br>待评审 | 美食挂牌，主图、列色、类名各自独立。 | 汉堡配青色餐盘，奶茶与蛋糕均按云仓的美食归类。 | [查看](../../../../art-review/B06/v0.0.1/mega/proofs/brisk.png) |
| CAT-18 · [文创](../../../../art-review/B06/v0.0.1/mega/signs/source/bookpen.ora)<br>待评审 | 文创挂牌，主图、列色、类名各自独立。 | 单本蓝书与斜铅笔并列，主图与商品书堆区分。 | [查看](../../../../art-review/B06/v0.0.1/mega/proofs/arrival.png) |
| ITEM-01 · [龙虾](../../../../art-review/B06/v0.0.1/fresh/market/pantry/source/lobster.ora)<br>待评审 | 龙虾归生鲜，双带移动箱宽 40，最小入柜箱宽 35.67。 | 双钳分开，尾节向右上卷，和鲜鱼的扇尾分开。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/pantry/compare.png) |
| ITEM-02 · [鲜鱼](../../../../art-review/B06/v0.0.1/fresh/goods/source/fish.ora)<br>待评审 | 整鱼与扇形尾，在第 56 关六列双带检查轮廓。 | 单品面单只画鱼。柜头保留生鲜类名。 | [查看](../../../../art-review/B06/v0.0.1/fresh/proofs/phones.png) |
| ITEM-03 · [牛排](../../../../art-review/B06/v0.0.1/fresh/market/pantry/source/steak.ora)<br>待评审 | 牛排归生鲜，双带移动箱宽 40，最小入柜箱宽 35.67。 | 奶白脂边顺着肉排转折，避免看成正圆果实。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/pantry/compare.png) |
| ITEM-04 · [草莓](../../../../art-review/B06/v0.0.1/fresh/market/pantry/source/strawberry.ora)<br>待评审 | 草莓归生鲜，双带移动箱宽 40，最小入柜箱宽 35.67。 | 心形果肩和绿萼在缩小后保留。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/pantry/compare.png) |
| ITEM-05 · [奶茶](../../../../art-review/B06/v0.0.1/fresh/goods/source/milk_tea.ora)<br>待评审 | 奶茶粗吸管、杯盖、珍珠在移动与入柜尺寸对照。 | 鲜活入饮品列。主图可供云仓美食复用，云仓未出样。 | [查看](../../../../art-review/B06/v0.0.1/fresh/proofs/scale.png) |
| ITEM-06 · [咖啡](../../../../art-review/B06/v0.0.1/fresh/market/pantry/source/coffee.ora)<br>待评审 | 咖啡归饮品，双带移动箱宽 40，最小入柜箱宽 35.67。 | 矮杯外凸把手，杯口保留心形拉花。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/pantry/compare.png) |
| ITEM-07 · [果汁](../../../../art-review/B06/v0.0.1/fresh/market/pantry/source/juice.ora)<br>待评审 | 果汁归饮品，双带移动箱宽 40，最小入柜箱宽 35.67。 | 折角纸盒加短吸管，与收底的奶茶杯并排比。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/pantry/compare.png) |
| ITEM-08 · [茗茶](../../../../art-review/B06/v0.0.1/fresh/market/pantry/source/tea.ora)<br>待评审 | 茗茶归饮品，双带移动箱宽 40，最小入柜箱宽 35.67。 | 茶盏上翻口沿配双叶，侧面不画杯把。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/pantry/compare.png) |
| ITEM-09 · [胶囊](../../../../art-review/B06/v0.0.1/fresh/goods/source/capsule.ora)<br>待评审 | 红蓝斜胶囊与两半接缝，双带彩色、灰度原速对照。 | 胶囊只画单品，与后续医药类药箱区分。 | [查看](../../../../art-review/B06/v0.0.1/fresh/proofs/double.mp4) |
| ITEM-10 · [创可贴](../../../../art-review/B06/v0.0.1/fresh/market/care/source/bandage.ora)<br>待评审 | 创可贴归医药，双带移动箱宽 40，最小入柜箱宽 35.67。 | 长圆贴布与方形棉垫分层，孔点只作辅纹。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/care/compare.png) |
| ITEM-11 · [体温计](../../../../art-review/B06/v0.0.1/fresh/market/care/source/thermometer.ora)<br>待评审 | 体温计归医药，双带移动箱宽 40，最小入柜箱宽 35.67。 | 红色测温头朝右下，与胶囊反向倾斜。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/care/compare.png) |
| ITEM-12 · [药剂](../../../../art-review/B06/v0.0.1/fresh/market/care/source/potion.ora)<br>待评审 | 药剂归医药，双带移动箱宽 40，最小入柜箱宽 35.67。 | 保留细颈窄口和前侧量杯，避免和饮品单杯混读。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/care/compare.png) |
| ITEM-13 · [玫瑰](../../../../art-review/B06/v0.0.1/fresh/market/care/source/rose.ora)<br>待评审 | 玫瑰归鲜花，双带移动箱宽 40，最小入柜箱宽 35.67。 | 卷瓣逐层向花心收紧，双带并看向日葵的花盘。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/care/compare.png) |
| ITEM-14 · [向日葵](../../../../art-review/B06/v0.0.1/fresh/market/care/source/sunflower.ora)<br>待评审 | 向日葵归鲜花，双带移动箱宽 40，最小入柜箱宽 35.67。 | 深色大花盘和放射花瓣在灰阶下保留明暗差。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/care/compare.png) |
| ITEM-15 · [郁金香](../../../../art-review/B06/v0.0.1/fresh/market/care/source/tulip.ora)<br>待评审 | 郁金香归鲜花，双带移动箱宽 40，最小入柜箱宽 35.67。 | 三个尖瓣形成杯形，根部保留两片上托的叶。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/care/compare.png) |
| ITEM-16 · [花束](../../../../art-review/B06/v0.0.1/fresh/goods/source/bouquet.ora)<br>待评审 | 三朵花和收窄包纸，核对短屏与最窄入柜框。 | 保留扇形外缘，单品归鲜花。其余大类挂牌未计入。 | [查看](../../../../art-review/B06/v0.0.1/fresh/proofs/overview.png) |
| ITEM-17 · [蛋糕](../../../../art-review/B06/v0.0.1/fresh/market/kitchen/source/cake.ora)<br>待评审 | 蛋糕归烘焙，双带移动箱宽 40，最小入柜箱宽 35.67。 | 切角露出夹层和顶果，与圆形纸托区别。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/gray.png) |
| ITEM-18 · [牛角包](../../../../art-review/B06/v0.0.1/fresh/market/kitchen/source/croissant.ora)<br>待评审 | 牛角包归烘焙，双带移动箱宽 40，最小入柜箱宽 35.67。 | 下弯两角，分层烤色留出内弧，和饺子的平底对照。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/gray.png) |
| ITEM-19 · [甜甜圈](../../../../art-review/B06/v0.0.1/fresh/market/kitchen/source/donut.ora)<br>待评审 | 甜甜圈归烘焙，双带移动箱宽 40，最小入柜箱宽 35.67。 | 糖霜保留实心边缘和贯通圆孔。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/gray.png) |
| ITEM-20 · [杯糕](../../../../art-review/B06/v0.0.1/fresh/market/kitchen/source/cupcake.ora)<br>待评审 | 杯糕归烘焙，双带移动箱宽 40，最小入柜箱宽 35.67。 | 奶油向上收尖，纸托下窄，避免读成糖霜圆环。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/gray.png) |
| ITEM-21 · [拉面](../../../../art-review/B06/v0.0.1/fresh/market/kitchen/source/ramen.ora)<br>待评审 | 拉面归热食，双带移动箱宽 40，最小入柜箱宽 35.67。 | 挑起的面条和筷子与品类碗上的蒸汽分开。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/gray.png) |
| ITEM-22 · [饺子](../../../../art-review/B06/v0.0.1/fresh/market/kitchen/source/dumpling.ora)<br>待评审 | 饺子归热食，双带移动箱宽 40，最小入柜箱宽 35.67。 | 加深褶边压痕，在白底上留出浅色面皮的边缘。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/gray.png) |
| ITEM-23 · [披萨](../../../../art-review/B06/v0.0.1/fresh/market/kitchen/source/pizza.ora)<br>待评审 | 披萨归热食，双带移动箱宽 40，最小入柜箱宽 35.67。 | 三角切片宽边加厚，尖角朝下。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/gray.png) |
| ITEM-24 · [便当](../../../../art-review/B06/v0.0.1/fresh/market/kitchen/source/bento.ora)<br>待评审 | 便当归热食，双带移动箱宽 40，最小入柜箱宽 35.67。 | 米饭和配菜分格，盒沿倾斜，保留方形外轮廓。 | [查看](../../../../art-review/B06/v0.0.1/fresh/market/proofs/gray.png) |
| ITEM-25 · [口红](../../../../art-review/B06/v0.0.1/night/counter/source/lipstick.ora)<br>待评审 | 口红归美妆，双带移动箱宽 40，最小入柜箱宽 35.67。 | 顶端斜切与两条金色圈分开，后续云仓复用。 | [查看](../../../../art-review/B06/v0.0.1/night/counter/compare.png) |
| ITEM-26 · [美甲](../../../../art-review/B06/v0.0.1/night/counter/source/nails.ora)<br>待评审 | 美甲归美妆，双带移动箱宽 40，最小入柜箱宽 35.67。 | 手掌拇指外展，保留五个彩色甲面。 | [查看](../../../../art-review/B06/v0.0.1/night/counter/compare.png) |
| ITEM-27 · [护肤](../../../../art-review/B06/v0.0.1/night/counter/source/lotion.ora)<br>待评审 | 护肤归美妆，双带移动箱宽 40，最小入柜箱宽 35.67。 | 泵嘴横向突出瓶肩，区别于斜切膏棒。 | [查看](../../../../art-review/B06/v0.0.1/night/counter/compare.png) |
| ITEM-28 · [粉饼](../../../../art-review/B06/v0.0.1/night/counter/source/compact.ora)<br>待评审 | 粉饼归美妆，双带移动箱宽 40，最小入柜箱宽 35.67。 | 镜面、粉盘与斜纹粉扑分层，缩小仍保留开盖轮廓。 | [查看](../../../../art-review/B06/v0.0.1/night/counter/compare.png) |
| ITEM-29 · [手机](../../../../art-review/B06/v0.0.1/night/counter/source/phone.ora)<br>待评审 | 手机归数码，双带移动箱宽 40，最小入柜箱宽 35.67。 | 双后摄配青绿机身，区别于数码列头的蓝色正面。 | [查看](../../../../art-review/B06/v0.0.1/night/counter/compare.png) |
| ITEM-30 · [耳机](../../../../art-review/B06/v0.0.1/night/counter/source/headset.ora)<br>待评审 | 耳机归数码，双带移动箱宽 40，最小入柜箱宽 35.67。 | 保留拱梁下的空隙和左右耳罩，后续云仓复用。 | [查看](../../../../art-review/B06/v0.0.1/night/counter/compare.png) |
| ITEM-31 · [相机](../../../../art-review/B06/v0.0.1/night/counter/source/camera.ora)<br>待评审 | 相机归数码，双带移动箱宽 40，最小入柜箱宽 35.67。 | 机身上沿留取景器，圆镜头占主体，后续云仓复用。 | [查看](../../../../art-review/B06/v0.0.1/night/counter/compare.png) |
| ITEM-32 · [笔电](../../../../art-review/B06/v0.0.1/night/counter/source/laptop.ora)<br>待评审 | 笔电归数码，双带移动箱宽 40，最小入柜箱宽 35.67。 | 屏幕与键盘分前后，底边宽出屏幕。 | [查看](../../../../art-review/B06/v0.0.1/night/counter/compare.png) |
| ITEM-33 · [手柄](../../../../art-review/B06/v0.0.1/night/style/source/gamepad.ora)<br>待评审 | 手柄归潮玩，双带移动箱宽 40，最小入柜箱宽 35.67。 | 双握把和姜黄方向键区别于双镜片。夜市归潮玩，云仓归数码。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/reveal.png) |
| ITEM-34 · [玩偶](../../../../art-review/B06/v0.0.1/night/style/source/doll.ora)<br>待评审 | 玩偶归潮玩，双带移动箱宽 40，最小入柜箱宽 35.67。 | 不对称软耳和围巾区别于手办的硬轮廓。 | [查看](../../../../art-review/B06/v0.0.1/night/style/sizes.png) |
| ITEM-35 · [盲盒](../../../../art-review/B06/v0.0.1/night/style/source/blindbox.ora)<br>待评审 | 盲盒归潮玩，双带移动箱宽 40，最小入柜箱宽 35.67。 | 掀盖盒正面印小熊剪影，问号只出现在待扫码贴。常规与低动效均在扫码满 600 毫秒显形。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/reveal.png) |
| ITEM-36 · [手办](../../../../art-review/B06/v0.0.1/night/style/source/robot.ora)<br>待评审 | 手办归潮玩，双带移动箱宽 40，最小入柜箱宽 35.67。 | 方头机器人留出天线和块状双脚，和软耳玩偶分开。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/reveal.png) |
| ITEM-37 · [球鞋](../../../../art-review/B06/v0.0.1/night/style/source/sneaker.ora)<br>待评审 | 球鞋归穿搭，双带移动箱宽 40，最小入柜箱宽 35.67。 | 鞋头向右，以高鞋帮和三条白鞋带区别于穿搭挂牌。 | [查看](../../../../art-review/B06/v0.0.1/night/style/sizes.png) |
| ITEM-38 · [潮包](../../../../art-review/B06/v0.0.1/night/style/source/bag.ora)<br>待评审 | 潮包归穿搭，双带移动箱宽 40，最小入柜箱宽 35.67。 | 大肩带与单扣包盖分层，带内留空。 | [查看](../../../../art-review/B06/v0.0.1/night/style/sizes.png) |
| ITEM-39 · [墨镜](../../../../art-review/B06/v0.0.1/night/style/source/shades.ora)<br>待评审 | 墨镜归穿搭，双带移动箱宽 40，最小入柜箱宽 35.67。 | 双镜片保留中间鼻梁，眼镜腿向上弯折。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/reveal.png) |
| ITEM-40 · [潮帽](../../../../art-review/B06/v0.0.1/night/style/source/cap.ora)<br>待评审 | 潮帽归穿搭，双带移动箱宽 40，最小入柜箱宽 35.67。 | 帽冠与伸出帽檐双色区分，避免读成半圆。 | [查看](../../../../art-review/B06/v0.0.1/night/style/sizes.png) |
| ITEM-41 · [狗粮](../../../../art-review/B06/v0.0.1/night/arcade/source/kibble.ora)<br>待评审 | 狗粮归萌宠，双带移动箱宽 40，最小入柜箱宽 35.67。 | 立袋正面保留狗头，几颗粮粒落在袋外。 | [查看](../../../../art-review/B06/v0.0.1/night/arcade/sizes.png) |
| ITEM-42 · [猫罐](../../../../art-review/B06/v0.0.1/night/arcade/source/catcan.ora)<br>待评审 | 猫罐归萌宠，双带移动箱宽 40，最小入柜箱宽 35.67。 | 矮罐的拉环与猫耳标分开，和鲜鱼、宠窝区别。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/reveal.png) |
| ITEM-43 · [毛球](../../../../art-review/B06/v0.0.1/night/arcade/source/yarn.ora)<br>待评审 | 毛球归萌宠，双带移动箱宽 40，最小入柜箱宽 35.67。 | 线尾独立弯出球体，和无尾的圆唱片对照。 | [查看](../../../../art-review/B06/v0.0.1/night/arcade/sizes.png) |
| ITEM-44 · [宠窝](../../../../art-review/B06/v0.0.1/night/arcade/source/bed.ora)<br>待评审 | 宠窝归萌宠，双带移动箱宽 40，最小入柜箱宽 35.67。 | 靠背压低，内垫与骨头露出，保持横卧轮廓。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/reveal.png) |
| ITEM-45 · [吉他](../../../../art-review/B06/v0.0.1/night/arcade/source/guitar.ora)<br>待评审 | 吉他归影音，双带移动箱宽 40，最小入柜箱宽 35.67。 | 琥珀色琴身与细颈斜向连贯，单品不加音符。 | [查看](../../../../art-review/B06/v0.0.1/night/arcade/sizes.png) |
| ITEM-46 · [黑胶](../../../../art-review/B06/v0.0.1/night/arcade/source/vinyl.ora)<br>待评审 | 黑胶归影音，双带移动箱宽 40，最小入柜箱宽 35.67。 | 深色满圆与暖色唱片中心区别于银色影碟。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/reveal.png) |
| ITEM-47 · [麦霸](../../../../art-review/B06/v0.0.1/night/arcade/source/mic.ora)<br>待评审 | 麦霸归影音，双带移动箱宽 40，最小入柜箱宽 35.67。 | 短柄斜放，网头和握柄明度分开。 | [查看](../../../../art-review/B06/v0.0.1/night/arcade/sizes.png) |
| ITEM-48 · [影碟](../../../../art-review/B06/v0.0.1/night/arcade/source/disc.ora)<br>待评审 | 影碟归影音，双带移动箱宽 40，最小入柜箱宽 35.67。 | 银色光盘露出圆孔，紫色方片盒保留外角，和黑胶并排复核。 | [查看](../../../../art-review/B06/v0.0.1/night/proofs/reveal.png) |
| ITEM-49 · [面霜](../../../../art-review/B06/v0.0.1/mega/essentials/source/cream.ora)<br>待评审 | 面霜归美妆，双带移动箱宽 40，最小入柜箱宽 35.67。 | 紫色矮圆罐与金色旋盖错开，膏体留出弯尖。 | [查看](../../../../art-review/B06/v0.0.1/mega/essentials/sizes.png) |
| ITEM-50 · [甲油](../../../../art-review/B06/v0.0.1/mega/essentials/source/polish.ora)<br>待评审 | 甲油归美妆，双带移动箱宽 40，最小入柜箱宽 35.67。 | 刷头与小方瓶分开，缩小后仍留出空隙。 | [查看](../../../../art-review/B06/v0.0.1/mega/essentials/sizes.png) |
| ITEM-51 · [妆镜](../../../../art-review/B06/v0.0.1/mega/essentials/source/mirror.ora)<br>待评审 | 妆镜归美妆，双带移动箱宽 40，最小入柜箱宽 35.67。 | 圆镜向右下伸出短柄，不与上下贯通表带混读。 | [查看](../../../../art-review/B06/v0.0.1/mega/essentials/compare.png) |
| ITEM-52 · [汉堡](../../../../art-review/B06/v0.0.1/mega/essentials/source/burger.ora)<br>待评审 | 汉堡归美食，双带移动箱宽 40，最小入柜箱宽 35.67。 | 面包、生菜和芝士分出宽层，餐盘只用于柜头。 | [查看](../../../../art-review/B06/v0.0.1/mega/essentials/sizes.png) |
| ITEM-53 · [寿司](../../../../art-review/B06/v0.0.1/mega/essentials/source/sushi.ora)<br>待评审 | 寿司归美食，双带移动箱宽 40，最小入柜箱宽 35.67。 | 斜切鱼片与饭团分别塑形，保留白米和橙红鱼片的分界。 | [查看](../../../../art-review/B06/v0.0.1/mega/essentials/sizes.png) |
| ITEM-54 · [手表](../../../../art-review/B06/v0.0.1/mega/essentials/source/watch.ora)<br>待评审 | 手表归数码，双带移动箱宽 40，最小入柜箱宽 35.67。 | 用垂直表带和表冠区别于妆镜的斜向短柄。 | [查看](../../../../art-review/B06/v0.0.1/mega/essentials/compare.png) |
| ITEM-55 · [裙装](../../../../art-review/B06/v0.0.1/mega/studio/source/dress.ora)<br>待评审 | 裙装归服饰，双带移动箱宽 40，最小入柜箱宽 35.67。 | 粉色裙摆向外展开，收腰与短袖区别于宠衣。 | [查看](../../../../art-review/B06/v0.0.1/mega/studio/sizes.png) |
| ITEM-56 · [跑鞋](../../../../art-review/B06/v0.0.1/mega/studio/source/runner.ora)<br>待评审 | 跑鞋归服饰，双带移动箱宽 40，最小入柜箱宽 35.67。 | 低帮左向，两条白侧带与夜市橙色右向高帮鞋区分。 | [查看](../../../../art-review/B06/v0.0.1/mega/studio/pairs.png) |
| ITEM-57 · [外套](../../../../art-review/B06/v0.0.1/mega/studio/source/coat.ora)<br>待评审 | 外套归服饰，双带移动箱宽 40，最小入柜箱宽 35.67。 | 大翻领加长袖，双排扣避开中心缝。 | [查看](../../../../art-review/B06/v0.0.1/mega/studio/sizes.png) |
| ITEM-58 · [手袋](../../../../art-review/B06/v0.0.1/mega/studio/source/tote.ora)<br>待评审 | 手袋归服饰，双带移动箱宽 40，最小入柜箱宽 35.67。 | 双短提手与直立袋身，区别于夜市弧形长肩带。 | [查看](../../../../art-review/B06/v0.0.1/mega/studio/pairs.png) |
| ITEM-59 · [图书](../../../../art-review/B06/v0.0.1/mega/studio/source/books.ora)<br>待评审 | 图书归文创，双带移动箱宽 40，最小入柜箱宽 35.67。 | 三本错落堆叠，书页与书脊分开，区别于挂牌单书配笔。 | [查看](../../../../art-review/B06/v0.0.1/mega/studio/sizes.png) |
| ITEM-60 · [颜料](../../../../art-review/B06/v0.0.1/mega/studio/source/paint.ora)<br>待评审 | 颜料归文创，双带移动箱宽 40，最小入柜箱宽 35.67。 | 调色盘右侧留缺口，四团颜料与斜向蘸色笔分层。 | [查看](../../../../art-review/B06/v0.0.1/mega/studio/sizes.png) |
| ITEM-61 · [文具](../../../../art-review/B06/v0.0.1/mega/workshop/source/pencils.ora)<br>待评审 | 文具归文创，双带移动箱宽 40，最小入柜箱宽 35.67。 | 三支错落铅笔露出筒口，避免与并排书脊混读。 | [查看](../../../../art-review/B06/v0.0.1/mega/workshop/sizes.png) |
| ITEM-62 · [拼图](../../../../art-review/B06/v0.0.1/mega/workshop/source/puzzle.ora)<br>待评审 | 拼图归文创，双带移动箱宽 40，最小入柜箱宽 35.67。 | 上方和左侧凸出，右侧和下方内凹，保持拼图片轮廓。 | [查看](../../../../art-review/B06/v0.0.1/mega/workshop/sizes.png) |
| ITEM-63 · [骨头](../../../../art-review/B06/v0.0.1/mega/workshop/source/bone.ora)<br>待评审 | 骨头归萌宠，双带移动箱宽 40，最小入柜箱宽 35.67。 | 加深边缘并增粗两端圆头，在面单白上保留轮廓。 | [查看](../../../../art-review/B06/v0.0.1/mega/workshop/compare.png) |
| ITEM-64 · [猫粮](../../../../art-review/B06/v0.0.1/mega/workshop/source/catfood.ora)<br>待评审 | 猫粮归萌宠，双带移动箱宽 40，最小入柜箱宽 35.67。 | 猫耳袋配右下颗粒，和夜市平口狗粮袋的剪影对照。 | [查看](../../../../art-review/B06/v0.0.1/mega/workshop/compare.png) |
| ITEM-65 · [宠衣](../../../../art-review/B06/v0.0.1/mega/workshop/source/vest.ora)<br>待评审 | 宠衣归萌宠，双带移动箱宽 40，最小入柜箱宽 35.67。 | 无袖开口与胸前爪垫保留，区别于服饰的收腰裙。 | [查看](../../../../art-review/B06/v0.0.1/mega/workshop/sizes.png) |
| ITEM-66 · [鱼缸](../../../../art-review/B06/v0.0.1/mega/workshop/source/fishbowl.ora)<br>待评审 | 鱼缸归萌宠，双带移动箱宽 40，最小入柜箱宽 35.67。 | 椭圆缸口和外鼓缸体包住橙色小鱼，和鲜活单条鱼区分。 | [查看](../../../../art-review/B06/v0.0.1/mega/workshop/sizes.png) |

## B07

| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |
|---|---|---|---|
| FLOW-01 · [章节选关](../../../../art-review/B07/v0.0.1/levels/source/layout.cjs)<br>待评审 | 十个章名、五类站牌与累计星章门槛，覆盖首尾翻页。 | 区分本章缺星、星够但前关未过、恰好达标。底栏保留当前原因和返回键。 | [查看](../../../../art-review/B07/v0.0.1/levels/proofs/gates.png) |
| FLOW-02 · [关卡卡片](../../../../art-review/B07/v0.0.1/levels/source/scene.js)<br>待评审 | 99 张配送单按关卡类型、时长和目标分动态排版。 | 当前关用立旗，未开放用锁扣。第 99 关独占一行，皇冠、关号与回执分开。 | [查看](../../../../art-review/B07/v0.0.1/levels/proofs/states.png) |
| FLOW-03 · [成绩章](../../../../art-review/B07/v0.0.1/levels/awards/source/design.cjs)<br>待评审 | S、A、B、C 与空心、实心星章按独立字段试排。 | 选关页只展示已有记录。C 级、零星与其他组合在独立样片中检查，不写入选关进度。 | [查看](../../../../art-review/B07/v0.0.1/levels/awards/sizes.png) |
| FLOW-04 · [暂停面板](../../../../art-review/B07/v0.0.1/dialogs/source/scene.js)<br>待评审 | 挑战、每日和解压三套暂停选项，解压三档轮换。 | 沿用 B01 单层遮罩，保留关号、同题种子或档位。主键继续，重开、返回与换档按模式分开。 | [查看](../../../../art-review/B07/v0.0.1/dialogs/proofs/pauses.png) |
| FLOW-05 · [道具获取](../../../../art-review/B07/v0.0.1/dialogs/source/scene.js)<br>待评审 | 喘息库存优先，区分余额、视频余量、道具次数和无货可清。 | 清仓先选架，空架不发起模拟。成功后才扣次、清列、改分，其他列不变。 | [查看](../../../../art-review/B07/v0.0.1/dialogs/proofs/props.png) |
| FLOW-06 · [复活与放弃](../../../../art-review/B07/v0.0.1/dialogs/rescue/source/design.cjs)<br>待评审 | 挑战显示距过关线的分差，每日改为冲榜。对照爆仓、放弃和成功。 | 最后一次溢出定格 180 ms。成功才清带、复位并提示紧急停带 6 秒，保留货架。 | [查看](../../../../art-review/B07/v0.0.1/dialogs/proofs/revive.png) |
| FLOW-07 · [视频状态](../../../../art-review/B07/v0.0.1/dialogs/signs/source/design.cjs)<br>待评审 | 三种道具、复活和双倍钞票共用视频状态，保留模拟标识。 | 等待锁住重复操作。取消和失败不发放，完成后不再出现领取入口。 | [查看](../../../../art-review/B07/v0.0.1/dialogs/proofs/video.png) |
| FLOW-08 · [通用结算单](../../../../art-review/B07/v0.0.1/results/source/sheet.js)<br>待评审 | 通用发货清单按 11 行和 8 行排版。 | 保留按钮区，核对最长统计、金额和短屏。 | [查看](../../../../art-review/B07/v0.0.1/results/proofs/overview.png) |
| FLOW-09 · [挑战结果](../../../../art-review/B07/v0.0.1/results/source/data.cjs)<br>待评审 | 挑战通关、爆仓、时间不足、缺星和末关去向。 | 区分未过关与下一章缺星，爆仓不播放升星。 | [查看](../../../../art-review/B07/v0.0.1/results/proofs/gate.png) |
| FLOW-10 · [每日结果](../../../../art-review/B07/v0.0.1/results/source/sheet.js)<br>待评审 | 每日段位、追分、登顶及两种纪录。 | 今日与历史纪录可并列，第一名不再显示追分对象。 | [查看](../../../../art-review/B07/v0.0.1/results/proofs/daily.png) |
| FLOW-11 · [解压结果](../../../../art-review/B07/v0.0.1/results/source/sheet.js)<br>待评审 | 整理量、本轮与累计记录、再来和首页。 | 主动收工去掉失败色、星章与分级。 | [查看](../../../../art-review/B07/v0.0.1/results/proofs/relax.png) |
| FLOW-12 · [结算奖励提示](../../../../art-review/B07/v0.0.1/results/source/rewards.js)<br>待评审 | 首通、新图鉴、钞票和模拟翻倍。 | 到账仅增加一次钞票，好评保持不变。 | [查看](../../../../art-review/B07/v0.0.1/results/proofs/rewards.png) |
| FLOW-13 · [结算阿柴](../../../../art-review/B07/v0.0.1/results/actor/pose.js)<br>待评审 | 阿柴举单、扶箱正帽、舒展三套动作。 | 核对 273 个姿态采样。举单时印章始终可见，扶稳箱子再触帽檐，收工两爪错开起势。 | [查看](../../../../art-review/B07/v0.0.1/results/proofs/actor.png) |
| FLOW-14 · [转场与结算演出](../../../../art-review/B07/v0.0.1/results/source/motion.js)<br>待评审 | 翻页、开合、评级、升星与奖励反馈。 | 可跳过或中断，回看不再播放奖励。 | [查看](../../../../art-review/B07/v0.0.1/results/proofs/motion.png) |

## B08

| 编号与资源 | 核对内容 | 调整或保留原因 | 依据 |
|---|---|---|---|
| META-01 · [局外共用内景](../../../../art-review/B08/v0.0.1/station/source/station.ora)<br>待评审 | 四档低对比店内背景与共用资源栏。 | 经营与图鉴使用同一页头，首次进入按手机窗口选档。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/overview.png) |
| META-02 · [升级工作台](../../../../art-review/B08/v0.0.1/station/source/desk.js)<br>待评审 | 六设施当前效果、下一级、花费与刻度。 | 分开可升、已满、余额不足，扣款后只更新对应一项。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/upgrades.png) |
| META-03 · [货架扩容](../../../../art-review/B08/v0.0.1/station/source/shelf.ora)<br>待评审 | 货架扩容 · 加层板与刻度，0–3 级。 | 不暗示超过 6 格。与等级和价格分层。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/pieces.png) |
| META-04 · [传送带改造](../../../../art-review/B08/v0.0.1/station/source/conveyor.ora)<br>待评审 | 传送带改造 · 轨道、调速轮，0–5 级。 | 改善节奏，避免用加速冲刺图示。与等级和价格分层。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/pieces.png) |
| META-05 · [扫码枪升级](../../../../art-review/B08/v0.0.1/station/source/scanner.ora)<br>待评审 | 扫码枪升级 · 取景框、扫描光条，0–5 级。 | 和局内揭面单共用标识。与等级和价格分层。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/pieces.png) |
| META-06 · [打包台](../../../../art-review/B08/v0.0.1/station/source/packTable.ora)<br>待评审 | 打包台 · 压合臂和双带箱，0–3 级。 | 缩格次数单独显示。与等级和价格分层。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/pieces.png) |
| META-07 · [雇佣店员](../../../../art-review/B08/v0.0.1/station/source/clerk.ora)<br>待评审 | 雇佣店员 · 围裙和工牌，0–3 级。 | 对应普通件自动处理。与等级和价格分层。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/pieces.png) |
| META-08 · [容错篮](../../../../art-review/B08/v0.0.1/station/source/basket.ora)<br>待评审 | 容错篮 · 软衬篮与溢出圆格，0–2 级。 | 表现容错增加，与退货箱区分。与等级和价格分层。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/pieces.png) |
| META-09 · [每日任务](../../../../art-review/B08/v0.0.1/station/source/desk.js)<br>待评审 | 三任务进度、领取和签到入口。 | 可领、已领和未完成三种状态互斥，角标跟随结果。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/tasks.png) |
| META-10 · [七日签到](../../../../art-review/B08/v0.0.1/station/source/desk.js)<br>待评审 | 七日日签、首日、第三日和第七日。 | 钞票和好评分开，第七日标明新一轮。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/checkin.png) |
| META-11 · [图鉴册](../../../../art-review/B08/v0.0.1/catalog/source/scene.js)<br>待评审 | 四类筛选、12 格、进度与累计好评。 | 选中筛选键与卡面各带实体勾，最后一页仅 6 件，空位不建热区。切换分类清除旧选中。 | [查看](../../../../art-review/B08/v0.0.1/catalog/proofs/filters.png) |
| META-12 · [图鉴卡与详情](../../../../art-review/B08/v0.0.1/catalog/source/view.js)<br>待评审 | 剪影、选中、解锁、特性和趣味文案。 | 详情用 B01 单层遮罩，保留插图受光。30 件逐次打开并合上，按需解码当前页与选中大图。 | [查看](../../../../art-review/B08/v0.0.1/catalog/proofs/overview.png) |
| META-13 · [每日榜](../../../../art-review/B08/v0.0.1/station/source/desk.js)<br>待评审 | 真实配置生成固定日期的每日榜样例。 | 题目、徽章和窗景同步读取当日主题。榜外本人、未挑战、登顶分开，前三奖牌区别于段位盾。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/board-states.png) |
| META-14 · [每日段位](../../../../art-review/B08/v0.0.1/station/source/design.cjs)<br>待评审 | 五种每日段位软陶盾。 | 轮廓与颜色共同递进，结算和每日榜复用同组。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/pieces.png) |
| META-15 · [经营反馈](../../../../art-review/B08/v0.0.1/station/source/desk.js)<br>待评审 | 升级、任务、签到、图鉴揭开和翻页。 | 同次领取只加一次。图鉴揭开和翻页另见 catalog/proofs/catalog.mp4。 | [查看](../../../../art-review/B08/v0.0.1/station/proofs/feedback.mp4) |
| BOOK-01 · [标准纸箱](../../../../art-review/B08/v0.0.1/book/source/n_box.ora)<br>待评审 | 标准纸箱 · 条码纸箱，卡面、详情和锁定轮廓。 | 核对 n_box 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-02 · [文件袋](../../../../art-review/B08/v0.0.1/book/source/n_doc.ora)<br>待评审 | 文件袋 · 折盖牛皮纸袋，卡面、详情和锁定轮廓。 | 核对 n_doc 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-03 · [快递软包](../../../../art-review/B08/v0.0.1/book/source/n_soft.ora)<br>待评审 | 快递软包 · 鼓起的软包，卡面、详情和锁定轮廓。 | 核对 n_soft 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-04 · [限量鞋盒](../../../../art-review/B08/v0.0.1/book/source/n_shoe.ora)<br>待评审 | 限量鞋盒 · 带掀盖的长鞋盒，卡面、详情和锁定轮廓。 | 核对 n_shoe 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-05 · [精美礼盒](../../../../art-review/B08/v0.0.1/book/source/n_gift.ora)<br>待评审 | 精美礼盒 · 十字丝带礼盒，卡面、详情和锁定轮廓。 | 核对 n_gift 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-06 · [一箱书](../../../../art-review/B08/v0.0.1/book/source/n_book.ora)<br>待评审 | 一箱书 · 露出书脊的箱子，卡面、详情和锁定轮廓。 | 核对 n_book 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-07 · [换季衣物袋](../../../../art-review/B08/v0.0.1/book/source/n_cloth.ora)<br>待评审 | 换季衣物袋 · 蓬松拉链袋，卡面、详情和锁定轮廓。 | 核对 n_cloth 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-08 · [日用杂物箱](../../../../art-review/B08/v0.0.1/book/source/n_misc.ora)<br>待评审 | 日用杂物箱 · 露出抽纸的杂物箱，卡面、详情和锁定轮廓。 | 核对 n_misc 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-09 · [大件家具](../../../../art-review/B08/v0.0.1/book/source/s_furniture.ora)<br>待评审 | 大件家具 · 带护角的沙发，卡面、详情和锁定轮廓。 | 核对 s_furniture 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-10 · [生鲜冷链](../../../../art-review/B08/v0.0.1/book/source/s_fresh.ora)<br>待评审 | 生鲜冷链 · 保温箱与冰袋，卡面、详情和锁定轮廓。 | 核对 s_fresh 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-11 · [易碎瓷器](../../../../art-review/B08/v0.0.1/book/source/s_china.ora)<br>待评审 | 易碎瓷器 · 气泡套与瓷瓶，卡面、详情和锁定轮廓。 | 核对 s_china 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-12 · [会动的盲盒箱](../../../../art-review/B08/v0.0.1/book/source/s_pet.ora)<br>待评审 | 会动的盲盒箱 · 探出小龟的箱子，卡面、详情和锁定轮廓。 | 核对 s_pet 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-13 · [污损面单件](../../../../art-review/B08/v0.0.1/book/source/s_cod.ora)<br>待评审 | 污损面单件 · 洇湿的面单，卡面、详情和锁定轮廓。 | 核对 s_cod 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-14 · [同城急件](../../../../art-review/B08/v0.0.1/book/source/s_express.ora)<br>待评审 | 同城急件 · 双翼闪电封签，卡面、详情和锁定轮廓。 | 核对 s_express 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-15 · [七天退货件](../../../../art-review/B08/v0.0.1/book/source/s_return.ora)<br>待评审 | 七天退货件 · 带回转箭头的邮袋，卡面、详情和锁定轮廓。 | 核对 s_return 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-16 · [超重工业件](../../../../art-review/B08/v0.0.1/book/source/s_heavy.ora)<br>待评审 | 超重工业件 · 厚底金属件箱，卡面、详情和锁定轮廓。 | 核对 s_heavy 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-17 · [潮玩盲盒](../../../../art-review/B08/v0.0.1/book/source/s_blind.ora)<br>待评审 | 潮玩盲盒 · 撕口盲盒，卡面、详情和锁定轮廓。 | 核对 s_blind 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-18 · [同城急药](../../../../art-review/B08/v0.0.1/book/source/s_med.ora)<br>待评审 | 同城急药 · 带闪电的药袋，卡面、详情和锁定轮廓。 | 核对 s_med 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-19 · [生日蛋糕](../../../../art-review/B08/v0.0.1/book/source/s_cake.ora)<br>待评审 | 生日蛋糕 · 有蜡烛的蛋糕盒，卡面、详情和锁定轮廓。 | 核对 s_cake 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-20 · [大号行李箱](../../../../art-review/B08/v0.0.1/book/source/s_luggage.ora)<br>待评审 | 大号行李箱 · 拉杆与双轮，卡面、详情和锁定轮廓。 | 核对 s_luggage 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-21 · [巨重猫砂](../../../../art-review/B08/v0.0.1/book/source/w_litter.ora)<br>待评审 | 巨重猫砂 · 猫砂袋和小铲，卡面、详情和锁定轮廓。 | 核对 w_litter 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-22 · [渗油腊肉](../../../../art-review/B08/v0.0.1/book/source/w_bacon.ora)<br>待评审 | 渗油腊肉 · 油迹纸包与腊肉，卡面、详情和锁定轮廓。 | 核对 w_bacon 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-23 · [活蹦乱跳鱼](../../../../art-review/B08/v0.0.1/book/source/w_fish.ora)<br>待评审 | 活蹦乱跳鱼 · 水袋与鱼尾，卡面、详情和锁定轮廓。 | 核对 w_fish 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-24 · [一对哑铃](../../../../art-review/B08/v0.0.1/book/source/w_dumbbell.ora)<br>待评审 | 一对哑铃 · 成对哑铃，卡面、详情和锁定轮廓。 | 核对 w_dumbbell 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-25 · [客制化键盘](../../../../art-review/B08/v0.0.1/book/source/w_keyboard.ora)<br>待评审 | 客制化键盘 · 彩色键帽与长纸箱，卡面、详情和锁定轮廓。 | 核对 w_keyboard 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-26 · [开口金枕榴莲](../../../../art-review/B08/v0.0.1/book/source/w_durian.ora)<br>待评审 | 开口金枕榴莲 · 裂壳带刺榴莲，卡面、详情和锁定轮廓。 | 核对 w_durian 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-27 · [一箱雪糕](../../../../art-review/B08/v0.0.1/book/source/w_icecream.ora)<br>待评审 | 一箱雪糕 · 保温箱与冰棒，卡面、详情和锁定轮廓。 | 核对 w_icecream 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-28 · [手写情书](../../../../art-review/B08/v0.0.1/book/source/w_letter.ora)<br>待评审 | 手写情书 · 爱心封口信封，卡面、详情和锁定轮廓。 | 核对 w_letter 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-29 · [老板的快递](../../../../art-review/B08/v0.0.1/book/source/w_boss.ora)<br>待评审 | 老板的快递 · 领带和王冠封条，卡面、详情和锁定轮廓。 | 核对 w_boss 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
| BOOK-30 · [神秘退回古董](../../../../art-review/B08/v0.0.1/book/source/w_mystery.ora)<br>待评审 | 神秘退回古董 · 回转标签与古董摆件，卡面、详情和锁定轮廓。 | 核对 w_mystery 的 144 px 卡面、同轮廓剪影与 320 px 详情。 | [查看](../../../../art-review/B08/v0.0.1/book/sizes.png) |
