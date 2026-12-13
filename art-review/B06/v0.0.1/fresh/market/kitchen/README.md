# B06b · 烘焙和热食八件单品

2026-12-12 · 《驿站不慌》美术制作规范 v0.0.1 · 微信及抖音竖屏 · 独立出样，待评审

[原画与分件](proof.png) · [手机原大、暗底、灰度与剪影](sizes.png) · [尺寸和图层检查](checks.json)

图示底部的商品与类名仅用于核对归类。箱面只印单品，列名和面单色由当前主题决定。蛋糕在鲜活主题归入烘焙，后续云仓复用同一主图，改归美食。此处未制作云仓画面。

| 编号 | 母图 | 识别重点 | 可编辑稿 | 144 px 手机 PNG |
| --- | --- | --- | --- | --- |
| ITEM-17 | [蛋糕](png/cake.png) | 三角切角、莓酱夹心和一颗草莓 | [9 层](source/cake.ora) | [24,770 字节](mobile/cake.png) |
| ITEM-18 | [牛角包](png/croissant.png) | 中段酥卷厚、两端内弯、下方留空 | [9 层](source/croissant.ora) | [20,168 字节](mobile/croissant.png) |
| ITEM-19 | [甜甜圈](png/donut.png) | 糖霜包裹面圈，中心穿透 | [6 层](source/donut.ora) | [26,246 字节](mobile/donut.png) |
| ITEM-20 | [杯糕](png/cupcake.png) | 波纹纸托和向上收尖的奶油旋纹 | [6 层](source/cupcake.ora) | [21,704 字节](mobile/cupcake.png) |
| ITEM-21 | [拉面](png/ramen.png) | 漆碗、悬在汤面上的两根筷子与挑起的面 | [11 层](source/ramen.ora) | [27,364 字节](mobile/ramen.png) |
| ITEM-22 | [饺子](png/dumpling.png) | 收拢的六道褶，底部连成完整月牙 | [9 层](source/dumpling.ora) | [21,832 字节](mobile/dumpling.png) |
| ITEM-23 | [披萨](png/pizza.png) | 上宽下尖，烤饼边与圆片肉 | [6 层](source/pizza.ora) | [22,912 字节](mobile/pizza.png) |
| ITEM-24 | [便当](png/bento.png) | 朱色饭盒的长方轮廓，米饭和两格配菜 | [9 层](source/bento.ora) | [27,073 字节](mobile/bento.png) |

## 原大检查

在 [sizes.png](sizes.png) 中以 100% 查看 16、18、21 和 32 px。饺子和蛋糕初稿在面单白上边缘偏浅，已用暖色褶边、莓色奶油沿加强轮廓。16 px 的 28 个两两比较中，牛角包和饺子在灰度与剪影下的平均像素差最小。请优先看这两件在移动中能否靠双角下方的空隙和闭合底边区分。像素差只用于选择复核对象，玩家识别率仍待实测。

八套 512 px 母图共 65 个图层。手机 PNG 合计 192,069 字节，按 RGBA8 同时解码约 648 KiB，不含图集空隙或额外缓存。手机图每边至少 2 px 全透明，主形长边按 Alpha ≥ 128 计占画布 90.28%–93.06%。分层稿逐层回读合成与母图像素相同。

## 重建

[造型、色板和图层](source/design.cjs)使用与先导单品相同的[软陶绘制器](../../../goods/source/clay.cjs)，256 单位构图放大两倍。使用现有 Node 环境，在本目录依次执行以下命令。

```powershell
node source/build.cjs
node source/check.cjs
```

本目录仅含独立游戏美术分件及局部预览，未接入游戏，未进行真机测试。
