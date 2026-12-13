'use strict'
// Five sets of inserts. Reuse the original honey carton and keep the label colours
// out of the mould, so the symbols can be reassigned in a different chapter.
const {loadImage}=require('@napi-rs/canvas')
const sharp=require('sharp'),Zip=require('jszip')
const {src,out,json,png,c,keys,labels}=require('./base.cjs')
const {canvas,rect,fade,shade,palette}=c.k
const sign=require('./sign.js')
const tones=[
 ['#ffad95','#e27b61','#a65443'],['#98d5fa','#5da7d4','#356a9e'],['#ffda71','#e7a039','#a46220'],
 ['#c9b0ee','#a07dc8','#764f93'],['#9fe1bd','#5eb88b','#337b61']
]
function line(g,coords,color,size){
 g.beginPath();g.moveTo(...coords[0])
 for(const pts of coords.slice(1))pts.length===2?g.lineTo(...pts):g.quadraticCurveTo(...pts)
 g.lineCap='round';g.lineWidth=size;g.strokeStyle=color;g.stroke()
}
// Fine fibres only on the rim, never across the picture.
function material(g,w,h,amount){
 const pixels=g.getImageData(0,0,w,h)
 let seed=2261
 const rand=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
 for(let k=0;k<pixels.data.length;k+=4){
  if(!pixels.data[k+3])continue
  const v=(rand()+rand()-1)*amount
  for(let j=0;j<3;j++)pixels.data[k+j]+=v
 }
 g.putImageData(pixels,0,0)
}
function plaque(i){
 const base=palette.columns[i],[mid,dark,edge]=tones[i]
 return canvas(432,180,g=>{
  rect(g,0,0,432,180,40,fade(g,0,180,base,mid,dark,edge))
  rect(g,0,0,432,172,39,fade(g,0,172,'#fffbe9',base,mid,dark))
  rect(g,2,1,428,161,36,fade(g,0,161,'#fffffa',base,mid))
  rect(g,5,6,422,153,34,fade(g,5,153,base,base,mid))
  const r=g.createRadialGradient(90,24,10,90,24,295)
  r.addColorStop(0,'#fffeea64');r.addColorStop(1,'#fff7ed00')
  rect(g,6,6,416,153,35,r)
  line(g,[[21,42],[25,18,57,18],[96,18]],'#fffdf490',5)
  line(g,[[394,151],[413,148,416,123]],'#6e38091c',3)
  material(g,432,180,6)
 })
}
function paper(i){
 const [mid,dark,edge]=tones[i],base=palette.columns[i]
 return canvas(264,220,g=>{
  rect(g,0,0,264,220,33,fade(g,0,220,base,dark,edge))
  rect(g,1,0,262,213,30,fade(g,0,213,'#fff6d8',mid,mid,dark))
  rect(g,4,4,256,207,28,fade(g,4,207,base,mid,dark))
  material(g,264,220,6)
  rect(g,13,12,238,190,22,fade(g,12,190,edge,dark,base))
  rect(g,14,14,236,186,20,fade(g,14,186,'#fffefa','#fffcf4','#fff2df'))
  line(g,[[23,40],[23,23,44,23],[83,23]],'#ffffffbc',3)
 })
}
const layout={w:360,h:321,paper:[48,89,264,220],symbol:[88,104,184,184]}
function part(img,rect){return canvas(360,321,g=>g.drawImage(img,...rect))}
function combine(w,h,layers){return canvas(w,h,g=>layers.forEach(([,pic,x,y])=>g.drawImage(pic,x,y)))}
async function archive(w,h,layers){
 const zip=new Zip()
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 const xml=layers.map(([name,img,x,y],j)=>{
  zip.file('data/'+j+'.png',img.toBuffer('image/png'))
  return '<layer name="'+name+'" x="'+x+'" y="'+y+'" src="data/'+j+'.png" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>'
 }).reverse().join('')
 zip.file('stack.xml','<image w="'+w+'" h="'+h+'" name="电商大促" version="0.0.3"><stack>'+xml+'</stack></image>')
 const merged=combine(w,h,layers)
 zip.file('mergedimage.png',merged.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',c.scaled(merged,256).toBuffer('image/png'))
 out('source/promo.ora',await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'}))
}
async function build(){
 await c.load()
 const blank=canvas(360,321,g=>g.drawImage(c.im.box,70,132,1109,988,0,0,360,321))
 png('parts/carton',blank)
 const layers=[],sources=[],im={}
 const sheet={file:'promo.webp',size:[1024,1024],padding:4,extrude:2,colour:'sRGB',sprites:{}}
 // Extrusion must copy the final texels verbatim. Canvas filtering on a
 // one-pixel strip changes translucent bevels, even with a lossless codec.
 const atlas=Buffer.alloc(1024*1024*4)
 async function add(key,img,x,y,w,h){
  const buffer=Buffer.isBuffer(img)?img:img.toBuffer('image/png')
  const rgba=await sharp(buffer).resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer()
  for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++){
   const u=Math.min(w-1,Math.max(0,i)),v=Math.min(h-1,Math.max(0,j))
   atlas.writeUInt32LE(rgba.readUInt32LE(4*(u+v*w)),4*(x+i+(y+j)*1024))
  }
  sheet.sprites[key]=[x,y,w,h]
 }
 await add('carton',blank,6,766,270,241)
 for(const [i,key] of keys.entries()){
  const ico=im['symbol'+i]=await loadImage(src('goods/png/'+key+'.png'))
  const plate=im['plaque'+i]=plaque(i),tag=paper(i)
  png('parts/plaque_'+key,plate);png('parts/paper_'+key,tag)
  const shadow=canvas(360,321,g=>shade(g,5,5,()=>g.drawImage(tag,...layout.paper),'#602d1178'))
  const insert=part(ico,layout.symbol)
  const group=[['箱体',blank,0,0],['窄边面单',shadow,0,0],['品类',insert,0,0]]
  const pack=combine(360,321,group)
  png('packages/'+key,pack)
  const top=['base','symbol','name'].map((layer,j)=>[['挂牌底','挂牌主图','类名'][j],
   canvas(432,180,g=>sign.draw(g,im,[0,0,432,180],i,labels[i],layer)),0,0])
  png('tags/'+key,combine(432,180,top))
  for(const [title,img]of group)layers.push([labels[i]+' · '+title,img,48+i*456,30])
  for(const [title,img]of top)layers.push([labels[i]+' · '+title,img,12+i*456,388])
  await add('symbol'+i,require('node:fs').readFileSync(src('goods/mobile/'+key+'.png')),6+i*153,6,144,144)
  await add('plaque'+i,plate,6+(i%3)*334,160+Math.floor(i/3)*144,312,130)
  await add('paper'+i,tag,6+i*201,447,192,160)
  await add('parcel'+i,pack,294+i*145,770,136,121)
  sources.push({id:'CAT-0'+(i+1),zone:i,key,label:labels[i],base:palette.columns[i],
    icon:'goods/png/'+key+'.png',plaque:'parts/plaque_'+key+'.png',paper:'parts/paper_'+key+'.png',
    testPackage:'packages/'+key+'.png',testSign:'tags/'+key+'.png'})
 }
 const bytes=await sharp(atlas,{raw:{width:1024,height:1024,channels:4}}).webp({lossless:true,exact:true}).toBuffer()
 out('mobile/promo.webp',bytes);sheet.bytes=bytes.length
 json('mobile/atlas.json',sheet)
 json('source/parts.json',{...layout,aspect:321/360,beltPivot:[.5,.5],rackPivot:[.5,1],plaque:[432,180],
  protected:[43,40,43,43],plaqueLayers:['base','symbol','name'],sources})
 await archive(2280,598,layers)
 console.log('five signs and parcels',Object.keys(sheet.sprites).length,'sprites',bytes.length,'bytes')
}
module.exports={build,layout}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
