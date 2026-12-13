'use strict'
const {check}=require('../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06d','服饰和文创单品',{
 dress:['ITEM-55','裙装',3,[3,7],'收腰与伞裙','服饰'],
 runner:['ITEM-56','跑鞋',3,[3,7],'低帮与侧条','服饰'],
 coat:['ITEM-57','外套',3,[3,5],'翻领与长袖','服饰'],
 tote:['ITEM-58','手袋',3,[3,5],'双短提手','服饰'],
 books:['ITEM-59','图书',4,[3,6],'三色错落书脊','文创'],
 paint:['ITEM-60','颜料',4,[2,6],'调色盘与蘸色画笔','文创']
}).catch(e=>{console.error(e);process.exitCode=1})
