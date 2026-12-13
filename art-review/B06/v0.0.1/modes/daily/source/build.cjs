'use strict'
// Bake only small scenic insets and physical pieces. The daily title, badge,
// instruction and equipment labels remain independent in card.js.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp'),Zip=require('jszip')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const {extrude}=require('../../../../../shared/v0.0.1/atlas.cjs')
const {slices}=require('./card.js')
const src=f=>path.resolve(__dirname,'..',f)
function out(f,b){fs.mkdirSync(path.dirname(src(f)),{recursive:true});fs.writeFileSync(src(f),b)}
const img=f=>loadImage(fs.readFileSync(src(f+'.png')))
const art=(w,h,fn)=>{
 const c=createCanvas(w,h),g=c.getContext('2d')
 g.imageSmoothingQuality='high';fn(g)
 return c
}
async function bake(file,c){
 extrude(c,slices[file],2)
 const bytes=await sharp(c.toBuffer('image/png')).webp({lossless:true,exact:true}).toBuffer()
 out('mobile/'+file+'.webp',bytes)
 console.log(file,bytes.length)
}
async function windows(){
 // Render the two night variants before the wood, canopy and stock are composited.
 // Use the same 390-wide shop and the same painters as the playable-area proofs.
 const {c}=require('../../source/base.cjs')
 const evening=require('../../source/evening.cjs')
 await require('../../../afternoon/scene.cjs').load()
 await require('../../../fresh/market/source/window.cjs').load()
 const transom=(paint,level)=>{
  const o=c.config(c.spec[1],level)
  return art(1080,268,g=>{g.scale(1080/o.W,1080/o.W);paint(g,o)})
 }
 const views=await Promise.all([transom(evening.draw,2),'night/source/window','mega/source/window',
  'afternoon/source/afternoon',transom(evening.market,56)].map(async f=>{
  if(typeof f!=='string')return f
  const zip=await Zip.loadAsync(fs.readFileSync(src('../../'+f+'.ora')))
  return loadImage(await zip.file('mergedimage.png').async('nodebuffer'))
 }))
 const shelf=await img('../../../../B01/v0.0.1/foundation/png/plaque')
 const plate=art(564,730,g=>{
  for(const [i,scene]of views.entries()){
   const [x,y,w,h]=slices.windows[i]
   g.save();g.translate(x,y)
   g.beginPath();g.rect(0,0,w,h);g.clip()
   g.drawImage(scene,0,0,1080,268,0,0,w,h)
   g.drawImage(shelf,51,16,536,116,0,111,556,27)
   const edge=g.createLinearGradient(0,0,0,138)
   edge.addColorStop(0,'#2516332a');edge.addColorStop(.3,'#77421a00')
   edge.addColorStop(.84,'#1a253200');edge.addColorStop(1,'#a0472733')
   g.fillStyle=edge;g.fillRect(0,0,556,138)
   g.restore()
  }
 })
 await bake('windows',plate)
}
async function props(){
 const old=f=>img('../../../../B05/v0.0.1/'+f),b06=f=>img('../../'+f)
 const [shell,paper,lipstick,food,corners,cup,blindbox,question,heavy,pouch,flap,turn,deck,pan,dial,hand,bin,lid,front,arrow,track,fish,tea,rose,capsule]=await Promise.all([
  old('large/parts/shell'),b06('parts/paper_beauty'),b06('goods/png/beauty'),b06('packages/food'),old('fragile/parts/corners'),old('fragile/parts/cup'),
  b06('night/packages/blindbox'),old('scan/png/scanning'),old('weigh/png/heavy'),old('returns/parts/body'),old('returns/parts/flap'),old('returns/parts/turn_badge'),
  old('weigh/parts/deck'),old('weigh/parts/pan'),old('weigh/parts/dial'),old('weigh/parts/hand'),
  old('returns/parts/bin'),old('returns/parts/lid'),old('returns/parts/front'),old('returns/parts/turn'),
  img('../../../../B03/v0.0.1/belt/track'),...['fish','milk_tea','rose','capsule'].map(k=>b06('fresh/market/packages/'+k))
 ])
 const large=art(360,321,g=>{
  g.drawImage(shell,0,0)
  g.drawImage(paper,64,104,232,207)
  g.drawImage(lipstick,94,115,172,172)
 })
 const fragile=art(360,321,g=>{g.drawImage(food,0,0);g.drawImage(corners,0,0);g.drawImage(cup,238,0)})
 const mail=art(360,321,g=>{
  for(const a of [pouch,flap,turn])g.drawImage(a,0,0)
  g.fillStyle='#d0a9a4';g.beginPath();g.roundRect(71,119,218,187,30);g.fill()
  g.fillStyle='#fff5df';g.beginPath();g.roundRect(76,121,208,175,26);g.fill()
 })
 const scale=art(750,250,g=>{
  g.scale(5,5)
  g.drawImage(deck,0,0,150,50);g.drawImage(pan,3.65,23.5,53,17)
  g.drawImage(dial,57.5,4.5,35,35)
  g.translate(75,25.92);g.rotate(-1.13)
  g.drawImage(hand,-3.815,-14.035,7.63,18.025)
 })
 const tub=art(600,200,g=>{
  g.scale(4,4)
  g.drawImage(bin,0,0,150,50);g.drawImage(lid,7,.53,136,12.87)
  g.drawImage(arrow,107,1.17,20.5,11.58)
  g.drawImage(front,0,0,150,50);g.drawImage(arrow,109,26,26,16)
 })
 const sheet=art(772,496,g=>{
  for(const [i,img]of [large,fragile,blindbox,question,heavy,mail].entries())
   g.drawImage(img,4+i%4*188,4+(i>>2)*169,180,161)
  g.drawImage(scale,380,173,372,124);g.drawImage(tub,4,342,372,124)
  g.drawImage(track,384,342,360,61)
  for(const [i,p]of [fish,tea,rose,capsule].entries())g.drawImage(p,384+98*i,411,90,80)
 })
 await bake('props',sheet)
}
module.exports={src,out,img,art}
if(require.main===module)Promise.all([windows(),props()]).catch(e=>{console.error(e);process.exitCode=1})
