'use strict'
const path=require('node:path')
const {model,around,box,oval,line}=require('../../goods/source/clay.cjs')
const {workspace}=require('../../goods/source/build.cjs')
const teal='8de4dc 27b4ac 165267',blue='8bd4fd 4284d2 1d366a',ivory='fffef8 fff3d8 c79557'
const ink='6687a3 365673 122845',sun='fff69a ffb628 c05a18',orange='ffc375 ed8235 953b12',pink='ffadd3 f26896 b02d60'
const red='ffb895 f85a41 a82129',lettuce='cbf571 5fbb53 217744'
function meal(){
 const m=model(),p=m.layer
 p('盘底',oval(128,202,100,34),12,teal)
 p('盘沿',oval(128,187,117,38),12,'bdfffc 48c9c0 187583',3)
 p('盘心',oval(128,184,101,29),7,ivory,2)
 p('下层面包',box(44,145,168,50,22),17,orange,6)
 p('烤肉',box(35,128,186,40,17),13,'c88351 884128 472235',5)
 p('芝士','M41 125 Q44 119 60 119 H201 Q222 124 207 131 L164 137 Q158 137 145 148 Q134 162 122 150 L110 139 Q101 135 89 135 H53 Q41 136 41 125Z',6,sun,3)
 p('生菜',[box(46,96,162,32,12),...[52,90,128,166,204].map((x,i)=>oval(x,111+(i%2)*6,24,17))],10,lettuce,4)
 p('圆面包','M39 95 C43 15 214 15 217 95 Q218 110 196 110 H58 Q37 110 39 95Z',24,'fff0a9 faad49 b45618',6,.66)
 p('芝麻',[oval(89,79,10,6,-.48),oval(127,62,10,6,.06),oval(169,79,10,6,.51)],5,ivory,2)
 return m
}
function bookpen(){
 const m=model(),p=m.layer
 p('硬壳书封',box(22,35,163,196,20),14,blue)
 p('书页',box(31,39,142,177,12),10,ivory,3)
 p('书脊',box(19,21,42,202,18),12,ink,3)
 p('封面',box(40,21,144,177,14),14,'a9deff 4da9ed 204497',3)
 p('书签','M73 20 H108 V106 L91 92 L73 106Z',7,red,4)
 const pen=shape=>around(191,139,.33,shape)
 p('笔尖',pen('M-20 42H20L5 93Q0 102 -5 93Z'),6,ivory,5)
 p('笔芯',pen('M-11 73H11L5 93Q0 102 -5 93Z'),3,ink,2)
 p('铅笔',pen(box(-22,-87,44,143,8)),14,sun,6)
 p('橡皮',pen(box(-22,-110,44,36,10)),10,pink,3)
 p('套箍',pen(box(-23,-84,46,19,4)),5,teal,2)
 return m
}
// This arm is a distant piece of the scenery. Its gripper carries an unmarked tote.
function picker(){
 const m=model(),p=m.layer
 const fog='f5fcff b6d8e1 6e98b7',metal='a9c8df 668eb2 38587c',joint='ffe3a4 ebb66f ab6849'
 p('滑轨底座',box(14,212,99,27,10),8,metal)
 p('肩座',box(28,181,68,43,11),10,fog,3)
 p('第一节',line('M62 180 L101 69',53),13,metal,2)
 p('前壳',line('M57 182 L93 68',36),12,fog,3)
 p('主轴',oval(59,185,28,28),8,metal,2)
 p('主轴帽',oval(59,185,16,16),6,joint,2)
 p('第二节',line('M102 63 L196 106',45),13,metal,3)
 p('侧盖',line('M104 58 L195 100',31),10,fog,3)
 p('肘轴',oval(98,61,35,35),13,metal,2)
 p('肘轴帽',oval(98,61,22,22),8,joint,4)
 p('伸缩杆',box(180,108,28,52,9),7,metal,3)
 p('腕轴',oval(195,105,25,25),9,fog,4)
 p('腕帽',oval(195,105,12,12),4,metal,2)
 p('周转筐',box(161,175,65,49,9),8,'a6e5de 66b9bd 467b93')
 p('筐沿',box(156,171,76,14,4),4,'caf0e8 75c0c0 417688',2)
 p('夹具',line('M150 195 V172 Q150 151 171 151 H216 Q237 151 237 172 V195',13),5,metal,3)
 return m
}
const products={meal,bookpen,picker},names={meal:'美食',bookpen:'文创',picker:'远景取货臂'}
module.exports={...workspace(path.resolve(__dirname,'../signs'),{products,names}),products}
if(require.main===module)module.exports.build().catch(e=>{console.error(e);process.exitCode=1})
