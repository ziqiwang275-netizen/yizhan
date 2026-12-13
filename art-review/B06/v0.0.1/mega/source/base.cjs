'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {loadImage,createCanvas}=require('@napi-rs/canvas')
const c=require('../../../../B03/v0.0.1/source/common.cjs')
const bench=require('../../../../B03/v0.0.1/source/bench.cjs')
const root=path.resolve(__dirname,'..'),src=f=>path.resolve(root,f)
const out=(f,b)=>{fs.mkdirSync(path.dirname(src(f)),{recursive:true});fs.writeFileSync(src(f),b)}
const png=(f,p)=>out(f+'.png',p.toBuffer('image/png'))
const json=(f,obj)=>out(f,JSON.stringify(obj,null,2)+'\n')
const image=f=>loadImage(fs.readFileSync(src(f)))
const labels=['美妆','美食','数码','服饰','文创','萌宠']
const signs=['beauty','meal','digital','clothing','bookpen','pets']
const products='lipstick cream polish mirror burger cake sushi milk_tea headset camera gamepad watch dress runner coat tote books paint pencils puzzle bone catfood vest fishbowl'.split(' ')
const names='口红 面霜 甲油 妆镜 汉堡 蛋糕 寿司 奶茶 耳机 相机 手柄 手表 裙装 跑鞋 外套 手袋 图书 颜料 文具 拼图 骨头 猫粮 宠衣 鱼缸'.split(' ')
// Match the original item's ID, never the old column or emoji.
const ids=[25,49,50,51,52,17,53,5,30,31,33,54,55,56,57,58,59,60,61,62,63,64,65,66]
const from={5:'../fresh/goods',17:'../fresh/market/kitchen',25:'../night/counter',30:'../night/counter',31:'../night/counter',33:'../night/style'}
const items=ids.map((n,i)=>({id:'ITEM-'+String(n).padStart(2,'0'),key:products[i],name:names[i],zone:i>>2,label:labels[i>>2],dir:from[n]||['essentials','studio','workshop'][Math.floor((n-49)/6)],reuse:!!from[n]}))
const emblem=(z,k)=>z===5?'../fresh/market/parts/'+k+'_apricot.png':'../parts/'+k+'_'+['beauty','food','digital','clothing','gift'][z]+'.png'
module.exports={fs,path,assert,loadImage,createCanvas,c,bench,root,src,out,png,json,image,labels,signs,items,emblem}
