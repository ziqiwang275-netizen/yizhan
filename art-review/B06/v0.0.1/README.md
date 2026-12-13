# 《驿站不慌》B06 · 章节与面单

**2026-12-13 全组分层交付**　[主题分层预览](../../review/v0.0.1/specials/b06/index.html) · [母稿和离线包](../../review/v0.0.1/specials/b06/README.md) · [90 项复核表](../../review/v0.0.1/specials/b06/flow.csv)。覆盖大促、鲜活、夜市、云仓、每日挑战与解压三档。下文保留早期分组记录与原始试拖入口。

2026-12-12　·　v0.0.1　·　B06a 大促 6 项、B06b 同城鲜活 31 项、B06c 夜市潮玩 29 项、B06d 超级云仓 21 项、B06e 每日与解压 3 项。共 90 项出样待评审，CAT-06 另列预留

[每日与解压最新校样](modes/index.html) · [云仓校样](mega/index.html) · [夜市完整校样](night/index.html) · [鲜活完整校样](fresh/market/index.html) · [大促五段试拖](index.html) · [三种柜型原速对照](proofs/promo.mp4) · [普通件与特殊件比较](proofs/readability.png) · [灰阶短屏](proofs/gray.png) · [鲜活四件试读](fresh/README.md)

![五类挂牌与面单、三种货架](proofs/overview.png)

## 每日与解压

[八场总览与源稿](modes/README.md) · [原速演示](modes/proofs/modes.mp4) · [主题章小尺寸](modes/badges/sizes.png) · [每日题头与设备](modes/proofs/devices.png) · [解压切档](modes/proofs/tiers.png)

ENV-05–07 共 3 项待评审。每个题头可从独立链接打开。先用短屏看年货潮的磅秤与售后的异常箱，再打开悠闲档，从暂停卡换到舒缓、轻快。分拣自动演示，切档重新播放该档样例。无存档写入，未接入游戏。

## 大促先看什么

