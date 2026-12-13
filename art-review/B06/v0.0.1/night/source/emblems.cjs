'use strict'
// Category emblems, separate from the 24 parcel pictures.
const path=require('node:path')
const {model,around,box,oval,line}=require('../../goods/source/clay.cjs')
const {workspace}=require('../../goods/source/build.cjs')
const teal='8ce6d3 32b69f 10595f',blue='96bade 406298 20244b',cream='fffbea fbeccc b5896a'
const violet='dcc4ff 976bd1 482781',navy='7384ad 354371 20172f',ink='665273 35213d 1c1327'
const yellow='fff09b fdb535 b7511a',tangerine='ffc695 fc8044 a13e26',coral='ffb6ad f55850 972444'
function play(){
 const m=model(),p=m.layer
 p('肩键',[box(48,49,58,45,16),box(150,49,58,45,16)],13,navy)
 p('深蓝包边','M14 169 C20 89 44 58 84 61 L178 61 C216 61 236 89 244 177 C247 222 212 238 182 200 L164 177 Q159 172 144 172 H111 Q96 172 91 178 L74 201 C43 240 8 217 14 169Z',19,blue)
 p('薄荷握把','M14 156 C22 79 48 53 90 64 Q127 73 166 64 C208 52 234 80 242 157 C248 209 215 217 188 182 L170 160 Q165 154 151 154 H109 Q91 153 82 164 L66 184 C38 214 8 208 14 156Z',23,teal,3,.54)
 p('奶白面板',box(34,64,188,92,45),18,cream,4)
 p('方向键',[box(64,80,22,62,6),box(44,100,62,22,6)],7,navy,5)
 p('朱红圆键',oval(195,98,17,17),8,coral,5)
 p('姜黄圆键',oval(166,123,16,16),8,yellow,6)
 return m
}
function wear(){
 const m=model(),p=m.layer
 p('外底',box(13,160,230,49,22),11,blue)
 p('后跟','M18 146 Q30 122 84 118 Q103 111 138 66 Q149 50 165 66 Q192 96 217 77 Q234 62 235 102 L238 168 L18 169Z',23,violet,0,.64)
 p('鞋头','M16 160 Q14 125 79 118 Q104 125 104 168 H16Z',10,cream,5)
 p('鞋带',[line('M91 110 L115 135',16),line('M114 89 L139 115',16)],7,cream,4)
 p('后帮',line('M172 79 Q198 96 224 80',22),10,coral,4)
 p('厚底',box(13,155,229,38,15),12,cream,5)
 p('后跟标',box(169,162,52,15,7),5,coral,2)
 return m
}
function pets(){
 const m=model(),p=m.layer
 p('软垫',oval(128,97,97,75),19,cream)
 p('肉球','M95 87 Q128 45 162 88 C206 135 160 131 128 125 C92 132 55 127 95 87Z',9,coral,4)
 p('趾垫',[oval(62,77,16,22,-.52),oval(103,46,17,23,-.16),oval(152,46,17,23,.16),oval(193,77,16,22,.52)],10,coral,6)
 p('防滑圈',box(12,193,232,35,13),12,blue,2)
 p('食盆','M19 193 L36 141 Q40 125 62 125 H196 Q217 125 221 144 L237 193 Q242 213 219 213 H38 Q15 213 19 193Z',17,teal,3)
 p('卷边',box(28,126,200,31,15),13,'adffda 44c6af 165f77',3)
 p('骨头',[box(87,171,82,19,8),...[91,164].flatMap(x=>[oval(x,173,12,12),oval(x,189,12,12)])],6,cream,2)
 return m
}
function tunes(){
 const m=model(),p=m.layer
 const tilt=shape=>around(104,151,.65,shape)
 p('琴颈',tilt(box(-14,-131,28,105,7)),9,navy)
 p('琴头',tilt([box(-24,-161,48,48,12),box(-34,-149,68,17,8)]),9,teal,3)
 p('琴箱',tilt('M-55 -36 C-70 -104 70 -104 55 -36 Q54 -18 67 -3 C129 112 -129 112 -67 -3 Q-54 -22 -55 -36Z'),18,coral,3,.62)
 p('响孔边',tilt(oval(0,-19,36,36)),9,cream,5)
 p('响孔',tilt(oval(0,-19,25,25)),6,ink,4)
 p('琴桥',tilt(box(-30,20,60,17,6)),6,navy,3)
 p('音符',[oval(195,183,26,20,-.25),line('M213 178 V103 Q216 113 233 120',17)],8,blue,5)
 return m
}
const products={play,wear,pets,tunes}
const names={play:'潮玩',wear:'穿搭',pets:'萌宠',tunes:'影音'}
module.exports={...workspace(path.resolve(__dirname,'../signs'),{products,names}),products}
if(require.main===module)module.exports.build().catch(e=>{console.error(e);process.exitCode=1})
