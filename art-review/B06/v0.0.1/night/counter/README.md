# B06c 夜市单品 · 美妆与数码 · v0.0.1

[八件造型与分层](proof.png) · [16 与 24 px 试读](compare.png) · [多底色、灰阶与剪影](sizes.png) · [分件检查](checks.json) · [两两比较](comparisons.json)

| 清单项 | 主图与识别特征 | 归类 | 可编辑稿 | 手机 PNG |
|---|---|---|---|---|
| ITEM-25 | [口红](png/lipstick.png)，斜切红膏、金色腰环和莓紫管身 | 美妆 | [8 层](source/lipstick.ora) | [18,213 字节](mobile/lipstick.png) |
| ITEM-26 | [美甲](png/nails.png)，右手背朝外，拇指左展，五枚彩甲 | 美妆 | [10 层](source/nails.ora) | [21,334 字节](mobile/nails.png) |
| ITEM-27 | [护肤](png/lotion.png)，薄荷色直立瓶身，长泵嘴朝左 | 美妆 | [8 层](source/lotion.ora) | [19,793 字节](mobile/lotion.png) |
| ITEM-28 | [粉饼](png/compact.png)，向上翻开的圆镜、粉盘和斜带粉扑 | 美妆 | [11 层](source/compact.ora) | [27,635 字节](mobile/compact.png) |
| ITEM-29 | [手机](png/phone.png)，圆角背板、两枚竖排镜头和闪光灯 | 数码 | [8 层](source/phone.ora) | [20,338 字节](mobile/phone.png) |
| ITEM-30 | [耳机](png/headset.png)，靛色弧梁与橙色双耳杯，中间留空 | 数码 | [7 层](source/headset.ora) | [24,270 字节](mobile/headset.png) |
| ITEM-31 | [相机](png/camera.png)，横向机身、取景窗和大圆镜头 | 数码 | [12 层](source/camera.ora) | [24,860 字节](mobile/camera.png) |
| ITEM-32 | [笔电](png/laptop.png)，蓝屏与展开的双排键盘、触控板 | 数码 | [9 层](source/laptop.ora) | [19,307 字节](mobile/laptop.png) |

## 试读和复核

- [造型源稿](source/design.cjs)沿用[大促软陶着色器](../../goods/source/clay.cjs)的左上前方受光。母版为 512 × 512 sRGB 透明 PNG，手机分件 144 × 144，保持画布和中心锚点 (0.5, 0.5)。面单仅绘单品，挂牌由场景提供。口红、耳机和相机在云仓沿用同一主图。
- [小尺寸对照](compare.png)左半按 100% 查看，同尺寸下依次是彩色、灰阶和剪影。右半放大像素，检查长泵嘴能否保持横向轮廓、耳罩之间能否留出空隙。手机分件各取 16 和 24 px，透明度通道值 ≥ 128 计作实形。每对剪影只属于其中一件的像素数除以并集像素数，口红与泵瓶分别为 31.9% 和 33.9%，粉饼与耳机分别为 40.0% 和 42.9%。这些比例只描述几何差异。
- 手机图最窄透明边 2 px，八件共 175,750 字节，同时按 RGBA8 解码约 648 KiB，未计图集和缓存。逐层回读 73 个 ORA 图层后重合成，逐像素核对通过。两套 PNG 缩至 16、18、21、32 px 后在面单白、夜幕蓝和分区色上平均 RGB 绝对差最大为 4.692 / 255。
- 本目录使用项目既有 Node、Canvas、sharp 和 JSZip，依次执行 `node source/build.cjs`、`node source/check.cjs`、`node source/compare.cjs`。本组为独立校样，未接入游戏，未做微信、抖音真机及真人辨识测试。
