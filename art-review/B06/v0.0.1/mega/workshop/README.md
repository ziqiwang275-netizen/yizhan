# B06d · 超级云仓的文创与萌宠

[六件分层稿](proof.png) · [四档尺寸与灰阶](sizes.png) · [骨头白底与口粮对照](compare.png)

本组提供两件文创和四件萌宠商品。商品主图的笔筒与铅笔同框，柜头的文创标志保留书和笔。猫粮保留两个高尖耳，使用深色袋底托住右侧的颗粒，方便在来件传送带上和夜市平口狗粮袋区分。

| 编号 | 主图与识别要点 | 分区 | 可编辑稿 | 手机分件 |
|---|---|---|---|---|
| ITEM-61 | [文具](png/pencils.png)的三支彩铅从蓝笔筒向外散开 | 文创 | [14 层](source/pencils.ora) | [19,206 字节](mobile/pencils.png) |
| ITEM-62 | [拼图](png/puzzle.png)上、左凸出，右、下留凹口 | 文创 | [3 层](source/puzzle.ora) | [19,608 字节](mobile/puzzle.png) |
| ITEM-63 | [骨头](png/bone.png)两端有圆头，深烤色外层包住乳白内芯 | 萌宠 | [3 层](source/bone.ora) | [20,098 字节](mobile/bone.png) |
| ITEM-64 | [猫粮](png/catfood.png)尖耳袋与右下颗粒 | 萌宠 | [12 层](source/catfood.ora) | [25,507 字节](mobile/catfood.png) |
| ITEM-65 | [宠衣](png/vest.png)无袖背心、滚边和白爪标 | 萌宠 | [7 层](source/vest.ora) | [23,814 字节](mobile/vest.png) |
| ITEM-66 | [鱼缸](png/fishbowl.png)弧形玻璃、厚缸口和橙色金鱼 | 萌宠 | [13 层](source/fishbowl.ora) | [28,048 字节](mobile/fishbowl.png) |

## 手机试读

- [小尺寸对照](compare.json)加入夜市的[狗粮](../../night/arcade/mobile/kibble.png)与[猫罐](../../night/arcade/mobile/catcan.png)。8 件在 16、18 px 下各检查 28 对，按 Alpha ≥ 128 区分剪影。猫粮和狗粮在两档的剪影差异为 28、42 个像素。猫粮与猫罐为 37、50 个像素。
- 骨头在面单白 `#fffcf4` 上单独检查。16、18 px 图中分别有 38、47 个像素达到 3∶1 对比度，四个象限均有深色像素。该数值只描述合成后达到阈值的像素，边缘抗锯齿和浅色内芯也会影响实际观感。未测真人识别率。
- [图层与尺寸检查](checks.json)回读 52 个 ORA 图层，按顺序合成后与 512 × 512 主图逐像素相同。6 张 144 × 144 手机 PNG 共 136,281 字节，同时按 RGBA8 解码占 497,664 字节，约 486 KiB，未计图集与缓存。三个底色下比较主图与手机图缩至 16、18、21、32 px 的画面，平均 RGB 绝对差最大为 3.048 / 255。

[设计稿](source/design.cjs)按 256 单位方格构造，复用[软陶着色](../../goods/source/clay.cjs)。PNG 均为 sRGB 透明底，中心锚点 (0.5, 0.5)，等比装入 360 × 321 箱体中 184 × 184 主图框。重建时在本目录依次执行 `node source/build.cjs`、`node source/check.cjs` 和 `node source/compare.cjs`。仅用于独立评审，未接入游戏或验证微信、抖音真机。
