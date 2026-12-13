'use strict'
// Only run the painters for the original B06c and B06d artwork in memory.
// No build entry point, gameplay content or native B06 output is written.
const assert=require('node:assert/strict'),sharp=require('sharp')
const {createCanvas}=require('@napi-rs/canvas')
const {b06,study,change,write,json,layouts,windows}=require('./source.cjs')
const night=study('night/source/window.cjs',s=>change(s,
 'for(const {x,y,r}of bulbs(o)){',
 'for(const {x,y,r}of bulbs(o)){if([68,97].includes(Math.round(x/s)))continue')+'\nreturn module.exports')
const bulb=study('night/source/window.cjs',s=>{
 const a=s.indexOf('for(const {x,y,r}of bulbs(o)){'),b=s.indexOf('\n }',a)
 assert(a>0&&b>a)
 return s+'\nreturn function(g,s,x,y,r){'+s.slice(a+'for(const {x,y,r}of bulbs(o)){'.length,b)+'\n}'
})
const depot=study('mega/source/window.cjs',s=>change(s,
 "picker=await image('signs/png/picker.png')","")+'\nreturn {...module.exports,install(c){picker=c}}')
const {products}=require(b06('mega/source/emblems.cjs'))
let bytes=0
function surface(w,h,scale,paint){
 const c=createCanvas(w*scale,h*scale),g=c.getContext('2d')
 g.imageSmoothingQuality='high';g.scale(scale,scale);paint(g)
 return c
}
async function save(name,c,box){
 const pic=sharp(c.toBuffer('image/png'))
 if(box){
  const [left,top,width,height]=box.map(n=>3*n)
  pic.extract({left,top,width,height})
 }
 const buf=await pic.webp({lossless:true}).toBuffer()
 bytes+=buf.length;write('under/'+name+'.webp',buf)
}
async function parts(){
 const o=layouts.open[0]
 const lamps=night.bulbs(o).slice(2,4)
 for(const [i,{r}]of lamps.entries()){
  await save('lamp'+i,surface(36,36,6,g=>bulb(g,1,18,18,r)))
 }
 // Same clay moulds, light and bevels as the B06d artwork. Only the sliding
 // ends move. Keep the bend under the wrist clear of the centre cutout.
 const {layers}=products.picker()
 assert.deepEqual(layers.slice(-3).map(([n])=>n),['周转筐','筐沿','夹具'])
 const plate=surface(256,256,2,g=>{
  for(const [,v]of layers.slice(0,-3))g.drawImage(v,0,0,256,256)
  g.beginPath();g.rect(0,0,256,182);g.clip();g.drawImage(layers.at(-1)[1],0,0,256,256)
 })
 depot.install(plate)
 // Isolate the two lower jaws with sufficient overlap to keep the joint closed.
 const grip=surface(112,74,2,g=>{
  g.translate(-138,-168);g.drawImage(layers.at(-1)[1],0,0,256,256)
 })
 const tote=surface(112,74,2,g=>{
  g.translate(-138,-168)
  for(const [,v]of layers.slice(-3,-1))g.drawImage(v,0,0,256,256)
 })
 await save('clamp',grip);await save('tote',tote)
}
function region(theme,o){
 const {W,s,inset,hud}=o
 let left,top,right,end,origin
 if(theme==='night'){
  origin=night.bulbs(o).slice(2,4).map(({x,y})=>[x,y])
  left=Math.ceil(52*s);top=Math.floor(4*s)
  right=Math.floor(115*s);end=Math.ceil(48*s)
  assert(right<=.32*W)
 }else{
  origin=depot.arm(o)
  const [x,y,d]=origin
  left=Math.floor(x+d*.52);top=Math.max(inset+1,Math.floor(y+d*.595))
  right=Math.ceil(x+d*.995);end=Math.ceil(y+d*.98)
  assert(top<=y+d*164/256&&top>inset)
 }
 assert(right<o.wx[0]&&right<o.dy[0]&&end<hud.y)
 return {origin,box:[left,top,right-left,end-top],s,ceiling:hud.y}
}
async function main(){
 await night.load();await depot.load();await parts()
 const frames={}
 for(const [theme,ids]of [['night',['open','scan','rush','scan_mystery']],['mega',['arrival','brisk','finale','heavy_express']]]){
  frames[theme]={}
  for(const [i,o]of layouts[ids[0]].entries()){
   const geom=region(theme,o)
   for(const id of ids)assert.deepEqual(region(theme,layouts[id][i]),geom)
   const c=surface(o.W,o.hud.y+4,3,g=>(theme==='night'?night:depot).draw(g,o))
   const name=theme+'-'+o.id
   await save(name,c,geom.box)
   frames[theme][o.id]={...geom,file:'under/'+name+'.webp'}
  }
  assert.deepEqual(Object.keys(frames[theme]),windows)
 }
 json('under/anchors.json',frames)
 console.log('B06c / B06d · 8 backgrounds, 4 transparent parts,',bytes,'WebP bytes')
}
main().catch(e=>{console.error(e);process.exitCode=1})
