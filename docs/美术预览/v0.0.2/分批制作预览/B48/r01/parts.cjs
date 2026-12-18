'use strict'
// 与 B06 商品一致的软陶模具，按 256 × 256 设计。每件独立分层。
const {model,box,oval,line,around}=require(require('path').resolve('art-review/B06/v0.0.1/goods/source/clay.cjs'))
const gold='fffeb0 ffc343 bb621b',milk='ffffff fff8da d5a772',red='ffac75 f9522d 981617'
const pine='68d69d 0f856f 084339',wood='ffcf7c e58c38 853e1b',brown='d19760 814021 461e10'
const blue='c0efff 3d9dd1 254078',lemon='ffffdb ffeb86 faae28'
const dot=(x,y,r)=>oval(x,y,r,r)
function medal(){
 const {merged,layer:a}=model()
 a('双缎带',['M57 136 L120 153 L88 246 L62 216 L19 218Z','M199 136 L136 153 L168 246 L194 216 L237 218Z'],8,red)
 a('金章外沿',dot(128,102,94),16,gold,5,.3)
 a('内圈',dot(128,102,74),8,brown,4)
 a('绿釉',dot(128,102,68),9,pine,3,.6)
 a('五角星','M122 48 Q128 37 135 50 L148 77 L181 82 Q191 84 183 94 L159 117 L163 148 Q164 156 154 151 L128 137 L100 152 Q91 158 93 146 L98 117 L73 94 Q66 84 77 82 L108 77Z',8,lemon,5,.42)
 return merged
}
function buoy(){
 const {merged,layer:a}=model()
 a('绳索',line('M44 52 Q120 -22 212 52 Q285 134 208 210 Q128 279 47 208 Q-24 128 44 52Z',12),4,brown)
 a('救生圈',g=>{g.beginPath();g.arc(128,128,107,0,2*Math.PI);g.arc(128,128,57,0,2*Math.PI,true);g.fill()},23,milk,3,.4)
 for(let i=0;i<4;i++)a('朱红包带',around(128,128,i*Math.PI*.5,g=>{
   g.beginPath();g.arc(0,0,111,-1.93,-1.21);g.arc(0,0,53,-1.21,-1.93,true);g.closePath();g.fill()
 }),13,red,4,.3)
 a('爱心','M128 183 C106 171 59 132 73 103 Q96 68 128 100 Q165 66 183 103 C197 133 151 171 128 183Z',13,'ffae95 f54646 ac1926',4,.68)
 return merged
}
function overflow(){
 const {merged,layer:a}=model()
 for(const [x,y,r]of [[20,46,-.28],[125,21,.27],[77,81,.12]]){
  a('包裹',around(x+50,y+42,r,box(-50,-42,100,84,13)),10,wood,6)
  a('封条',around(x+50,y+42,r,box(-13,-42,26,32,4)),4,lemon,2)
 }
 a('满筐','M14 123 H241 L218 215 Q211 237 186 237 H66 Q41 237 36 215Z',12,red,6)
 a('筐沿',box(5,108,246,38,15),10,'ffad67 ff6f2f c82d1b',4)
 a('提醒底',dot(128,177,66),10,milk,4)
 a('叹号',[box(115,133,26,55,13),dot(128,208,13)],8,red,4)
 return merged
}
function pause(){
 const {merged,layer:a}=model()
 a('纸箱',box(20,49,216,175,26),22,wood,2,.35)
 a('盖',box(9,33,238,55,15),11,gold,5)
 a('封条',box(97,33,62,74,7),6,milk,2)
 a('面单',box(41,89,174,118,18),13,milk,3)
 a('暂停',[box(82,105,34,84,10),box(140,105,34,84,10)],9,blue,5)
 return merged
}
module.exports={medal,buoy,overflow,pause}

