'use strict'
// B44 使用同一份商品稿预合成普通箱和独立面单。特殊箱换壳时只需换底图及状态标。
const path=require('node:path')
const assert=require('node:assert/strict')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {atlasPath}=require('./clay-paths.cjs')
const {letter}=require('../art-review/shared/v0.0.1/clay.cjs')
const folder=path.resolve(__dirname,'../docs/美术预览/v0.0.2/分批制作预览/B44/r01/parts')
const source=path.resolve(__dirname,'../art-review/B06/v0.0.1')
const tints=['#ffd4c5','#cbe7fb','#fbe5a8','#e4d6f5','#cdeedc','#f6d6b2']

// 定稿为 256 方形。纸箱居中裁去上下透明边，面单截取 (32,47) 起的 192 方形。
function paint(width,height,[x,y,w,h],draw){
 const g=createCanvas(width,height).getContext('2d')
 g.imageSmoothingQuality='high'
 g.scale(width/w,height/h)
 g.translate(-x,-y)
 draw(g)
 return {width,height,data:g.getImageData(0,0,width,height).data}
}
module.exports=async function buildParcels(groups,frames){
 const parts={}
 for(const name of ['carton','ticket','large','corners','cup','check','sleeve','weight','dial','mask','gift','star','dumpling','medicine','movie']){
   parts[name]=await loadImage(path.join(folder,name+'.png'))
 }
 assert(GlobalFonts.registerFromPath(path.resolve(__dirname,'../assets/resources/clay/round.ttf'),'GameRound'))
 const draw=(g,name)=>g.drawImage(parts[name],0,0,256,256)
 for(const [key,...layers] of [
   ['pkg_straps','carton','large'],['fragGuard','carton','corners'],['pkg_sleeve','sleeve'],
   ['pkg_guard','carton','weight'],['pkg_covered','carton','mask'],['crVIP','gift','star']
 ]){
   const [,,w,h]=frames.common[key]
   groups.common[key]=paint(w,h,key==='crVIP'?[0,0,256,256]:[0,14,256,228],g=>layers.forEach(name=>draw(g,name)))
 }
 groups.common.pkg_cup=paint(64,59,[164,3,92,90],g=>draw(g,'cup'))
 groups.common.pkg_ready=paint(56,56,[0,5,86,86],g=>draw(g,'check'))
 groups.common.weighHeavy=paint(152,136,[0,0,96,102],g=>draw(g,'dial'))

 // B46 工作台示意件沿用同一模具，商品示意取公共图集，避免跨主题加载。
 const common=await loadImage(atlasPath('common'))
 for(const [name,shell,item,badge] of [
   ['hintLarge','large','rack_beauty'],['hintFragile','corners','rack_beauty','cup'],
   ['hintHeavy','weight','rack_digital','dial']
 ]){
   const [x,y,w,h]=frames.common[item]
   groups.common[name]=paint(108,108,[0,0,256,256],g=>{
     for(const layer of ['carton',shell,'ticket'])draw(g,layer)
     const scale=124/Math.max(w,h)
     g.drawImage(common,x,y,w,h,128-w*scale/2,141-h*scale/2,w*scale,h*scale)
     if(badge)draw(g,badge)
   })
 }
 const {parcelStack,van,leaf}=require(path.resolve(folder,'../../../B46/r01/parts.cjs'))
 for(const [key,img] of Object.entries({eventOrder:parcelStack(),eventVan:van(),
   tierEasy:leaf(1),tierMild:leaf(2),tierBrisk:leaf(3)})){
   groups.common[key]=paint(72,72,[0,0,256,256],g=>g.drawImage(img,0,0,256,256))
 }

 const catalog={region:[],promo:[]}
 for(const [z,name] of [...'东西南北'].entries())catalog.region.push({z,name,i:0})
 for(const [z,key] of ['beauty','food','digital','clothing','gift'].entries()){
   catalog.promo.push({z,i:0,image:await loadImage(path.join(source,'goods/png',key+'.png'))})
 }
 const redraw={'饺子':parts.dumpling,'药剂':parts.medicine,'影碟':parts.movie}
 for(const [theme,dir] of Object.entries({fresh:'fresh/market',night:'night',mega:'mega'})){
   const root=path.join(source,dir),count=[0,0,0,0,0,0]
   catalog[theme]=[]
   for(const {name,zone:z,dir,key} of require(path.join(root,'source/parts.json')).items){
     const image=redraw[name]||await loadImage(path.join(root,dir,'png',key+'.png'))
     catalog[theme].push({z,i:count[z]++,image})
   }
 }
 for(const [theme,items] of Object.entries(catalog)){
   const group=groups[theme],boxes={}
   for(const {z,i,image,name} of items){
     const key='box_'+z+'_'+i
     const [,,w,h]=frames[theme][key]
     for(const id of theme==='region'?[key,key+'_en']:[key]){
       function ticket(g){
         draw(g,'ticket')
         g.fillStyle=tints[z]
         for(const x of [45,201]){
           g.beginPath();g.roundRect(x,84,10,116,5);g.fill()
         }
         if(image){
           const s=Math.min(145/image.width,144/image.height)
           g.drawImage(image,128-image.width*s/2,140-image.height*s/2,image.width*s,image.height*s)
         }else if(id===key)letter(g,name,128,140,136)
         else{
           g.font='148px GameRound';g.textAlign='center';g.fillStyle='#472a19'
           g.fillText('EWSN'[z],128,195)
         }
       }
       group[id+'_label']=paint(88,88,[32,47,192,192],ticket)
       boxes[id]=paint(w,h,[0,14,256,228],g=>{draw(g,'carton');ticket(g)})
     }
   }
   Object.assign(group,boxes)
 }
}

