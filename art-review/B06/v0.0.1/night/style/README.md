# B06c · 夜市潮玩与穿搭八件单品

2026-12-12 · 《驿站不慌》美术制作规范 v0.0.1 · 微信及抖音竖屏 · 独立出样，待评审

[原画与分件](proof.png) · [手机原大、暗底、灰度与剪影](sizes.png) · [尺寸和图层检查](checks.json)

图中下方的分类名和底色用于核对夜市第三、四列。单品图只保留物件本体，面单和柜头各自排版。手柄在夜市归潮玩，在云仓归数码，两者共用一张单品图。此处未制作云仓画面。

| 编号 | 母图 | 识别重点 | 可编辑稿 | 144 px 手机 PNG |
| --- | --- | --- | --- | --- |
| ITEM-33 | [手柄](png/gamepad.png) | 右侧抬起的青绿双握把，十字方向键和圆钮 | [9 层](source/gamepad.ora) | [22,290 字节](mobile/gamepad.png) |
| ITEM-34 | [玩偶](png/doll.png) | 坐姿布兔，左耳下垂、右耳翘起 | [14 层](source/doll.ora) | [25,452 字节](mobile/doll.png) |
| ITEM-35 | [盲盒](png/blindbox.png) | 薄荷绿盒身、浅紫掀盖、姜黄沿和小熊剪影 | [11 层](source/blindbox.ora) | [24,899 字节](mobile/blindbox.png) |
| ITEM-36 | [手办](png/robot.png) | 机器人方头、天线、独立拳套和靴子 | [12 层](source/robot.ora) | [22,642 字节](mobile/robot.png) |
| ITEM-37 | [球鞋](png/sneaker.png) | 橙色高帮鞋，鞋头向右，三条鞋带 | [9 层](source/sneaker.ora) | [21,629 字节](mobile/sneaker.png) |
| ITEM-38 | [潮包](png/bag.png) | 宽肩带，斜挎包翻盖和黄铜扣 | [9 层](source/bag.ora) | [24,673 字节](mobile/bag.png) |
| ITEM-39 | [墨镜](png/shades.png) | 深色双镜片、姜黄粗框与分开的镜腿 | [5 层](source/shades.ora) | [20,926 字节](mobile/shades.png) |
| ITEM-40 | [潮帽](png/cap.png) | 樱桃红帽冠与向左伸出的靛蓝长檐 | [7 层](source/cap.ora) | [18,318 字节](mobile/cap.png) |

## 评审重点

- 盲盒的熊形直接印在盒身上，留出掀盖与侧翼的轮廓。问号只留给扫码遮挡状态，商品本身不带问号、星标或票贴。
- 在 16 px 局部样本中，灰度差异最小的是手柄和墨镜。辨认时看十字键、下垂握把与镜腿、双镜片。剪影差异最小的是盲盒和手办，可比对斜掀盖与竖天线。像素差异仅供确定复核顺序，玩家实测仍待进行。
- 已复看 16、18、21、32 px 的面单白、夜幕蓝、分区色、灰度及剪影。144 px 图各边至少留 2 px 全透明，按 Alpha ≥ 128 计，主形长边占图幅 89.58%–93.06%。
- 八套 512 px ORA 共 76 层，逐层回读合成与母图像素一致。手机图共 180,829 字节，按 RGBA8 同时解码约 648 KiB，未计图集空隙和额外缓存。

## 重建

[造型、色板和图层](source/design.cjs)沿用 B06 的[软陶绘制器](../../goods/source/clay.cjs)，256 单位构图放大两倍。使用现有 Node 环境，在本目录依次执行以下命令。

```powershell
node source/build.cjs
node source/check.cjs
```

本目录仅含独立美术分件及局部预览，未接入游戏，未做真机测试。
