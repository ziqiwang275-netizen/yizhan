'use strict'
const {check}=require('../../../../goods/source/check.cjs')
check(require('./build.cjs'),'B06b','医药与鲜花单品',{
 bandage:['ITEM-10','创可贴',2,[2,4],'透气贴布与棉垫','医药'],
 thermometer:['ITEM-11','体温计',2,[2,4],'红色刻线与圆头','医药'],
 potion:['ITEM-12','药剂',2,[3,6],'细颈瓶与量杯','医药'],
 rose:['ITEM-13','玫瑰',3,[2,6],'花心逐层卷起','鲜花'],
 sunflower:['ITEM-14','向日葵',3,[2,4],'大花心与放射花瓣','鲜花'],
 tulip:['ITEM-15','郁金香',3,[2,4],'杯形花冠和窄叶','鲜花']
}).catch(e=>{console.error(e);process.exitCode=1})
