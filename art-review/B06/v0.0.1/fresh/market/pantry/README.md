# B06b · 生鲜与饮品六件

[六件分层稿](proof.png) · [手机原大与灰阶](sizes.png) · [含先导鲜鱼和奶茶的八件对照](compare.png)

本目录单独提供 6 件面单商品，生鲜与饮品各 3 件。沿用先导稿的哑光软陶、左上方光源、滚圆边缘与内部接触阴影。主图不印类别或底色，列头和包裹的绑定由外层提供。

| 编号 | 单品及识别要点 | 类别 | 可编辑源稿 | 手机分件 |
|---|---|---|---|---|
| ITEM-01 | [龙虾](png/lobster.png)的双钳举起，卷尾偏右 | 生鲜 | [14 层](source/lobster.ora) | [26,538 字节](mobile/lobster.png) |
| ITEM-03 | [牛排](png/steak.png)厚切面与奶白脂边 | 生鲜 | [7 层](source/steak.ora) | [23,363 字节](mobile/steak.png) |
| ITEM-04 | [草莓](png/strawberry.png)上宽下尖的心形红果、绿萼 | 生鲜 | [6 层](source/strawberry.ora) | [22,722 字节](mobile/strawberry.png) |
| ITEM-06 | [咖啡](png/coffee.png)矮蓝杯与右侧杯把，心形奶泡 | 饮品 | [7 层](source/coffee.ora) | [22,223 字节](mobile/coffee.png) |
| ITEM-07 | [果汁](png/juice.png)折顶方盒、弯吸管和橙片 | 饮品 | [12 层](source/juice.ora) | [20,447 字节](mobile/juice.png) |
| ITEM-08 | [茗茶](png/tea.png)敞口盏、圈足与两片茶芽 | 饮品 | [8 层](source/tea.ora) | [23,618 字节](mobile/tea.png) |

## 装配与复核

- [绘制代码](source/design.cjs)和[共用软陶着色](../../../goods/source/clay.cjs)均按 256 单位方格设计。母图为 512 × 512、手机 PNG 为 144 × 144，采用 sRGB 和透明背景。以中心 (0.5, 0.5) 作锚点，等比放入 360 × 321 箱体中 184 × 184 主图框。保留边距，不重复加地面投影。
- [尺寸检查](checks.json)回读 54 个 ORA 图层并合成，逐像素比对通过。六件手机 PNG 共 138,911 字节。六图同时以 RGBA8 解码占 497,664 字节，约 486 KiB，未计图集和缓存。使用独立分件与母图在白底、夜幕蓝和分区色底对照 16、18、21、32 px，最大平均 RGB 绝对差为 3.177 / 255。
- [剪影检查](compare.json)加入先导[鲜鱼](../../goods/mobile/fish.png)与[奶茶](../../goods/mobile/milk_tea.png)，共 8 件，按 16 和 18 px 各 28 对，以 Alpha ≥128 区分前后景。两档最接近的轮廓分别为草莓与奶茶、草莓与茗茶。实际小屏应优先检查杯口、茶叶与果尖。这些像素差异只能用于筛选相近物件，未验证真实玩家识别率。
- 在本目录使用已有 Node、Canvas、sharp 及 JSZip，依次执行 `node source/build.cjs`、`node source/check.cjs`、`node source/compare.cjs`。所有检查限于离线美术校样，未接入游戏。
