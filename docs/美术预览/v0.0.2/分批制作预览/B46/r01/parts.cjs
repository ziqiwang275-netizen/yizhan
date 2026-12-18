'use strict'
// 与 B06 商品同一软陶光照。图形均按 256 坐标重绘，边缘留出投影空间。
const {model,box,oval,line,around}=require(require('path').resolve('art-review/B06/v0.0.1/goods/source/clay.cjs'))
const gold='fff7ae ffc140 b05b18', wheat='fff0b2 f5a146 a54c22', tape='fffce3 ffd880 d58236'
const jade='92eed5 1c9678 0c4845',pine='8dceb5 125b4a 092930',milk='ffffff fff9e4 e4b37e'
const red='ffac7d f4522f 941d16',blue='b1faff 3691c0 173f60',metal='a9cce1 466079 182c3a'
function parcelStack(){
 const {merged,layer:add}=model()
 for(const [i,x,y] of [[0,68,16],[1,11,120],[2,129,120]]){
   add('箱'+i,box(x,y,116,110,18),14,wheat,5,.3)
   add('封箱带'+i,box(x+41,y,34,48,6),5,tape,3)
   add('运单'+i,box(x+18,y+66,46,22,4),4,milk,2)
 }
 add('绿签',oval(195,196,56,55),10,jade,6)
 add('确认',line('M169 196 L188 214 L222 176',16),6,milk,2)
 return merged
}
function van(){
 const {merged,layer:add}=model()
 add('橡胶轮',[oval(56,200,36,36),oval(193,200,36,36)],10,metal)
 add('轮毂',[oval(56,202,16,16),oval(192,202,16,16)],6,milk)
 add('车头','M116 60H185 Q202 60 212 80 L242 132 Q250 143 250 163 V178 Q250 194 230 194 H116Z',10,jade,3)
 add('风挡','M158 77H183 Q194 77 199 90 L216 122 Q219 133 210 133H158Z',5,'f4fdff 93d8ed 427a98',3)
 add('灯',box(219,150,28,23,8),5,gold,2)
 add('车斗',box(6,41,149,153,24),14,pine,5,.25)
 add('警灯',box(65,10,51,32,12),7,red)
 add('扳手','M32 143 L83 95 Q72 55 116 61 L100 80 L112 94 L132 76 Q143 119 99 114 L56 164 Q28 172 32 143Z',6,milk,4)
 return merged
}
function leaf(n){
 const {merged,layer:add}=model()
 for(const [x,y,a] of ([[[52,217,.04]],[[128,220,-.98],[128,220,.22]],[[119,219,-1.28],[129,207,-.48],[124,227,.43]]])[n-1]){
   const s=n===1?1:.83
   const local=f=>around(x,y,a,g=>{g.scale(s,s);f(g)})
   add('叶片',local(g=>{g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-24,-94,40,-166,138,-178);g.bezierCurveTo(145,-64,88,-5,0,0);g.fill()}),18,n===1?jade:'ddff9e 76be41 216238',5,.42)
   add('叶脉',local(line('M3 -3 Q37 -76 98 -126',9)),4,'ffffe4 dbf49e 9bc257',1)
 }
 return merged
}
module.exports={parcelStack,van,leaf}

