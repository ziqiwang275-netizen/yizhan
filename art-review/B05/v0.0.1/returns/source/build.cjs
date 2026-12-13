'use strict'
const fs=require('node:fs'),path=require('node:path')
const {Path2D,loadImage}=require('@napi-rs/canvas')
const k=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const Zip=require('jszip')
const fx=require('../device.js')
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
function mould(shape,r,lit,shade,rough=9,width=360,height=321){
 const c=art(g=>{
   g.fillStyle=g.strokeStyle='#fff'
   g.lineCap=g.lineJoin='round'
   shape(g)
 },width,height)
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

const fill=(g,d,c)=>{g.fillStyle=c;g.fill(new Path2D(d))}
function line(g,d,color,width){
 g.strokeStyle=color;g.lineWidth=width;g.lineCap=g.lineJoin='round'
 g.stroke(new Path2D(d))
}
function arrow(){
 const d='M35 22H138C178 22 178 75 138 75H26M55 49L24 75L55 98'
 const rim=mould(g=>line(g,d,'white',33),9,[255,244,207],[207,152,120],6,192,120)
 const ink=mould(g=>line(g,d,'white',23),7,[90,57,120],[48,25,62],9,192,120)
 return art(g=>{drop(g,rim,2,3,'#54206388');g.drawImage(ink,0,0)},192,120)
}
function pouch(){
 const outline='M18 40Q18 14 57 13Q176 3 302 13Q340 15 342 45L337 114C339 160 362 224 346 279Q338 313 303 314Q184 329 56 314Q15 312 11 278C-1 210 21 167 21 116Z'
 const shape=mould(g=>fill(g,outline,'#fff'),40,[197,179,232],[95,65,148],15)
 return art(g=>{
   g.drawImage(shape,0,0)
   g.save();g.clip(new Path2D(outline))
   for(let i=0;i<2;i++){
     line(g,'M23 95Q44 120 32 177Q17 241 23 271Q25 287 43 302','#805ca865',8)
     line(g,'M19 99Q40 125 29 177Q15 242 19 271Q21 287 41 302','#efdcffad',3.5)
     fill(g,'M10 272Q42 269 76 237Q49 281 13 286Z','#76559977')
     line(g,'M20 287Q46 275 62 258','#f6ddff78',3)
     line(g,'M15 190Q38 168 57 171','#754e9970',5)
     line(g,'M13 180Q36 166 49 166','#fff3ff80',3)
     g.translate(360,0);g.scale(-1,1)
   }
   g.restore()
 })
}
function flap(){
 const d='M14 51Q17 10 57 8Q186 1 302 8Q342 11 347 49L342 88Q338 106 307 114L211 147Q179 159 146 147L51 115Q22 105 17 91Z'
 const flap=mould(g=>fill(g,d,'#fff'),22,[208,186,243],[130,84,170],11)
 return art(g=>{
   drop(g,flap,7,8,'#562e879e')
   line(g,'M30 83Q32 92 48 98L142 133M330 83Q328 92 312 98L218 133','#956da88b',5)
   line(g,'M30 79Q32 88 48 94L142 129M330 79Q328 88 312 94L218 129','#fff9ff96',4)
 })
}
function ticket(){
 const frame=mould(g=>panel(g,71,119,218,187,31,'#fff'),17,[249,233,201],[178,120,132],8)
 return art(g=>{
   drop(g,frame,5,5,'#4d2a7282')
   panel(g,79,126,202,167,24,grad(g,126,167,'#fffcef','#ffefd8'))
   k.label(g,'退',180,208,150,'zone','#35251f')
 })
}
function bin(){
 const tub='M16 85Q7 42 72 42H528Q594 42 584 85L566 158Q561 191 515 193H85Q39 191 34 158Z'
 const board=mould(g=>fill(g,tub,'#fff'),22,[179,146,220],[79,59,124],11,600,200)
 return art(g=>{
   panel(g,44,151,516,45,22,'#63387d73')
   g.drawImage(board,0,0)
   panel(g,23,43,554,69,34,grad(g,43,69,'#f4e4fe','#b795d8','#8865ac'))
   panel(g,34,52,532,52,25,grad(g,52,52,'#251937','#412e57','#7d609d'))
   panel(g,43,57,514,9,4,'#24173394')
   for(let i=0;i<2;i++){
     fill(g,'M65 53H97Q65 72 92 100H57Q35 96 35 76Q36 54 65 53Z','#8e73b34a')
     line(g,'M77 59Q54 68 66 91','#dfdbff26',5)
     g.translate(600,0);g.scale(-1,1)
   }
 },600,200)
}
function lid(){
 const d='M21 58L5 29Q-2 4 41 4H503Q546 4 539 29L523 58Z'
 const part=mould(g=>fill(g,d,'#fff'),11,[199,177,231],[115,89,165],11,544,62)
 return art(g=>{
   drop(g,part,2,2,'#4a2959a8')
   for(const x of [41,275]){
     panel(g,x,42,65,17,8,grad(g,42,17,'#ffedc0','#deb373','#895d4e'))
     line(g,'M'+(x+13)+' 44v12 M'+(x+52)+' 44v12','#7854478e',2.5)
   }
   for(const x of [126,234])panel(g,x,18,30,11,5.5,'#a181be8f')
   panel(g,163,13,65,23,11,'#9366b9')
   panel(g,166,18,59,17,8,'#5e477e')
 },544,62)
}
function front(){
 const d='M12 106Q7 88 35 88H565Q593 88 588 106L570 164Q562 192 515 192H85Q38 192 30 164Z'
 const wall=mould(g=>fill(g,d,'#fff'),22,[185,166,222],[103,70,141],12,600,200)
 const rail=mould(g=>panel(g,11,82,578,29,14,'#fff'),12,[217,199,244],[138,101,182],9,600,200)
 const title=mould(g=>panel(g,31,95,356,86,31,'#fff'),11,[255,242,220],[207,155,118],8,600,200)
 const count=mould(g=>panel(g,404,96,164,86,35,'#fff'),12,[247,229,254],[169,129,193],8,600,200)
 return art(g=>{
   g.drawImage(wall,0,0)
   drop(g,rail,4,4,'#593a7190')
   drop(g,title,4,4,'#533b6987')
   drop(g,count,4,4,'#5d42768c')
 },600,200)
}
async function images(){
 const im={}
 for(const [key,rel]of Object.entries(fx.files))im[key]=await loadImage(path.resolve(root,rel))
 return im
}
function device(im,opts={}){
 return art(g=>{g.imageSmoothingQuality='low';fx.draw(g,im,{rect:[0,0,600,200],...opts})},600,200)
}
// Separate idle passes using the exact renderer transforms and B01 type metrics.
function pass(im,key){
 return art(g=>{
   // Preserve 1:1 pixels on the original 600 by 200 device plates.
   g.imageSmoothingQuality='low'
   // Keep the counter and its opaque centre on one replaceable inlay.
   // This avoids re-antialiasing a thin tabular stroke onto lavender twice.
   if(key==='counter'){g.beginPath();g.roundRect(410,102,152,74,21);g.clip()}
   const layer=new Proxy(g,{get(target,op){
     if(op==='drawImage')return (img,...args)=>{if(img===im[key]||(key==='counter'&&img===im.rtnFace))target.drawImage(img,...args)}
     if(op==='fillText'||op==='strokeText')return (word,...args)=>{
       const wanted=word==='异常箱'?'caption':'total'
       if(key===wanted+'_'+op||(key==='counter'&&wanted==='total'))target[op](word,...args)
     }
     const v=target[op]
     return typeof v==='function'?v.bind(target):v
   },set(target,op,v){target[op]=v;return true}})
   fx.draw(layer,im,{rect:[0,0,600,200]})
 },600,200)
}
async function source(id,name,parts){
 const archive=new Zip()
 archive.file('mimetype','image/openraster',{compression:'STORE'})
 const {width,height}=parts[0][1]
 const final=art(g=>{
   // The device passes already contain the final resampling step.
   if(id==='bin')g.imageSmoothingEnabled=false
   parts.forEach(([,img])=>g.drawImage(img,0,0))
 },width,height)
 const stack=parts.map(([title,c],i)=>{
   const src='data/art'+i+'.png'
   archive.file(src,c.toBuffer('image/png'))
   return '<layer name="'+title+'" src="'+src+'" x="0" y="0" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>'
 }).reverse().join('\n')
 archive.file('stack.xml','<?xml version="1.0" encoding="UTF-8"?>\n<image name="'+name+'" w="'+width+'" h="'+height+'" version="0.0.3"><stack>\n'+stack+'\n</stack></image>')
 archive.file('mergedimage.png',final.toBuffer('image/png'))
 archive.file('Thumbnails/thumbnail.png',k.scaled(final,180).toBuffer('image/png'))
 write('source/'+id+'.ora',await archive.generateAsync({type:'nodebuffer',compression:'STORE'}))
}
async function build(){
 const a=arrow(),parts=[pouch(),flap(),art(g=>g.drawImage(a,92,12,176,110)),ticket()]
 for(const [i,id]of ['body','flap','turn_badge','ticket'].entries())png('parts/'+id,parts[i])
 const mail=art(g=>parts.forEach(c=>g.drawImage(c,0,0)))
 png('png/mail',mail)
 png('parts/turn',a)
 png('parts/bin',bin());png('parts/lid',lid());png('parts/front',front())
 const im=await images()
 await source('mail','退货邮袋',parts.map((c,i)=>[['01 · 袋身','02 · 翻盖','03 · 回转箭头','04 · 退字面单'][i],c]))
 await source('bin','异常箱',['rtnBed','rtnLid','rtnArrow','rtnFace','caption_strokeText','caption_fillText','counter'].map((key,i)=>[
   ['01 · 开口与筐体','02 · 翻盖与铰链','03 · 回转箭头','04 · 筐前沿及名牌','05 · 名称描边','06 · 名称','07 · 计数内牌与数字'][i],pass(im,key)
 ]))
 for(const [id,opts]of Object.entries({idle:{},hover:{hover:true},receive:{count:1,ms:48},close:{count:1,ms:218},refuse:{count:1,error:'wrong'},still:{count:1,reduced:true,ms:0}}))png('png/'+id,device(im,opts))
}
module.exports={write,png,art,images,device,fx}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
