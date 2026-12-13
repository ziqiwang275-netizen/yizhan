'use strict'
const {check}=require('../../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06b','烘焙与热食单品',{
 cake:['ITEM-17','蛋糕',4,[4,6],'切角和莓酱夹层','烘焙'],
 croissant:['ITEM-18','牛角包',4,[3,7],'双角和中卷','烘焙'],
 donut:['ITEM-19','甜甜圈',4,[2,4],'糖霜和圆环','烘焙'],
 cupcake:['ITEM-20','杯糕',4,[2,4],'波纹杯和奶油尖','烘焙'],
 ramen:['ITEM-21','拉面',5,[4,8],'筷子挑面和汤碗','热食'],
 dumpling:['ITEM-22','饺子',5,[2,3],'褶边和月牙底','热食'],
 pizza:['ITEM-23','披萨',5,[3,4],'三角切片和烤边','热食'],
 bento:['ITEM-24','便当',5,[3,6],'朱色分格和米饭','热食']
}).catch(e=>{console.error(e);process.exitCode=1})
