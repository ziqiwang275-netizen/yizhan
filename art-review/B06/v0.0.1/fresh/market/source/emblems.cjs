'use strict'
// Sculpted category signs and refrigerated delivery props, at 2x the 256-unit grid.
const path=require('node:path')
const {model,around,box,oval,line}=require('../../../goods/source/clay.cjs')
const {workspace}=require('../../../goods/source/build.cjs')
const sea='a7efff 3cafe6 18589f',navy='5893b4 225179 132d52',aqua='b2f5cd 39bea5 166559'
const white='fffef7 fff3db b69b74',yellow='fff3a6 fbb632 bc5819',pink='ffcec5 ff6686 aa2149'
const red='ffbd98 f05541 98272f',wood='ffdb91 e99c53 aa5828',brown='b67549 77412c 40232c'
const leaf='d5fb87 59b557 1b7548',green='7edda6 2f9470 104739'
function chilled(){
 const m=model(),p=m.layer
 p('蓝冰',around(94,155,-.16,box(-74,-72,148,144,25)),26,sea)
 p('冰面',around(94,155,-.16,box(-65,-68,128,116,20)),19,'f7ffff b1f5ff 51adca',3,.68)
 p('折光',line('M42 138 L73 103 M54 169 L104 112',13),5,'ffffff e7ffff 6acee8')
 p('鱼尾','M97 191 Q153 154 140 99 Q134 81 112 63 Q76 40 100 31 Q141 16 181 64 Q196 23 226 17 C248 12 244 63 219 91 Q203 110 203 129 Q208 201 132 233 Q86 244 97 191Z',20,navy,5,.6)
 p('尾缘','M117 198 Q170 168 152 101 Q174 149 148 195 Q132 211 112 216Z',7,sea)
 return m
}
function sip(){
 const m=model(),p=m.layer
 p('杯身','M47 106 H209 L190 214 Q186 243 160 243 H96 Q70 243 66 214Z',24,'ffd992 f48939 ac4320',0,.85)
 p('杯套',box(56,129,144,58,14),14,white,4)
 p('吸管',line('M132 107 L154 42 Q157 32 166 32 L207 32',32),12,green)
 p('盖帽',box(44,63,168,41,22),12,aqua,3)
 p('杯盖',box(22,84,212,42,17),14,'91edc0 2eb399 17675d',4)
 p('叶签',around(128,155,.58,oval(0,0,19,28)),11,green,3)
 return m
}
function kit(){
 const m=model(),p=m.layer
 p('提手',line('M78 85 L78 55 Q78 33 97 33 H159 Q178 33 178 55 L178 85',32),11,navy)
 p('箱底',box(13,66,230,166,33),25,'fbb787 f55d46 af2734')
 p('箱盖',box(13,62,230,84,25),16,'ffc59e ff7d5b c03b2e',3)
 p('卡扣',[box(31,126,24,36,9),box(201,126,24,36,9)],8,navy,3)
 p('医疗标记',[box(109,92,38,108,9),box(74,127,108,38,9)],8,white,6)
 return m
}
function floral(){
 const m=model(),p=m.layer
 p('花材', [line('M44 100 L155 230 M209 98 L108 228 M128 71 V220',16),oval(62,152,58,22,.68),oval(193,152,58,22,-.68)],14,green)
 for(const [x,y,r,k,t]of [[60,102,45,yellow,'左'],[196,102,45,pink,'右'],[126,74,56,red,'中']]){
  p(t+'花瓣',Array.from({length:5},(_,j)=>around(x,y,j*1.2566,oval(0,-r*.56,r*.454,r*.52))),12,k,4,.88)
  p(t+'花心',oval(x,y,r*.379,r*.379),9,white,3)
 }
 p('束带',box(86,174,88,29,10),11,yellow,3)
 return m
}
function oven(){
 const m=model(),p=m.layer
 p('烤盘底',box(44,195,168,36,16),14,navy)
 p('焦糖夹心',box(36,97,184,105,13),19,wood)
 p('奶油层',box(37,142,182,26,4),9,white)
 p('奶油顶',[box(29,67,198,57,26),oval(69,112,18,23),oval(129,109,16,19),oval(180,114,19,15)],15,white,4,.48)
 p('樱桃梗',line('M124 54 Q126 28 146 17',10),4,green)
 p('樱桃',oval(119,53,34,30),18,red,5,1)
 p('烤盘口',box(11,186,234,35,17),9,navy,3)
 return m
}
function hot(){
 const m=model(),p=m.layer
 p('热气',[-1,0,1].map(j=>around(127+j*57,j===0?26:44,0,line('M6 0 C-24 30 26 35 -4 65',21))),8,'ffdc8b f5843a b23414')
 p('足圈',box(72,204,112,36,14),12,red)
 p('碗身','M17 120 Q23 222 128 222 Q233 222 239 120Z',28,red,4,.82)
 p('汤面',oval(128,120,110,32),11,'ffeca8 fbc058 a45422',4)
 p('碗唇',line('M25 122 Q128 178 231 122',28),10,white,4)
 return m
}
function cooler(){
 const m=model(),p=m.layer
 p('背带',line('M62 96 L71 65 Q78 38 101 38 H156 Q184 38 187 60 L199 96',20),8,navy)
 p('保温箱',box(21,85,214,142,26),18,'a1f4ee 4fbfc9 146597',0,.44)
 p('防撞底',box(25,204,206,23,12),8,'95ebe9 3297aa 174573')
 p('上盖',box(13,72,230,47,19),14,white,9)
 p('固定扣',[box(40,101,22,31,6),box(194,101,22,31,6)],5,navy,4)
 p('雪花标',Array.from({length:6},(_,i)=>around(128,163,i*Math.PI/3,[line('M0 0V-33',10),line('M-10 -24L0 -16 10 -24',7)])),4,'ffffff f8fff4 a2e0ef',2)
 return m
}
function posy(){
 const m=model(),p=m.layer
 p('叶影',[oval(66,127,67,24,.57),oval(190,121,65,26,-.78),oval(70,91,21,70,-.68),oval(148,108,53,84)],17,green)
 for(const [i,[x,y,col]] of [[112,47,pink],[165,65,yellow],[66,75,red],[119,97,white],[202,117,white],[53,131,yellow],[165,115,red]].entries()){
  p('花朵'+i,Array.from({length:6},(_,j)=>around(x,y,j*Math.PI/3,oval(0,-14,11,17))),9,col,5,.6)
  p('花芯'+i,oval(x,y,12,12),8,col===yellow?brown:yellow,2)
 }
 p('包纸','M32 145 H218 L157 207 L170 232 H87 L99 207Z',13,white,5)
 p('折角','M216 143 L154 205 H104Z',8,wood)
 p('红绳',box(89,191,81,20,10),8,red,4)
 return m
}
function rider(){
 const m=model(),p=m.layer
 for(const x of [56,202]){
  p('轮胎'+x,oval(x,188,40,40),14,navy)
  p('轮芯'+x,oval(x,188,21,21),7,white,4)
 }
 p('前叉',line('M56 188 L87 71 H110',15),7,navy)
 p('车架',line('M73 123 Q58 169 126 169 H174 L172 117',27),10,aqua)
 p('前挡泥板',line('M24 154 Q53 123 94 163',21),9,green)
 p('后轮罩',box(139,136,104,45,21),13,aqua,4)
 p('座垫',box(110,114,79,24,12),10,brown)
 p('配送箱',box(151,57,90,77,12),13,yellow,3)
 p('箱盖',box(148,49,96,23,7),6,white)
 p('灯罩',oval(79,94,28,32),12,green)
 p('前灯',oval(64,93,14,21),8,white,2)
 return m
}
const badges={chilled,sip,kit,floral,oven,hot}
const products={...badges,cooler,posy,rider}
const names={chilled:'生鲜',sip:'饮品',kit:'医药',floral:'鲜花',oven:'烘焙',hot:'热食',cooler:'保温箱',posy:'窗边花束',rider:'配送车'}
module.exports={...workspace(path.resolve(__dirname,'../signs'),{products,names}),names,badges,products}
if(require.main===module)module.exports.build().catch(e=>{console.error(e);process.exitCode=1})
