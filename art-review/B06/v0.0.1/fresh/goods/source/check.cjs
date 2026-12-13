'use strict'
const {check}=require('../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06b','鲜活单品插片',{
 fish:['ITEM-02','鲜鱼',0,[2,4],'蓝背与扇形尾','生鲜'],
 milk_tea:['ITEM-05','奶茶',1,[3,6],'透明杯与大珍珠','饮品'],
 capsule:['ITEM-09','胶囊',2,[1,2],'双色外壳与接缝','医药'],
 bouquet:['ITEM-16','花束',3,[2,11],'三朵花与包纸','鲜花']
}).catch(e=>{console.error(e);process.exitCode=1})
