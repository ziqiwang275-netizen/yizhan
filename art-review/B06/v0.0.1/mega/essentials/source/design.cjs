'use strict'
// Six stand-alone miniatures. Upper-left light is shared with the night market.
// The mirror has one diagonal stem. The watch has two straight strap ends.
const {model,around,box,oval,line}=require('../../../goods/source/clay.cjs')
const gold='fff4a3 ffb546 ae4f20',pearl='ffffff fff1d7 d4966b',lemon='fff7be ffd255 df721f'
const rouge='ff9789 eb2d52 8b1339',rose='ffc5bb ff7489 bd2858',plum='c787a2 642953 2a163e'
const lilac='eed4ff a271de 50238b',violet='ffdeff d897fa 903aad',glass='ffffff b4e6fc 548cc5'
const white='ffffff f9fffd b1d9ed',navy='6575ac 1b3156 0a142e',metal='c6d5ef 6d8eb8 1d345b'
const leather='8cb3fc 4666bd 202663'
function cream(){
 const m=model(),put=m.layer
 const cap=a=>around(171,97,.8,a)
 put('旋盖侧面',cap(oval(0,11,85,63)),15,'faab9c c26a60 743b4b')
 put('旋盖镶边',cap(oval(0,0,85,62)),13,gold,4,.35)
 put('盖面亮釉',cap(oval(0,-2,71,49)),13,lemon,3,.45)
 put('磨砂罐身','M11 123 Q9 74 88 72 H105 Q195 73 194 123 L190 179 C187 241 16 241 13 178Z',22,lilac,7,.9)
 put('玻璃底圈','M19 171 C40 203 164 209 185 170 Q192 166 184 182 C163 229 45 227 19 186 Q12 165 19 171Z',7,violet,1,.35)
 put('罐沿',oval(102,117,92,42),13,violet,3)
 put('内圈',oval(102,112,77,31),8,'de89f6 874aaf 522452')
 put('奶油霜','M32 115 C47 88 87 99 99 67 Q103 54 117 66 Q129 77 132 85 Q168 93 173 114 C162 148 47 151 32 115Z',13,pearl,3,.65)
 put('霜尖','M45 108 C74 94 97 89 100 67 Q103 56 114 64 C147 90 99 114 45 108Z',9,'ffffff fff8dd e8b782',4,.4)
 return m
}
function polish(){
 const m=model(),put=m.layer,p=a=>around(202,76,.125,a)
 put('玻璃方瓶',box(11,93,136,145,29),17,'ffe7de f6a1b5 9d2354',0,.35)
 put('甲油',box(23,106,112,114,20),16,rouge,2,.65)
 put('瓶肩反光',line('M38 157 V138 Q38 123 51 123',11),4,'fffeef ffafaa f25678')
 put('短瓶颈',box(39,71,80,37,9),9,'ffd3cd f65882 a91149',3)
 put('瓶口',oval(79,77,44,15),7,rose,2)
 put('内口',oval(79,75,34,9),5,'ac1d55 7c183d 5e0b37')
 put('刷杆',p(box(-11,12,22,99,8)),7,'fdf4ef e9a5a7 b75679',4,.35)
 put('涂色刷头',p('M-16 92 Q0 83 16 94 L23 136 Q24 147 12 147 H-12 Q-24 147 -23 136Z'),9,'ff9c9a d62b4a 6d123a',6,.75)
 put('梅紫瓶盖',p(box(-36,-59,72,111,20)),18,plum,5,.8)
 put('金箍',p(box(-37,24,74,23,9)),8,gold,3,.35)
 put('盖顶釉光',p(line('M-21 -31 L-21 -9',8)),4,'ffdbdb c589aa 9b577d')
 return m
}
function mirror(){
 const m=model(),put=m.layer,h=a=>around(103,101,-.775,a)
 put('手柄',h('M-24 64 H24 L21 93 C17 121 34 134 34 156 C34 199 -34 199 -34 156 C-34 136 -17 117 -21 93Z'),15,rouge,0,.6)
 put('柄端金扣',h(oval(0,160,15,15)),6,gold,2)
 put('柄颈',h(box(-28,89,56,24,9)),8,gold,4,.45)
 put('镜框底托',oval(103,106,93,93),13,rouge,5,.5)
 put('珊瑚镜框',oval(103,100,93,92),15,rose,3,.3)
 put('黄铜内圈',oval(103,100,78,77),8,gold,3,.5)
 put('镜面',oval(103,100,68,67),11,glass,2,.7)
 put('玻璃反光',[line('M63 106 L115 54',15),line('M79 124 L107 96',7)],4,white)
 return m
}
function burger(){
 const m=model(),put=m.layer
 put('下层面包','M20 165 Q20 149 39 152 H217 Q239 151 236 175 Q232 219 187 222 H68 Q23 217 20 165Z',18,'ffe1a2 ee8a36 a04221',0,.4)
 put('煎肉饼',box(15,134,228,56,27),19,'e68b4d 85401f 371318',5,.5)
 put('折角芝士','M37 125 H224 L229 153 L169 157 L143 184 Q135 190 127 182 L96 154 L40 152Z',12,lemon,4,.3)
 put('番茄片',box(21,110,214,39,18),12,'ffb887 ec3e2b 8c1721',4,.3)
 put('生菜','M14 104 Q10 86 40 81 H218 Q244 82 245 112 Q244 139 216 130 Q191 116 177 130 Q156 144 134 129 Q120 117 99 131 Q77 144 60 129 Q51 119 28 128 Q4 132 14 104Z',12,'d0f974 72ba32 24692e',5,.35)
 put('烤面包冠','M17 96 C29 6 223 6 239 96 Q243 113 218 114 H39 Q13 114 17 96Z',27,'fff3ad ffad38 c1501c',6,.9)
 put('白芝麻',[oval(61,78,10,5,-.68),oval(104,52,10,5,-.28),oval(132,85,10,5,.26),oval(163,60,10,5,.4),oval(197,84,10,5,.72)],4,pearl,1)
 return m
}
function sushi(){
 const m=model(),put=m.layer,p=a=>around(128,128,-.29,a)
 put('糯米饭团',p(box(-101,-18,202,102,44)),24,'ffffff ffeac7 be8360',0,.6)
 put('松散米粒',p([oval(-72,65,16,11,.54),oval(-22,74,19,12,-.2),oval(21,75,15,12,.1),oval(68,66,18,12,-.4)]),10,pearl,1,.45)
 put('米粒',p([oval(-48,50,11,6,-.42),oval(-9,53,9,6,.45),oval(43,48,12,6,-.43)]),5,'ffffff fff7e4 e7bf8b',1)
 put('鱼片下沿',p('M-112 -9 Q-116 -53 -69 -58 H67 Q114 -58 116 -8 L114 25 Q114 47 95 33 Q81 21 34 23 L-58 24 Q-91 25 -103 37 Q-118 45 -117 17Z'),16,'ffa073 eb4430 91301d',4,.5)
 put('三文鱼',p('M-115 20 C-120 -48 -99 -74 -52 -74 H62 Q121 -74 115 17 Q113 28 98 19 Q75 5 38 7 L-48 7 Q-79 8 -101 23 Q-114 33 -115 20Z'),19,'ffdf92 ff743f cc3523',2,.65)
 put('鱼片纹理',p(line('M-64 -59 Q-88 -28 -80 5 M-20 -64 Q-43 -34 -37 -2 M25 -64 Q4 -33 7 -2 M67 -62 Q47 -32 53 -3 M99 -41 Q89 -19 95 6',10)),5,'fff5db ffd29e f89068')
 return m
}
function watch(){
 const m=model(),put=m.layer
 put('上下表带',box(73,10,106,236,20),13,leather,0,.55)
 put('表带压纹',[box(86,17,79,16,7),box(86,222,79,16,7)],5,'a9c9fd 627cd5 283b83',2,.25)
 put('表冠',box(200,105,29,44,11),9,gold,4,.45)
 put('表壳',oval(126,128,87,87),17,metal,6,.35)
 put('表圈',oval(126,125,77,77),10,'eef8ff 9dc5f1 485595',3)
 put('深蓝表盘',oval(126,125,65,65),12,navy,3,.2)
 put('整点刻度',[box(121,69,10,17,5),box(121,164,10,17,5),box(70,120,17,10,5),box(165,120,17,10,5)],4,glass,2)
 put('时针分针',line('M101 105 L126 125 L157 91',12),5,white,3)
 put('表轴',oval(126,125,12,12),5,lemon,2)
 return m
}
const products={cream,polish,mirror,burger,sushi,watch}
const names={cream:'面霜',polish:'甲油',mirror:'妆镜',burger:'汉堡',sushi:'寿司',watch:'手表'}
module.exports={products,names}
