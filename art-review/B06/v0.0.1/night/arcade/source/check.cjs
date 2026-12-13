'use strict'
const {check}=require('../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06c','萌宠与影音单品',{
 kibble:['ITEM-41','狗粮',4,[3,8],'垂耳狗头袋与颗粒粮','萌宠'],
 catcan:['ITEM-42','猫罐',4,[3,7],'翘盖短罐与猫耳标','萌宠'],
 yarn:['ITEM-43','毛球',4,[2,4],'交叠毛线与线尾','萌宠'],
 bed:['ITEM-44','宠窝',4,[3,5],'凹窝软垫与骨头枕','萌宠'],
 guitar:['ITEM-45','吉他',5,[3,6],'琥珀琴身与琴颈','影音'],
 vinyl:['ITEM-46','黑胶',5,[2,4],'黑唱片与橘红圆心','影音'],
 mic:['ITEM-47','麦霸',5,[3,6],'短柄与网头','影音'],
 disc:['ITEM-48','影碟',5,[3,5],'银色碟片与片盒','影音']
}).catch(e=>{console.error(e);process.exitCode=1})
