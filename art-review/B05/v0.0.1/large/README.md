# B05 · SPEC-01 大件

[同宽与收拢对照](proof.png) · [手机原大](sizes.png) · [灰度试读](gray.png) · [分件](parts.png) · [检查结果](checks.json)

大件沿用 [B01 牛皮纸箱](../../../B01/v0.0.1/png/box.png)和 [B03 三区面单](../../../B03/v0.0.1/packages)，双条深棕捆带绕过上盖，麦色厚护角压在带下。可按 [v0.0.1 规范](../../../../docs/美术制作规范_v0.0.1.md)检查三个状态。

| 用途 | 东区 | 西区 | 南区 |
| --- | --- | --- | --- |
| 带上同宽、末格压入终态 · 360 × 321 | [东](png/single_0.png) | [西](png/single_1.png) | [南](png/single_2.png) |
| 双格 · 360 × 684 | [东](png/double_0.png) | [西](png/double_1.png) | [南](png/double_2.png) |
| 打包台已缩格 · 360 × 321 | [东](png/shrunk_0.png) | [西](png/shrunk_1.png) | [南](png/shrunk_2.png) |

## 交接

- [可编辑造型](source/build.cjs) 分开绘制 [护角](parts/corners.png)和 [捆带](parts/straps.png)，导出时合进 [箱壳](parts/shell.png)。[横束扣](parts/clasp.png)只给已缩格的大件。末格临时压入保留双带，不补扣。
- [Canvas 绘制](parcel.js) 同时提供 `globalThis.LargeFX` 与 CommonJS 接口。按 `files` 中相对路径加载 5 张运行分件，共 383,608 字节。RGBA8 约 1.11 MiB，不含离线组合稿与平台缓存。
- `LargeFX.draw(g, im, {x,y,w,h,zone,angle,shrunk,reduced})` 使用中心坐标、普通件宽度和弧度。东、西、南依次为 0、1、2。默认高度为宽的 0.891 倍，双格校样为 1.9 倍。用 `y = 层板接触线 - h / 2` 保持底边。只延展中段，字面保持原比例并随箱体中心移动。
- 整屏控制动作进度、低动效取帧和实际占格。组件只按传入姿态绘制，无自主摇摆、投影或粒子。保持 `shrunk=false` 区分正常双格和末格压入，已缩格设为 `true` 并直接用单格高度。

## 复查

在本目录依次运行 `node source/build.cjs`、`node source/check.cjs`、`node source/proof.cjs`。使用已有 Node、@napi-rs/canvas 和 pngjs。[校样](source/proof.cjs) 前四行取[第 3 关预览布局](../special/source/layouts.json)的实际带宽与柜宽，末两行补双带和最窄格。100% 查看时，1 像素对应 1 逻辑像素。

[离线检查](source/check.cjs) 覆盖 3 个分区、12 档宽度、3 个倾角、9 个高度比例以及单格束扣，共 2,052 组。对比 B03 原箱深色字形采样，核对分件透明度、纵向拼接和 9 张成品重绘。两条捆带正面与相邻纸箱抽样对比度最低为 3.56∶1。此处仅验证独立美术，未接入游戏，未做微信和抖音真机验收。
