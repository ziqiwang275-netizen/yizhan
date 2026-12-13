'use strict'
// B06b · ITEM-01, 03, 04 / 06, 07, 08. Each silhouette sits on a 256-unit grid.
const {model,around,box,oval,line}=require('../../../../goods/source/clay.cjs')
const cream='ffffec ffe6bd d58f63',white='fffffd fff6e1 bc9973',gold='fff1a1 ffbe34 cd621f'
const bean='b47754 663431 291525',cocoa='e69b68 935034 532122',char='635063 322337 170e21'
const green='cef677 6eb342 22582c',emerald='66de9f 249763 154334',aqua='9cfff2 36b8a7 175963'
const coral='ffb078 f5492c 991f27',shell='ffcf82 ff702f d12b23',dusk='fb613b c8262c 81112c'
function lobster(){
 const m=model(),put=m.layer
 // Curl the shell off the centreline. The two nippers remain clear at 16 px.
 put('卷腹下缘','M58 136 Q72 243 152 244 Q221 247 222 187 L195 182 Q170 215 150 136Z',28,dusk)
 put('尾扇上瓣','M188 192 Q172 159 198 135 C227 118 243 149 220 167Z',18,shell,2,.6)
 put('尾扇外瓣','M197 175 C246 142 265 190 212 205 Q192 205 197 175Z',17,coral,3,.55)
 put('尾节',around(185,210,-.58,box(-30,-24,60,49,18)),15,shell,3,.7)
 put('腹节末',around(144,217,.17,box(-34,-23,68,46,17)),17,coral,4,.85)
 put('腹节前',around(118,193,-.31,box(-42,-23,84,46,20)),19,shell,4,.7)
 for(const side of [-1,1]){
  const f=p=>g=>{g.save();g.translate(128,0);g.scale(side,1);g.translate(-128,0);p(g);g.restore()}
  put((side<0?'左':'右')+'钳臂',f(line('M137 128 Q194 132 209 78',31)),13,dusk)
  const d='M174 102 Q140 86 154 43 Q156 33 164 43 L185 66 Q199 44 189 19 Q185 6 204 13 C254 37 259 123 174 102Z'
  put((side<0?'左':'右')+'钳',f(around(0,0,0,d)),26,coral,5,.9)
 }
 put('额须',[line('M105 104 Q122 70 112 40',10),line('M123 110 Q117 68 140 30',10)],5,shell)
 put('头胸甲','M50 128 Q51 74 103 70 Q151 64 168 114 Q185 174 121 182 Q59 197 50 128Z',46,coral,5,.88)
 put('眼圈',[oval(88,110,16,18),oval(134,103,16,18)],9,cream,3)
 put('眼点',[oval(85,108,10,12),oval(131,101,10,12)],5,char)
 return m
}
function steak(){
 const m=model(),put=m.layer
 const red='ffbd9a ea4050 9f1437',fat='fffde0 ffe3b2 dd9672'
 const cut='M14 128 C14 60 69 23 124 48 Q159 65 188 59 C252 48 267 115 208 156 Q175 181 155 192 C87 231 11 208 14 128Z'
 put('深色切沿',around(0,22,0,cut),23,'ffb18d be3044 6b1937')
 put('奶白脂边',cut,19,fat,2,.7)
 put('里脊','M31 130 C26 75 67 42 112 62 Q152 85 189 76 C232 69 240 109 193 141 L142 181 C94 207 33 181 31 130Z',19,red,4,.73)
 put('外侧脂肪纹',line('M137 65 Q119 111 190 149',11),5,fat)
 put('内侧脂肪纹',line('M31 123 Q70 109 100 123 Q120 130 152 119',10),5,fat)
 put('肉纹','M52 148 Q82 143 90 127 L118 128 Q78 163 52 148Z',5,fat)
 put('肉芯','M106 123 Q100 91 68 67 L89 53 Q87 83 123 125Z',8,'fffbe1 fff6d9 e7c5a4')
 return m
}
function strawberry(){
 const m=model(),put=m.layer
 put('心形果肉','M128 65 C73 14 2 80 32 147 C46 185 88 244 124 244 C162 245 214 176 226 133 C244 66 181 26 128 65Z',66,'ffad96 f82747 970e35',0,.73)
 put('果粒',[oval(67,118,7,12,-.27),oval(127,121,7,12,.06),oval(187,112,7,12,.32),oval(95,164,7,11,-.22),oval(154,163,7,11,.2),oval(126,203,6,10)],7,'fff9bf ffc865 ed823b',3)
 put('果梗',line('M125 66 Q127 33 147 20',18),8,emerald)
 put('萼片后叶',['M126 69 Q73 30 56 35 Q48 39 68 62 Q92 91 126 69Z','M123 69 Q179 26 202 31 Q207 64 123 69Z'],17,emerald,4)
 put('萼片左右',['M130 66 Q93 40 42 82 Q73 109 130 66Z','M123 67 Q186 34 218 77 Q190 112 123 67Z'],16,green,3)
 put('中心萼片','M83 63 Q99 60 99 23 Q124 27 130 49 Q155 31 170 53 L151 69 Q151 93 126 111 Q101 92 102 71Z',16,green,5,.72)
 return m
}
function coffee(){
 const m=model(),put=m.layer
 const glaze='b5eeff 51a8d7 234d8b',rim='ffedbe fff0ce b68e66'
 put('环形杯耳',line('M170 93 C248 56 252 164 172 163',29),14,glaze)
 put('杯座',box(53,193,109,23,11),9,'7acedf 287eac 202f62')
 put('矮胖杯身','M12 85 Q12 223 114 208 Q202 211 202 84Z',39,glaze,3,.96)
 put('瓷口',oval(107,84,95,49),14,rim,3)
 put('咖啡',oval(107,84,82,38),8,bean)
 put('油脂面',oval(107,88,75,31),7,cocoa)
 put('心形奶泡','M108 112 C-1 78 82 45 107 80 C138 45 209 80 108 112Z',9,white,1)
 return m
}
function juice(){
 const m=model(),put=m.layer
 put('弯吸管',line('M157 92 L177 23 L225 23',22),9,aqua)
 put('吸管口',oval(225,23,9,10),5,'6bbdb7 106268 0c3944')
 put('折顶','M33 97 L61 58 L166 58 L213 91 L213 125 L36 125Z',11,cream)
 put('压封边',box(57,49,116,23,8),8,shell)
 put('纸盒侧面','M134 98 L210 86 Q218 87 218 100 L218 210 Q218 219 209 222 L163 242 L134 229Z',12,'ffbd60 ef7530 b64420')
 put('纸盒正面',box(31,84,144,160,16),13,gold,3)
 put('底沿',box(33,206,140,23,7),7,coral)
 put('果皮',oval(102,157,47,43),18,'ffe99a ff8c10 b94a22',3,.72)
 put('果肉',oval(94,159,33,33),8,white,1)
 put('果瓣',oval(94,159,25,25),9,shell,1)
 put('瓣膜',[line('M96 132 L92 186',5),line('M72 146 L116 172',5),line('M71 172 L117 146',5)],3,white)
 put('果叶','M102 124 Q110 90 149 98 Q141 132 102 124Z',11,emerald,2)
 return m
}
function tea(){
 const m=model(),put=m.layer
 put('高圈足','M69 175 H186 L193 215 Q192 236 128 236 Q65 236 63 215Z',15,'8be4c7 28957b 154c47')
 put('敞口茶盏','M11 100 Q18 212 125 213 Q236 213 245 100Z',40,aqua,2,.8)
 put('釉白盏沿',oval(128,100,117,48),13,white,3)
 put('茶汤边',oval(128,100,103,38),7,'fff090 b6c434 3d7127')
 put('茶汤',oval(128,105,97,31),10,'f0f997 97c744 427823')
 put('左叶','M130 101 Q76 101 59 50 Q122 47 130 101Z',17,emerald,3)
 put('嫩芽','M126 101 Q125 30 203 17 Q216 88 126 101Z',23,green,3,.8)
 put('叶脉',line('M128 100 L178 45',6),3,'e2ed76 93ce32 327432')
 return m
}
const products={lobster,steak,strawberry,coffee,juice,tea}
const names={lobster:'龙虾',steak:'牛排',strawberry:'草莓',coffee:'咖啡',juice:'果汁',tea:'茗茶'}
module.exports={products,names}
