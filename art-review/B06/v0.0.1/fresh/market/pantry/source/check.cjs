'use strict'
const {check}=require('../../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06b','生鲜与饮品单品',{
 lobster:['ITEM-01','龙虾',0,[6,11],'双钳与卷尾','生鲜'],
 steak:['ITEM-03','牛排',0,[2,3],'切沿与脂肪纹','生鲜'],
 strawberry:['ITEM-04','草莓',0,[2,4],'心形果肉与绿萼','生鲜'],
 coffee:['ITEM-06','咖啡',1,[2,5],'环把与心形拉花','饮品'],
 juice:['ITEM-07','果汁',1,[2,7],'折顶盒与吸管','饮品'],
 tea:['ITEM-08','茗茶',1,[2,5],'敞口盏与嫩芽','饮品']
}).catch(e=>{console.error(e);process.exitCode=1})
