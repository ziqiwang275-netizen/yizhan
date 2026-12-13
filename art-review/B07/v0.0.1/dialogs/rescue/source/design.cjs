'use strict'
// FLOW-06 · revive effects are illustrations, not live counter values.
// No embedded timer or additional score effect. Unit square = 256 × 256.
const {model,line,box,oval,around}=require('../../../../../B06/v0.0.1/goods/source/clay.cjs')
const milk='fffdfb fff0cf b47843',gold='fff894 ffc748 c46316',wheat='ffdf78 f99329 ac3b13'
const clay='ffc378 dd7538 87341d',cocoa='9a5031 68351e 38181e'
const mint='d0ffed 7fdbba 1f816f',teal='8de6d1 1c9d8b 0e4452',pine='4bb9ac 0e7265 0c3648'
const night='69869c 344956 122437',water='b1eeff 4ba5ed 255aab',deep='689eec 2463b9 132952'

function sweep(){
 const m=model(),p=(name,shape,...rest)=>m.layer(name,g=>{
  g.save();g.translate(130,132);g.scale(1.03,1.03);around(-128,-128,0,shape)(g);g.restore()
 },...rest)
 const q=a=>around(65,122,-.19,a)
 p('扫过的弧线',[line('M21 196 Q38 205 60 204',12),line('M42 222 Q61 229 88 226',10)],5,teal)
 p('积压纸箱',q(box(-47,-49,94,97,17)),15,clay)
 p('蜂蜜橙箱面',q(box(-47,-49,90,88,17)),16,'fff09e ffba5e c9621e',2,.7)
 p('封箱带',q('M-16 -49 H16 V-5 Q16 1 11 -1 L0 -7 L-11 -1 Q-16 1 -16 -5Z'),6,milk,2)
 p('扫帚长柄',line('M145 127 L217 33',34),14,pine,3)
 p('手柄软套',line('M193 65 L219 30',40),16,'99eddb 39b7ac 116278',4,.6)
 p('扫帚扇面','M121 110 Q93 167 63 178 Q48 183 62 199 Q101 237 178 236 Q193 237 192 214 L183 145Z',17,wheat,5,.4)
 p('扫帚外缘','M117 125 Q88 172 60 179 Q47 185 60 197 L84 214 Q100 217 114 197 L148 143Z',14,gold,2,.6)
 p('扫帚中束','M142 136 Q127 188 98 209 Q89 218 103 223 L128 232 Q143 238 154 214 L168 139Z',15,gold,3,.6)
 p('扫帚内束','M163 136 Q161 194 147 222 Q141 236 156 236 L180 236 Q197 236 194 216 L184 143Z',13,gold,3,.6)
 p('刷头包边',around(150,133,.57,box(-53,-25,106,50,16)),15,teal,5,.5)
 p('紧固扣',oval(150,132,11,11),8,milk,2,.4)
 return m
}

function reset(){
 const m=model(),p=m.layer
 const arrow='M53 77 C93 -5 200 5 222 86 Q226 108 207 112 Q192 115 185 98 C172 50 111 47 88 86 L114 92 Q128 96 116 108 L50 139 Q37 145 34 130 L24 60 Q22 46 36 52Z'
 p('复位箭头侧缘',around(0,8,0,arrow),13,pine)
 p('复位弧线',arrow,17,'8de2be 1eb191 085a58',2,.5)
 p('计数槽底座',box(11,150,234,86,31),16,'e3914b ae5127 68321b')
 p('木色压边',box(12,144,232,81,30),16,'fff2a2 fcb560 b65420',2,.5)
 const holes=[57,128,199]
 p('三枚凹槽',holes.map(x=>oval(x,185,30,30)),8,cocoa,1)
 p('槽底受光面',holes.map(x=>oval(x,187,21,21)),8,'db9b62 ffe6c6 fff8e6')
 return m
}

function stop(){
 const m=model(),p=m.layer
 p('双杆压边',[box(58,24,56,122,15),box(142,24,56,122,15)],14,deep)
 p('蓝色暂停杆',[box(58,17,56,119,15),box(142,17,56,119,15)],18,water,2,.5)
 p('传送带厚边',box(11,150,234,84,40),15,pine,4)
 p('传送带外框',box(11,141,234,83,40),13,mint,1,.4)
 p('蓝灰胶带',box(22,151,212,62,31),11,night,3)
 p('带面压纹',[box(94,159,12,45,6),box(122,159,12,45,6),box(150,159,12,45,6)],6,'84a8c2 6384a2 344b62',2)
 p('两侧轴套',[oval(55,182,24,24),oval(201,182,24,24)],9,teal,3)
 p('金色滚轮',[oval(55,182,15,15),oval(201,182,15,15)],11,gold,3,.5)
 return m
}
const products={sweep,reset,stop}
const names={sweep:'清积压',reset:'溢出归零',stop:'紧急停带'}
module.exports={products,names}
