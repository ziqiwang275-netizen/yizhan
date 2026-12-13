'use strict'
const {check}=require('../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06c','美妆与数码单品',{
 lipstick:['ITEM-25','口红',0,[2,5],'斜切红膏和金腰环','美妆'],
 nails:['ITEM-26','美甲',0,[2,4],'五指与彩色甲面','美妆'],
 lotion:['ITEM-27','护肤',0,[3,6],'长泵嘴与叶片','美妆'],
 compact:['ITEM-28','粉饼',0,[4,8],'开盖圆镜与粉扑','美妆'],
 phone:['ITEM-29','手机',1,[3,6],'圆角背板与双摄','数码'],
 headset:['ITEM-30','耳机',1,[3,5],'拱形头梁和耳罩','数码'],
 camera:['ITEM-31','相机',1,[3,7],'快门与大镜头','数码'],
 laptop:['ITEM-32','笔电',1,[3,6],'立屏与展开键盘','数码']
}).catch(e=>{console.error(e);process.exitCode=1})
