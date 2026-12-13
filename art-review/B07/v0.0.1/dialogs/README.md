# 驿站不慌 · B07 第二组 · 暂停与救场

2026-12-12 · v0.0.1 · FLOW-04–07 共 4 项出样，待美术评审

[18 个场景试按](index.html) · [8.5 秒原速视频](proofs/dialogs.mp4) · [三模式](proofs/pauses.png) · [道具](proofs/props.png) · [视频结果](proofs/video.png) · [不可用原因](proofs/limits.png)

![挑战暂停、喘息和复活](proofs/overview.png)

## 建议试按顺序

直接在浏览器打开本目录的 `index.html`，保留旁边的 `board/plates`。手机上向下滚动切换场景、尺寸和模拟结果。可以同时检查减弱动效、灰度、点击区、微信和抖音胶囊。四档为 360 × 640、390 × 845、430 × 932、360 × 840，下面的四屏对照均按 1× 排列。

| 任务 | 操作与判断 | 四屏对照 |
|---|---|---|
| FLOW-04 暂停 | [挑战](index.html#challenge)继续后，点右上暂停键复开。[每日](index.html#daily)显示固定样例 2026.12.16 和 #3E53，重开沿用同题。[解压](index.html#easy)按悠闲、舒缓、轻快循环换档，注明换档重新开始 | [挑战暂停](proofs/challenge.png) |
| FLOW-05 道具 | [有库存](index.html#stock)时不同时显示今日免费。[免费](index.html#free)、[好评不足](index.html#poor)、[视频用尽](index.html#spent)各看一次。好评、道具本局次数与视频次数分开，面单高度随选项数调整 | [最长四选项](proofs/stock.png) |
| FLOW-05 清仓 | [清仓](index.html#clear)先点食品空架，再选美妆架。等待时保留 3 件，成功才改为 0 件，分数由 1260 变为 1393，打包数增至 3，清仓余量归零。可重看选择另两列。[帮手](index.html#helper)按 5 件展示 | [先选列](proofs/clear.png) |
| FLOW-06 复活 | [挑战爆仓](index.html#revive)先定格 180 ms，再提示 12 秒、差 140 分。[每日爆仓](index.html#dailyRevive)只提示得分和冲榜。成功后清空传送带、复位溢出、停带 6 秒，货架保持不变。放弃直接提示结算去向 | [复活面板](proofs/revive.png) |
| FLOW-07 模拟视频 | 在评审区先选完成、取消或暂不可用，再试三个道具、复活和[双倍钞票](index.html#double)。等待期间不再接受领取操作。非成功时不扣次数，复活仅留进入结算。[额度用尽](index.html#doubleEmpty)显示禁用原因 | [六态对照](proofs/video.png) |

## 造型与反馈

- 暖木签板、薄荷夹座和奶油纸面沿用 B01 光向与材质。主动作使用原珊瑚橘胶囊，重开和切档用薄荷色。退回、放弃与取消保留独立位置。标题、差距、额度及时间均为独立文字。
- 暂停、道具、复活和清仓选列与 B06 每日、解压共用单层 [B01 遮罩](../../../B01/v0.0.1/foundation/png/scrim.png)。清仓时有货的列保留暖光，空架留在暗部。未复活转入结算时，遮罩减至自身的 80%，关闭后撤去遮罩。
- [清仓选列](proofs/props.png)的提示条沿用签板纸面，补出左上受光与叠纸底边。齿线将道具与操作说明隔开，保留原来货架和取消键的热区。
- [暂停扣与电视机](signs/README.md)依靠双柱、播放、三点、勾和感叹号辨认。取消用琥珀色圆底和叉号。[复活三件套](rescue/README.md)分别画扫帚、空槽箭头和传送带，避免与红心、沙漏混淆。
- 按下沿用 B04 的 70 ms 下沉和 110 ms 释放曲线。抬手即确认，切页撤旧键，不在新界面补播旧键回弹。面单入场 220 ms，稳定后开放点击。减弱动效时直接显示，按键仅强化轮廓。模拟等待 1.2 秒，切换场景、重看、失焦或中途离开会中止等待。
- 真实服务耗时未测。每日日期、库存、剩余次数和钞票均为独立样例。双倍只演示 68 → 136 的确认过程，完整明细见[三模式结算](../results/README.md)。成功、取消或失败画面会保留供评审。重开、返回和结算只显示去向，未实现整局操作。

## 源稿及验证

[面单与按钮源稿](source/masters/) · [材质生成](source/skins.cjs) · [版式与状态](source/scene.js) · [交互](source/view.js) · [场景参数](source/render.cjs) · [底图与读数](board/README.md)

| 检查 | 结果 |
|---|---|
| [分件](signs/checks.json)、[复活](rescue/checks.json)、[签板](checks/scenes.json) | 11 份 ORA 共 76 层，逐层重组回读一致。另存 8 张透明手机图与 3 张面板 WebP |
| [底图](board/checks.json) | 16 组共 64 张 2× WebP，核对 952 个货格、8 组复活对照、20 张道具使用后画面。底图只供评审，未计入运行包体 |
| [绘制与区域](checks/scenes.json) | 四档共 72 个入口组合、1212 次绘制、276 组普通与减弱动效对照。热区最小 48 × 48，间隔最小 10，检查安全区和两端胶囊占位 |
| [高窗对照](checks/scenes.json) | 4 档各取 8 种状态，对比弹层上方 20 行像素与原底图叠加 B01 遮罩的结果。32 组一致。复看[挑战暂停](proofs/challenge.png)和[清仓选列](proofs/clear.png) |
| [浏览器](checks/viewer.json) | Chrome 离线模拟 191 组触摸，覆盖四档 18 场、38 段视频结果、重复点、禁用、取消、多指、滑出再移回、切页、失焦、重开暂停及桌面键盘 |
| [成片](checks/video.json) | 16 个手机视口回读相同。1920 × 1080、60 fps、510 帧，抽查 17 帧的三屏。清仓第 125–196 帧仍在等待，第 197 帧首次显示成功 |

仅在美术分支做独立校样，未接入游戏、广告或存档。微信与抖音真机安全区、帧率、触控和视频回调仍待验证。

## 重建

在现有 Node 环境使用 @napi-rs/canvas、sharp、JSZip、Playwright、Chrome、FFmpeg 和 ffprobe。若改动分件，先按 signs、rescue、board 各自的说明重建，再从本目录执行。

```powershell
node source/skins.cjs
node source/render.cjs
node source/overview.cjs
node source/proofs.cjs
node source/check-scenes.cjs
node source/check-viewer.cjs
```

[返回 B07](../README.md) · [分批制作计划](../../../../docs/美术重制分批制作计划_v0.0.1.md) · [逐项校对](../../../review/v0.0.1/alignment/items.md)
