'use strict'
const {check}=require('../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06d','文创与萌宠单品',{
 pencils:['ITEM-61','文具',4,[2,11],'三支铅笔与笔筒','文创'],
 puzzle:['ITEM-62','拼图',4,[1,2],'凸榫与圆形缺口','文创'],
 bone:['ITEM-63','骨头',5,[1,2],'深色边与四瓣圆头','萌宠'],
 catfood:['ITEM-64','猫粮',5,[3,7],'尖耳袋与颗粒粮','萌宠'],
 vest:['ITEM-65','宠衣',5,[2,5],'背心与爪垫标','萌宠'],
 fishbowl:['ITEM-66','鱼缸',5,[3,6],'弧面缸与小金鱼','萌宠']
}).catch(e=>{console.error(e);process.exitCode=1})
