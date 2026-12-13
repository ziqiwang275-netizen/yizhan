'use strict'
const {check}=require('../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06c','潮玩和穿搭单品',{
 gamepad:['ITEM-33','手柄',2,[3,5],'斜握把与十字键','潮玩'],
 doll:['ITEM-34','玩偶',2,[5,11],'软耳布兔与围巾','潮玩'],
 blindbox:['ITEM-35','盲盒',2,[5,9],'小熊剪影与掀盖','潮玩'],
 robot:['ITEM-36','手办',2,[4,9],'方形面罩与天线','潮玩'],
 sneaker:['ITEM-37','球鞋',3,[3,7],'高帮与鞋带','穿搭'],
 bag:['ITEM-38','潮包',3,[3,6],'宽肩带与锁扣','穿搭'],
 shades:['ITEM-39','墨镜',3,[2,3],'双镜片与粗框','穿搭'],
 cap:['ITEM-40','潮帽',3,[2,5],'帽冠与长檐','穿搭']
}).catch(e=>{console.error(e);process.exitCode=1})
