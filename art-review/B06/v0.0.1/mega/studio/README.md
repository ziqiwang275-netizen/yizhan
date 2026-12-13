# B06d · 云仓服饰和文创六件单品

2026-12-12 · 《驿站不慌》美术制作规范 v0.0.1 · 微信及抖音竖屏 · 独立出样，待评审

[原画与分件](proof.png) · [手机原大、灰度及剪影](sizes.png) · [与夜市鞋包对照](pairs.png) · [尺寸和图层检查](checks.json)

四件服饰供云仓第四列，两件文创供第五列。图底部的分类名与底色仅供核对。箱面单品只画商品，柜头大类图形另行绘制。

| 编号 | 母图 | 识别重点 | 可编辑稿 | 144 px 手机 PNG |
| --- | --- | --- | --- | --- |
| ITEM-55 | [裙装](png/dress.png) | 泡泡袖，收腰处系结，三瓣伞裙 | [10 层](source/dress.ora) | [25,526 字节](mobile/dress.png) |
| ITEM-56 | [跑鞋](png/runner.png) | 青色低帮、双侧条，鞋头向左 | [9 层](source/runner.ora) | [20,411 字节](mobile/runner.png) |
| ITEM-57 | [外套](png/coat.png) | 奶白翻领、长袖与双排纽扣 | [8 层](source/coat.ora) | [26,622 字节](mobile/coat.png) |
| ITEM-58 | [手袋](png/tote.png) | 姜黄袋身直立，前后各一只短提手 | [8 层](source/tote.ora) | [22,890 字节](mobile/tote.png) |
| ITEM-59 | [图书](png/books.png) | 三本错落叠放，中册书脊反向，上册夹书签 | [10 层](source/books.ora) | [21,275 字节](mobile/books.png) |
| ITEM-60 | [颜料](png/paint.png) | 木盘右侧留缺口，四团颜料与一支蘸色笔 | [10 层](source/paint.ora) | [27,207 字节](mobile/paint.png) |

## 评审重点

- 在 16、18、21、32 px 下并排查看云仓与夜市鞋包。两双鞋的鞋头朝向相反。手袋双短提手之间有两个小孔，潮包肩带围成一个大孔。按 Alpha ≥ 128 取 16 × 16 px 剪影，两双鞋相差 68 个像素，两只包相差 46 个像素。
- 六件商品内部，16 px 灰度下裙装与外套最接近，比较收腰和长袖。纯剪影下外套与手袋最接近，比较翻领和提手。像素差异用于排序复核，辨认速度仍需真机实测。
- 144 px 手机图各边至少留 3 px 全透明，按 Alpha ≥ 128 计，主形长边占图幅 90.28%–91.67%。已复看面单白、夜幕蓝、分区色、灰度及剪影。
- 六套 512 px ORA 共 55 层，回读逐层合成与母图像素一致。手机图共 143,931 字节，RGBA8 同时解码约 486 KiB，未计图集空隙和额外缓存。

## 重建

[造型、色板和图层](source/design.cjs)沿用 B06 的[软陶绘制器](../../goods/source/clay.cjs)，按 256 单位构图放大两倍。使用现有 Node 环境，在本目录依次执行以下命令。

```powershell
node source/build.cjs
node source/check.cjs
node source/pairs.cjs
```

最后一条命令只读引用[夜市球鞋](../../night/style/mobile/sneaker.png)与[夜市潮包](../../night/style/mobile/bag.png)。本目录仅含独立美术分件与校样，未接入游戏，未做真机测试。
