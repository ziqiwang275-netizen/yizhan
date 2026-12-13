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
const labels=['美妆','数码','潮玩','穿搭','萌宠','影音']
const signs=['beauty','digital','play','wear','pets','tunes']
const products='lipstick nails lotion compact phone headset camera laptop gamepad doll blindbox robot sneaker bag shades cap kibble catcan yarn bed guitar vinyl mic disc'.split(' ')
const names='口红 美甲 护肤 粉饼 手机 耳机 相机 笔电 手柄 玩偶 盲盒 手办 球鞋 潮包 墨镜 潮帽 狗粮 猫罐 毛球 宠窝 吉他 黑胶 麦霸 影碟'.split(' ')
const items=products.map((key,i)=>({id:'ITEM-'+(25+i),key,name:names[i],zone:i>>2,label:labels[i>>2],
 dir:['counter','style','arcade'][i>>3]}))
// B06a moulds are indexed by column colour. Keep the icon assignment independent.
const emblem=(z,k)=>z===5?'../fresh/market/parts/'+k+'_apricot.png':'../parts/'+k+'_'+['beauty','food','digital','clothing','gift'][z]+'.png'
module.exports={fs,path,assert,loadImage,createCanvas,c,bench,root,src,out,png,json,image,labels,signs,items,emblem}
