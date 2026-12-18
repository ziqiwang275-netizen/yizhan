'use strict'
// 离线软陶模具。256 方形工作区，箱体主体与原始 360 × 321 纸箱同纵横比。
const {model,box,oval,line}=require(require('node:path').resolve('art-review/B06/v0.0.1/goods/source/clay.cjs'))
const dot=(x,y,r)=>oval(x,y,r,r)
const honey='ffdf9a f89e45 a54e20',paper='ffffff fffaf0 e3af76',gold='fffab5 ffc54d c46523'
const leather='c78b54 75402a 3e1b15',metal='b3dae1 45657a 19303e',blue='a0e4ff 399bdd 105183',navy='487398 173856 091c35'
const mint='cdfff1 56dfc3 107375',jade='58c7a1 14795e 083e35',ice='ecffff 91dbef 337eb6'
const red='ffb07c f45437 a52228'
const shell='M6 70 L20 38 Q29 15 53 15 H203 Q227 15 236 38 L250 70 Q254 78 254 94 V205 Q254 241 219 241 H37 Q2 241 2 205 V94 Q2 78 6 70Z'
const lid='M7 68 L20 37 Q29 15 53 15 H203 Q227 15 236 37 L249 68 Q237 56 215 56 H41 Q19 56 7 68Z'
const base=(vip=false)=>{
 const m=model(),a=m.layer
 a('纸箱',shell,22,vip?gold:honey,0,.23)
 a('上盖',lid,8,vip?'fffed2 ffe87a dc861e':'fff0ae ffc371 d47b2c')
 a('折线',line('M25 40 H231',3),1,vip?'ffe979 f0ae2d d1811e':'f5c178 cc7930 914321')
 if(!vip){
   a('封条','M104 16 Q105 13 110 13 H146 Q151 13 152 16 L156 55 Q158 69 150 70 H106 Q98 69 100 55Z',6,'fffcc5 ffde88 db8a30',2)
   a('带面',box(105,42,46,5,2.4),2,'fffce5 fff0b5 eaae56')
 }
 return m.merged
}
function face(){
 const {layer:a,merged}=model()
 a('边',box(39,59,178,171,28),11,'fff2c4 e5a25a 91401f')
 a('纸面',box(41,56,174,169,26),10,paper,2)
 return merged
}
function large(){
 const {layer:a,merged}=model()
 a('厚护角',[box(5,181,58,57,17),box(193,181,58,57,17),box(10,48,50,50,16),box(196,48,50,50,16)],10,'fff2c1 f7bc6f a05326')
 a('双带',['M21 226 V83 Q21 66 32 47 L47 18 Q50 13 54 13 H79 L55 63 Q50 74 50 92 V227 Q50 241 37 241 Q21 241 21 226Z','M235 226 V83 Q235 66 224 47 L209 18 Q206 13 202 13 H177 L201 63 Q206 74 206 92 V227 Q206 241 219 241 Q235 241 235 226Z'],7,leather,2)
 a('横扣',box(31,27,194,24,10),8,leather,1)
 a('金扣',box(93,12,70,49,13),8,gold,2)
 a('扣芯',box(105,21,46,29,7),6,jade,1)
 a('扣舌',box(123,18,10,35,4),4,paper)
 return merged
}
function fragile(){
 const {layer:a,merged}=model()
 a('防撞角',['M17 115 V87 Q17 34 61 34 H75','M239 115 V87 Q239 34 194 34 H180','M17 182 V202 Q17 226 41 226 H63','M239 182 V202 Q239 226 215 226 H193'].map(p=>line(p,28)),11,blue)
 return merged
}
function cup(){
 const {layer:a,merged}=model()
 a('杯标边',box(169,6,86,85,24),9,ice)
 a('深蓝底',box(175,11,74,74,20),10,'3c9ed1 185783 0d304f',2)
 a('易碎', ['M192 24 H232 L229 41 Q227 53 217 55 V66 H226 Q232 70 227 74 H197 Q192 70 198 66 H207 V55 Q197 53 195 41Z'],3,paper,1)
 return merged
}
function sleeve(){
 const {layer:a,merged}=model()
 a('气泡套',box(2,15,252,226,40),17,'ebffff 74cfe9 2784ad')
 a('压线',line('M24 45 H232',7),3,blue)
 const bubbles=[dot(37,32,11),dot(78,32,11),dot(119,32,11),dot(160,32,11),dot(201,32,11)]
 for(const y of [73,116,159,202])for(const x of [22,234])bubbles.push(dot(x,y,13))
 a('气囊',bubbles,10,ice,1,.5)
 return merged
}
function check(){
 const {layer:a,merged}=model()
 a('完成外沿',dot(43,48,41),6,paper)
 a('完成底',dot(43,48,36),10,jade,1)
 a('完成',line('M24 48 L38 61 L63 34',12),3,paper,1)
 return merged
}
function weight(){
 const {layer:a,merged}=model()
 a('承重脚',[box(3,164,39,68,12),box(214,164,39,68,12)],9,metal)
 a('底梁',box(2,210,252,32,12),9,'93b6bf 3c5666 122934',3)
 a('扣件',[dot(23,186,8),dot(233,186,8),box(72,219,112,8,4)],4,'fffcd7 ffb842 c36521')
 return merged
}
function dial(){
 const {layer:a,merged}=model()
 a('外沿',dot(46,56,42),8,navy)
 a('指针盘',dot(46,56,32),6,paper)
 a('表针',[line('M46 60 L61 39',10),dot(46,60,9)],3,red,2)
 a('刻度',[dot(26,50,3.5),dot(37,37,3.5),dot(68,56,3.5)],2,navy)
 a('秤盘','M6 6 H86 Q94 6 90 13 L78 25 Q75 29 66 29 H26 Q16 29 12 24 L2 13 Q-1 6 6 6Z',6,gold,2)
 return merged
}
function mask(){
 const {layer:a,merged}=model()
 a('深贴',box(22,53,212,174,28),13,navy)
 a('取景',['M39 103 V86 Q39 71 54 71 H72','M184 71 H202 Q217 71 217 86 V103','M39 177 V194 Q39 209 54 209 H72','M184 209 H202 Q217 209 217 194 V177'].map(d=>line(d,11)),4,mint,1)
 a('问号',[line('M92 110 C96 72 171 76 164 117 C161 136 128 135 128 153',23),dot(128,187,13)],6,paper,2)
 return merged
}
function prize(){
 const {layer:a,merged}=model()
 a('缎带',[box(1,102,254,55,13),box(97,23,62,219,13)],10,red)
 a('徽章边框',box(41,56,174,171,42),12,'fffac4 ffd369 a0441a',4)
 a('绿绒',box(51,65,154,152,35),12,jade,2)
 a('星章','M128 79 Q133 79 137 87 L153 119 L189 124 Q198 126 191 135 L165 160 L171 193 Q172 201 163 197 L128 180 L93 197 Q84 201 85 193 L91 160 L65 135 Q58 126 67 124 L103 119 L119 87 Q123 79 128 79Z',10,gold,4,1)
 a('王冠边','M64 23 Q61 10 74 14 L98 29 L120 7 Q128 0 136 7 L158 29 L182 14 Q195 10 192 23 L179 67 H77Z',6,leather,2)
 a('王冠','M71 19 L99 36 L128 11 L157 36 L185 19 L174 61 H82Z',6,gold)
 a('宝石',dot(128,45,10),6,red,1)
 a('底沿',box(72,56,112,15,7),6,gold,2)
 return merged
}
function dumpling(){
 const {layer:a,merged}=model()
 a('红碟','M12 149 Q126 119 244 149 Q255 152 248 166 Q223 221 177 221 H79 Q31 221 8 166 Q1 152 12 149Z',16,'ffac77 d84124 7e1a26')
 a('内沿',oval(128,156,117,28),10,'ffd677 f08035 8a311b')
 a('饺皮','M24 147 C26 102 70 46 126 48 C192 46 231 107 232 151 C231 178 161 171 124 171 C74 171 20 176 24 147Z',20,'ffffff ffe5a7 b15b28',5,.6)
 a('褶边',[line('M27 133 Q48 46 128 45 Q206 47 228 133',27)],11,'ffffff ffedb6 b16735',2)
 for(const [x,y,dx,dy] of [[52,84,15,26],[91,55,10,33],[130,45,1,36],[169,55,-10,33],[206,84,-15,26]]){
  a('褶'+x,line('M'+x+' '+y+' l'+dx+' '+dy,21),10,'ffffff fff2c5 ad5f31',4)
 }
 return merged
}
function medicine(){
 const {layer:a,merged}=model()
 a('瓶颈',box(87,33,82,74,14),10,'ffc578 c9712e 8b3817')
 a('琥珀瓶',box(37,68,182,177,42),21,'ffce77 dd752b 753214')
 a('蓝盖',box(67,8,122,48,14),13,blue,4)
 a('盖纹',[91,116,141,166].map(x=>box(x,16,6,27,3)),3,ice)
 a('药签',box(38,96,180,119,19),9,'8acfeb 146882 0d405e',2)
 a('医药标记',[box(110,109,36,93,6),box(82,137,92,37,6)],4,paper,3)
 return merged
}
function movie(){
 const {layer:a,merged}=model()
 a('影碟盒',box(5,16,193,222,23),13,'b798f6 7151aa 39215a')
 a('片孔',[39,79,119,159,199].map(y=>box(15,y,15,18,3)),2,paper)
 a('影碟',dot(165,150,85),12,'f8fcff bce1ec 465895',6)
 a('播放底',dot(162,150,59),9,'ffad94 e45248 8b2937',2)
 a('播放','M144 115 Q140 112 140 119 V183 Q140 190 147 186 L194 154 Q201 150 194 145Z',5,paper,2)
 return merged
}
module.exports=()=>({dumpling:dumpling(),medicine:medicine(),movie:movie(),carton:base(),ticket:face(),large:large(),corners:fragile(),cup:cup(),sleeve:sleeve(),check:check(),weight:weight(),dial:dial(),mask:mask(),gift:base(true),star:prize()})

