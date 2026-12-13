'use strict'
// The same 256-unit clay mould and upper-left light as the promo labels.
// A larger mass and fewer accents keep the product readable at 16–24 px.
const {model,around,box,oval,line}=require('../../../goods/source/clay.cjs')
const gold='fff5b1 ffb73f a8481c',honey='fffbc8 ffc85b d26523',plum='b783a2 622c53 241432'
const rose='ff998c f33052 93123f',blush='ffd3ae ff7584 d02d59',rouge='fb8d8b c11b49 741036'
const lilac='fcceff b16cf0 652aaa',skin='ffefce ffbd89 c55636',pearl='ffffff fff4d9 d3936c'
const blue='c6fdff 46bcf0 1167b4',turquoise='abfdf0 26bea9 145765',leaf='9ae888 399b65 125639'
const glass='ffffff b7e9f4 6197bd',white='ffffff f4ffff 91d4f5'
const night='607295 25305b 12152f',indigo='adb9ff 5359a3 27224d',steel='c2d7f8 607cad 1a3057'
const black='384d79 132442 0c0b1c',orange='ffe79b ff9335 b53719'
function lipstick(){
 const m=model(),put=m.layer,p=a=>g=>{
  g.save();g.translate(128,0);g.scale(1.115,1)
  around(13,126,.32,a)(g);g.restore()
 }
 put('斜切膏体',p('M-44 -8 V-98 Q-43 -118 -25 -109 Q42 -86 44 -62 V-8Z'),24,rose,0,.9)
 put('膏面',p(oval(0,-87,48,13,.493)),10,blush,1,.4)
 put('旋出内管',p(box(-53,-28,106,64,11)),19,gold,4,.9)
 put('内管口沿',p(box(-54,-35,108,15,7)),7,honey,2,.2)
 put('壳口内沿',p(oval(0,5,61,10)),6,plum,3)
 put('莓紫外管',p(box(-62,4,124,110,23)),24,plum,5,.9)
 put('金色腰环',p(box(-63,7,126,22,8)),8,honey,3,.6)
 put('壳体反光',p(line('M-43 44 V74',8)),4,'ffd3c3 c0839a 9a537c')
 return m
}
function nails(){
 const m=model(),put=m.layer
 // Dorsal view of a right hand. Four fingers fan out in order from the
 // index to the shorter little finger. The thumb connects lower on the left.
 const fingers=[[78,46,-.15,38,96],[124,30,-.02,41,108],[169,41,.11,39,99],[214,72,.25,34,77]]
 const shafts=fingers.map(([x,y,a,w,h])=>around(x,y,a,box(-w/2,-w/2,w,h+w/2,w/2)))
 const palm='M70 119 Q73 106 90 104 Q148 92 196 112 Q219 118 209 155 Q204 181 184 204 L183 224 H96 L96 211 Q66 202 52 177 L15 129 Q4 112 17 102 Q29 92 43 103 L67 129Z'
 put('手背与五指',[palm,...shafts],18,skin,0,.8)
 put('指缝弧线',[line('M65 129 Q72 139 69 153',5),line('M103 80 Q103 90 105 102 M146 68 Q146 87 144 96 M183 107 L181 116',3)],2,'ffce90 e69468 cc7e5e')
 put('袖口',box(81,202,116,41,18),13,plum,5,.5)
 put('袖口绲边',box(81,199,116,17,8),6,honey,2,.3)
 const polish=['拇指','食指','中指','无名指','小指']
 const pos=[[30,115,-.66,37],...fingers],shine=[]
 for(const [i,[x,y,a,w]]of pos.entries()){
  const p=s=>around(x,y,a,s)
  const r=w*.36,h=w*.86
  put(polish[i]+'甲面',p(box(-r,-w*.39,2*r,h,r*.83)),8,[rose,rouge,blush,lilac,rose][i],1,.65)
  shine.push(p(line('M-6 -4 V3',4)))
 }
 put('甲面高光',shine,2,'ffffff fff1dc ffcfb7')
 return m
}
function lotion(){
 const m=model(),put=m.layer
 put('瓶体','M90 65 H166 V80 Q211 90 211 132 V209 Q211 243 178 243 H78 Q45 243 45 209 V132 Q45 90 90 80Z',24,turquoise,0,.9)
 put('瓶颈',box(81,52,94,39,11),12,gold,4,.7)
 put('泵芯',box(109,29,38,35,7),9,'fff6c4 d68035 a53c15',2,.3)
 put('长泵嘴','M18 25 Q20 9 38 9 H153 Q170 9 170 24 V33 Q169 43 158 43 H56 Q49 43 46 50 Q42 59 31 58 Q16 57 16 45Z',12,honey,3,.2)
 put('瓶肩反光',line('M62 129 Q64 112 82 104',9),4,'ffffff a9fbe2 56c9b7')
 put('乳白标签',box(79,124,99,91,33),10,pearl,4,.4)
 put('嫩叶','M107 187 Q93 146 152 141 Q159 138 158 146 Q153 198 107 187Z',12,leaf,2,.25)
 put('叶脉',line('M102 195 L133 162',6),3,'d4faac 88ce5d 28824b')
 return m
}
function compact(){
 const m=model(),put=m.layer
 put('开盖卷边',oval(108,88,89,78),13,rouge)
 put('粉镜金边',oval(108,85,82,72),9,honey,2)
 put('圆镜',oval(108,85,69,61),11,glass,2,.3)
 put('镜面反光',[line('M64 100 L119 42',14),line('M82 108 L116 73',7)],4,white)
 put('托盘外壁',oval(112,179,102,64),16,rouge,6,.25)
 put('掀盖盒沿',oval(112,167,102,59),14,blush,3,.2)
 put('金色内圈',oval(112,167,89,49),10,honey,3)
 put('压实粉饼',oval(112,167,76,39),11,'fff0c7 f0a46b bc5b40',2,.2)
 put('粉扑侧沿',oval(191,184,54,49,-.6),16,'fff0cc e9ae84 a85444',7,.5)
 put('绒面粉扑',oval(189,176,55,47,-.6),16,pearl,2,.5)
 put('粉扑缎带',around(189,176,-.6,box(-55,-13,110,27,9)),9,rose,3,.5)
 return m
}
function phone(){
 const m=model(),put=m.layer,p=a=>around(127,127,-.234,a)
 put('背板中框',p(box(-71,-107,142,216,27)),14,'92dad9 237d92 1d3058')
 put('侧键',p([box(63,-33,13,49,6),box(-76,-22,12,32,5)]),4,steel)
 put('青色后盖',p(box(-71,-109,137,211,27)),17,turquoise,2,.4)
 put('双摄台',p(box(-60,-97,78,112,27)),12,'e6f9ff 79d8de 1197a3',5,.3)
 const pair=[-68,-14]
 put('镜头座',p(pair.map(y=>oval(-31,y,26,26))),8,night,4)
 put('双摄玻璃',p(pair.map(y=>oval(-31,y,18,18))),6,black,1,.3)
 put('双摄反光',p(pair.map(y=>oval(-37,y-7,7,6))),3,glass)
 put('闪光灯',p(oval(4,-40,9,9)),4,pearl,2)
 return m
}
function headset(){
 const m=model(),put=m.layer
 const pair=a=>[-1,1].map(k=>around(128+k*75,173,-k*.215,a))
 put('弧形头梁',line('M32 159 V116 C32 1 224 1 224 116 V159',39),18,indigo,0,.5)
 put('头垫',line('M70 85 C90 45 166 45 186 85',24),11,night,4,.4)
 put('金属调节杆',[box(17,104,29,54,10),box(210,104,29,54,10)],10,steel,3)
 put('双耳杯',pair(box(-40,-53,80,112,38)),23,orange,5,.8)
 put('海绵套',[-1,1].map(k=>around(128+k*54,177,-k*.215,box(-24,-64,48,128,22))),18,night,6,.4)
 put('耳罩滚边',[-1,1].map(k=>around(128+k*81,175,-k*.215,box(-6,-47,12,94,6))),5,honey,2)
 put('耳杯亮边',[-1,1].map(k=>around(128+k*97,174,-k*.215,box(-6,-24,12,47,6))),5,'fff9ca ffd670 e77f34',1)
 return m
}
function camera(){
 const m=model(),put=m.layer
 put('取景器','M69 81 L87 44 Q91 33 104 33 H157 Q169 33 173 44 L190 80Z',12,steel,0,.2)
 put('快门钮',box(33,43,44,31,9),8,orange,4)
 put('取景窗',box(107,42,46,19,7),6,night,2)
 put('复古机身',box(10,63,236,158,32),16,'fff9db ece1cb 986c77',3,.15)
 put('靛蓝饰皮',box(11,109,234,105,22),13,night,3,.3)
 put('握把',box(15,90,41,120,16),12,steel,5,.5)
 put('闪光窗',box(193,78,36,22,7),7,white,2)
 put('镜头基座',oval(137,146,79,79),13,steel,6,.4)
 put('深色镜筒',oval(137,144,68,68),12,night,5,.4)
 put('镜头内圈',oval(137,144,53,53),8,'79fff9 1a91c6 16307c',4)
 put('镜片',oval(137,144,42,42),17,black,1,.9)
 put('玻璃反光',[oval(121,128,14,11,-.7),oval(153,161,6,6)],4,glass)
 return m
}
function laptop(){
 const m=model(),put=m.layer
 put('屏幕外框',box(28,28,200,141,21),13,night,0,.25)
 put('屏幕',box(41,42,174,108,10),8,blue,2,.2)
 put('屏幕亮面',[line('M67 108 L102 72',12),line('M91 109 L107 93',6)],4,glass)
 put('转轴',box(34,144,188,20,9),7,black,3)
 put('下盖壳体',box(10,195,236,31,12),9,indigo,4)
 put('翻开的键盘座','M31 159 Q34 154 44 154 H212 Q223 154 226 159 L244 199 Q250 212 235 212 H21 Q4 212 12 199Z',8,steel,2,.3)
 put('键盘',Array.from({length:7},(_,i)=>box(48+23*i,162,20,12,4)),4,night,2)
 put('下排按键',[0,1,5,6].map(i=>box(43+24.5*i,178,21,12,4)).concat(box(92,178,70,12,4)),4,night,2)
 put('触控板',box(100,196,56,12,5),4,'ebf6ff 9dc9fa 465e9c',1)
 return m
}
const products={lipstick,nails,lotion,compact,phone,headset,camera,laptop}
const names={lipstick:'口红',nails:'美甲',lotion:'护肤',compact:'粉饼',phone:'手机',headset:'耳机',camera:'相机',laptop:'笔电'}
module.exports={products,names}
