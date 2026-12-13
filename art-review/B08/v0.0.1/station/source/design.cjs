'use strict'
const {model,oval,box,line,around}=require('../../../../B06/v0.0.1/goods/source/clay.cjs')
const copper='ffdd99 da844d 86341f',clay='cb724d 95421d 57201a',silver='f8fffe c7d6f5 667fa8'
const blue='77b5e4 3e6385 1e3153',navy='577dab 293455 16192e',sky='a6edff 37a8e3 1759aa'
const aqua='dcffff 52e0ff 3271bd',mint='c3ffdd 6addb5 237b69',teal='66e2c5 218b86 0b434f'
const gold='fff9bc ffd038 de7516',amber='ffe684 ff9f43 ac3d14',red='ff9d77 d22c45 730d32'
const cream='ffffff fff3de c79564',bark='ffe2a1 d48a4c 8f4326',leaf='ddff94 86c93c 258144'
function rank(level){
 const m=model(),put=m.layer
 const [rim,base,trim]=[[copper,clay,cream],[silver,blue,cream],[amber,clay,gold],[aqua,blue,cream],[gold,red,amber]][level]
 const wing=level>=3,first=level===0
 const shield=(k,p)=>g=>{g.save();g.translate(128,127);g.scale(k*(wing?.8:1),k);g.translate(-128,-127);if(typeof p==='string')around(0,0,0,p)(g);else p(g);g.restore()}
 const shape='M31 57 Q31 38 50 36 L116 13 Q128 9 140 13 L206 36 Q225 38 225 57 V130 Q223 194 140 240 Q128 248 116 240 Q33 194 31 130Z'
 if(wing){
  for(const side of [-1,1]){
   const p=a=>g=>{g.save();g.translate(128,0);g.scale(side,1);around(0,0,0,a)(g);g.restore()}
   put(side<0?'左翼外沿':'右翼外沿',p('M47 120 Q82 115 111 95 Q123 86 117 116 Q107 180 46 203Z'),15,trim)
   put(side<0?'左翼':'右翼',p('M46 89 Q76 90 104 64 Q123 45 117 79 Q105 143 45 163Z'),15,rim,4,.5)
  }
 }
 put('盾底',shield(1,shape),19,base,3,.5)
 put('陶边',shield(.97,shape),15,rim,2,.65)
 put('嵌心',shield(.78,shape),16,base,3,.6)
 if(level<2){
  for(const [j,y]of (first?[118]:[91,140]).entries())put('折带'+(j+1),line('M83 '+y+' L128 '+(y+28)+' L173 '+y,25),10,trim,4,.3)
  put('上铆钉',oval(128,first?87:63,10,10),5,rim,2)
 }else if(level===2){
  put('金星','M117 66 Q128 46 139 66 L153 93 L182 97 Q206 101 188 118 L165 139 L170 169 Q172 188 155 179 L128 165 L101 179 Q83 188 86 169 L91 139 L68 118 Q50 101 74 97 L103 93Z',17,gold,5,.68)
 }else if(level===3){
  put('闪电','M125 58 Q129 51 139 51 H161 Q176 51 166 65 L140 107 H166 Q179 108 168 123 L108 191 Q97 203 101 186 L116 136 H91 Q79 136 86 124Z',13,cream,4,.52)
 }else{
  put('王冠','M73 103 Q72 89 85 98 L106 115 L120 79 Q128 57 136 79 L150 115 L171 98 Q184 89 183 103 L169 159 H87Z',10,gold,5,.44)
  put('冠带',box(83,149,90,22,10),9,gold,3)
  put('冠珠',[oval(78,94,12,12),oval(128,70,14,14),oval(178,94,12,12)],7,cream,3)
 }
 return m
}
const products={bronze:()=>rank(0),silver:()=>rank(1),gold:()=>rank(2),platinum:()=>rank(3),legend:()=>rank(4)}
const names={bronze:'青铜分拣员',silver:'白银快手',gold:'黄金站长',platinum:'铂金闪电手',legend:'传说爆单王'}
function shelf(){
 const m=model(),p=m.layer
 p('暖木背板',box(25,12,206,223,24),13,'f39a61 9a552e 592519')
 p('两侧立柱',[box(15,23,29,220,11),box(212,23,29,220,11)],10,bark,3)
 p('刻度',line('M222 46 H238 M222 75 H238 M222 104 H238 M222 133 H238 M222 162 H238 M222 191 H238',7),3,clay)
 p('小件',box(58,123,88,72,15),12,amber,4,.54)
 p('封条',box(88,124,22,36,4),5,cream,2)
 p('层板',[box(10,92,236,25,10),box(10,191,236,29,11),box(10,11,236,24,10)],9,bark,4)
 p('增格标',line('M127 46 V82 M109 64 H145',16),6,mint,3)
 return m
}
function conveyor(){
 const m=model(),p=m.layer
 p('支脚',[box(41,162,38,58,15),box(178,162,38,58,15)],10,blue)
 p('轨道',box(10,92,236,100,46),15,navy,1)
 p('橡胶套',box(10,83,236,99,46),13,teal,2)
 p('辊轮',[54,113,172].map(x=>oval(x,132,29,29)),10,silver,3)
 p('轴心',[54,113,172].map(x=>oval(x,132,12,12)),6,blue,3)
 p('调速轮外圈',oval(161,88,63,63),14,amber,5,.38)
 p('调速轮',oval(161,85,49,49),17,gold,3,.7)
 p('指针',line('M161 84 L142 62',14),6,navy,2)
 p('轮心',oval(161,86,12,12),6,cream,2)
 return m
}
function scanner(){
 const m=model(),p=m.layer
 p('外框底边',box(21,26,214,209,44),17,blue)
 p('取景底板',box(21,15,214,208,45),17,navy,4)
 p('取景框',line('M59 94 V58 H92 M164 58 H197 V94 M59 146 V182 H92 M164 182 H197 V146',17),7,aqua,4)
 p('条码',[92,109,132,149,164].map((x,i)=>box(x-5,85,i%2?16:10,73,4)),4,cream,3)
 p('扫描光束',box(10,109,236,24,11),9,red,5)
 p('光束亮芯',box(23,112,210,9,4),4,'fffee8 ffb697 ee613b')
 return m
}
function packTable(){
 const m=model(),p=m.layer
 p('压合架',box(27,12,48,211,16),15,navy)
 p('横梁',box(24,11,177,45,18),13,blue,4)
 p('压合杆',box(127,38,37,59,9),9,silver,3)
 p('压板',box(83,74,126,30,11),12,teal,3)
 p('纸箱',box(63,109,158,105,17),16,amber,4,.45)
 p('双封带',[box(87,110,23,101,6),box(170,110,23,101,6)],7,cream,2)
 p('台沿',box(12,205,232,40,16),11,blue,3)
 p('横向绒垫',box(12,198,232,24,10),8,mint,3)
 return m
}
function clerk(){
 const m=model(),p=m.layer
 p('领口','M69 29 L110 11 H147 L187 29 L171 91 H75Z',10,bark)
 p('衬衣','M14 91 L43 41 Q50 28 80 25 Q128 104 176 25 Q205 29 214 43 L243 92 Q252 107 237 114 L206 128 L194 107 L191 217 H63 L62 107 L48 128 L17 111 Q4 105 14 91Z',16,cream,4,.6)
 p('围裙肩带',[line('M79 31 L97 124 M176 31 L157 124',24)],11,teal,3)
 p('围裙','M71 89 H182 L209 208 Q218 239 194 240 H60 Q38 240 45 210Z',16,teal,4,.36)
 p('围裙口袋',box(74,166,104,51,17),11,mint,3)
 p('工牌',box(124,103,65,44,9),7,cream,3)
 p('工牌铆钉',box(142,92,25,21,7),7,amber,2)
 p('名牌横纹',box(135,121,41,13,6),5,blue,1)
 return m
}
function basket(){
 const m=model(),p=m.layer
 p('软篮','M16 87 H240 L218 195 Q216 222 188 222 H66 Q41 222 38 195Z',20,teal,0,.65)
 p('软垫沿',oval(128,90,118,48),17,mint,4)
 p('篮口',oval(128,83,96,32),12,'679685 216257 11322c')
 p('软衬',oval(128,95,81,20),9,cream,3)
 p('衬篮前沿','M11 83 Q128 151 245 83 Q243 139 128 141 Q14 141 11 83Z',14,mint,3)
 p('扩容圆格',[74,128,182].map(x=>oval(x,175,23,23)),8,navy,3)
 p('保护芯',[74,128].map(x=>oval(x,175,16,16)),6,gold,2,.44)
 p('加号',line('M170 175 H194 M182 163 V187',9),4,cream,2)
 return m
}
Object.assign(products,{shelf,conveyor,scanner,packTable,clerk,basket})
Object.assign(names,{shelf:'货架扩容',conveyor:'传送带改造',scanner:'扫码枪升级',packTable:'打包台',clerk:'雇佣店员',basket:'容错篮'})
module.exports={products,names}
