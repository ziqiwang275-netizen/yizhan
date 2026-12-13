'use strict'
const {check}=require('../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06d','云仓美妆、美食和数码单品',{
 cream:['ITEM-49','面霜',0,[3,6],'旋盖与矮罐','美妆'],
 polish:['ITEM-50','甲油',0,[3,6],'斜刷与方瓶','美妆'],
 mirror:['ITEM-51','妆镜',0,[3,6],'圆镜与斜柄','美妆'],
 burger:['ITEM-52','汉堡',1,[3,5],'夹层与生菜','美食'],
 sushi:['ITEM-53','寿司',1,[3,5],'鱼片与饭团','美食'],
 watch:['ITEM-54','手表',2,[3,6],'圆表盘与直表带','数码']
}).catch(e=>{console.error(e);process.exitCode=1})
