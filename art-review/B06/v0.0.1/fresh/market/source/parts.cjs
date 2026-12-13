'use strict'
const sharp=require('sharp')
const {src,out,json,png,c,signs,labels,items,emblem,image,fs}=require('./base.cjs')
const {canvas,rect,fade,shade,palette}=c.k
const sign=require('./sign.js')
const tones=[
 ['#ffad95','#e27b61','#a65443'],['#98d5fa','#5da7d4','#356a9e'],['#ffda71','#e7a039','#a46220'],
 ['#c9b0ee','#a07dc8','#764f93'],['#9fe1bd','#5eb88b','#337b61'],['#ffbc85','#da8050','#9f5731']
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
 const base=(i===5?'#F6D6B2':palette.columns[i]),[mid,dark,edge]=tones[i]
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
 const [mid,dark,edge]=tones[i],base=(i===5?'#F6D6B2':palette.columns[i])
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

async function build(){
 png('parts/plaque_apricot',plaque(5));png('parts/paper_apricot',paper(5))
 const blank=await image('../../parts/carton.png'),im={},sources=[]
 const sheet={file:'fresh.webp',size:[1024,1024],padding:4,extrude:2,colour:'sRGB',sprites:{}}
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

 for(const [i,key]of signs.entries()){
  const icon='signs/png/'+key+'.png',base=emblem(i,'plaque')
  im['symbol'+i]=await image(icon)
  im['plaque'+i]=await image(base)
  const face=canvas(432,180,g=>sign.draw(g,im,[0,0,432,180],i,labels[i]))
  png('tags/'+key,face)
  await add('symbol'+i,fs.readFileSync(src('signs/mobile/'+key+'.png')),6+i*166,594,144,144)
  await add('plaque'+i,fs.readFileSync(src(base)),6+(i%3)*334,750+Math.floor(i/3)*138,312,130)
  sources.push({id:'CAT-'+String(7+i).padStart(2,'0'),key,label:labels[i],icon,base,paper:emblem(i,'paper'),tag:'tags/'+key+'.png'})
 }
 for(const [i,item]of items.entries()){
  const icon=await image(item.dir+'/png/'+item.key+'.png'),paper=await image(sources[item.zone].paper)
  const pack=canvas(360,321,g=>{
   g.drawImage(blank,0,0)
   shade(g,5,5,()=>g.drawImage(paper,...layout.paper),'#602d1178')
   g.drawImage(icon,...layout.symbol)
  })
  png('packages/'+item.key,pack)
  await add('parcel'+i,pack,6+i%6*166,6+Math.floor(i/6)*146,152,136)
 }
 const bytes=await sharp(atlas,{raw:{width:1024,height:1024,channels:4}}).webp({lossless:true,exact:true}).toBuffer()
 out('mobile/fresh.webp',bytes);sheet.bytes=bytes.length
 json('mobile/atlas.json',sheet)
 json('source/parts.json',{...layout,aspect:321/360,beltPivot:[.5,.5],rackPivot:[.5,1],plaque:[432,180],
  protected:[43,40,43,43],plaqueLayers:['base','symbol','name'],sources,items})
 console.log('fresh',Object.keys(sheet.sprites).length,'sprites',bytes.length,'bytes')
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
