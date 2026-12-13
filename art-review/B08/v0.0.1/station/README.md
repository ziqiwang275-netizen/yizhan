# 驿站不慌 · B08 经营手册

[打开离线校样](index.html)　[四页总览](proofs/overview.png)　[分件与灰阶](proofs/pieces.png)　[原速反馈](proofs/feedback.mp4)　[逐帧读数](proofs/beats.png)

这是独立美术候选。样例只在本页内存中变化。返回和冲榜只显示去向，切换样例、尺寸或重置会恢复相应的初始数值。未接入游戏，不读取玩家档案或线上榜单。

## 先看什么

- [混合等级](index.html#upgrades) 中点货架。先显示本次扣款 800，等资源栏停在 1,000，再显示下级需要 1,280。六项刻度、按键和数值分别更新。可以用 [从零开始](index.html#start)、[余额不足](index.html#poor) 和 [全部满级](index.html#full) 核对边界。
- [任务](index.html#tasks) 同屏展示可领、进行中和已领。领取勾落在原键位置，未签到时保留签到入口红点。[全部可领](index.html#claim) 用于逐项试按，[已领取且已签到](index.html#claimed) 用于复查红点消失和重复领取禁用。
- [第三日](index.html#checkin) 领 200 钞票，[第七日](index.html#seventh) 领 50 好评。墨绿方印与发货爪印分开。第七日签完提示明天开启下一轮，[新一轮](index.html#cycle) 提供第一日独立样例。
- [未挑战](index.html#unplayed)、[榜外](index.html#outside)、[第 4 名](index.html#dailyBoard) 和 [第 1 名](index.html#first) 共用同日种子。前三名用圆奖牌，段位用软陶盾。榜外保留个人记录，不挤占前十。
- 手机竖屏在画面下方切换样例、尺寸、灰度、减弱动效、热区及两平台胶囊。手机原宽时可上下滚动，桌面可用 Tab 聚焦，Enter 或空格松手提交，Esc 撤销按压。

## 母稿与校样

| 编号 | 可编辑内容 | 证据 |
| --- | --- | --- |
| META-01 | [内景源稿](source/station.ora)、[分层合成](source/plates.cjs)、[共用页头与按钮](source/chrome.js)、[尺寸](source/layouts.json) | [四屏](proofs/overview.png) 与 plates 下四档 2 倍 WebP |
| META-02 | [升级工作台](source/desk.js)、[设施数值快照](source/data.json) | [四档](proofs/upgrades.png)、[边界](proofs/cases.png) |
| META-03 | [货架扩容](source/shelf.ora) | [手机图](mobile/shelf.png) |
| META-04 | [传送带改造](source/conveyor.ora) | [手机图](mobile/conveyor.png) |
| META-05 | [扫码枪升级](source/scanner.ora) | [手机图](mobile/scanner.png) |
| META-06 | [打包台](source/packTable.ora) | [手机图](mobile/packTable.png) |
| META-07 | [雇佣店员](source/clerk.ora) | [手机图](mobile/clerk.png) |
| META-08 | [容错篮](source/basket.ora) | [手机图](mobile/basket.png) |
| META-09 | [任务单](source/desk.js) | [四档](proofs/tasks.png) |
| META-10 | [日签与第七日通栏](source/desk.js) | [四档](proofs/checkin.png)、[第七日](proofs/cases.png) |
| META-13 | [榜单排版](source/desk.js)、[榜单快照](source/data.json) | [四档](proofs/dailyBoard.png)、[四种名次](proofs/board-states.png) |
| META-14 | [青铜](source/bronze.ora)、[白银](source/silver.ora)、[黄金](source/gold.ora)、[铂金](source/platinum.ora)、[传说](source/legend.ora) | [五段位与设施灰阶](proofs/pieces.png) |
| META-15 经营部分 | [动效绘制](source/desk.js)、[时间线](source/motion.cjs)、[交互控制](source/viewer.js) | [原速](proofs/feedback.mp4)、[局部六帧](proofs/beats.png) |

六设施和五段位的造型、包边、接触阴影与材质保存在 [design.cjs](source/design.cjs)。同名文件分别在 source 保存分层 ORA、png 保存 512 × 512 母图、mobile 保存 192 × 192 透明分件。等级、奖励和状态字均实时排版。段位盾从一道折线递进到双折线、星、翼闪和翼冠，24、32、48 逻辑像素同时核对彩色和灰阶。

共用内景沿用 B07 关卡房间的木墙、天窗、窗框雨篷、阿柴、木框和软垫，叠一层局部柔光。四档分别按安全区重排。B01 提供纸张、资源槽与按钮，B02 提供钞票、好评及任务图标，B04 提供按压和撤销，B06 提供软陶塑形和云仓主题章。图鉴另行共用 StationChrome，未在本页模拟图鉴流程。

按 [v0.0.1 造型与材质](../../../../docs/美术制作规范_v0.0.1.md#造型与材质)复查后，经营与图鉴的标题统一放到 B01 木牌和两颗铆钉上。纸张左上受光，右下角保留一份短接触影。圆钮按母版的端帽与边缘切片绘制，短键与宽键保持相同厚度。任务单沿用 B01 的薄荷色领取键、礼物、进度槽和红点，珊瑚橘留给签到主入口。升级价格、钞票图标、文字和提醒红点与所属按钮共用一次按压变换。

[每日榜窗景](proofs/dailyBoard.png)与徽章按同一份样例的 `sortTheme` 取图。当前题目为超级云仓，四种榜单状态都露出高窗、机械臂和远处货柜。[预览导出](source/render.cjs)仅从 [B07 选关内景](../../../B07/v0.0.1/levels/plates)取对应手机宽度的上沿，保留原有工作板、暖木框和表格起点。升级、任务、签到和图鉴继续使用社区窗景。重建每日榜前需备齐 B07 对应主题的四档内景。

## 取数与动效

[source/data.cjs](source/data.cjs) 在构建时读取项目 assets/scripts/core 下的 meta.ts 与 daily.ts。设施取实际等级、价格和效果，单独标明货架最多 6 格。任务按 3 局、15 连击、单局零溢出各 200 钞票。七日按 100、150、200、250、300、400 钞票和 50 好评展示。榜单用 2026-12-12 超级云仓年货潮及种子 #449F，代入四组评审分数，调用项目函数生成前十和段位。玩家分数、时长、连击、余额及领取进度均为可复现的构图样例。

按下 70 ms、复位 110 ms。有效释放时更新一次，约 315 ms 内资源读数到位，整段 520 ms 内完成刻度弹起、勾选或盖章与差额淡出。减弱动效保留原位描边和约 140 ms 差额提示，直接到终值。原速片按 360 × 640 三屏并排，依次演示升级、任务和第七日好评，60 fps，共 4.5 秒。逐帧图还列出第三日普通签到。

## 已核验与边界

- [四档窗景](checks/assets.json)逐像素对照 16 个榜单状态与同档 B07 天窗，另核对 12 个社区页状态。榜单换景不改变工作板的位置。

- [分件校验](checks/assets.json) 重组 12 份 ORA 共 86 层，像素与合成稿一致。11 张手机图与各自 ORA 缩略图一致。另核对 7 天奖励和 4 条反馈的正常与减弱动效终帧。四档按实测文字基线和图标中心换算到 360 宽，升级键各元素下沉约 1.40–1.87，减弱动效位移为零。
- [文字采样](checks/type.json) 取四档共 88 组 Node 2 倍画布，在文字绘制前读取字形核心对应的实际衬底，最低约 4.65∶1。该测量针对所列状态和本机字体。
- [浏览器记录](checks/viewer.json) 在 Chrome 离线页用 360 × 640、390 × 845、430 × 932、360 × 840 逐档核对 14 个样例与 57 处控件位置，最小手机操作区 99 × 48。试过移出再移回、取消、多指、连点、键盘、灰度、热区、胶囊与签领。桌面另从零逐次完成 21 次升级，37,337 钞票用尽。
- [视频记录](checks/motion.json) 核对 H.264、1080 × 640、270 帧与时长。浏览器和设备尺寸模拟没有覆盖微信、抖音客户端真机、真实存档或正式结算。

## 复建

在本目录使用现有 Node 24 环境及项目美术工具依赖 @napi-rs/canvas、sharp、jszip、playwright。浏览器检查需要本机 Chrome，视频需要 FFmpeg 与 FFprobe。设计依赖 B01、B02、B04、B06、B07 同级目录。离线 index.html 已内嵌脚本与图像，可单独打开。

```powershell
node source/build.cjs
node source/plates.cjs
node source/data.cjs
node source/render.cjs
node source/motion.cjs
node source/check-assets.cjs
node source/check-type.cjs
node source/check-viewer.cjs
```

重建会重新导出同名 ORA。若已在绘图软件内单独调整图层，请先另存该版本。

