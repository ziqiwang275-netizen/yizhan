// 驿站不慌 v0.0.1 · 192 单位正面路径。每项由后至前逐层堆叠，合并路径可共享圆角。
const {base,clay}=require('./palette.json')
const c={...base,...clay}
const line=(d,w)=>({d,w})
const fill=d=>({d})
const disc=(x,y,r)=>({x,y,r})
const rect=(x,y,w,h,r)=>({x,y,w,h,r})
const layer=(color,bevel,...shapes)=>({color,bevel,shapes})
const mark=color=>layer(color,14,line('M36 95 Q53 115 77 133 Q112 93 156 49',35))
const pause=color=>layer(color,15,rect(35,21,44,144,17),rect(112,21,44,144,17))
const cross=(color,size,width)=>layer(color,14,
  line(`M${96-size} ${93-size} l${size*2} ${size*2}`,width),
  line(`M${96+size} ${93-size} l${-size*2} ${size*2}`,width))
const entry=(title,...layers)=>({title,layers})
const tray=color=>layer(color,10,line('M31 121 L31 136 Q31 157 52 157 H140 Q161 157 161 136 V121',24))

const states={
 check:entry('确认',mark(c.pine)),
 error:entry('错误',cross(c.red,54,40)),
 alert:entry('警示',
   layer(c.red,13,fill('M68 44 Q67 18 95 18 Q125 18 123 44 L114 102 Q112 118 95 118 Q78 118 76 102 Z'),disc(95,149,19))),
 lock:entry('锁定',
   layer(c.track,10,line('M55 91 V68 C55 8 136 8 136 68 V91',25)),
   layer(c.chocolate,15,rect(26,72,139,96,24)),
   layer(c.cheese,5,disc(95,109,16),line('M95 111 V137',17))),
 disabled:entry('禁用',layer(c.stone,10,line('M161 93 A65 65 0 1 1 31 93 A65 65 0 1 1 161 93 Z M54 51 L139 136',25))),
 pause:entry('暂停',pause(c.chocolate)),
 waiting:entry('等待',layer(c.track,11,line('M158 93 A62 62 0 1 1 34 93 A62 62 0 1 1 158 93 Z',25)),
   layer(c.track,9,line('M95 61 V94 L119 106',20)))
}
const navigation={
 prev:entry('上页',layer(c.chocolate,15,line('M121 37 L65 92 L121 148',36))),
 next:entry('下页',layer(c.chocolate,15,line('M71 37 L127 92 L71 148',36))),
 back:entry('返回',layer(c.chocolate,14,line('M87 42 L35 93 L87 144 M40 93 H158',31))),
 close:entry('关闭',cross(c.chocolate,56,32)),
 retry:entry('重试',layer(c.chocolate,12,
   line('M44 66 A61 61 0 1 1 39 120',28),
   fill('M18 30 Q21 20 32 31 L78 76 Q86 84 74 87 L32 88 Q16 88 16 72 Z'))),
 video:entry('视频',
   layer(c.track,17,rect(16,37,160,112,26)),
   layer(c.cream,8,fill('M71 66 Q71 51 85 58 L132 84 Q146 93 132 101 L85 128 Q71 135 71 118 Z'))),
 double:entry('双倍',layer(c.caramel,10,
   line('M26 72 L69 115 M26 115 L69 72',22),
   line('M101 68 C102 34 165 30 162 72 C160 93 119 110 101 139 L164 139',24))),
 claim:entry('领取',
   layer(c.jam,12,rect(30,78,132,87,16)),
   layer(c.cheese,6,rect(82,85,28,80,3)),
   layer(c.jam,8,line('M95 63 C79 -3 26 21 48 49 Q56 61 95 63 C111 -3 164 21 142 49 Q134 61 95 63',17)),
   layer(c.cherry,10,rect(18,60,156,38,12)),
   layer(c.cheese,7,rect(79,60,34,38,6))),
 claimed:entry('已领取',tray(c.pine),layer(c.pine,12,line('M46 66 L83 101 L145 35',29)))
}
const inverse={check_cream:entry('确认',mark(c.cream)),pause_cream:entry('暂停',pause(c.cream))}
module.exports={states,navigation,inverse}
