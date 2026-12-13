'use strict'
const {model,around,box,oval,line}=require('../../../goods/source/clay.cjs')
const sea='b2f2fe 3598d8 175094',deep='64c6ea 226cab 103361',ice='fffeef b6ecee 4995bb'
const cream='fffdf3 ffe5b7 d89644',coffee='b47656 502932 281931',tea='ffe5a3 e28e44 9f4a27'
const rose='ffb5a4 f73959 a20d36',pink='ffdbb1 ff7276 c62647',mint='cce977 62b040 176537'
const gold='ffeaa5 ffbf52 c46326'
function fish(){
 const m=model(),put=m.layer
 const p=a=>around(127,130,-.13,a)
 put('背鳍',p('M-68 -40 Q-59 -81 -24 -93 Q-13 -96 -12 -82 Q-10 -64 15 -49Z'),15,deep)
 put('腹鳍',p('M-19 54 Q5 92 31 83 Q38 79 31 66 L20 43Z'),13,deep)
 put('扇形尾',p('M20 0 C57 -8 73 -56 99 -62 C114 -64 107 -40 99 -11 Q95 -1 101 11 C113 39 117 66 99 63 C76 60 52 14 20 0Z'),19,deep,0,.85)
 put('整鱼',p('M-117 0 C-114 -56 -41 -88 18 -50 Q49 -29 71 -3 Q76 2 68 11 C53 27 16 63 -23 63 Q-101 65 -117 0Z'),53,sea,5,.8)
 put('月白鱼腹',p('M-114 7 Q-59 65 61 15 Q13 66 -32 63 Q-97 61 -114 7Z'),13,ice)
 put('侧鳍',p('M-26 0 Q11 -19 17 -6 Q18 20 -1 29 Q-10 30 -26 9Z'),16,deep,4)
 put('眼白',p(oval(-71,-10,22,23)),10,'fffff7 fffbea b0d7e5',3)
 put('鱼眼',p(oval(-74,-10,14,15)),6,'406084 11223d 0d1022')
 return m
}
function milk_tea(){
 const m=model(),put=m.layer
 put('粗吸管',around(156,49,.31,box(-17,-39,34,90,9)),10,coffee,0,.55)
 put('吸管口',oval(165,17,15,6,.31),3,'281126 281126 452331')
 put('透明杯壁','M42 72 L214 72 L196 217 Q193 245 166 245 L90 245 Q63 245 60 217Z',15,'fffdef c5e0dc 689088')
 put('焦糖奶茶','M55 93 L201 93 L184 219 Q183 231 168 231 L88 231 Q75 231 72 219Z',28,tea,0,.8)
 put('奶沫',oval(128,98,73,16),11,cream)
 put('珍珠',[oval(91,201,14,14),oval(126,209,14,14),oval(162,199,15,15),oval(108,170,14,14),oval(144,167,15,15)],10,coffee,2,.18)
 put('杯面反光',line('M73 115 L79 153',10),5,'fffac8 ffe3a4 ffd492')
 put('封杯盖',box(28,56,200,38,16),13,coffee,5,.5)
 put('奶油色封边',box(32,51,192,22,11),10,cream,1)
 return m
}
function capsule(){
 const m=model(),put=m.layer,p=a=>around(128,128,.648,a)
 put('蓝色胶囊',p(box(-61,-33,122,163,61)),38,'96eeff 148be1 15388a',0,1)
 put('珊瑚胶囊帽',p('M-65 2 L-65 -62 C-65 -155 65 -155 65 -62 L65 0 Q65 16 50 16 L-46 16 Q-65 16 -65 2Z'),34,'ffb998 f34a44 9d183d',4,.55)
 put('胶囊接缝',p('M-65 -5 Q-2 8 65 -5 L65 1 Q65 16 50 16 L-46 16 Q-65 16 -65 1Z'),7,'ff9775 e5373c 9a1437')
 put('暖色柔光',p(line('M-35 -63 Q-33 -82 -17 -89',11)),6,'ffe0bf ffb998 ff9877')
 return m
}
function bouquet(){
 const m=model(),put=m.layer
 put('包纸底衬','M26 96 Q17 82 28 76 L92 39 Q120 10 136 29 L227 77 Q239 82 230 94 L164 182 L91 182Z',15,'fff5cb f3bc6b b46b2b')
 put('叶片',['M91 158 Q27 141 11 93 Q9 81 21 82 Q72 83 110 147Z','M135 148 Q169 92 234 81 Q248 81 243 97 Q222 145 165 157Z','M75 129 Q42 95 54 28 Q60 18 72 30 Q102 60 116 145Z','M146 135 Q148 61 186 25 Q194 19 199 34 Q214 108 173 150Z'],18,mint)
 const petals=(x,y,a,color,n)=>{
  const p=t=>around(x,y,a,t)
  put(n+'花蕾',p(oval(0,0,35,41)),22,color,4,.7)
  put(n+'花瓣',p('M-37 -21 Q-37 -27 -31 -24 Q11 -4 16 34 Q-30 54 -37 -1Z'),15,color,2,.45)
  put(n+'卷边',p('M-14 35 Q-6 -1 31 -23 Q39 -24 37 -9 Q35 48 -14 35Z'),14,color,3,.5)
 }
 petals(124,54,.03,rose,'中')
 petals(65,94,-.48,pink,'左')
 petals(181,94,.48,rose,'右')
 put('下摆','M104 194 L153 194 L169 233 Q174 245 157 243 L93 243 Q81 243 86 230Z',9,gold)
 put('包纸左襟','M34 113 Q30 99 45 104 L144 159 L146 205 L102 208Z',15,'fff6be f9bc57 ca6320',2)
 put('包纸右襟','M97 183 L209 105 Q222 99 216 114 L155 206 L103 206Z',15,'fff9d5 ffd781 d37c34',5)
 put('束口带',box(90,187,73,26,12),10,rose,3)
 return m
}
const products={fish,milk_tea,capsule,bouquet},names={fish:'鲜鱼',milk_tea:'奶茶',capsule:'胶囊',bouquet:'花束'}
module.exports={products,names}
