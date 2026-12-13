# B06c · 夜市潮玩里的萌宠与影音

[八件分层稿](proof.png) · [四档原大与灰阶](sizes.png) · [易混商品逐像素对照](compare.png)

面单只印商品。萌宠与影音各四件，由柜头负责归类。吉他保留向右上方扬起的琴颈，用琥珀黄琴箱和圆音孔区别于柜头的吉他与音符组合。

| 编号 | 主图与识别要点 | 分区 | 可编辑稿 | 手机分件 |
|---|---|---|---|---|
| ITEM-41 | [狗粮](png/kibble.png)的封口袋、垂耳与颗粒 | 萌宠 | [14 层](source/kibble.ora) | [26,594 字节](mobile/kibble.png) |
| ITEM-42 | [猫罐](png/catcan.png)的翘盖、拉环和猫耳标 | 萌宠 | [12 层](source/catcan.ora) | [28,074 字节](mobile/catcan.png) |
| ITEM-43 | [毛球](png/yarn.png)交叠粗线，右下留一段线尾 | 萌宠 | [8 层](source/yarn.ora) | [28,560 字节](mobile/yarn.png) |
| ITEM-44 | [宠窝](png/bed.png)低靠背、凹口软垫和骨头枕 | 萌宠 | [7 层](source/bed.ora) | [19,552 字节](mobile/bed.png) |
| ITEM-45 | [吉他](png/guitar.png)的收腰琴身、长颈和音孔 | 影音 | [10 层](source/guitar.ora) | [23,565 字节](mobile/guitar.png) |
| ITEM-46 | [黑胶](png/vinyl.png)深色整圆与橘红唱标 | 影音 | [7 层](source/vinyl.ora) | [27,492 字节](mobile/vinyl.png) |
| ITEM-47 | [麦霸](png/mic.png)的圆网头、束环和短柄 | 影音 | [8 层](source/mic.ora) | [22,542 字节](mobile/mic.png) |
| ITEM-48 | [影碟](png/disc.png)银盘错开，露出片盒的方角 | 影音 | [9 层](source/disc.ora) | [25,911 字节](mobile/disc.png) |

## 小屏复核

[尺寸检查](checks.json)回读 75 层 ORA，按原顺序重组后与 512 × 512 母图逐像素相同。八件 144 × 144 手机 PNG 共 202,290 字节，同时按 RGBA8 解码占 663,552 字节，约 648 KiB，未计图集与缓存。三个底色下比较母图和手机图缩至 16、18、21、32 px 的结果，最大平均 RGB 绝对差为 4.308 / 255。

[逐对检查](compare.json)读取 8 件手机图，在 16 和 18 px 下各检查 28 对。猫罐拉环抬高，宠窝靠背压低，二者剪影在两档分别有 50 和 63 个像素不同。黑胶和影碟分别有 26 和 38 个像素不同，灰阶下另有深盘与亮盘之分。剪影按 Alpha ≥ 128 计算，数据用于定位相似物件，未实测玩家识别率。

[设计稿](source/design.cjs)按 256 单位方格构造，复用[软陶着色](../../goods/source/clay.cjs)。所有 PNG 均为 sRGB 透明底，中心锚点 (0.5, 0.5)，保留边距等比放入 360 × 321 包裹的 184 × 184 主图框。重建时在本目录依次执行 `node source/build.cjs`、`node source/check.cjs`、`node source/compare.cjs`。校样独立于游戏，未接入微信或抖音。
