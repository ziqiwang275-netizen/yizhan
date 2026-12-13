'use strict'
// Blank, vertically stretchable dispatch slip. The header and tail keep their proportions.
const {out,createCanvas,c}=require('./base.cjs'),Zip=require('jszip'),sharp=require('sharp')
const {block,rect,fade,ellipse,center,im}=c
const forms={
 slip:[316,320,{
  '榉木签板':g=>block(g,0,0,316,320,28,'wood',8,true),
  '压纸槽':g=>rect(g,7,7,302,299,22,fade(g,7,299,'#b9662d','#edac60','#d89045')),
  '奶油面单':g=>block(g,8,8,300,298,21,'paper',3.2),
  '黄铜铆钉':g=>{for(const x of [22,294])for(const y of [22,288])center(g,im.rivet,x,y,9,9)},
  '薄荷夹座':g=>{
   block(g,99,0,118,25,11,'jade',3)
   block(g,100,0,116,20,10,'mint',2.2)
   for(const x of [111,205])center(g,im.rivet,x,10,7.6,7.6)
  },
  '打孔线':g=>{for(let i=0;i<37;i++){
   const x=29+i*7.05
   rect(g,x,114,4.25,1.5,.72,'#fffdf6')
   rect(g,x,113,4.25,1.5,.72,'#d6ac7e')
  }}
 }],
 quiet:[262,52,{
  '浅压痕':g=>rect(g,0,0,262,52,26,fade(g,0,52,'#c9a580','#f5d7ad','#fffef7')),
  '象牙陶键':g=>block(g,1.6,1.3,258.8,49,24.5,'cream',2.5)
 }],
 strip:[266,92,{
  '复活说明沟槽':g=>rect(g,0,0,266,92,16,fade(g,0,92,'#c4b597','#f0d49d','#fffef9')),
  '冰蓝底纸':g=>rect(g,1.6,1.6,262.8,88,14,fade(g,0,92,'#d8eced','#effaf1')),
  '折痕':g=>{for(const x of [89,177]) {
   rect(g,x,14,1.5,63,.7,'#a1c5be')
   rect(g,x+1.3,14,1.5,63,.7,'#fcffef')
  }}
 }]
}
function merge(layers,w,h,k){
 const W=Math.round(w*k),H=Math.round(h*k),image=createCanvas(W,H),arr=[]
 const ctx=image.getContext('2d');ctx.imageSmoothingEnabled=false
 for(const [name,paint]of Object.entries(layers)){
  const page=createCanvas(W,H),g=page.getContext('2d')
  g.scale(W/w,H/h);paint(g);ctx.drawImage(page,0,0)
  arr.push([name,page])
 }
 return {arr,image}
}
async function archive(key,{arr,image}){
 const {width:w,height:h}=image,zip=new Zip(),xml=[]
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 for(const [i,[name,page]]of arr.entries()){
  zip.file('data/'+i+'.png',page.toBuffer('image/png'))
  xml.unshift('<layer name="'+name+'" src="data/'+i+'.png" x="0" y="0" visibility="visible" opacity="1.0" composite-op="svg:src-over"/>')
 }
 zip.file('stack.xml','<image name="'+key+'" w="'+w+'" h="'+h+'" version="0.0.3"><stack>'+xml.join('')+'</stack></image>')
 zip.file('mergedimage.png',image.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',c.scaled(image,Math.min(160,w)).toBuffer('image/png'))
 out('source/masters/'+key+'.ora',await zip.generateAsync({type:'nodebuffer'}))
}

async function main(){
 await c.load()
 for(const [id,[w,h,layers]] of Object.entries(forms)){
  await archive(id,merge(layers,w,h,4))
  const {image}=merge(layers,w,h,2.4)
  out('mobile/'+id+'.webp',await sharp(image.toBuffer('image/png')).webp({quality:95,alphaQuality:100}).toBuffer())
 }
}
main().catch(e=>{console.error(e);process.exitCode=1})
