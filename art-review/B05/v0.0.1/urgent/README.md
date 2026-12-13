# 第 33 关 · 急件

[状态与超时分解](proof.png) 对照 4.552 秒总时长的教学样件。[四档手机局部原大](phones.png) 将 1.5932 秒与 1.5931 秒放在同一位置。两者都读作 2s，后者转深红并露出两道短刻线，灰度下也有区别。两行固定相同的相邻件与仪表，单独比较急件读数。

## 分件与绘制

- [造型源稿](source/build.cjs) 生成透明[左翼](parts/wing_l.png)、[右翼](parts/wing_r.png)、[闪电扣](parts/bolt.png)。三件均压在箱盖，沿用 B03 的 360 × 321 坐标，保留分区色框和食品面单。查看形态可直接用 [4s](png/normal.png)、[恰好 35%](png/boundary.png)、[临界](png/critical.png)、[最后一瞬](png/last.png) 四张透明整件。
- [计时与超时源稿](parcel.js) 复用 B04 的外置秒牌、棕红两档及末段刻线。传送带上方居中排，拖靠仪表或经过挂牌时换到侧面，右边缘向内翻。箱体跟随倾角，秒牌始终正读。
- [整屏校样](../stations/) 负责教学、进度、停带及真实后果的演示。此处不接管命中、计分、拖影或状态更新。

```js
UrgentFX.draw(g, im, {o, x, y, w, h, angle, pic, left, total, expired, stopped, reduced, dragging})
```

浏览器使用 `globalThis.UrgentFX`，Node 使用 `module.exports`。两者均提供 `files` 与 `draw`。图片键以 `rush` 开头，路径相对本目录。手机逻辑坐标以箱体中心为原点，`pic` 是调用方提供的完整带面单箱。返回 `{badge,critical,seconds}`，`badge` 为含底沿的秒牌左上坐标与宽高。

`left` 和 `total` 单位为秒，向上取整显示。只有 `left < total * .35` 才转深红。拖动继续传入实际剩余秒数，停带时保持相同的值。组件无内部时钟，不假定停带会暂停局内倒计时。

`expired` 为超时后的毫秒数，默认 −1。超时立即清除箱体与秒牌，返回空秒牌、非临界和零秒，原位留一只断开的时钟。普通模式在 180 毫秒内张开并淡出，低动效取消伸展，130 毫秒内静止淡出。未提供超时事件且剩余时间非正时直接清空。

## 本地复核

在本目录用已有 Node 与 `@napi-rs/canvas` 执行以下命令。

```sh
node source/build.cjs
node source/proof.cjs
node source/check.cjs
```

[检查记录](checks.json) 涵盖四档布局、80 组临界和停带对比、3,112 个拖动位置及 56 个超时采样。短屏相邻件中心距 44.76，箱宽 41.76，秒牌数字 16，单、双位底板宽 32、38，高 22.25。秒牌顶端距仪表底边 1.20 逻辑像素。检查了面单像素保留、左右邻件、列名和仪表避让。仅验证独立 Canvas 美术层，未接入游戏，微信与抖音真机待测。
