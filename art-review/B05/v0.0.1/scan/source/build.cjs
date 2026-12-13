'use strict'
// Procedural moulds at the B03 full-crop size. Every source layer is independent.
const fs=require('node:fs'),path=require('node:path')
const {loadImage}=require('@napi-rs/canvas')
const {k,shelf}=require('../../../../B03/v0.0.1/source/common.cjs')
const fx=require('../parcel.js')
const Zip=require('jszip')
const root=path.resolve(__dirname,'..')
const {max,min,hypot,exp}=Math
const clamp=q=>max(0,min(1,q))
function write(name,bytes){
 const dest=path.join(root,name)
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.writeFileSync(dest,bytes)
}
function png(name,c){write(name+'.png',c.toBuffer('image/png'))}
function art(paint,w=360,h=321){
 return k.canvas(w,h,paint)
}
function panel(g,x,y,w,h,r,paint){
 g.fillStyle=paint;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
}
function grad(g,y,h,...cols){
 const c=g.createLinearGradient(0,y,0,y+h)
 cols.forEach((col,j)=>c.addColorStop(j/(cols.length-1),col))
 return c
}
function drop(g,img,blur,dy,colour){
 g.save();g.shadowBlur=blur;g.shadowOffsetY=dy;g.shadowColor=colour;g.drawImage(img,0,0);g.restore()
}
// Two-pass distance field. Local normals give separate upper-left highlights on
// the hook, dot and four soft toy corners, even on the mirrored brackets.
function mould(shape,r,lit,shade,rough=9){
 const c=art(g=>{
   g.fillStyle=g.strokeStyle='#fff'
   g.lineCap=g.lineJoin='round'
   shape(g)
 })
 const g=c.getContext('2d'),w=c.width,h=c.height
 const map=g.getImageData(0,0,w,h),p=map.data
 const field=new Float32Array(w*h)
 for(let i=0;i<field.length;i++)field[i]=p[i*4+3]>0?128:0
 for(const sign of [1,-1])for(let j=1;j<h-1;j++)for(let l=1;l<w-1;l++){
   const x=sign===1?l:w-1-l,y=sign===1?j:h-1-j
   const i=x+y*w
   if(!field[i])continue
   const v=i-sign*w
   field[i]=min(field[i],field[v]+1,field[i-sign]+1,field[v-1]+Math.SQRT2,field[v+1]+Math.SQRT2)
 }
 let seed=73
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 for(let i=0;i<w*h;i++){
   const dist=field[i]
   if(!dist)continue
   const gx=field[i+3]-field[i-3],gy=field[i+3*w]-field[i-3*w]
   const facing=(.41*gx+.91*gy)/max(1,hypot(gx,gy))
   const edge=clamp(1-dist/r),sun=max(0,facing),t=i/(w*h)
   const highlight=sun*(.37*edge+.24*exp(-(((dist-r*.25)/(r*.18))**2)))+.08*(1-t)
   const depth=clamp(.16*t+edge*(.14+.83*max(0,-facing)))
   const grain=(noise()+noise()-1)*rough
   for(let j=0;j<3;j++){
     const face=lit[j]+(shade[j]-lit[j])*depth
     p[i*4+j]=face+(255-face)*highlight+grain
   }
 }
 g.putImageData(map,0,0)
 return c
}
function sticker(){
 const c=mould(g=>panel(g,48,94,264,202,36,'white'),14,[45,56,82],[15,18,38],11)
 return art(g=>{
   panel(g,48,101,264,200,36,'#222239')
   drop(g,c,4,3,'#23172883')
 })
}
function finder(){
 const c=mould(g=>{
   g.lineWidth=17
   for(let i=0;i<4;i++){
     g.save();g.translate(180,195);g.scale(i%2?-1:1,i<2?1:-1)
     g.beginPath();g.moveTo(-69,-79)
     g.lineTo(-94,-79);g.quadraticCurveTo(-111,-79,-111,-61)
     g.lineTo(-111,-40);g.stroke()
     g.restore()
   }
 },9,[133,241,204],[16,121,117])
 return art(g=>drop(g,c,3,4,'#021421b8'))
}
function mark(){
 const c=mould(g=>{
   g.lineWidth=30
   g.beginPath()
   g.moveTo(141,156)
   g.bezierCurveTo(145,126,213,118,221,153)
   g.bezierCurveTo(229,186,181,182,181,201)
   g.stroke()
   g.beginPath();g.arc(181,250,17.5,0,Math.PI*2);g.fill()
 },10,[255,249,225],[212,159,104],7)
 return art(g=>drop(g,c,5,5,'#0c1423ad'))
}
function beam(){
 return art(g=>{
   panel(g,3,0,230,48,18,grad(g,0,48,'#33fac900','#23d4bd50','#89ffdecc','#21d8ba5a','#16d1aa00'))
   panel(g,0,16,236,16,8,'#156b71')
   panel(g,1,17,234,13,6.5,'#41ecc5')
   panel(g,7,19,222,6,3,'#f7ffed')
 },236,48)
}
function curl(){
 return art(g=>{
   // A dark rim belongs to the sticker. Its back catches the warm paper light.
   panel(g,4,8,249,29,14.5,'#76391d85')
   panel(g,2,3,248,30,15,grad(g,3,30,'#35384d','#2c3551','#192339'))
   panel(g,5,5,244,25,12.5,grad(g,5,25,'#e6aa76','#fff9db','#fff1c8','#d1986c','#9a5b41'))
   g.fillStyle='#684235';g.beginPath();g.ellipse(239,18,8,11,-.1,0,Math.PI*2);g.fill()
   g.strokeStyle='#ffddad';g.lineWidth=3.5;g.lineCap='round';g.beginPath()
   g.ellipse(238,18,5.5,8.5,0,Math.PI*.24,Math.PI*1.74);g.stroke()
   panel(g,21,8,167,2.7,1.3,'#fff9deaf')
 },254,40)
}
function neutral(){
 // Match the exact B03 box cut without ever flattening a region onto it.
 const base=art(g=>g.drawImage(k.im.box,70,132,1109,988,0,0,440,392),440,392)
 const chip=mould(g=>panel(g,64,107,232,183,26,'#fff'),10,[255,237,204],[210,150,116],8)
 return art(g=>{
   const h=360*988/1109
   g.drawImage(base,0,(321-h)/2,360,h)
   drop(g,chip,6,4,'#6c2f1066')
 })
}
function region(zone){
 return art(g=>shelf.box(g,{cx:180,cy:160.5,w:360,col:zone,label:'东西南北'[zone]+'区',shadow:false}))
}
async function load(){
 const im={}
 for(const [name,rel]of Object.entries(fx.files))im[name]=await loadImage(path.resolve(root,rel))
 return im
}
function frame(im,options={}){
 return art(g=>fx.draw(g,im,{x:180,y:160.5,w:360,h:321,...options}))
}
async function master(im){
 const z=new Zip()
 z.file('mimetype','image/openraster',{compression:'STORE'})
 const layers=[
   ['scanRoll','06 · 背纸卷边（动作定位）',53,179,true],
   ['scanBeam','05 · 扫描光（动作定位）',62,201,true],
   ['scanMark','04 · 奶油问号',0,0,false],
   ['scanFinder','03 · 取景四角',0,0,false],
   ['scanCover','02 · 深色遮挡贴',0,0,false],
   ['scanBase','01 · 箱体和空白底纸',0,0,false]
 ]
 const xml=layers.map(([id,name,x,y,hidden])=>{
   const rel='data/'+id+'.png'
   z.file(rel,fs.readFileSync(path.resolve(root,fx.files[id])))
   return '<layer name="'+name+'" src="'+rel+'" x="'+x+'" y="'+y+'" visibility="'+(hidden?'hidden':'visible')+'" opacity="1.0" composite-op="svg:src-over"/>'
 })
 z.file('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image w="360" h="321" name="遮挡件" version="0.0.3"><stack>\n'+xml.join('\n')+'\n</stack></image>')
 const merged=frame(im)
 z.file('mergedimage.png',merged.toBuffer('image/png'))
 z.file('Thumbnails/thumbnail.png',k.scaled(merged,160).toBuffer('image/png'))
 write('source/sticker.ora',await z.generateAsync({type:'nodebuffer',compression:'STORE'}))
}
async function build(){
 await k.load();await shelf.load()
 png('png/region_3',region(3))
 for(const [id,make]of Object.entries({neutral,sticker,finder,question:mark,beam,curl}))png('parts/'+id,make())
 const im=await load()
 await master(im)
 png('png/covered',frame(im))
 png('png/scanning',frame(im,{ms:300}))
 png('png/lift',frame(im,{ms:510}))
 png('png/still',frame(im,{ms:200,reduced:true}))
}
module.exports={art,write,png,load,frame,region}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
