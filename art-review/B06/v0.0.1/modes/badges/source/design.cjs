'use strict'
// ENV-05. 256-unit clay construction. Every bottom lip shares the same contact line.
// One transparent image is reused for every appearance of the corresponding theme.
const {model,box,oval,line,around}=require('../../../goods/source/clay.cjs')
const cream='fffff9 fff2d6 bd8750',gold='fffaac ffb735 be550e',orange='ffda84 f88029 a83716'
const coral='ffb187 f34e4c a31536',copper='f6a355 ae4721 632120'
const mint='e0ffe8 72e5ba 208b7f',jade='93ebc6 1ba18e 10505e',teal='54c7be 0b6f72 113952'
const indigo='8283d5 48499e 221a4f',navy='606598 2b3162 151436'
const sky='d2efff 80c9f2 316197',blue='8fcdfb 347dd0 182e63'
function foot(p,front,side,span=176){
 const x=128-span/2
 p('短圆底边',box(x,209,span,35,17),13,side)
 p('底面弧光',box(x,203,span,29,14),11,front,1,.4)
}

function region(){
 const m=model(),p=m.layer
 foot(p,mint,teal,154)
 const drop='M34 100 C34 -8 222 -12 222 100 Q222 149 142 217 Q128 228 114 217 Q34 150 34 100Z'
 p('定位针厚边',drop,22,'ffa457 d85821 782218',3)
 p('蜂蜜橙定位针',around(0,-6,0,drop),32,orange,1,.8)
 p('奶白屋身','M77 98 L128 54 L179 98 L179 141 Q179 151 168 151 L88 151 Q77 151 77 141Z',11,cream,5,.5)
 p('门洞',box(111,110,34,42,9),8,teal,1)
 p('深松绿屋顶',line('M66 101 L120 57 Q128 50 136 57 L190 101',25),11,teal,4,.5)
 return m
}

function promo(){
 const m=model(),p=m.layer
 foot(p,gold,copper,190)
 p('箱体侧沿',box(18,83,172,133,21),16,copper,3)
 p('纸箱',box(18,76,158,133,19),18,'ffe3a0 f9a549 b94d19',3,.6)
 p('扣盖',box(11,62,181,45,14),14,'fff0aa ffb34c b05316',4)
 p('封箱带','M52 62 L93 62 L93 133 Q92 139 86 136 L72 129 L58 136 Q52 139 52 133Z',7,cream,2)
 const tag='M116 84 L144 27 Q150 15 165 15 L205 15 Q217 15 222 27 L244 86 Q247 96 241 107 L199 200 Q193 214 178 207 L89 165 Q75 158 81 145Z'
 const punched=(face,r)=>g=>{
  around(0,0,0,face)(g)
  g.save();g.globalCompositeOperation='destination-out';oval(184,47,r,r)(g);g.restore()
 }
 p('吊牌厚边',punched(around(0,6,0,tag),12),12,'f68968 b22b36 6e112b',6)
 p('珊瑚折扣牌',punched(tag,15),17,coral,3,.5)
 p('穿绳孔',punched(oval(184,47,20,20),14),3,gold,1)
 p('白色折扣纹',[oval(151,92,14,14),oval(172,159,14,14),line('M125 148 L201 102',16)],8,cream,3,.7)
 return m
}

function fresh(){
 const m=model(),p=m.layer
 foot(p,mint,teal,188)
 p('叶片','M121 87 Q72 95 45 30 Q40 19 52 18 Q121 15 134 66 Q151 13 214 11 Q225 9 221 23 Q195 93 121 87Z',18,'e4fa78 82c83d 30702e',1,.5)
 p('叶脉',line('M81 47 L129 82 L181 40',9),5,'bcf287 51a644 1c682b',1)
 p('保温箱','M25 101 L231 101 L219 198 Q216 222 195 222 L61 222 Q40 222 37 198Z',20,jade,3,.5)
 p('密封边',box(23,93,210,33,12),10,teal,2)
 p('薄荷箱盖',box(13,70,230,46,17),15,mint,3,.6)
 p('压扣',[box(43,89,27,43,9),box(186,89,27,43,9)],9,cream,4)
 const flake=Array.from({length:6},(_,i)=>around(128,167,Math.PI*i/3,line('M0 1 L0 -42 M-12 -31 L0 -22 L12 -31',10)))
 p('六瓣雪花',flake,5,'ffffff e6fffa 85c6dd',3,.7)
 return m
}

function night(){
 const m=model(),p=(name,shape,...args)=>m.layer(name,around(5,0,0,shape),...args)
 foot(p,indigo,navy,180)
 const moon='M123 12 C-21 15 -29 215 107 224 Q181 228 211 171 Q219 155 201 159 C122 188 43 90 127 29 Q145 13 123 12Z'
 p('月牙侧缘',around(0,6,0,moon),16,navy,3)
 p('靛蓝月牙',moon,23,'b8b5ff 5b59bb 231f5f',3,.8)
 p('轮架',line('M105 212 L163 111 L220 212',20),9,navy,4)
 p('轮辐',Array.from({length:3},(_,i)=>around(163,108,i*Math.PI/3,line('M0 -61 L0 61',9))),5,'ffd2a5 ff9d41 b34c28',2)
 const ring=(x,y,r,w)=>g=>{g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.stroke()}
 p('金色轮缘',ring(163,108,65,13),6,gold,3)
 const gondolas=Array.from({length:6},(_,i)=>[163+65*Math.sin(i*Math.PI/3),108-65*Math.cos(i*Math.PI/3)])
 p('观景舱',gondolas.map(([x,y])=>box(x-18,y-16,36,34,12)),12,'ffdec4 ff8465 c23642',3,.7)
 p('舱窗',gondolas.map(([x,y])=>box(x-11,y-9,22,11,5)),5,cream,1)
 p('轮心',oval(163,108,21,21),16,gold,4,.8)
 return m
}

function mega(){
 const m=model(),p=m.layer
 foot(p,sky,blue,209)
 p('浅蓝仓库','M28 82 L128 28 L228 82 L228 202 Q228 219 210 219 L46 219 Q28 219 28 202Z',17,sky,3,.6)
 p('卸货门',box(52,90,152,127,13),13,navy,2)
 p('仓顶侧沿',line('M29 99 L118 40 Q128 33 138 40 L227 99',35),15,'74b8f4 2462a4 1b325c',5)
 p('天空蓝屋顶',line('M28 87 L118 29 Q128 22 138 29 L228 87',34),15,'c2efff 52ade9 225ba5',3,.7)
 p('卷帘门',box(51,87,154,31,9),10,cream,4)
 p('门帘横槽',line('M57 102 L199 102',6),3,'ffdc8f e8ab64 965126',1)
 p('周转筐','M66 146 L190 146 L183 198 Q181 212 168 212 L88 212 Q75 212 73 198Z',14,orange,4,.5)
 p('筐沿',box(61,133,134,30,10),9,gold,3,.5)
 p('提手槽',box(99,165,58,19,9),7,'b34b25 7c2c1c 411827',1)
 return m
}
const products={region,promo,fresh,night,mega}
const names={region:'社区片区',promo:'电商大促',fresh:'同城鲜活',night:'夜市潮玩',mega:'超级云仓'}
module.exports={products,names}
