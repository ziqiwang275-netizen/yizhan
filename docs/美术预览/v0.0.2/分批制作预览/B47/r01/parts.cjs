'use strict'
// 首页三件小物。以 B06 的软陶分件模型绘制，坐标 256 × 256。
const {model,box,oval,line}=require(require('path').resolve('art-review/B06/v0.0.1/goods/source/clay.cjs'))
const paper='fffef1 fff2bf c07b39',sky='cdf8fe 76cff2 147592',milk='ffffff fffbe7 e7be80'
const red='ffb895 f44225 a4210f',gold='fff58b ffc63c c7661b',brown='c88748 7b4126 3c2014'
const green='bde987 70be49 17623d',pine='a7f7d5 21a785 095545',ink='754734 482211 32170c'
function map(){
 const {layer:a,merged}=model()
 a('折叠地图','M21 89 Q23 79 35 76 L91 61 L157 80 L214 63 Q230 57 232 71 L251 196 Q253 210 240 214 L167 239 L86 217 L20 234 Q4 237 5 221Z',10,paper,3)
 a('草地左','M32 94 L90 77 L84 201 L21 217Z',4,green)
 a('河流','M92 77 L156 94 L164 222 L85 201Z',6,sky)
 a('草地右','M156 94 L217 79 L236 199 L165 222Z',4,pine)
 a('公路',line('M31 185 Q48 124 98 156 Q151 192 190 133',19),6,milk,2)
 a('出发点',oval(41,161,18,18),5,red,4)
 a('旗杆',line('M143 31 V145',16),6,brown,4)
 a('红旗','M147 26 Q151 17 163 21 L235 43 Q250 53 234 63 L152 104 Q142 109 142 95Z',10,red,5,.36)
 a('铜球',oval(143,26,14,14),6,gold,3)
 a('旗脚',oval(143,146,26,10),5,gold,4)
 return merged
}
function rush(){
 const {layer:a,merged}=model()
 a('箱体',box(18,93,220,145,26),16,'fff5af efa447 9d4216',4,.35)
 a('箱盖',box(9,81,238,56,16),12,'ffed99 ffc363 b8641d',5)
 a('左绑带',box(35,82,24,155,7),5,brown,3)
 a('右绑带',box(199,82,24,155,7),5,brown,3)
 a('火焰贴纸','M153 212 C199 186 205 139 181 92 Q173 125 167 116 C171 65 136 26 103 8 C112 57 84 65 80 113 L65 93 Q37 165 97 208 Q118 224 153 212Z',13,milk,5)
 a('外焰','M147 204 C177 184 193 159 180 116 Q164 146 157 127 Q162 65 115 30 C122 65 88 92 90 130 L71 112 Q54 170 101 200 Q125 215 147 204Z',10,red,3,.45)
 a('内焰','M128 203 Q82 191 112 146 Q115 160 121 155 Q136 138 128 107 Q184 179 128 203Z',9,gold,3)
 return merged
}
function tea(){
 const {layer:a,merged}=model()
 a('杯托',oval(120,213,112,28),10,'fbd39d cc7436 81361d')
 a('杯耳',line('M184 107 C256 78 253 173 182 179',22),9,milk,4)
 a('杯身','M23 90 Q25 207 86 216 H141 Q192 210 204 90Z',15,pine,6,.7)
 a('杯沿',oval(113,91,92,31),8,milk,3)
 a('茶面',oval(113,92,79,19),5,brown,3)
 a('奶泡',oval(88,88,34,9),4,paper,2)
 a('嫩叶','M119 90 Q114 14 200 10 Q200 90 119 90Z',9,green,4,.35)
 a('小叶','M121 89 Q67 76 74 21 Q127 28 121 89Z',9,pine,4,.25)
 a('叶脉',line('M120 90 L174 37',7),3,paper,2)
 a('月牙眼',[line('M58 153 Q69 166 83 153',8),line('M132 153 Q146 166 158 153',8)],3,ink,2)
 a('笑',line('M97 169 Q108 181 118 169',7),3,ink,1)
 a('脸颊',[oval(61,172,12,6),oval(154,172,12,6)],3,'ffc3a6 ff936d ab553a')
 return merged
}
module.exports={map,rush,tea}

