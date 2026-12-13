# B06d 超级云仓 · 美妆、美食与数码 · v0.0.1

[六件造型与分层](proof.png) · [16 与 24 px 对照](compare.png) · [多底色、灰阶与剪影](sizes.png) · [分件检查](checks.json) · [两两比较](comparisons.json)

| 清单项 | 主图与识别特征 | 归类 | 可编辑稿 | 手机 PNG |
|---|---|---|---|---|
| ITEM-49 | [面霜](png/cream.png)，圆矮紫罐、奶油尖与金色旋盖 | 美妆 | [9 层](source/cream.ora) | [23,888 字节](mobile/cream.png) |
| ITEM-50 | [甲油](png/polish.png)，朱红方瓶右侧留出独立刷头 | 美妆 | [11 层](source/polish.ora) | [20,634 字节](mobile/polish.png) |
| ITEM-51 | [妆镜](png/mirror.png)，浅蓝圆镜，珊瑚红手柄朝右下 | 美妆 | [8 层](source/mirror.ora) | [23,261 字节](mobile/mirror.png) |
| ITEM-52 | [汉堡](png/burger.png)，圆顶面包、起伏的生菜和折角芝士 | 美食 | [7 层](source/burger.ora) | [21,937 字节](mobile/burger.png) |
| ITEM-53 | [寿司](png/sushi.png)，微斜的鱼片和浅色饭团 | 美食 | [6 层](source/sushi.ora) | [21,979 字节](mobile/sushi.png) |
| ITEM-54 | [手表](png/watch.png)，表带向上下伸展，深蓝表盘配浅色指针 | 数码 | [9 层](source/watch.ora) | [21,872 字节](mobile/watch.png) |

## 手机试读

- [造型源稿](source/design.cjs)沿用[大促软陶着色器](../../goods/source/clay.cjs)的左上前方受光。母版为 512 × 512 sRGB 透明 PNG，手机分件 144 × 144，保持画布和中心锚点 (0.5, 0.5)。汉堡单品不带餐盘。类别由柜顶挂牌提供。
- [小尺寸对照](compare.png)左半按 100% 查看，依次是彩色、灰阶和剪影。右半放大像素，先看前两行圆镜与表盘。妆镜下方只有一支斜柄，手表的上下端各有一段直带。手机分件各取 16 和 24 px，以透明度通道值 ≥ 128 计作实形。两件剪影中只属于一件的像素分别占并集的 41.4% 和 41.1%，数值仅表示轮廓差异。
- 手机图最窄透明边 2 px，六件共 133,571 字节，同时按 RGBA8 解码为 486 KiB，未计图集和缓存。逐层回读 50 个 ORA 图层后重合成，逐像素核对通过。两套 PNG 缩至 16、18、21、32 px 后在面单白、夜幕蓝和分区色上平均 RGB 绝对差最大为 3.060 / 255。
- 本目录使用项目既有 Node、Canvas、sharp 和 JSZip，依次执行 `node source/build.cjs`、`node source/check.cjs`、`node source/compare.cjs`。本组为独立校样，未接入游戏，未做微信、抖音真机及真人辨识测试。
