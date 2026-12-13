'use strict'
// FLOW-04 & FLOW-07. One TV mould for four states. Names and balances
// belong to the dialogue, never to the texture.
const {model,oval,box,line}=require('../../../../../B06/v0.0.1/goods/source/clay.cjs')
const ivory='ffffff fff3dd e3b584',sky='d8fbff 83bfe5 3267ad',cobalt='90cefc 316fae 183967'
const indigo='719eda 235e94 173c67',mint='eaffdb 79cdb3 23886e',teal='73cfb3 238874 10515c'
const slate='5b8b9d 233f54 12243a',ice='c7f6ef 739fb0 3c5c72'
function pause(){
 const m=model(),put=m.layer
 put('陶扣下沿',oval(128,133,117,112),16,cobalt,0,.3)
 put('天蓝陶扣',oval(128,122,117,112),21,sky,3,.6)
 put('内圈',oval(128,122,94,91),13,'88c9eb 467da5 326899',2,.26)
 put('蓝釉凹面',oval(128,123,87,84),16,indigo,1,.36)
 const bars=y=>[box(73,y,40,116,17),box(143,y,40,116,17)]
 put('双柱厚边',bars(70),12,'ffffe8 e6bf88 985438',6,.4)
 put('奶油白双柱',bars(63),13,ivory,2,.55)
 return m
}
function tv(){
 const m=model(),put=m.layer
 put('双脚',[box(44,203,46,35,13),box(166,203,46,35,13)],9,teal,0,.2)
 put('天线',line('M79 25 L128 70 L177 25',15),7,ice)
 put('天线圆头',[oval(79,25,14,14),oval(177,25,14,14)],7,teal,3,.5)
 put('底壳',box(10,60,236,165,40),20,teal,3,.5)
 put('薄荷外壳',box(10,53,236,165,40),19,mint,2,.36)
 put('内框',box(28,70,200,133,30),11,teal,3,.2)
 put('蓝灰屏',box(34,76,188,121,25),13,slate,2,.15)
 return m
}
function video(){
 const m=tv(),put=m.layer
 put('播放三角','M92 99 Q92 81 110 89 L181 126 Q202 136 181 147 L110 184 Q92 192 92 174Z',13,ivory,5,.52)
 return m
}
function wait(){
 const m=tv(),put=m.layer
 put('等待三点',[77,128,179].map(x=>oval(x,136,18,18)),9,'fffec9 ffdf7c e2963b',5,.5)
 return m
}
function failed(){
 const m=tv(),put=m.layer,tone='fff2b7 ff946a e94a37'
 put('警示竖笔','M107 103 Q106 87 120 87 H136 Q150 87 149 103 L144 137 Q143 146 135 146 H121 Q113 146 112 137Z',11,tone,5,.55)
 put('警示圆点',oval(128,170,17,16),8,tone,5,.45)
 return m
}
function done(){
 const m=tv(),put=m.layer
 put('完成勾',line('M77 136 L112 168 L181 103',31),12,'f3ffbf 91f1a9 29b389',5,.55)
 return m
}
module.exports={products:{pause,video,wait,failed,done},names:{pause:'暂停',video:'视频',wait:'等待',failed:'失败',done:'完成'}}
