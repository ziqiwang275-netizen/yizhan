'use strict'
const fs=require('node:fs'),path=require('node:path')
const {Path2D,loadImage}=require('@napi-rs/canvas')
const k=require('../../../../B01/v0.0.1/foundation/source/kit.cjs')
const Zip=require('jszip')
const fx=require('../art.js')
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
// mirrored parts. The shadows stay on the lower right.
function mould(shape,r,lit,shade,rough=14,width=360,height=321){
 const c=art(g=>{
   g.fillStyle=g.strokeStyle='#fff'
   g.lineCap=g.lineJoin='round'
   g.save();shape(g);g.restore()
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

const cream=[[255,240,224],[161,103,67]]
const apricot=[[255,193,27],[197,74,6]]
const deep=[[53,57,56],[18,19,25]]
const mint=[[149,238,153],[31,124,60]]
const linen=[[255,250,220],[183,121,56]]
const bronze=[[168,139,113],[71,45,27]]
const fern=[[91,184,151],[18,69,54]]
function plate(w,h){
 const parts=[]
 function add(name,d,r,palette,blur=0,off=0,shade='#57220a68',grain=12){
   const img=mould(typeof d==='string'?g=>fill(g,d,'#fff'):d,r,...palette,grain,w,h)
   const layer=blur?art(g=>drop(g,img,blur,off,shade),w,h):img
   parts.push([name,layer])
 }
 function paint(name,draw){parts.push([name,art(draw,w,h)])}
 function bake(){
   return art(g=>{
     g.imageSmoothingEnabled=false
     for(const [,p]of parts)g.drawImage(p,0,0)
   },w,h)
 }
 return {add,paint,bake,parts}
}
function oval(g,x,y,a,b){
 g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()
}
function hull(){
 const {add,paint,bake}=plate(464,248)
 add('侧耳',g=>panel(g,11,85,442,83,39,'white'),32,cream)
 add('转轴',g=>{for(const x of [60,404])panel(g,x-23,8,46,89,11,'white')},19,bronze,7,4)
 paint('轴座',g=>{
   for(const x of [60,404]){
     panel(g,x-23,21,46,64,8,grad(g,22,61,'#3c2119a8','#422b2600'))
   }
 })
 add('机身','M88 128Q88 20 182 18Q237 14 283 18Q376 21 376 128Q376 237 287 239Q241 242 175 239Q88 236 88 128Z',56,cream,6,0)
 add('内嵌口',g=>panel(g,127,82,210,120,36,'white'),8,[[255,250,240],[204,158,122]])
 add('笑脸屏',g=>panel(g,130,86,204,109,33,'white'),15,deep,4,-1,'#8e461ac4',11)
 paint('屏面',g=>{
   const sheen=g.createLinearGradient(162,90,187,171)
   sheen.addColorStop(0,'#b1dbdb20');sheen.addColorStop(1,'#93ffe900')
   fill(g,'M140 153 L140 120 Q140 95 162 95 L294 95 Q227 128 140 153',sheen)
 })
 add('眯眼',g=>{
   for(const x of [186,278])line(g,'M'+(x-23)+' 151 c4 -36 43 -36 46 0','white',17)
 },9,mint,6,3,'#081813dd',9)
 return bake()
}
function claw(side){
 const {add,bake}=plate(180,160)
 const shape=d=>g=>{
   g.translate(90,22);g.scale(side,1)
   fill(g,d,'white')
 }
 add('关节',shape('M-17 4 Q-22 -16 -4 -18 Q9 -21 17 -9 L47 52 L17 68 Z'),13,[[186,151,120],[79,43,17]])
 add('软夹爪',g=>{
   g.translate(90,22);g.scale(side,1)
   line(g,'M26 57 C73 50 77 102 37 104','white',41)
 },20,apricot,3,1)
 return bake()
}
function rim(){
 const {add,paint,bake}=plate(256,120)
 add('保护圈','M4 51 C4 -5 252 -5 252 51 L252 67 C252 129 4 129 4 67Z',28,[[255,213,130],[176,81,19]])
 add('轮面',g=>oval(g,128,47,122,40),17,[[255,229,169],[203,131,56]])
 paint('压槽',g=>{
   g.fillStyle=grad(g,16,60,'#c9712888','#e3913938','#ffe3a755')
   oval(g,128,46,100,30)
 })
 return bake()
}
function blade(){
 const {add,bake}=plate(244,88)
 add('双翼','M122 32 Q153 34 185 18 C262 -22 259 100 173 69 Q141 57 122 56 Q91 54 59 70 C-18 110 -15 -12 71 19 Q103 31 122 32Z',18,[[255,245,205],[206,129,30]])
 return bake()
}
function pin(){
 const {add,bake}=plate(72,56)
 add('轮心','M9 31 C9 -2 63 -2 63 31 Q63 45 36 45 Q9 45 9 31Z',16,apricot,5,3)
 return bake()
}
function apron(){
 const {add,bake}=plate(384,384)
 add('腰结',g=>{
   for(const s of [-1,1]){
     g.save();g.translate(192,212);g.scale(s,1)
     line(g,'M111 -5 Q175 -87 173 -18 Q171 6 122 7','white',26)
     line(g,'M111 -5 Q159 -3 174 36','white',22)
     g.restore()
   }
 },13,[[72,151,122],[13,65,47]])
 add('围裙','M88 72 Q88 55 111 55 L273 55 Q296 55 296 72 Q287 159 319 193 L355 307 Q374 368 315 368 Q192 377 69 368 Q10 368 29 307 L65 193 Q97 159 88 72Z',36,fern)
 add('翻领','M90 43 Q143 20 192 65 Q241 20 294 43 L245 107 L192 86 L139 107Z',15,linen,5,2)
 add('背带',g=>{
   for(const s of [-1,1]){
     g.save();g.translate(192,5);g.scale(s,1)
     line(g,'M113 27 Q91 73 82 124','white',47)
     g.restore()
   }
 },19,[[112,200,167],[20,83,57]],7,4)
 add('扣眼',g=>{for(const x of [110,274])oval(g,x,123,17,17)},13,apricot,5,3)
 return bake()
}
function pass(){
 const {add,bake}=plate(284,196)
 add('工牌',g=>panel(g,11,35,262,144,34,'white'),19,linen,6,5,'#14372298')
 add('爪印',g=>{
   for(const [x,y,a,b]of [[49,99,11,14],[72,81,11,14],[100,81,11,14],[123,99,11,14]])oval(g,x,y,a,b)
   fill(g,'M52 136 C52 121 72 103 86 103 C100 103 120 121 120 136 C120 158 94 147 86 147 C78 147 52 158 52 136Z','white')
 },10,[[198,103,36],[118,42,9]],3,1)
 add('名牌字槽',g=>{
   panel(g,155,86,93,19,9,'white');panel(g,155,120,69,17,8,'white')
 },8,[[53,122,96],[25,72,58]])
 add('挂夹',g=>panel(g,111,6,62,53,18,'white'),14,bronze,5,3)
 return bake()
}
async function images(){
 const im={}
 for(const [key,rel]of Object.entries(fx.files))im[key]=await loadImage(path.resolve(root,rel))
 return im
}
async function source(id,name,parts){
 const archive=new Zip()
 archive.file('mimetype','image/openraster',{compression:'STORE'})
 const {width,height}=parts[0][1]
 const final=art(g=>{
   g.imageSmoothingEnabled=false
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

function render(im,id,options={},key=null){
 const isTag=id==='tag',w=isTag?384:600,h=isTag?384:408
 return art(g=>{
   g.imageSmoothingQuality='low'
   const canvas=key?new Proxy(g,{get(target,op){
     if(op==='drawImage')return (img,...args)=>{if(img===im[key])target.drawImage(img,...args)}
     const v=target[op]
     return typeof v==='function'?v.bind(target):v
   }}):g
   fx[isTag?'tag':'drone'](canvas,im,{x:w*.5,y:isTag?192:160,w,...options})
 },w,h)
}
async function build(){
 const im={}
 const masters=[hull(),claw(1),claw(-1),rim(),blade(),pin(),apron(),pass()]
 for(const [i,[key,rel]] of Object.entries(fx.files).entries()){
   const layer=im[key]=masters[i]
   png(rel.replace('mobile/','parts/').slice(0,-4),layer)
   png(rel.slice(0,-4),k.scaled(layer,layer.width/2))
 }
 png('png/idle',render(im,'drone'))
 png('png/hold',render(im,'drone',{grip:1}))
 png('png/tag',render(im,'tag'))
 const keys=['crewLeft','crewRight','crewHull','crewRim','crewBlade','crewPin']
 await source('drone','出勤无人机',keys.map((key,i)=>[['左夹爪','右夹爪','机身','旋翼保护圈','双翼','轴心'][i],render(im,'drone',{},key)]))
 await source('tag','常驻店员',['crewApron','crewPass'].map((key,i)=>[['围裙','工牌'][i],render(im,'tag',{},key)]))
}
module.exports={write,png,art,images,render,fx}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1})
