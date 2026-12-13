'use strict'
// The three paces use leaf count, angle and negative space. The same light
// and contact-shadow mould as the rest of B06 keeps the edges soft.
const {model,line}=require('../../../goods/source/clay.cjs')
const stem='72c968 268062 104330',jade='99f0b4 309e74 0c503d',leaf='ccf68c 61b747 176635'
const bud='f4fa98 9acb39 268733',vein='ecffb9 b5ed83 559c47'
function easy(){
 const m=model(),put=m.layer
 put('斜叶柄',line('M23 231 Q53 187 109 148',25),10,stem,0,.35)
 put('叶背','M46 205 C6 58 124 48 205 14 Q244 -5 239 40 C231 176 182 251 46 205Z',21,'5fd495 1d9557 0e5337',4,.65)
 put('单片叶','M47 196 C14 60 122 51 205 14 Q244 -5 239 40 C229 168 171 232 47 196Z',29,leaf,2,.82)
 put('叶脊','M50 192 Q133 158 210 57 Q179 161 100 194 Q71 205 50 192Z',12,jade,2,.24)
 put('主叶脉',line('M47 199 Q98 127 182 75',14),6,vein,3,.24)
 put('侧叶脉',line('M91 150 Q89 137 100 106 M121 121 Q150 125 161 117',10),5,vein,2)
 return m
}
function mild(){
 const m=model(),put=m.layer
 put('短梗',line('M129 224 Q128 193 114 163',32),15,stem,0,.3)
 put('左侧叶背','M126 200 C44 192 13 153 11 54 Q11 35 33 42 C102 60 129 90 126 200Z',19,stem,2,.46)
 put('左叶片','M126 193 C42 180 11 133 11 54 Q11 35 33 42 C109 60 128 100 126 193Z',22,jade,3,.74)
 put('左叶脉',line('M118 185 Q95 130 55 92',13),6,vein,3)
 put('右侧叶背','M118 202 C106 100 131 49 222 23 Q246 16 245 41 C243 150 198 201 118 202Z',21,stem,4,.55)
 put('右叶片','M118 196 C107 97 131 46 222 23 Q246 16 245 41 C236 143 198 186 118 196Z',26,leaf,3,.72)
 put('右叶脉',line('M126 190 Q154 128 198 80',13),6,vein,3)
 return m
}
function brisk(){
 const m=model(),put=m.layer
 put('中梗',line('M124 227 Q142 184 149 141',30),14,stem,0,.33)
 put('中央叶片','M122 187 Q46 121 127 19 Q143 0 155 20 Q201 99 122 187Z',19,bud,3,.6)
 put('中叶脉',line('M122 171 Q125 116 141 63',12),5,vein,2,.25)
 put('左叶片','M128 201 Q22 209 11 93 Q8 71 28 77 Q118 93 128 201Z',20,jade,5,.55)
 put('左叶脉',line('M120 193 Q89 144 53 119',12),5,vein,3)
 put('右侧叶背','M113 209 Q126 101 226 76 Q247 72 245 96 Q235 204 113 209Z',19,stem,5,.6)
 put('右叶片','M113 202 Q126 100 226 76 Q247 72 245 96 Q233 191 113 202Z',21,leaf,3,.7)
 put('右叶脉',line('M124 195 Q167 142 205 115',12),5,vein,3,.3)
 return m
}
module.exports={products:{easy,mild,brisk},names:{easy:'悠闲',mild:'舒缓',brisk:'轻快'}}
