'use strict'
// All scale values are in the caller's units. The name is always live text.
;(function(root){
 const {min,max}=Math
 function fit([x,y,w,h]){
  const size=min(w*.332,h*.78,w-31),gap=min(w*.024,h*.061)
  const type=max(14,min(h*.583,w*.257,(w-size-gap)/2.23))
  const left=x+(w-size-gap-type*2)/2
  const cy=y+h*.459
  return {icon:[left,cy-size/2,size,size],text:[left+size+gap,cy,type*2,type]}
 }
 function draw(g,im,rect,i,label,layer='all'){
  const [x,y,w,h]=rect,a=fit(rect)
  if(layer==='all'||layer==='base')g.drawImage(im['plaque'+i],x,y,w,h)
  if(layer==='all'||layer==='symbol')g.drawImage(im['symbol'+i],...a.icon)
  if(layer==='all'||layer==='name'){
   const [tx,ty,tw,size]=a.text
   g.save();g.font='bold '+size+'px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif'
   g.textBaseline='alphabetic';g.textAlign='center'
   const m=g.measureText(label),base=ty+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
   g.fillStyle='#fff9cf8c';g.fillText(label,tx+tw/2,base+size*.068,tw)
   g.fillStyle='#35251f';g.fillText(label,tx+tw/2,base,tw)
   g.restore()
  }
  return a
 }
 const api={draw,fit,files:{}}
 root.FreshSign=api
 if(typeof module==='object'&&module.exports)module.exports=api
})(globalThis)
