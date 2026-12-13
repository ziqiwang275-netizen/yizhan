'use strict'
// B06d · 256-unit moulds. The symbol is independent of carton shadows and column colour.
const {model,oval,line,box,around}=require('../../../goods/source/clay.cjs')
const cream='fffff8 fff0ca d8985e',white='ffffff fffdf4 bcd5dc',honey='fff3a2 ffb72b c5641c'
const gold='ffe386 e88931 a32e16',tangerine='ffd27f ff8332 b13613',cocoa='d18f55 854131 461f26'
const coral='ffb189 f4583b 982237',rose='ff929a f43d61 99133c',black='624963 302037 170f1c'
const jade='adffcb 35bf8e 126258',pine='67dcaf 14816e 133e4f',sky='b8f6ff 4fc8ec 1b66ae'
const blue='9ee5f9 349ce0 24398e',navy='7084cb 30427a 161442',violet='cea0fa 8151b6 432258'
function pencils(){
 const m=model(),put=m.layer
 put('筒后沿',oval(128,121,87,24),10,sky)
 put('筒内阴影',oval(128,121,78,16),7,navy)
 for(const [i,[x,angle,y,color]] of [[100,-.42,-105,coral],[128,-.045,-133,honey],[157,.415,-112,jade]].entries()){
  const pose=d=>around(x,146,angle,around(0,y,0,d))
  put('木芯'+i,pose('M-21 44 L-4 3 Q0 -2 4 3 L21 44 V58 H-21Z'),8,cream,2)
  put('笔尖'+i,pose('M-10 17 L-4 3 Q0 -3 4 3 L10 17 Q0 23 -10 17Z'),5,i===1?black:color,1)
  put('笔杆'+i,pose([box(-21,39,42,95,7),oval(0,45,12,10)]),9,color,2,.7)
 }
 put('筒身','M42 120 Q125 145 214 120 L202 218 C198 252 58 252 54 218Z',19,blue,3,.8)
 put('包边','M40 116 Q116 139 216 116 L216 132 Q216 145 127 148 Q40 144 40 132Z',8,sky,3)
 put('下沿','M54 203 Q125 226 203 203 V213 Q197 240 128 236 Q64 237 54 215Z',9,'bbf8ff 43c7d4 1975a2',2)
 return m
}
function puzzle(){
 const m=model(),put=m.layer
 // Keep both sockets open through all three layers, including the thick lower edge.
 const d='M81 68 H124 C138 68 136 64 129 52 C114 27 132 11 154 11 C181 11 193 38 179 55 Q168 68 183 68 H221 Q239 68 239 85 V124 Q239 135 226 127 C201 112 183 128 183 150 C183 174 206 189 229 172 Q239 164 239 178 V214 Q239 232 222 232 H181 Q169 232 178 220 C194 195 173 177 151 177 C126 177 111 199 128 220 Q136 232 121 232 H82 Q66 232 66 216 V178 Q66 166 54 174 C29 190 12 173 12 151 C12 125 36 112 56 128 Q66 136 66 121 V85 Q66 68 81 68Z'
 put('深色底板',around(2,11,0,d),11,'6bc4c2 13877e 133b56')
 put('夹层',around(1,5,0,d),13,pine,2,.4)
 put('青绿拼片',d,18,jade,2,.62)
 return m
}
function bone(){
 const m=model(),put=m.layer
 // A continuous dark toasted rim against the pale shipping label. The centre
 // is one rolled shape rather than separate round end-caps on a stick.
 const form=(r,w)=>[box(-82,-w/2,164,w,w/2),
  ...[-1,1].flatMap(i=>[-1,1].map(j=>oval(i*76,j*32,r,r)))]
 const pose=(name,x,y,d,r,c,h=0,roundness=.6)=>put(name,around(x,y,-.685,d),r,c,h,roundness)
 pose('烘烤深边',128,129,form(40,83),13,'85462b 622b20 42192b')
 pose('饼干边',128,128,form(31,64),10,'d39156 ad5e37 762e1d',1)
 pose('奶白圆骨',128,127,form(26,52),21,'fffef9 ffe1aa de8b4a',2,1)
 return m
}
function catfood(){
 const m=model(),put=m.layer
 put('猫耳袋','M36 29 Q37 0 55 17 L99 56 Q126 51 157 56 L200 17 Q220 0 220 29 L217 101 Q244 155 231 211 Q225 235 200 238 H56 Q28 236 24 209 Q12 148 39 102Z',22,honey,0,.7)
 put('粉耳内衬',['M53 69 L54 41 Q56 37 79 61Z','M177 61 L196 42 Q201 38 201 48 L201 69Z'],7,'ffc2a2 f98261 d34d36',2)
 put('下袋','M22 163 Q126 147 234 163 Q245 242 197 242 H55 Q13 238 22 163Z',16,violet,2,.7)
 put('猫眼',[oval(88,107,9,13),oval(166,107,9,13)],6,black,2)
 put('猫鼻','M115 113 Q110 103 128 103 Q146 103 141 113 Q128 137 115 113Z',6,coral,2)
 put('猫嘴',line('M108 130 Q120 143 128 126 Q136 143 148 130',6),3,cocoa)
 put('胡须',[line('M44 110 L64 116',6),line('M42 134 L64 129',6),line('M188 115 L210 109',6),line('M190 130 L211 135',6)],3,cocoa,1)
 put('小鱼标',[oval(84,198,31,17), 'M101 198 L126 180 Q132 198 126 216Z'],10,cream,3)
 for(const [i,[x,y,t]] of [[168,202,.28],[196,187,-.48],[215,217,.34],[182,222,-.24]].entries())
  put('颗粒'+(i+1),around(x,y,t,box(-18,-15,36,30,10)),12,i%2?cocoa:gold,4,.56)
 return m
}
function vest(){
 const m=model(),put=m.layer
 put('里布','M70 28 Q130 70 186 28 L199 142 H48Z',13,'f46f68 a72142 5a1642')
 put('背心','M56 34 L87 14 Q95 9 97 24 Q99 67 128 67 Q156 67 159 24 Q161 9 169 14 L202 34 Q208 38 203 50 C187 92 196 105 218 121 L228 215 Q231 230 217 234 Q132 255 39 234 Q26 230 28 215 L38 121 Q76 98 53 50 Q48 40 56 34Z',21,rose,3,.6)
 put('领口',line('M87 23 Q94 72 128 74 Q163 72 169 23',17),8,'fff7ae ffcc4c d17029',3)
 put('袖窿',[line('M199 50 Q172 102 215 127',17),line('M57 50 Q84 102 41 127',17)],8,honey,3)
 put('下摆','M30 202 Q128 218 226 202 L228 216 Q227 240 130 240 Q29 239 28 216Z',10,'fe7268 cf264b 7b1237',2)
 put('爪垫','M95 164 Q109 136 128 136 Q147 136 161 164 C177 200 147 183 128 183 C105 184 82 198 95 164Z',13,cream,4,.7)
 put('趾垫',[oval(78,138,12,16,-.48),oval(110,112,13,17,-.21),oval(146,112,13,17,.21),oval(178,138,12,16,.48)],10,cream,3,.8)
 return m
}
function fishbowl(){
 const m=model(),put=m.layer
 put('厚底',box(61,208,134,33,15),11,blue)
 put('弧形缸','M68 41 C20 76 13 108 13 142 Q17 239 128 236 Q242 239 243 141 Q244 84 188 41Z',26,'c8ffff 68ddec 176cb0',1,.75)
 put('水面下','M31 100 Q117 119 225 100 C252 164 210 224 128 222 C33 225 10 150 31 100Z',17,blue,2,.56)
 put('水面',oval(128,101,97,19),11,'acfff4 57d2dd 1e82b8',1)
 put('厚缸口',oval(128,42,88,26),12,'dcfffc 93e7f3 3886c3',4)
 put('敞口',oval(128,41,69,13),8,'83d5ef 2e82af 1c427f')
 put('尾鳍','M131 152 Q186 104 204 121 Q202 145 192 152 Q202 161 202 184 Q186 200 131 152Z',12,coral,3)
 put('背鳍','M77 133 Q107 90 137 116 L132 137Z',10,coral,3)
 put('小鱼',oval(108,155,55,35),22,tangerine,4,.75)
 put('胸鳍',oval(132,159,14,9,-.27),7,honey,2)
 put('眼白',oval(81,149,12,13),8,white,2)
 put('黑眼',oval(78,149,7,8),5,black)
 put('水泡',[oval(49,122,7,7),oval(64,91,9,9)],5,white,1)
 return m
}
const products={pencils,puzzle,bone,catfood,vest,fishbowl}
const names={pencils:'文具',puzzle:'拼图',bone:'骨头',catfood:'猫粮',vest:'宠衣',fishbowl:'鱼缸'}
module.exports={products,names}
