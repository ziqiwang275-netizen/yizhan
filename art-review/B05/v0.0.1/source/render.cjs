'use strict'
const {root,out,src,parts}=require('./bake.cjs')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fx=require('./scene.js'),layouts=require('./layouts.json'),tracks=require('../rules/game.json'),im={}
async function load(){
 const files=parts()
 for(const o of layouts)for(const k of ['base','desk'])files[k+o.id]=src('plates/'+k+o.id+'.webp')
 await Promise.all(Object.entries(files).map(async([k,f])=>im[k]=await loadImage(f)))
}
function frame(o,id,t,reduced=false,scale=1,c=createCanvas(o.W*scale,o.H*scale)){
 const g=c.getContext('2d')
 g.save();g.scale(scale,scale)
 const result=fx.render(g,im,o,tracks.clips[id],t,reduced)
 g.restore();return {c,...result}
}
function png(name,c){out(name+'.png',c.toBuffer('image/png'))}
module.exports={root,out,frame,load,im,fx,layouts,tracks,createCanvas,png}
function sequence(){
 const {rect,label}=require('../../../B01/v0.0.1/foundation/source/kit.cjs')
 const o=layouts[0],w=4*o.W+5*20,h=806,c=createCanvas(w,h),g=c.getContext('2d')
 const print=(text,x,y,sz,ink,align='left')=>label(g,text,x,y,sz,sz>17?'heading':'body',ink,align)
 rect(g,0,0,w,h,0,'#14312c')
 print('驿站不慌    /    第 4 关    ·    易碎件',20,32,26,'#fafffc')
 print('B05    /    360 × 640    /    教学原速取帧',w-20,32,18,'#b5d4c8','right')
 rect(g,20,63,w-40,1,0,'#42665e')
 const beats=[
  [210,'拖到东区','蓝护角和杯标标出易碎件'],
  [1950,'满列待加固','上架 +13 分，时停等待点按'],
  [2940,'缠好气泡纸','触摸整列，400 毫秒完成加固'],
  [3350,'解锁发货','打包 +133 分，空列可以立即接件']
 ]
 for(const [i,[ms,title,caption]]of beats.entries()){
  const x=20+(o.W+20)*i
  print(title,x,91,23,'#93eccb')
  print((ms/1000).toFixed(2)+' 秒',x+o.W,91,17,'#b5d4c8','right')
  print(caption,x,123,17,'#fafffc')
  const shot=frame(o,'teach',ms)
  g.drawImage(shot.c,x,146)
 }
 png('proofs/sequence',c)
}
if(require.main===module)load().then(()=>{
 sequence()
 for(const o of layouts)for(const [id,t,name]of [['teach',210,'drag'],['teach',1950,'lock'],['manual',2930,'wrap'],['partial',3820,'ready'],['teach',3350,'ship']]){
  png('screens/'+o.id+'_'+name,frame(o,id,t,false,2).c)
 }
})
