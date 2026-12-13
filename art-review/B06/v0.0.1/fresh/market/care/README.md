# B06b 鲜活单品 · 医药与鲜花 · v0.0.1

[六件主图与归类示例](proof.png) · [16、18、21、32 px 原大与灰阶](sizes.png) · [含先导件的同类对照](compare.png) · [分件检查](checks.json) · [轮廓比较](comparisons.json)

| 清单项 | 主图与识别特征 | 归类 | 可编辑稿 | 手机 PNG |
|---|---|---|---|---|
| ITEM-10 | [创可贴](png/bandage.png)，浅斜宽贴布，棉垫两侧露出透气孔 | 医药 | [6 层](source/bandage.ora) | [19,195 字节](mobile/bandage.png) |
| ITEM-11 | [体温计](png/thermometer.png)，红色球头朝向右下，与胶囊倾斜方向相反 | 医药 | [6 层](source/thermometer.ora) | [20,474 字节](mobile/thermometer.png) |
| ITEM-12 | [药剂](png/potion.png)，蓝盖琥珀瓶右侧配矮量杯 | 医药 | [10 层](source/potion.ora) | [20,798 字节](mobile/potion.png) |
| ITEM-13 | [玫瑰](png/rose.png)，珊瑚红花瓣向内卷，叶片横展 | 鲜花 | [9 层](source/rose.ora) | [25,173 字节](mobile/rose.png) |
| ITEM-14 | [向日葵](png/sunflower.png)，十枚黄色花瓣绕深褐花盘正面展开 | 鲜花 | [7 层](source/sunflower.ora) | [25,369 字节](mobile/sunflower.png) |
| ITEM-15 | [郁金香](png/tulip.png)，三尖紫色花冠，两片长叶托住花杯 | 鲜花 | [6 层](source/tulip.ora) | [22,786 字节](mobile/tulip.png) |

## 手机端校样

- 查看同类对照时请用 100% 显示。每组中间一行从左到右依次为 16、18 px 彩色和相同两档的灰阶，下方放大 18 px 剪影。先导[胶囊](../../goods/mobile/capsule.png)和[花束](../../goods/mobile/bouquet.png)仅供比较，未重复计入本组六件。
- 医药靠倾角和外形分辨。鲜花的三种单花都保留单一花心或花冠，与花束的扇形包纸、下方收口区分。每组四件分别两两对照，共 12 对。以透明度通道值 ≥ 128 为实形，取轮廓互不重叠的像素数除以并集像素数。最接近的是玫瑰与向日葵，16 px 相差 25 / 156，18 px 相差 34 / 197。建议优先看清这两件的卷瓣和深色花盘。该数值仅描述几何差异，不能推定玩家识别率。
- [可编辑造型](source/design.cjs)沿用[大促软陶着色器](../../../goods/source/clay.cjs)和左上前方受光。512 × 512 透明母版、144 × 144 手机分件均保留完整画布，中心锚点 (0.5, 0.5)。主图仅绘单品，类别由货架提示，投影与处理标记由外层提供。
- 全部手机图至少留 2 px 透明边。六件合计 133,795 字节，同时按 RGBA8 解码为 486 KiB，未计图集和缓存。回读 44 个 ORA 图层，逐像素复核重合成结果。手机分件与母版等比缩至四档，在面单白、夜幕蓝和分区底色上平均 RGB 绝对差最大为 3.684 / 255。
- 在此目录使用项目既有 Node、Canvas、sharp 和 JSZip，依次执行 `node source/build.cjs`、`node source/check.cjs`、`node source/compare.cjs` 可重建校样。仅作独立美术评审，未接入游戏，未做微信、抖音真机或真人辨识测试。
