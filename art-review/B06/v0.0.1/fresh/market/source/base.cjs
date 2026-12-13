'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const c=require('../../../../../B03/v0.0.1/source/common.cjs')
const bench=require('../../../../../B03/v0.0.1/source/bench.cjs')
const root=path.resolve(__dirname,'..'),src=f=>path.resolve(root,f)
const out=(f,b)=>{fs.mkdirSync(path.dirname(src(f)),{recursive:true});fs.writeFileSync(src(f),b)}
const png=(f,p)=>out(f+'.png',p.toBuffer('image/png'))
const json=(f,obj)=>out(f,JSON.stringify(obj,null,2)+'\n')
const image=f=>loadImage(fs.readFileSync(src(f)))
const labels=['生鲜','饮品','医药','鲜花','烘焙','热食']
const signs=['chilled','sip','kit','floral','oven','hot']
const rims=['beauty','food','digital','clothing','gift','apricot']
const products='lobster fish steak strawberry milk_tea coffee juice tea capsule bandage thermometer potion rose sunflower tulip bouquet cake croissant donut cupcake ramen dumpling pizza bento'.split(' ')
const names='龙虾 鲜鱼 牛排 草莓 奶茶 咖啡 果汁 茗茶 胶囊 创可贴 体温计 药剂 玫瑰 向日葵 郁金香 花束 蛋糕 牛角包 甜甜圈 杯糕 拉面 饺子 披萨 便当'.split(' ')
const items=products.map((key,i)=>({id:'ITEM-'+String(i+1).padStart(2,'0'),key,name:names[i],zone:i>>2,label:labels[i>>2],
 dir:[1,4,8,15].includes(i)?'../goods':i<8?'pantry':i<16?'care':'kitchen'}))
const emblem=(z,k)=>z===5?'parts/'+k+'_apricot.png':'../../parts/'+k+'_'+rims[z]+'.png'
module.exports={fs,path,assert,loadImage,createCanvas,c,bench,root,src,out,png,json,image,labels,signs,items,emblem}
