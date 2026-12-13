'use strict'
// Clay miniatures for a 256-unit insert. Light and component shadows are
// supplied by the same moulds as the four pilot items.
const {model,around,oval,box,line}=require('../../../../goods/source/clay.cjs')
const leaf='c4ee75 54ad40 1c6530',stem='87d560 228353 11462f',sprout='dfff90 81cc4a 267535'
const red='ff9783 f13b46 95152a',ivory='fffffb fff2ce c58e54',glass='ffffff c4eefa 617ea0'
const blue='95f4ff 29a1d9 174789',teal='bbfff3 289da9 115173',jam='ffcd87 f87a26 a33519'
const blush='ffb0a5 fe5160 c01044',ruby='ff778e cd0a45 7b113c',coral='ffc6a3 ff6f77 bf1d47'
const plum='c49fea 752ba3 43167c',violet='f8c3ff b756ea 6825b5',lilac='ffdcff d376fa 8a3cc9'
function bandage(){
 const m=model(),p=x=>around(128,128,-.325,x),put=m.layer
 put('贴布底边',p(box(-116,-55,232,119,43)),15,'ffe5b6 dc8342 8b411c',0,.18)
 put('柔软贴布',p(box(-116,-61,232,116,43)),19,'fff1c8 f2a554 b55b24',3,.4)
 const holes=[]
 for(const side of [-1,1]){
  for(const y of [-29,-3,23])holes.push(oval(68*side,y,7,7))
  for(const y of [-16,10])holes.push(oval(92*side,y,7,7))
 }
 put('透气孔',p(holes),4,'a1562f a3562d d98542')
 put('棉垫围边',p(box(-51,-63,102,123,17)),10,'d78546 c36938 a24c25')
 put('中央棉垫',p(box(-47,-62,94,115,16)),16,ivory,4,.2)
 put('纱布折边',p([line('M-34 -44 L-34 32 M34 -44 L34 32',5)]),2,'fff9de eace9e d29766')
 return m
}
function thermometer(){
 // Keep the bulb at lower right, opposite to the blue end of the pilot capsule.
 const m=model(),put=m.layer,p=x=>around(126,123,-.65,x)
 put('冷青外壳',p(box(-48,-129,96,207,47)),17,teal,0,.12)
 put('圆形表头',p(oval(0,75,60,60)),17,teal)
 put('乳白玻璃管',p([box(-39,-120,78,198,38),oval(0,74,50,50)]),15,glass,2,.32)
 put('红刻线',p(line('M4 -75 H31 M12 -48 H31 M4 -21 H31 M12 6 H31',9)),4,'f36363 c02037 800c2e')
 put('红线和球泡',p([box(-23,-72,23,150,11),oval(-4,73,33,33)]),11,red,3,.35)
 put('球面高光',p(line('M-11 51 Q-1 47 8 52',8)),4,'fff8d9 ffc6a5 ff8786')
 return m
}
function potion(){
 const m=model(),put=m.layer
 put('细颈瓶','M70 28 H135 V72 Q179 82 181 118 V208 Q180 237 153 238 H51 Q22 237 21 208 V120 Q22 82 70 72Z',23,'ffd779 c86b21 712e16',0,1)
 put('瓶盖下沿',box(54,35,97,23,8),8,'8bd7fc 2776ae 203978',5,.4)
 put('蓝色螺纹盖',box(54,9,97,36,12),11,blue,2,.45)
 put('瓶肩反光',line('M44 104 Q46 94 63 90',10),4,'ffe6a8 ffb35f ca7331')
 put('浅色标贴',box(25,122,152,83,15),12,ivory,3,.25)
 put('水滴','M87 131 Q89 127 94 132 Q126 162 112 180 Q94 201 72 182 Q52 164 87 131Z',13,blue,3,.4)
 put('透明量杯','M135 146 L242 146 L230 224 Q228 242 211 242 H165 Q148 242 146 224Z',12,glass,6,.7)
 put('琥珀色液面','M148 184 H230 L222 221 Q220 230 210 230 H168 Q156 230 155 221Z',7,jam)
 put('量杯口',box(130,136,116,21,9),7,blue,3)
 put('刻度',line('M204 174 H226 M210 195 H224',7),3,'4586b3 246287 194465')
 return m
}
function rose(){
 const m=model(),put=m.layer,p=x=>around(128,98,-.22,x)
 put('枝梗',line('M136 157 Q142 190 123 232',22),11,stem)
 put('舒展的叶片',['M132 222 Q51 246 15 178 Q10 168 24 167 Q97 163 132 222Z','M123 216 Q139 155 222 149 Q241 148 233 163 Q190 237 123 216Z'],23,leaf,4,.5)
 put('花萼',p('M-58 63 L-19 97 Q-9 110 6 101 L46 67Z'),16,stem,3)
 put('后瓣',p('M-88 9 Q-108 -43 -57 -62 Q-32 -95 20 -80 Q66 -86 85 -35 Q111 -28 88 17 Q26 107 -88 9Z'),26,ruby,5,.45)
 put('卷瓣内沿',p(oval(-8,-11,67,54)),26,coral,4,.5)
 put('内瓣暗面',p(oval(-3,-11,45,32)),16,'d63359 a60a39 670f33')
 put('螺旋花心',p('M-64 -14 Q-49 8 -12 8 C31 8 17 -22 -10 -15 Q-21 -15 -16 -23 C-3 -44 47 -37 48 -8 Q46 39 1 40 Q-60 48 -64 -14Z'),14,blush,5,.3)
 put('右侧卷瓣',p('M-32 63 Q-1 27 28 11 Q66 -7 69 -40 Q71 -58 89 -45 Q119 -7 85 40 Q46 96 -32 63Z'),28,blush,4,.3)
 put('前侧卷瓣',p('M-90 -37 Q-70 -13 -32 -1 C-8 7 18 18 32 37 Q55 67 79 42 C68 89 -2 101 -57 69 Q-108 40 -106 -19 Q-105 -52 -90 -37Z'),28,red,5,.3)
 return m
}
function sunflower(){
 const m=model(),put=m.layer
 // Head-on view. More space between the outer petals so the profile
 // stays scalloped at 16 px and does not resemble another bud on a stem.
 const ring=(n,d,w,r,a)=>Array.from({length:n},(_,i)=>around(128,128,i*2*Math.PI/n+a,oval(0,-d,w,r)))
 put('花托',oval(128,128,88,88),16,'f5a638 b75f19 8b4216')
 put('内排花瓣',ring(10,65,23,27,.314),14,'ffe56f ef8e1e b3450f',4,.3)
 put('长瓣底层',ring(5,80,25,38,.628),19,'fff0a6 ffaf17 d96c13',4,.4)
 put('长瓣面层',ring(5,79,25,40,0),19,'fff6ae ffc523 e07316',4,.55)
 put('花心边',oval(128,128,69,69),15,'f6ad43 aa521e 702516',5,.25)
 put('深棕花盘',oval(128,128,59,59),28,'dd995b 864021 4b1a14',4,.8)
 const dots=[oval(126,129,8,8),...Array.from({length:7},(_,i)=>around(128,128,i*Math.PI*2/7,oval(0,-34,7,8)))]
 put('葵籽',dots,6,'cf8549 873918 61240f',2)
 return m
}
function tulip(){
 const m=model(),put=m.layer
 put('直花茎',box(117,115,22,126,10),10,stem)
 put('长叶左','M136 240 Q52 243 27 132 Q24 115 42 124 Q123 156 136 240Z',20,leaf,4,.48)
 put('长叶右','M123 240 Q122 167 213 113 Q231 104 228 123 Q211 227 123 240Z',20,sprout,5,.48)
 put('花冠中央瓣','M66 104 Q69 67 117 16 Q127 4 138 16 Q194 69 191 105 Q176 142 132 155 Q85 139 66 104Z',28,plum,3,.55)
 put('左侧杯瓣','M56 31 Q55 17 69 24 C122 43 161 99 167 147 Q130 168 95 148 C51 124 49 91 56 31Z',30,lilac,4,.5)
 put('右侧杯瓣','M187 26 Q203 16 204 32 Q214 100 189 132 Q145 177 89 145 C140 107 128 59 187 26Z',34,violet,6,.55)
 return m
}
const products={bandage,thermometer,potion,rose,sunflower,tulip},names={bandage:'创可贴',thermometer:'体温计',potion:'药剂',rose:'玫瑰',sunflower:'向日葵',tulip:'郁金香'}
module.exports={products,names}
