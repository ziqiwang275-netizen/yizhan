# B07 · 发货清单与结算演出

2026-12-12　[美术制作规范 v0.0.1](../../../../docs/美术制作规范_v0.0.1.md)　微信 / 抖音小游戏竖屏独立候选

[四种结果并排](proofs/overview.png) · [离线试按](index.html) · [10 秒原速视频](proofs/results.mp4) · [分件尺寸](proofs/parts.png) · [交付映射与图层回读](checks/assets.json)

### 怎么看

打开本目录的 `index.html`。首张是第 30 关三星通关。切换手机窗口或结算情形，触碰纸面可直接跳到结算末帧。演出期间也能试按下方操作。去向以本页浮层展示，轻触浮层可退回原单。手机宽度下，校对控件在完整画面下方，可以向上滑动查看。

黄色按钮始终标注模拟。先选择成功、取消或未能播放，再轻触「模拟视频」。等待 1.08 秒后，只有成功会加发一次钞票。切换情形会终止尚未完成的领取。回看同一张单保留已领取状态，重置当前样例请点「新一局样例」。状态仅在本页内存中保存。离线样例没有广告、真实榜单、账号、存档、游戏跳转或奖励发放。

### 交付索引

| 资源号 | 源稿和交付件 | 校样 |
| --- | --- | --- |
| FLOW-08 通用单 | [单据排版](source/sheet.js)、[五层纸张母版](source/masters/slip.ora)、[无字合成](mobile/slip.png) | [总览](proofs/overview.png) · [11 行](proofs/win.png) · [8 行](proofs/daily.png) |
| FLOW-09 挑战 | [样例与成绩条件](source/data.cjs)、[排版与操作区](source/sheet.js) | [三星](proofs/win.png) · [两星重玩](proofs/again.png) · [一星且缺星](proofs/gate.png) · [爆仓](proofs/burst.png) · [时间到](proofs/timeout.png) · [终章转榜](proofs/finale.png) |
| FLOW-10 每日 | [段位及榜单](source/data.cjs)、[记录与统计](source/sheet.js) | [双纪录](proofs/daily.png) · [登顶](proofs/top.png) · [榜外](proofs/bronze.png) · [保留旧纪录](proofs/silver.png) · [今日新高](proofs/platinum.png) |
| FLOW-11 解压 | [整理量与累计](source/sheet.js) | [舒缓档主动收工](proofs/relax.png) |
| FLOW-12 奖励 | [钞票、好评、图鉴与领取状态](source/rewards.js) | [四档与六种状态](proofs/rewards.png) |
| FLOW-13 阿柴 | [动作源稿](actor/pose.js)、[签收单分层稿](source/masters/dispatch.ora)、[举单](actor/slip.png)、[纸箱](actor/parcel.png)、[帽子](actor/cap.png)、[分帽头部](actor/head.png) | [三段动作与 15 个姿势](proofs/actor.png) · [接触检查](checks/actor.json) · [小尺寸](proofs/parts.png) |
| FLOW-14 过场 | [时间轴](source/motion.js)、[交互与中断](source/view.js)、[原速编排](source/video.cjs) | [关键帧](proofs/motion.png) · [原速视频](proofs/results.mp4) |

### 信息与取样

- 使用真实 [结算入口](../../../../assets/scripts/view/AppFlow.ts) 的统计项、额外奖励条件和按钮去向。通用单列出本局得分、打包与上架分、打包次数、最高连包、最高连击、上架与 VIP、放错与弹回、溢出、道具次数和用时。每日单突出本局、今日、历史三个分数，保留上架量、连包、连击、存活和今日轮次。解压单强调完成量和累计整理，无评级、星数、失败或双倍提示。
- [样例生成器](source/data.cjs) 在本地读取关卡参数，用内存中的 [Game](../../../../assets/scripts/core/game.ts) 结算挑战评级、星数和差距。第 21 关采用 49100 目标与 29460 的 B 线，分别显示剩 12 秒时溢出满格和时间耗尽时差 280 分。第 10 关按总星数差 1 星处理，末关不生成第 100 关。首通仅在首度完成整章时给出好评。
- 每日沿用 B06e 盲盒潮玩夜市的固定校样日期 2026-12-16 与种子标识 #3E53。按 [每日规则](../../../../assets/scripts/core/daily.ts) 分别取本次段位和今日最佳在当日样本榜上的名次、分差与超越比例。历史与今日纪录可同时出现，未破纪录时仍显示两个最佳分。固定日期、成绩和尝试次数只为校对各分支。
- 钞票参考 [挑战算法](../../../../assets/scripts/core/meta.ts) 与 [每日算法](../../../../assets/scripts/platform/storage.ts)。结算值由固定样例触发，未模拟整场分拣历程。两星重玩另测无视频额度。多个图鉴名称单独成行，首通好评和图鉴好评不会被双倍加发。成功后同时刷新本局钞票与总额，已领按钮禁用。

### 画面和动作

