# B06e · ENV-07 解压节奏标与主题卡

[三档原大与窄幅灰阶](proof.png) · [软陶分层](layers.png) · [16–32 px 试读](sizes.png) · [节奏标校验](checks.json) · [卡片校验](cards.json)

| 档位 | 主题与柜格 | 节奏标 | 母版 | 分层源稿 | 手机图 | 卡片校样 |
|---|---|---|---|---|---|---|
| 悠闲 | 社区片区，2 列，每列 3 格 | 一片斜叶 | [512 px](png/easy.png) | [6 层](source/easy.ora) | [22,511 字节](mobile/easy.png) | [悠闲卡](cards/easy.png) |
| 舒缓 | 电商大促，3 列，每列 4 格 | 双叶舒展 | [512 px](png/mild.png) | [7 层](source/mild.ora) | [20,762 字节](mobile/mild.png) | [舒缓卡](cards/mild.png) |
| 轻快 | 超级云仓，3 列，每列 4 格 | 三片上扬 | [512 px](png/brisk.png) | [8 层](source/brisk.ora) | [21,356 字节](mobile/brisk.png) | [轻快卡](cards/brisk.png) |

## 使用与检查

- [软陶造型](source/design.cjs)沿用 B06 左上前方光。三个节奏标以叶片数量和方向区分，手机图 144 × 144，合计 64,629 字节，全部解码为 RGBA8 约 243 KiB。最窄透明边 2 px，逐层回读 21 个 ORA 图层，重新合成后与母版逐像素一致。母版和手机图在 16、18、21、32 px 下三种底色上的平均 RGB 绝对差最高为 2.159 / 255。
- [卡片绘制](source/card.js)导出 `RelaxCard.files`、`RelaxCard.draw(g,im,{x,y,w,id})`，Node 同时使用 `module.exports`。档位键依次为 `easy`、`mild`、`brisk`，对应 `pace_easy`、`pace_mild`、`pace_brisk`。图像路径相对脚本，`pace_wood` 和 `pace_paper` 复用 B01 木牌和纸面。调用者提供来自 [ENV-05](../badges/mobile/) 的 `badge_region`、`badge_promo`、`badge_mega`。
- 入场和暂停共用一张 312 × 180 逻辑尺寸的卡，圆角外透明。标题、说明、柜格数量、主题名实时绘制。导出的 936 × 540 PNG 仅供审阅。控制键、切档和仪表留给外层，卡片本身不放倒计时、报警和道具。
- [卡片检查](source/cards.cjs)在宽 280、312、338、372 共 12 种组合核对文字边界、章节和节奏标映射、透明角、标题与说明位置。先隐去文字，在实际文字框下逐像素取样，最低文字对比度为 7.14∶1。
- 使用项目既有 Node、Canvas、sharp 和 JSZip，依次运行 `node source/build.cjs`、`node source/check.cjs` 可重建分层、导出和校样。仅作为独立美术评审，未接入游戏，未做微信、抖音真机测试。
