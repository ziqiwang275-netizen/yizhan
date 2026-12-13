'use strict'
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const vm=require('node:vm')
const {code,data,windows,local}=require('./build.cjs')
const api={}
vm.runInNewContext(code,api)
const cache=new Map()
function load(url){
 if(!cache.has(url))cache.set(url,loadImage(local(url)))
 return cache.get(url)
}
const open=(win,id)=>api.ShopReview.open(data,win,id,load,createCanvas)
function canvas(w,h,scale=2){
 const c=createCanvas(w*scale,h*scale),g=c.getContext('2d')
 g.scale(scale,scale);g.imageSmoothingQuality='high'
 return {c,g}
}
module.exports={api,windows,open,canvas,local,load}
