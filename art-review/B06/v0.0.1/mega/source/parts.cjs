'use strict'
const sharp=require('sharp')
const {src,out,json,png,c,signs,labels,items,emblem,image,fs}=require('./base.cjs')
const {canvas,shade}=c.k
const sign=require('../../fresh/market/source/sign.js')
const layout={w:360,h:321,paper:[48,89,264,220],symbol:[88,104,184,184]}

async function build(){
 const blank=await image('../parts/carton.png'),im={},sources=[]
 const sheet={file:'mega.webp',size:[1024,1024],padding:4,extrude:2,colour:'sRGB',sprites:{}}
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
  const dir=i===5?'../night/signs':[1,4].includes(i)?'signs':'../goods',icon=dir+'/png/'+key+'.png',base=emblem(i,'plaque')
  im['symbol'+i]=await image(icon)
  im['plaque'+i]=await image(base)
  const face=canvas(432,180,g=>sign.draw(g,im,[0,0,432,180],i,labels[i]))
  png('tags/'+key,face)
  await add('symbol'+i,fs.readFileSync(src(dir+'/mobile/'+key+'.png')),6+i*166,594,144,144)
  await add('plaque'+i,fs.readFileSync(src(base)),6+(i%3)*334,750+Math.floor(i/3)*138,312,130)
  sources.push({id:'CAT-'+String([1,17,3,4,18,15][i]).padStart(2,'0'),key,label:labels[i],icon,base,paper:emblem(i,'paper'),tag:'tags/'+key+'.png'})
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
 out('mobile/mega.webp',bytes);sheet.bytes=bytes.length
 json('mobile/atlas.json',sheet)
 json('source/parts.json',{...layout,aspect:321/360,beltPivot:[.5,.5],rackPivot:[.5,1],plaque:[432,180],
  protected:[43,40,43,43],plaqueLayers:['base','symbol','name'],sources,items})
 console.log('mega',Object.keys(sheet.sprites).length,'sprites',bytes.length,'bytes')
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
