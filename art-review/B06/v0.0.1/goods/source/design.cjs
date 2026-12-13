'use strict'
const {model,around,box,oval,line}=require('./clay.cjs')
const gold='fff7c2 ffbf4c a5410e',plum='bc8299 5d2c4e 281936'
const rose='ffc0b5 f24b66 9c143c',peach='ffe1bc ff9b83 dd4960'
const glaze='fff9df ffc863 d56815',berry='ff8f86 c12b55 7b1443'
const deep='708baf 233853 0a1527',rim='b7dcfc 537eac 152754'
const mint='9cf6c4 2eb190 0a5342',green='60c99e 13866d 064338'
const yellow='fffab4 ffd357 b66520'
function beauty(){
 const m=model(),put=m.layer
 const rouge=p=>around(82,127,.302,p)
 put('粉盒底托',oval(171,174,73,63,-.11),20,plum)
 put('粉盒外沿',oval(170,161,74,61,-.11),11,'fff7d5 f6bc61 b55031',2)
 put('粉饼凹槽',oval(170,160,61,48,-.11),8,'ed946a a44054 6c1d42')
 put('桃色胭脂',oval(169,161,54,42,-.11),30,peach,2,.95)
 put('斜切口红',rouge('M-32 -34 L-32 -79 Q-31 -90 -12 -103 C3 -113 23 -124 31 -110 Q34 -104 34 -94 L34 -34Z'),25,rose,4,1)
 put('口红顶面',rouge(oval(1,-94,35,12,-.45)),10,'ffd2b9 ff837e d82d57')
 put('旋转管',rouge(box(-40,-50,82,83,11)),19,gold,3,1)
 put('梅紫外壳',rouge('M-48 9 Q-48 1 -39 1 L40 1 Q49 1 49 10 L49 90 Q49 104 34 104 L-32 104 Q-48 104 -48 89Z'),27,plum,5,.85)
 put('金腰环',rouge(box(-49,3,99,17,6)),5,glaze,3)
 return m
}
function food(){
 const m=model(),put=m.layer
 put('纸袋提手',line('M151 85 L151 49 C150 8 207 8 207 48 L207 85',16),7,'ffca64 ce661b 702b12')
 put('备餐袋侧面','M169 57 L221 52 Q232 52 233 65 L245 200 Q246 212 232 213 L140 214Z',11,'ffb54c d77020 873619')
 put('纸袋正面','M101 55 L201 57 Q211 57 213 68 L217 204 Q217 214 207 217 L96 215 Q84 214 85 201 L88 68 Q89 54 101 55Z',12,'ffe995 f6a83e ba481d',0,.15)
 put('袋口卷边',box(86,51,132,24,8),8,'fff1aa ffbb5e bd571e',3)
 put('底层面包',box(20,176,182,64,30),25,'ffda7e f39731 a03b14',5,.6)
 put('烤肉排',box(11,149,198,57,28),20,'cf7540 71311e 36181b',5)
 put('芝士片','M47 147 L186 144 L150 180 Q143 186 136 183Z',9,yellow,2)
 put('生菜叶','M27 122 Q13 127 13 140 C10 163 40 174 58 157 C72 173 98 173 111 158 C126 174 145 173 159 158 Q183 176 202 158 Q215 146 204 126 L186 116Z',15,'d4fa79 78b836 23532d',5,.3)
 put('面包冠','M14 120 C18 46 191 39 205 118 Q208 140 187 142 L34 142 Q9 141 14 120Z',31,'fff2ab ffaf43 c3580e',6,.8)
 put('三粒芝麻',[oval(65,98,10,5,-.52),oval(108,85,10,5,.14),oval(152,99,10,5,.52)],4,'fffedf fff3bb de9549',1.5)
 return m
}
function digital(){
 const m=model(),put=m.layer
 const p=v=>around(128,128,.169,v)
 put('手机包边',p(box(-78,-109,156,220,32)),13,rim)
 put('机身',p(box(-78,-112,151,217,30)),12,deep,1.8)
 put('蓝色屏幕',p(box(-62,-96,119,163,18)),9,'c9fcff 41bdee 176acf',2,.25)
 // A single curved reflection and a lower wave distinguish the screen from the
 // straight scanning beam. The speaker and home key sit outside that reflection.
 put('下沿波纹',p('M-62 50 Q-61 64 -45 67 L40 67 Q57 66 57 49 L57 -37 C35 -4 -12 0 -62 50Z'),7,'55dcff 278bda 2850aa')
 put('屏幕反光',p([line('M-38 -37 L-15 -65',12),line('M-29 -13 L3 -53',7)]),5,'f1fffa a1edfe 55cef8')
 put('听筒',p(box(-29,-103,53,22,10)),7,deep)
 put('主屏键',p(oval(-2,85,12,11)),6,rim,2)
 return m
}
function clothing(){
 const m=model(),put=m.layer
 const p=v=>around(128,128,-.105,v)
 put('领内',p(oval(0,-86,42,21)),8,'37ab82 19624f 083b36')
 put('短袖上衣',p('M-37 -101 L-65 -91 C-74 -89 -77 -84 -83 -76 L-113 -28 C-120 -18 -117 -9 -109 -3 L-89 11 Q-80 18 -70 10 L-64 5 L-67 89 Q-67 103 -52 105 Q0 109 54 105 Q68 104 68 90 L64 7 L71 11 Q79 18 89 11 L108 -3 Q123 -12 114 -28 L83 -77 Q76 -88 64 -92 L37 -101 C29 -64 -30 -64 -37 -101Z'),22,mint,2,.35)
 put('卷边袖口',p(['M-108 -37 L-67 -10 L-73 2 Q-78 9 -85 5 L-111 -13 Q-118 -18 -113 -27 Z','M108 -37 L67 -10 L73 2 Q78 9 85 5 L111 -13 Q118 -18 113 -27Z']),8,'edffda 9ff2cb 2e9477',3)
 put('厚领口',p(line('M-39 -94 C-30 -57 30 -57 39 -94',17)),8,'feffce b7f7cc 358c6c',4)
 put('前袋',p('M11 -26 Q11 -33 18 -33 L43 -33 Q50 -33 50 -26 L50 -5 Q50 3 39 8 Q30 13 21 8 Q11 3 11 -4Z'),9,yellow,5)
 put('下摆',p('M-66 62 Q0 67 66 62 L67 83 Q0 88 -67 83Z'),8,'edffda 9ff2cb 2e9477',2)
 return m
}
function gift(){
 const m=model(),put=m.layer
 const boxPurple='bfa0ff 7850b8 381f72',tangerine='ffbc8f fc614a ac1d40'
 put('紫色礼盒',box(26,100,205,142,22),22,boxPurple)
 put('缎带下段',box(104,111,49,131,8),10,tangerine,3,.42)
 put('礼盒盖',box(14,76,228,67,16),16,'d4acff 9266d6 482480',8,.23)
 put('缎带上段',box(100,75,56,68,8),10,tangerine,4,.3)
 put('蝴蝶结左环','M130 63 C109 36 91 12 67 12 C33 12 24 74 61 84 Q94 92 127 83 Z',19,tangerine,3,.55)
 put('蝴蝶结右环','M122 65 C154 32 170 12 192 14 C227 17 232 73 198 83 Q163 90 127 83 Z',19,tangerine,3,.55)
 put('缎带内折',['M109 69 C91 66 66 71 62 59 C56 32 82 42 109 69Z','M145 69 C163 66 190 71 196 59 C201 34 176 42 145 69Z'],9,'eb6e58 ae223a 771042')
 put('蝴蝶结中心',box(100,43,56,52,22),22,'ffd3a1 ff8255 ba2c3e',5,.45)
 return m
}
const products={beauty,food,digital,clothing,gift}
const names={beauty:'美妆',food:'食品',digital:'数码',clothing:'服饰',gift:'礼盒'}
module.exports={products,names}
