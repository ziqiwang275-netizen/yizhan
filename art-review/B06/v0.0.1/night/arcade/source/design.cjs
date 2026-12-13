'use strict'
// B06c · 夜市潮玩。图形按 256 × 256 单位绘制，旋转在受光计算前完成。
const {model,box,oval,line,around}=require('../../../goods/source/clay.cjs')
const {PI}=Math
const cream='fffffa fff2da cea677',white='ffffff fffdfa b6c8d3',bronze='ffe49a d89042 8a401b'
const cocoa='bd8159 743834 431f2b',black='70516b 322337 140f23',gold='fff5a4 ffb82f c85213'
const coral='ffb585 f55232 a71f2c',red='ff734e ca2a34 791534',pink='ffafba f95b87 9d2357'
const navy='6d83b8 2e356a 131430',blue='90ddfe 408fdc 1e3993',violet='c3afff 9561d5 4b2681'
const aqua='91f6ed 35c1b0 146671',steel='e6fbff 9bbac8 455479',silver='ffffff eef5fe 8087b1'
function kibble(){
 const m=model(),p=m.layer
 p('狗粮袋','M45 32 Q60 29 100 29 L201 32 Q198 50 210 79 Q232 127 218 169 L227 222 Q229 235 216 235 L45 235 Q29 234 32 218 L39 170 Q20 117 41 78 Q49 60 45 32Z',24,aqua,0,.58)
 p('压口',box(30,10,188,37,9),10,'9af1e1 198e86 0c4e60',4)
 p('袋脚','M33 204 Q110 211 224 200 L228 221 Q230 235 216 235 L46 235 Q28 234 32 218Z',11,'32baa3 1a8079 174463')
 p('垂耳',[oval(66,110,25,47,.39),oval(182,106,24,45,-.44)],19,cocoa,5,.6)
 p('小狗脸','M66 117 Q64 64 123 62 Q180 61 183 119 Q183 173 125 173 Q68 174 66 117Z',23,cream,4,.6)
 p('眼斑',oval(94,106,23,26,.22),10,bronze,1)
 p('眼睛',[oval(99,109,7,10),oval(153,108,7,10)],5,black,2)
 p('鼻头','M109 127 Q107 117 126 117 Q146 117 143 128 Q141 136 126 140 Q113 136 109 127Z',8,black,2)
 p('小舌',box(118,140,18,21,8),7,pink)
 for(const [i,[x,y,r]]of [[72,198,.4],[101,222,.18],[60,226,-.36],[124,198,-.25],[35,205,.5]].entries())
  p('颗粒粮'+(i+1),around(x,y,r,box(-19,-15,38,31,13)),13,i%2?cocoa:bronze,3,.6)
 return m
}
function catcan(){
 const m=model(),p=m.layer
 // Lift the pull-tab clear of the round opening. Keep the cat on the paper band.
 p('翻起的罐盖',oval(156,66,82,44,.21),14,silver)
 p('盖内槽',oval(156,66,69,33,.21),7,steel)
 p('拉环',around(164,45,.21,line('M-25 7 V-7 C-25 -32 25 -32 25 -7 V14 Q0 40 -25 7Z',12)),6,'b7d4ef 99b1cc 546c97',3)
 p('矮罐筒身','M14 116 H242 V198 C242 259 14 259 14 198Z',14,steel,2,.5)
 p('环形腰封','M14 125 H242 V182 C242 243 14 243 14 182Z',13,coral,2,.72)
 p('卷口',oval(128,117,114,43),10,silver,5)
 p('内口',oval(128,117,99,30),7,cocoa)
 p('鱼肉',[oval(104,125,60,20,-.06),oval(179,118,38,16,-.07)],11,'ffd098 ef8c61 b73d35',2,.9)
 p('肉块',[oval(73,116,26,12,.1),oval(140,113,24,15,-.26)],8,'ffdea1 f8ac6f c86130',2,.7)
 p('猫耳标','M92 185 L92 160 Q92 151 98 155 L116 168 Q129 165 141 168 L159 155 Q165 152 165 161 L165 186 C168 225 87 224 92 185Z',9,cream,4)
 p('猫眼',[oval(111,190,4,6),oval(145,190,4,6)],3,black)
 p('鼻尖',oval(128,197,5,4),3,pink)
 return m
}
function yarn(){
 const m=model(),p=m.layer
 const lilac='ffc1e1 eb518c 922150',berry='ff7696 d7286c 6e1c4a'
 p('卷线尾',line('M86 178 Q136 185 167 215 C215 258 268 204 209 186',20),9,berry)
 p('毛线团',oval(116,116,104,104),73,berry,0,1.1)
 p('右绕组',[line('M79 36 Q181 32 203 132',21),line('M57 60 Q163 40 193 155',22),line('M42 87 Q147 67 177 178',23)],11,pink,2,.7)
 p('底部绕组',[line('M34 150 Q69 97 169 91',23),line('M50 170 Q94 116 185 108',23),line('M67 189 Q122 132 187 134',22),line('M94 204 Q148 156 186 156',21)],11,lilac,3,.68)
 p('右侧收边线',line('M178 61 Q228 125 180 178',19),9,pink,3,.4)
 p('左上绕线',line('M28 113 Q44 47 117 25',23),11,lilac,4,.77)
 p('斜绕线',line('M32 138 Q64 68 150 33',22),11,pink,3,.65)
 p('绕线头',line('M52 150 Q95 74 167 51',20),10,lilac,3,.65)
 return m
}
function bed(){
 const m=model(),p=m.layer
 const ocean='8cdaff 5174d3 343180'
 p('床底',box(26,118,204,94,38),23,navy)
 p('高靠背','M12 145 C12 67 55 54 129 54 C207 54 244 79 244 145 L230 158 H24Z',32,ocean,2,.86)
 p('内窝','M30 149 Q35 84 126 86 Q214 81 225 148 L202 180 H46Z',16,navy,4)
 p('坐垫',oval(128,143,88,35),26,'fff1c5 ffba6b c16b45',5,.77)
 p('围边','M12 138 C12 88 56 89 68 137 Q73 153 99 153 H157 Q184 153 188 137 C201 88 244 90 244 138 Q246 204 189 204 H67 Q12 204 12 138Z',22,blue,5,.83)
 p('床缝',line('M61 183 Q123 194 196 182',6),3,ocean,1)
 p('骨头枕',around(126,105,-.19,[box(-35,-11,70,22,7),...[-1,1].flatMap(x=>[-1,1].map(y=>oval(34*x,10*y,13,14)))]),11,cream,6,.8)
 return m
}
function guitar(){
 const m=model(),p=m.layer
 const pose=(name,d,...rest)=>p(name,around(132,125,PI/4,d),...rest)
 const body='M0 -52 C36 -55 68 -31 58 2 Q55 16 66 36 C97 81 57 138 0 138 C-63 138 -96 81 -64 35 Q-55 17 -60 1 C-67 -33 -37 -54 0 -52Z'
 pose('琴箱侧板',body,20,'ffbd62 b3481c 762325')
 pose('琥珀面板',around(-3,-8,0,body),16,gold,4,.75)
 pose('音孔外圈',oval(-3,31,39,39),10,'fffadd ffe3ac d88030',2)
 pose('音孔',oval(-3,31,29,29),8,black)
 pose('琴桥',box(-38,79,70,22,7),6,cocoa,4)
 pose('指板',box(-21,-118,36,112,8),7,cocoa,3)
 pose('弦钮',[box(-34,-126,63,12,6),box(-34,-103,63,12,6)],6,silver)
 pose('琴头',box(-26,-142,46,55,12),9,bronze,3,.35)
 pose('琴品',[-71,-47,-24].map(y=>box(-20,y,34,4,2)),2,'fff7c7 e6b675 b96e4f')
 pose('琴弦',[line('M-10 -117 V87',4),line('M3 -117 V87',4)],2,cream)
 return m
}
function vinyl(){
 const m=model(),p=m.layer
 const ink='464764 191c31 070713'
 p('厚唱片',oval(128,128,116,116),15,'63627b 27253f 100f1e')
 p('盘面',oval(128,124,111,110),18,ink,1,.6)
 p('压纹',[91,101,78].map(r=>line('M'+(128-r)+' 124 a'+r+' '+r+' 0 1 0 '+(2*r)+' 0 a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0',4)),2,'54506c 383552 1f1b36')
 p('弧光',[line('M40 106 Q55 51 101 39',11),line('M48 125 Q54 75 86 63',6),line('M165 209 Q201 195 213 151',7)],5,'9493b9 565879 37304f')
 p('橘红唱标',oval(128,124,50,50),10,coral,2,.35)
 p('唱标圈',oval(128,124,25,25),7,cream,1)
 p('轴孔',oval(128,124,13,13),5,ink)
 return m
}
function mic(){
 const m=model(),p=m.layer
 const pose=(name,d,...rest)=>p(name,around(128,128,-PI/4,d),...rest)
 pose('底座',box(-25,116,50,28,11),8,gold)
 pose('短柄','M-48 -18 H48 L32 121 Q30 133 17 133 H-17 Q-30 133 -32 121Z',24,'be9bf1 7149ae 382156',2,.8)
 pose('滑槽',box(-14,41,28,52,13),9,navy,3)
 pose('开关',box(-10,46,20,23,9),7,white,1)
 pose('麦头',oval(0,-62,72,72),41,'7897bf 303f65 181a38',4,.87)
 pose('金色束环',box(-50,-11,100,32,13),11,gold,4,.5)
 const wires=[]
 for(const a of [-.7854,.7854])for(let x=-3;x<=3;x++){
  const dx=x*18,h=Math.sqrt(64*64-dx*dx)
  wires.push(around(0,-62,a,line('M'+dx+' '+(-h)+' V'+h,8)))
 }
 pose('交叉网格',wires,4,'f7fdff 99c3da 475184',2,.68)
 pose('网头护圈',box(-74,-50,148,16,8),8,silver,3)
 return m
}
function disc(){
 const m=model(),p=m.layer
 const caseArt=around(99,128,-.14,[box(-76,-106,152,212,13)])
 p('影碟盒',caseArt,12,navy)
 p('盒面',around(99,128,-.14,box(-53,-98,122,191,9)),11,violet,2,.43)
 p('胶片齿孔',around(99,128,-.14,Array.from({length:8},(_,i)=>box(-70,-91+i*24,12,14,3))),3,white,2)
 const film=(name,d,...rest)=>p(name,g=>{g.save();g.translate(24,22);g.scale(.9,.9);(Array.isArray(d)?d:[d]).forEach(draw=>draw(g));g.restore()},...rest)
 film('碟片厚边',oval(155,142,89,89),9,steel,6)
 film('银色盘面',oval(155,137,88,88),13,silver,1,.47)
 film('虹彩',[line('M88 129 Q92 88 138 70',12),line('M190 195 Q218 176 219 157',15)],6,'dcfbff 77cedf 4c84c2')
 film('外圈折色',[line('M94 174 Q87 163 87 150',10),line('M185 74 Q206 85 213 101',11)],5,'ffe6f9 d9a9ee ac73ce')
 film('中心垫片',oval(155,137,33,33),8,'b5b9ea 888fc3 57477e',1)
 film('内孔',oval(155,137,19,19),6,navy)
 return m
}
const products={kibble,catcan,yarn,bed,guitar,vinyl,mic,disc}
const names={kibble:'狗粮',catcan:'猫罐',yarn:'毛球',bed:'宠窝',guitar:'吉他',vinyl:'黑胶',mic:'麦霸',disc:'影碟'}
module.exports={products,names}
