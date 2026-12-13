'use strict'
const {root,base,out,parts}=require('./bake.cjs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path')
const fx=require('./scene.js'),layouts=require('./windows.json')
const im={}
async function load(){
 const paths=parts()
 for (const o of layouts) paths[o.id]=path.join(root,'plates/'+o.id+'.webp')
 for(const [key,file] of Object.entries(paths))im[key]=await loadImage(file)
}
function frame(o,scene,t,reduced=false,scale=1,c=createCanvas(o.W*scale,o.H*scale)){
 const g=c.getContext('2d')
 g.save();g.scale(scale,scale)
 const m=fx.snapshot(o,scene,t,reduced),result=fx.render(g,im,m,t,reduced)
 g.restore()
 return {c,m,result}
}
const png=(key,c)=>out(key+'.png',c.toBuffer('image/png'))
if(require.main===module)load().then(()=>{
 for(const o of layouts){
  for(const [id,scene,t,reduced] of [['grip','dispatch',989],['stamp','dispatch',1510],['chain','dispatch',3720],['low','dispatch',1260,true],['again','refill',1560],['many','many',1140],['land','dispatch',2250],...['wrong','lock','cancel','teach'].map(e=>[e,e,1440])]){
   png('screens/'+id+'/'+o.id,frame(o,scene,t,reduced).c)
  }
 }
}).catch(e=>{console.error(e);process.exitCode=1})
module.exports={fx,layouts,load,frame,png,im,createCanvas,root,out}
