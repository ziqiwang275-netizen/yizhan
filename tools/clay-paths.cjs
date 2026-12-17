'use strict'
// 以实际分包目录为准，生成器和校验脚本统一从这里定位 PNG。
const path=require('node:path')
const dir=path.resolve(__dirname,'../assets/resources/clay')
const bundles={
 "lobby": [
  "home",
  "entry"
 ],
 "shared": [
  "common",
  "tickets"
 ],
 "workshop": [
  "actor",
  "daylight"
 ],
 "collection": [
  "book"
 ],
 "region": [
  "region"
 ],
 "promo": [
  "promo"
 ],
 "fresh": [
  "fresh"
 ],
 "night": [
  "night"
 ],
 "mega": [
  "mega"
 ]
}
function atlasPath(group){
 const bundle=Object.keys(bundles).find(k=>bundles[k].includes(group))
 if(!bundle)throw Error('Unknown atlas '+group)
 return path.join(dir,bundle,group+'.png')
}
module.exports={dir,bundles,atlasPath}