1. 在[第 21 关](index.html#four)找斜口红和粉盒，拖到同图挂牌下面。美妆列正好满格，上架 +13 与打包 +133 合成一张 +146 的发货签。先看[四列四格原大](proofs/four.png)。
2. 在[第 33 关](index.html#dense)观察汉堡纸袋的提手与闪电。急件秒牌跟随包裹让开挂牌，左下磅秤保留原位。[四列五格原大](proofs/dense.png)
3. 在[第 36 关](index.html#five)比较紫色礼盒的蝴蝶结与 VIP 皇冠金星。第五列收普通礼盒。再切到[扫码](index.html#reveal)，先点问号，待手机面单显形再拖。用[服饰](index.html#clothes)检查灰阶状态能否凭圆领和短袖识别。[五列五格原大](proofs/five.png)

浏览器离线打开即可。一次只试一个指定件，试手时定格等操作。按左上角「缩览」切换画幅、灰阶、低动效或模拟胶囊。「看回放」连续播放来件、拖动和入柜。聚焦画布后可用空格暂停、Esc 取消试拖、左右键移动 16 ms，按住 Shift 移动 1 ms。三组图的手机原大以导出 PNG 的 100% 显示为准。

## 设计与分层

- **ENV-01** 复用社区街道、木柜和薄荷色传送带。午后斜光只落在后景，纸箱、胶带卷和遮阳篷在高窗上沿。备货箱不贴面单，避免与移动件混淆。[五层窗景](afternoon/source/afternoon.ora) · [陈设和安全区](afternoon/README.md)
- **CAT-01–05** [五件主图](goods/README.md)均有独立 ORA、512 px 透明母图和 144 px 手机分件。挂牌文字、主图、底色分开。类名按当前列重排，盒身、窄色带、面单与符号分层装配。[30 层配对源稿](source/promo.ora) · [尺寸和锚点](source/parts.json) · [挂牌组合](tags/) · [箱体组合](packages/)
- 大促第 21–25 关四列四格，26–35 关四列五格，36–40 关五列五格，均为单带。第 24 关起出现磅秤，第 33 关起出现急件。日百仅为第六列预留。[关卡与独立计分样例](checks/levels.json)按当前关卡配置只读生成。货架存量、分数基数、演员和到达间距是固定构图，取消回带的首次缓冲、错投断连和放置分另用内存样例核对。
- **手机图集** [无损 WebP](mobile/promo.webp) · [坐标](mobile/atlas.json)。1024 × 1024，21 个部件，457,344 字节，单张解码 RGBA8 约 4 MiB。每边预留 4 px，向外复制 2 px，透明 RGB 一并保留。含可拆底板、5 张插片与 5 个缩小组合件。评审 HTML 内嵌四档场景和既有反馈资源，其大小不等于游戏包体。

## 超级云仓

[六类与二十四件](mega/proofs/overview.png) · [挑战与解压轻快试拖](mega/index.html) · [六件跨主题复用](mega/proofs/reuse.png) · [原速视频](mega/proofs/mega.mp4) · [源稿、四档和检查](mega/README.md)

ENV-04、CAT-17–18 和 ITEM-49–66 共 21 项待评审。天窗上方布置低对比取货臂，六列双带和轻快档三列单带分别校对。新增美食、文创两种挂牌。奶茶和蛋糕归美食，手柄归数码。复用的六件商品沿用原始编号。本组仅试读轻快档布局，解压三档切换见 [B06e](modes/index.html#brisk)。

## 夜市潮玩

[六类与二十四件](night/proofs/overview.png) · [普通盲盒、扫码与警报](night/index.html) · [显形前后](night/proofs/reveal.png) · [原速视频](night/proofs/night.mp4) · [源稿、四档和检查](night/README.md)

ENV-03、CAT-13–16 和 ITEM-25–48 共 29 项待评审。美妆与数码复用大促的挂牌图标，底色按夜市列序排列。第 61 关普通盲盒可直接拖动，第 70 关点问号后显形，第 80 关检查警报、黑胶和影碟。

## 同城鲜活

[六类与二十四件](fresh/market/proofs/overview.png) · [三场试拖](fresh/market/index.html) · [原速视频](fresh/market/proofs/fresh.mp4) · [源稿、四档和校验](fresh/market/README.md)

ENV-02、CAT-07–12 和 ITEM-01–24 整组已出样。窗边增加花束、保温箱和配送车，柜头保留独立类名，包裹面单展示单品。第 42、51、56 关分别检查单带五列、双带五列、双带六列。

## 鲜活先导存档

[四件试读](fresh/proofs/overview.png) · [四屏原大](fresh/proofs/phones.png) · [双带原速](fresh/proofs/double.mp4) · [分层源稿](fresh/goods/README.md) · [尺寸与视频检查](fresh/README.md)

ITEM-02、05、09、16 分别以扇尾鱼、粗吸管奶茶、双色胶囊、束口花纸测试四种轮廓。鲜活面单显示单品，柜头只给类名。第 56 关双带取景保留烘焙与热食占位件、既有窗景。后续需评审窄柜和移动中的辨识，尤其是花束与单朵花、透明奶茶杯与果汁盒的差别。该阶段仅统计四件。整组复看请使用上方同城鲜活入口。

## 大促校对与重建

- [绘制记录](checks/scenes.json)覆盖 360 × 640、390 × 845、430 × 932、360 × 840 四档。共 1,808 个画面、904 组常规与低动效对照、64 次扫码遮挡及 248 次急件秒牌位置检查。类名最小 14.61 逻辑像素，挂牌图框最小 18.87。复核 30 层源稿、图集边距和 28,824 个扩边像素。
- 试拖定格时，错列仅断连，原件在原进度回带。首次取消才回退带程的 20%，再次取消不重复回退。拖动中切换系统减弱动效会撤销本次手势，旧触点松开不再投放。第 36 关服饰件在进度 54% 错列后投对得 10 分，若先后包含一次取消则回到 34% 得 13 分。
- [Chrome 模拟触摸](checks/viewer.json)覆盖 304 个手势，包括 100 次投放成功、80 次错放、80 次取消、20 次扫码。取消含 20 次系统动效切换，成功含 20 次连续错列后直接改投。另查 100 次节点跳转和 80 个计时边界。[导出记录](proofs/checks.json)包括 12 个原大画面和 1080p60 视频抽帧。
- 这是独立美术预览。未接入小游戏、未修改玩法或存档。微信和抖音的宿主界面、真机帧率与真实玩家辨识率待验。暗底为主图压力对照，完整夜市环境在 B06c 制作。

用现有 Node、@napi-rs/canvas、sharp、jszip、Chrome、Playwright、FFmpeg 与 ffprobe，在本目录执行以下命令。更改主图或窗景时先按各自 README 重建分件。鲜活试样另按 [fresh](fresh/README.md) 重建。

```powershell
node source/parts.cjs
node source/plates.cjs
node source/render.cjs
node source/check-scenes.cjs
node source/check-viewer.cjs
node source/readability.cjs
node source/proofs.cjs
```
