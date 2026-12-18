'use strict'
// B42 独立软陶分件。与 B06 共用左上方主光和表面颗粒，单位为 256。
const path=require('node:path')
const {model,box,oval,line}=require(path.resolve('art-review/B06/v0.0.1/goods/source/clay.cjs'))
const mint='eeffd4 76d1ae 22615a',jade='91d2ae 297c70 0b3840',dark='446268 1b3742 0d1829'
const gold='fff7b1 ffb646 a54a18',cream='ffffff fff3d1 d4935a',iron='adb5cc 536982 2c384f'
const red='ffb280 ee4b31 8e1923',purple='f1ceff a578d5 522d89',violet='ac85cd 664396 361d68'
const blue='a2e5f3 469dcf 184c7a',steel='e6fcff 98bbcf 365375'
const dot=(x,y,r)=>oval(x,y,r,r)
function outlet(danger){
 const {layer:a,merged}=model()
 const shell='M29 17 H227 Q255 17 250 51 L228 161 Q224 182 214 201 L201 229 Q194 246 176 246 H80 Q62 246 55 229 L42 201 Q32 182 28 161 L6 51 Q1 17 29 17Z'
 const face='M50 43 H206 Q230 43 225 67 L206 157 Q204 168 193 192 L187 203 Q181 216 169 216 H87 Q75 216 69 203 L58 182 Q52 169 49 156 L31 67 Q26 43 50 43Z'
 a('斗底',shell,14,danger?'de5949 a42e32 560e29':'f4aa59 b05624 682c1c')
 a('侧翼',[box(3,65,31,96,14),box(222,65,31,96,14)],11,danger?red:gold)
 a('包边',g=>{g.translate(0,-10);g.fill(new (require('@napi-rs/canvas').Path2D)(shell))},16,danger?red:gold,2)
 a('内圈',face,10,danger?'ff8268 9e272c 530e22':'ffc071 a35125 6d2918',1)
 a('落件口','M52 49 H204 Q223 49 218 69 L201 151 Q199 164 189 183 L182 198 Q177 208 165 208 H91 Q79 208 74 198 L64 177 Q57 162 55 152 L38 69 Q33 49 52 49Z',11,'624349 35293a 110f20',4)
 a('下唇',box(64,202,128,33,15),12,danger?red:gold,4)
 a('底灯',box(91,211,74,12,6),5,danger?'fff2cc ffbc92 eb563d':cream,1)
 a('两侧铜轴',[dot(20,101,9),dot(236,101,9)],7,cream,1)
 a('信号',danger?[box(115,66,26,72,13),dot(128,164,14)]:[line('M88 88 L128 114 L168 88',19),line('M88 136 L128 162 L168 136',19)],6,danger?cream:'ffffd9 ffd370 f78b3a',3)
 return merged
}
function inlet(mode){
 const {layer:a,merged}=model(),stop=mode==='stop',fast=mode==='rush'
 const signal=stop?'f4ffff 8ce4ff 339cdb':fast?'ffffbf ffbb33 e36713':'ffffff efffce 91d9b4'
 a('后壳',box(5,32,246,215,53),22,jade)
 a('外壳',box(6,15,244,216,52),22,mint,4)
 a('内框',box(28,48,200,164,36),15,jade,3)
 a('进件口',box(42,60,172,139,28),14,dark,4)
 a('上沿灯座',box(53,6,150,52,23),16,jade,2)
 a('压灯',box(63,12,130,35,17),12,signal,1)
 a('高光',box(82,16,68,7,3),3,cream)
 a('包角',[box(2,103,34,103,16),box(220,103,34,103,16)],13,mint,3)
 a('铆钉',[dot(19,174,10),dot(237,174,10)],8,gold,2)
 a('下沿',box(44,198,168,25,12),10,mint,2)
 a('箭头',stop?[box(92,88,25,78,9),box(139,88,25,78,9)]:fast?[88,129,170].map(x=>line('M'+(x+14)+' 96 l-28 31 28 31',18)):[101,153].map(x=>line('M'+(x+16)+' 95 l-32 32 32 32',21)),6,signal,2)
 return merged
}
function stud(){
 const {layer:a,merged}=model()
 a('轴窝',dot(128,128,122),20,dark)
 a('铜帽',dot(128,128,98),31,gold,2)
 a('轮心',dot(128,128,66),19,'fff8c9 f0a04e b75120',1)
 return merged
}
function tread(){
 const {layer:a,merged}=model()
 a('橡胶',box(6,4,244,248,30),25,'b7d0df 829bb4 384e6b')
 return merged
}
function scaleBase(){
 const {layer:a,merged}=model()
 a('秤脚',box(34,202,188,41,17),12,'65aeca 2876a1 0f405f')
 a('秤台',box(42,185,172,41,16),12,blue,3)
 a('承重柱',box(99,24,58,64,12),10,steel)
 a('秤壳',dot(128,142,89),18,blue,5)
 a('金色表圈',dot(128,141,77),7,gold,2)
 a('内胆',dot(128,141,68),6,cream,2)
 for (let i=-2;i<=2;i++){
   const t=i*.56,x=Math.sin(t),y=-Math.cos(t)
   a('刻度'+i,line('M'+(128+x*55)+' '+(141+y*55)+' L'+(128+x*43)+' '+(141+y*43),7),2,i===2?red:dark)
 }
 a('标记',box(101,176,54,9,4),4,blue)
 return merged
}
function pan(){
 const {layer:a,merged}=model()
 a('秤盘','M23 10 H233 Q250 10 239 30 L220 54 Q216 59 205 59 H51 Q40 59 35 54 L17 30 Q6 10 23 10Z',12,gold)
 a('盘沿',box(8,6,240,25,12),10,'ffffd7 ffd378 be6426',3)
 return merged
}
function needle(){
 const {layer:a,merged}=model()
 a('指针',[line('M128 140 L128 91',13),dot(128,141,16)],5,red,3)
 a('中心',dot(128,141,8),5,gold,2)
 return merged
}
function bin(){
 const {layer:a,merged}=model()
 a('支脚',[box(39,195,46,40,11),box(171,195,46,40,11)],8,violet)
 a('箱体',box(14,64,228,157,34),19,purple)
 a('内口',box(20,53,216,53,21),12,violet)
 a('内衬',box(33,61,190,32,14),10,'a179bc 493266 241933',2)
 a('面单',box(49,98,158,108,24),9,cream,4)
 a('回转',line('M92 122 H151 C197 122 197 168 151 168 H88 M108 149 L86 168 L108 187',17),5,'ad83d1 532d77 2d1b4d',2)
 a('铜扣',[dot(32,145,9),dot(224,145,9)],6,gold,1)
 return merged
}
function lid(){
 const {layer:a,merged}=model()
 a('把手',box(86,21,84,41,18),9,violet)
 a('中间',box(104,33,48,19,7),5,purple)
 a('边缘',box(7,48,242,43,16),9,violet)
 a('盖子',box(6,39,244,41,16),13,purple,2)
 a('扣带',box(105,50,46,33,10),8,gold,2)
 return merged
}
function apron(isBin){
 const {layer:a,merged}=model()
 a('衬底',box(4,5,248,246,56),23,isBin?'fff6ff dcc9ed 9f79c4':'f2fffc bce6ee 5ca9c5')
 return merged
}
module.exports=()=>({outlet:outlet(false),alarm:outlet(true),inlet:inlet('normal'),boost:inlet('rush'),stop:inlet('stop'),hub:stud(),tread:tread(),scale:scaleBase(),pan:pan(),needle:needle(),bin:bin(),lid:lid(),lilac:apron(true),sky:apron(false)})