主操作沿用首页珊瑚橘陶键与深咖字。普通按压时键面和文字一起下沉，取消覆盖圆角的矩形暗片。减弱动效只在键面内沿留压痕。双倍领取和等待状态使用分层底边与左上柔光，到账后留勾。

沿用 B07 选关台的高窗、木缘、织物和成绩章。场景不带选关台的探头角色，确保一屏只有一个阿柴。B01 纸张和铜钉用于分层母版，B02 的箱子和代币、B04 的头身分件和按压时序、B06 的舒缓叶片、B08 的五级段位盾在此合成。手机预览的全部资源内嵌在 HTML，重新制作时由 [绘制器](source/render.cjs) 读取各批次母版。社区窗景只在 [材质对照](proofs/parts.png) 中保留作备用。

| 区段 | 可见反馈 |
| --- | --- |
| 0–200 ms | 先给结果标题，再向下展开纸张。成绩章在 80 ms 落下。切情形时提示牌用 220 ms 翻面 |
| 215 / 305 / 395 ms | 只压入实际获得的星数，未获得的留空心轮廓。两种失利都无升星与举单 |
| 620–880 ms | 金额行与钞票图形轻压一次。模拟到账另用 320 ms 强调最终值 |
| 胜利 | 先看单角，108–445 ms 举起签收单，580 ms 稳住。右爪抓左下角，给红色签收章留出位置，尾巴晚于抬爪回落 |
| 失利 | 双爪随箱边转动，60–421 ms 将纸箱扶正。左爪留在箱旁，右爪 449 ms 抬起，710 ms 碰到帽檐，730–960 ms 把帽子推正，1210 ms 落回箱边 |
| 收工 | 72 ms 和 110 ms 两爪先后抬起，闭眼舒展。826 ms 起放松，尾巴最后在 1430 ms 回到原位。没有警告、评级和压力提示 |
| 中断与低动效 | 按钮按下 70 ms、回位 110 ms。移出后移回不提交。点按或切页终止旧动作，去向即时出现，旧单 180 ms 收起。低动效直接呈现最终姿态，按下只画内沿，回看不重播加发 |

[尺寸登记](checks/assets.json) 列出四档图像尺寸、原点参考、角色分件透明边距及最终显示尺寸。界面以左上为原点，单据横向居中并动态排版。角色采用 1160 × 960 的装配坐标，帽檐、双手及道具按 [接触点](actor/pose.js) 工作，输出保留透明边缘，禁止紧裁。手机上纸面宽 332–396.6，角色装配区宽 100.6–140.9，签收单宽 25.7–36.0 逻辑像素。所有数字和按钮文案均由校样页实时排版。

### 复核记录

- [角色接触检查](source/check-actor.cjs)在 290 × 240 像素的装配区域中按 60 fps 采样，每种动作取 0–1500 ms 共 91 帧，合计 273 帧。使用签收单分层稿的原始爪印图层和绘制变换核对遮挡。右爪没有压住眼睛或爪印，扶箱时左爪始终与箱面相交，帽子转动期间手与帽檐始终相接。低动效、跳过和落稳画面另见整屏检查。
- [布局和实际文字衬底](checks/scenes.json) 覆盖 12 个样例 × 4 档。376 次静态合成、11916 处文字采样，最低正文对比度约 5.09∶1，最小字号 12，热区最窄 103、最矮 48，相邻最小间距 8。低动效与跳过时的最终图像逐像素一致。微信和抖音分别使用保守胶囊占位。
- [原大校样](checks/proofs.json) 回读 12 张四屏 PNG，48 个手机画面与源绘图逐像素一致。[母版回读](checks/assets.json) 检查两份 ORA 的 CRC、叠层和合成 PNG。
- [Chrome 触控检查](checks/viewer.json) 检查四档手机与桌面键盘。手机共 368 次点按、16 组撤销、12 组等待防重、8 次单笔加发、4 次等待中切页及 4 次直接中断演出。页面无运行错误和外网请求。浏览器原始截图另存于 [checks/browser](checks/browser)。
- [视频检查](checks/video.json) 回读 H.264、1920 × 1080、60 fps、600 帧。每段原速，前 3 秒为角色，随后 4 秒为奖励，末 3 秒为按压、低动效与收起。抽检 10 帧的 30 个独立屏区，最大亮度平均绝对差 1.665。
- 以上仅覆盖独立静态、动画与本地浏览器。未接入游戏，未验证微信和抖音真机触控、帧耗、系统胶囊实测或真实广告回调。

### 重建

在本目录使用项目现有 Node、中文字体、@napi-rs/canvas、sharp、jszip、Playwright、Chrome、ffmpeg 和 ffprobe，确保 Node 可以解析已有依赖。运行顺序如下。

```powershell
node source/data.cjs
node source/skins.cjs
node source/render.cjs
node source/check-actor.cjs
node source/check-scenes.cjs
node source/proofs.cjs
node source/check-viewer.cjs
node source/video.cjs
node source/inventory.cjs
```
