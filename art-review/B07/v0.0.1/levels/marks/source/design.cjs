'use strict'
const {model,oval,box,line}=require('../../../../../B06/v0.0.1/goods/source/clay.cjs')
const red='ffb293 f34637 a61620',vermilion='ff9c82 de242c 8e0c23',wine='ff8366 b11928 71152c'
const wood='ffe0a1 b86731 63351e',oak='ffc07a 93502c 592420',gold='fff8b2 ffb439 ae4d12'
const sun='fffbd0 ffd543 d67911',amber='ffdb79 ef881f 932f0d',navy='29344b 15253b 091222'
const blue='acc7d8 557390 213557',steel='d1ddea 738fa9 354b67'
function flag(){
 const m=model(),put=m.layer
 put('木脚底沿',box(10,218,115,27,13),8,oak,0,.3)
 put('短木脚',box(10,207,115,31,14),11,wood,2,.5)
 put('木旗杆',box(25,22,39,204,16),14,wood,4,.6)
 put('铜脚箍',box(20,197,49,23,10),9,gold,4,.5)
 put('旗背','M58 46 Q109 23 151 42 Q181 62 229 66 Q256 69 234 88 Q218 109 195 119 Q121 142 58 175Z',14,wine,4,.3)
 put('飘角','M115 62 Q162 62 234 71 Q250 72 240 83 Q209 126 126 139Z',14,vermilion,2,.55)
 put('迎风旗面','M52 46 C108 12 130 25 170 54 Q194 70 235 71 Q157 99 153 133 Q116 137 58 172Z',22,red,4,.82)
 put('旗套',box(49,40,24,132,10),10,vermilion,4,.52)
 put('上沿包边',line('M90 56 Q114 43 137 59',8),4,'fff0c8 ffa87d e75130')
 put('杆头',oval(45,31,23,22),13,gold,4,.7)
 return m
}
function lock(){
 const m=model(),put=m.layer
 put('锁梁暗边',line('M63 133 V91 C63 7 193 7 193 91 V133',39),14,'8ba3b6 3d5978 12243b')
 put('磨砂锁梁',line('M62 121 V91 C62 9 192 9 192 91 V121',27),11,steel,1,.45)
 put('锁体底沿',box(27,100,202,144,36),19,'456484 304761 17273d')
 put('锁体正面',box(27,94,202,140,36),24,blue,4,.42)
 put('面板上沿',line('M54 122 Q59 112 74 112 H96',8),4,'c7dae3 9eb5cc 7e93ab')
 const hole=(radius,w,y)=>[oval(128,150,radius,radius),'M'+(128-w*.54)+' 154 L'+(128-w)+' '+(y-11)+' Q'+(128-w-2)+' '+y+' '+(137-w)+' '+y+' H'+(119+w)+' Q'+(130+w)+' '+y+' '+(128+w)+' '+(y-11)+' L'+(128+w*.54)+' 154Z']
 put('锁眼倒角',hole(33,25,218),8,'f0f7f9 abc6dc 6e91b3',1,.3)
 put('锁眼深槽',hole(26,18,210),5,navy)
 return m
}
function crown(){
 const m=model(),put=m.layer
 // More height between peaks than the small VIP tab. The base and diamond
 // remain readable without the present box, ribbon or star.
 put('冠体底边','M26 75 Q21 58 34 69 L82 107 L118 48 Q128 27 138 48 L174 107 L222 69 Q235 58 230 75 L209 195 Q205 214 186 214 H70 Q51 214 47 195Z',14,'ffb653 dc6d17 913216')
 put('金冠正面','M25 74 Q23 59 35 68 L78 97 Q84 102 88 92 L120 44 Q128 30 136 44 L168 92 Q173 102 178 97 L221 68 Q233 59 231 74 L207 190 Q205 201 186 201 H70 Q54 201 49 190Z',20,sun,3,.56)
 put('冠珠左',oval(32,72,22,22),12,gold,4,.75)
 put('冠珠右',oval(224,72,22,22),12,gold,4,.75)
 put('主冠珠',oval(128,38,25,25),14,sun,4,.75)
 put('底座暗边',box(38,169,180,61,24),14,amber,5,.45)
 put('底座金条',box(38,167,180,51,22),14,gold,4,.65)
 put('玉托','M112 111 Q128 95 144 111 L169 137 Q186 155 169 174 L143 201 Q128 217 113 201 L87 174 Q69 156 87 137Z',12,amber,5,.4)
 put('菱形榴石','M117 122 Q128 109 139 122 L161 146 Q168 154 160 164 L139 188 Q128 201 117 188 L96 164 Q88 155 96 146Z',17,'ff9e83 df2533 8a1433',4,.75)
 put('宝石亮面',line('M111 151 L124 137',9),4,'fffccf ffb393 f36442')
 return m
}
module.exports={products:{flag,lock,crown},names:{flag:'当前关',lock:'逐关锁定',crown:'终章王冠'}}
