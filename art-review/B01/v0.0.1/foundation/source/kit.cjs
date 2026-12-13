// B01 v0.0.1 — Node-only art masters. Units in component geometry are canvas pixels.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas')
const base=path.resolve(__dirname,'..'),root=path.resolve(base,'..'),r=Math.round
const palette=require('../icons/palette.json'),ink=palette.base.espresso,cocoa=palette.base.cocoa
const disk=(name,value)=>{const p=path.join(base,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,value)}
const json=(name,value)=>disk(name,JSON.stringify(value,null,2)+'\n')
const save=(name,c)=>disk(name,c.toBuffer('image/png'))
const files=(dir)=>fs.readdirSync(path.join(base,dir)).filter(x=>x.endsWith('.png')).sort()
const im={},definitions={}
function canvas(w,h,paint){
 const c=createCanvas(r(w),r(h)),g=c.getContext('2d')
 g.imageSmoothingQuality='high'
 if(paint)paint(g,c)
 return c
}
const scaled=(a,w,h=w*a.height/a.width)=>canvas(w,h,(g,c)=>g.drawImage(a,0,0,c.width,c.height))
function rect(g,x,y,w,h,radius,fill){g.beginPath();g.roundRect(x,y,w,h,Math.min(radius,w/2,h/2));g.fillStyle=fill;g.fill()}
function ellipse(g,x,y,rx,ry,col){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill()}
function fade(g,y,h,...colors){
 const f=g.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c))
 return f
}
const put=(g,a,x,y,w,h=w*a.height/a.width)=>g.drawImage(a,x,y,w,h)
const center=(g,a,x,y,w,h=w*a.height/a.width)=>put(g,a,x-w/2,y-h/2,w,h)
function shade(g,blur,dy,fn,color='#6d320d50',dx=0){
 const z=g.getTransform().a
 g.save();g.shadowColor=color;g.shadowBlur=blur*z;g.shadowOffsetY=dy*z;g.shadowOffsetX=dx*z;fn();g.restore()
}
const type={
 title:[24,800,.023],heading:[18,700,.019],body:[14,500,0],meta:[12,500,0],
 badge:[13,700,.012],action:[19,700,.026],zone:[20,700,.019],
 score:[22,800,.018,.617],timer:[19,800,.018,.617],multiplier:[16,800,.018,.617],
 number:[16,700,.009,.617]
}
// Digits occupy a fixed advance and share a single cap-height baseline.
// Text is proof-only. Never add system font files to the export.
function label(g,t,x,y,size,token='heading',color=ink,align='center',maxWidth=Infinity){
 const [defaultSize,weight,stroke,advance]=type[token];size=size||defaultSize
 g.save();g.fillStyle=color;g.strokeStyle=color;g.lineJoin='round';g.lineCap='round'
 g.textAlign='left';g.textBaseline='alphabetic'
 g.font=weight+' '+size+'px "Noto Sans SC","Microsoft YaHei",sans-serif'
 const cells=advance?[...t].map(ch=>[ch,/\d/.test(ch)?size*advance:g.measureText(ch).width]):[[t,g.measureText(t).width]]
 const width=cells.reduce((s,c)=>s+c[1],0)
 assert(width<=maxWidth+.5,'text exceeds reserved width '+t+' '+width+' / '+maxWidth)
 let pos=x-(align==='left'?0:align==='right'?width:width/2)
 const m=g.measureText(advance?'8':t),base=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
 for(const [s,w] of cells){
 const left=pos+(w-g.measureText(s).width)/2
 if(stroke){g.lineWidth=stroke*size;g.strokeText(s,left,base)}
 g.fillText(s,left,base);pos+=w
 }
 g.restore()
 return width
}
async function load(){
 const originals={bg:'mobile/source/stage_only',hold:'mobile/parts/achai_hold',small:'mobile/parts/achai_counter',box:'png/box',sealed:'png/box_barcode',shelf:'png/shelf',cta:'mobile/parts/button',play:'png/parts/play'}
 for(const [key,name] of Object.entries(originals))im[key]=await loadImage(path.join(root,name+'.png'))
 im.parcel=await loadImage(path.join(base,'source/winged_parcel.png'))
 for(const dir of ['icons/png','lighting/png'])for(const f of files(dir))im[f.slice(0,-4)]=await loadImage(path.join(base,dir,f))
}
function noise(img,amount=5) {
 const g=img.getContext('2d'),d=g.getImageData(0,0,img.width,img.height)
 let seed=423781
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<d.data.length;i+=4)if(d.data[i+3]>235){
 const v=(rand()+rand()-1)*amount
 for(let k=0;k<3;k++)d.data[i+k]+=v
 }
 g.putImageData(d,0,0);return img
}
const material={
 paper:['#fffef7','#fffbef','#fff3db','#f4cd98','#d99659'],
 cream:['#fffffb','#fff8e9','#ffeac8','#eeba83','#ce8c50'],
 mint:['#e9ffde','#a3e6c4','#7fcfb1','#52ae94','#33816f'],
 jade:['#d4efc5','#7acdac','#63b598','#44876d','#265e51'],
 gold:['#fffbc5','#ffe182','#ffd167','#f5a03f','#d58436'],
 grey:['#fbefe1','#eddfcf','#decdbb','#bbaa9a','#957a68'],
 sky:['#e6faff','#adddf3','#94ccea','#6aaccf','#4e81ac'],
 red:['#ffbda0','#f3634d','#dc483c','#c82f2d','#8c281f'],
 wood:['#ffeab9','#ffcf92','#eda65b','#c57b40','#9d512a']
}
// Clay face with a compressed lower lip, a soft light band and a darker return.
function block(g,x,y,w,h,rad,materialName,depth,texture=false){
 const [shine,light,face,edge,heel]=material[materialName],bh=h-depth
 rad=Math.min(rad,bh/2)
 rect(g,x,y+depth*.52,w,h-depth*.52,rad,heel)
 rect(g,x,y+depth*.36,w,h-depth*.5,rad,fade(g,y,h,shine,edge,heel,edge))
 rect(g,x,y,w,bh,rad,fade(g,y,bh,shine,light,face,edge))
 const b=Math.min(rad*.18,h*.046),ix=x+b,iy=y+b
 rect(g,ix,iy,w-2*b,bh-2*b,rad-b,fade(g,iy,bh,light,face))
 if(texture){
 g.save();g.beginPath();g.roundRect(ix,iy,w-b*2,bh-2*b,rad-b);g.clip()
 g.globalAlpha=.78
 const tile=im.counter_top
 put(g,tile,ix,iy,w-b*2,bh-2*b);g.restore()
 }
 // volume on the rim
 const glaze=g.createLinearGradient(0,y,0,y+bh)
 glaze.addColorStop(0,'#fffef2b3');glaze.addColorStop(.15,'#fffce828')
 glaze.addColorStop(.48,'#ffffff00');glaze.addColorStop(.83,'#af641000');glaze.addColorStop(1,'#8f420e30')
 rect(g,x,y,w,bh,rad,glaze)
}
function panel(kind,w,h,rad,depth,texture=false){
 return noise(canvas(w,h,g=>block(g,0,0,w,h,rad,kind,depth,texture)),kind==='paper'?4:8)
}
function shadowTile(){
 return canvas(384,288,g=>{
 const i=g.createLinearGradient(0,0,0,288)
 i.addColorStop(0,'#52200738');i.addColorStop(1,'#52200780')
 shade(g,18,7,()=>rect(g,33,28,318,222,48,i),'#522007b0')
 })
}
function rivet(s=84){
 return noise(canvas(s,s,g=>{
 const m=s/2,q=s*.49
 const k=g.createRadialGradient(m*.62,m*.53,2,m,m,q)
 ;['#fff9d9','#ffe499','#f7b148','#b6642b','#f6ce82'].forEach((c,i)=>k.addColorStop([0,.41,.79,.94,1][i],c))
 ellipse(g,m,m,q,q,k)
 ellipse(g,m*.76,m*.52,s*.103,s*.065,'#fffef2b8')
 }))
}
function secondary(state){
 return noise(canvas(640,192,g=>{
 const off=state==='disabled',sel=state==='selected',busy=state==='pending',d=state==='down'?6:off?13:0
 block(g,0,d,640,192-d,90,sel?'jade':'cream',16-d*.78)
 block(g,16,12+d,608,154-d,76,off?'grey':sel?'gold':busy?'sky':'mint',15-d*.7)
 }),7)
}
function register(name,group,pic,slice,range,desc,anchor=[.5,.5]){
 im[name]=pic
 save('png/'+name+'.png',pic)
 definitions[name]={group,description:desc,anchor,displayWidth:range,slice}
}
// Insets left, top, right, bottom. Shared integer cuts prevent gaps across cells.
function nine(g,name,x,y,w,h,scale=1/3){
 const img=im[name],p=definitions[name]?.slice
 if(!p)return put(g,img,x,y,w,h)
 const [l,t,rr,b]=p,z=Math.min(scale,w/(l+rr),h/(t+b)),q=g.getTransform().a
 const axis=(a,n,d1,d2)=>[a,a+z*d1,a+n-z*d2,a+n].map(v=>r(v*q)/q)
 const dx=axis(x,w,l,rr),dy=axis(y,h,t,b)
 const X=[0,l,img.width-rr,img.width],Y=[0,t,img.height-b,img.height]
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
 const dw=dx[i+1]-dx[i],dh=dy[j+1]-dy[j]
 if(dw>.0001&&dh>.0001)g.drawImage(img,X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j],dx[i],dy[j],dw,dh)
 }
}

// A single editable silhouette supplies the hat pin, mask and impression.
// Four tilted toe beans share the asymmetry of the approved cap badge.
function paw(kind){
 const c=canvas(450,390,g=>{
 const shapes=[]
 for(const [x,y,b,h,angle] of [[60,159,40,54,-.69],[158,81,45,61,-.31],[289,77,46,60,.25],[390,155,40,55,.62]]){
 const p=new Path2D();p.ellipse(x,y,b,h,angle,0,Math.PI*2);shapes.push([p,x,y,64])
 }
 shapes.push([new Path2D('M 227 152 C 170 151 84 236 84 298 C 84 349 125 368 173 351 C 208 337 238 336 277 351 C 330 370 371 347 366 297 C 361 240 285 152 227 152 Z'),226,252,146])
 for(const [path,x,y,rad] of shapes){
 if(kind==='relief'){
 g.save();g.translate(0,11);g.fillStyle='#cc8d53';g.fill(path);g.restore()
 const f=g.createRadialGradient(x-rad*.3,y-rad*.42,rad*.07,x,y,rad*1.14)
 ;['#fffef2','#fff4dc','#ffebc8','#e5ae7e'].forEach((v,i)=>f.addColorStop([0,.5,.76,1][i],v))
 g.fillStyle=f;g.fill(path)
 g.save();g.clip();g.lineWidth=9;g.strokeStyle='#fff9e678';g.stroke(path);g.restore()
 }else{g.fillStyle=kind==='mask'?'#ffffff':'#a52924';g.fill(path)}
 }
 })
 return kind==='relief'?noise(c,8):c
}
function marks(){
 register('parcel_wings','10',scaled(im.parcel,576),null,[44,248],'店招与标题上方的飞翼包裹，双翼不可裁')
 register('paw_relief','10',scaled(paw('relief'),240),null,[16,78],'帽徽与围裙的奶油爪印浮雕')
 register('paw_mask','10',scaled(paw('mask'),300),null,[18,90],'章面用印轮廓，白色透明蒙版')
 const stamp=canvas(324,324,g=>{
 g.translate(162,162);g.rotate(-.18)
 for(const [rad,l] of [[152,12],[133,4]]){
 g.beginPath();g.arc(0,0,rad,0,Math.PI*2);g.lineWidth=l;g.strokeStyle='#a52924';g.stroke()
 }
 center(g,paw('stamp'),0,0,220)
 })
 register('paw_stamp','10',stamp,null,[34,90],'发货接触帧专用印记，静态界面不用')
}
function pieces(){
 for(const [state,title] of [['up','抬起'],['down','压下'],['selected','选中'],['disabled','禁用'],['pending','处理中']]){
 register('secondary_'+state,'05',secondary(state),[98,84,98,99],[94,304],title+'，文字及状态标识独立放置')
 }
 const card=(name,kind,w,h,rad,d,px,description,range,texture=false)=>{
 register(name,'06',panel(kind,w,h,rad,d,texture),[px,rad+2,px,rad+d+2],range,description)
 }
 card('paper','paper',540,390,60,14,66,'纸卡与弹窗底',[210,407])
 card('frame','jade',606,420,81,20,86,'薄荷柜边与夹板背板',[230,414])
 card('plaque','wood',640,158,42,14,48,'横纹木牌，铆钉另叠',[105,315],true)
 card('pill','cream',420,132,61,9,64,'读数胶囊',[66,220])
 card('tag','mint',444,126,42,10,48,'短标签，配深咖字',[75,205])
 register('divider','06',panel('cream',126,12,6,1),[6,4,6,6],[18,380],'横竖分隔，竖用旋转')
 register('rivet','06',rivet(),null,[7,20],'木牌和卡片铆钉')
 register('card_shadow','06',shadowTile(),[90,84,90,100],[146,462],'独立卡片背影，避开其他投影')
 register('scrim','07',canvas(24,24,g=>rect(g,0,0,24,24,0,'#20182691')),null,[360,430],'弹窗遮罩，只铺一层',[0,0])
 register('toast','07',panel('cream',582,144,66,10),[74,66,74,76],[134,380],'单行消息条')
 register('bubble','07',panel('paper',522,201,61,10),[68,63,68,73],[120,305],'说明气泡，尾部可独立定位')
 register('tail','07',canvas(90,78,g=>{
 const p=new Path2D('M 88 2 Q 63 31 5 55 Q 0 80 88 73 Z');g.fillStyle='#dfac76';g.fill(p)
 g.translate(0,-6);g.fillStyle='#fffaee';g.fill(p)
 }),null,[12,28],'气泡左尾，允许水平翻转',[1,.5])
 register('badge','07',panel('gold',165,91,35,6),[40,36,40,43],[38,93],'数量或倍率角标')
 register('dot','07',canvas(72,72,g=>{
 ellipse(g,36,36,36,36,'#fff3dd')
 const q=g.createRadialGradient(25,18,2,36,33,31)
 ;['#ffb9a6','#ff6358','#df3327','#a3291e'].forEach((s,i)=>q.addColorStop([0,.44,.8,1][i],s))
 ellipse(g,36,36,29,29,q)
 }),null,[10,19],'可领提醒点')
 register('count','07',panel('cream',112,112,50,8),null,[22,36],'数量圆标，不含数字')
 register('progress_track','07',canvas(285,45,g=>{
 rect(g,0,0,285,45,23,'#fffff3')
 rect(g,0,0,285,41,21,fade(g,0,41,'#996445','#deb080','#edccaa'))
 }),[24,19,24,23],[64,298],'进度槽，左端定位',[0,.5])
 register('progress_fill','07',panel('jade',288,36,16,3),[19,16,19,19],[8,294],'有效进度，零时隐藏，窄值裁剪',[0,.5])
 marks()
 json('source/type.json',{units:'逻辑像素',family:['Noto Sans SC','Microsoft YaHei','系统黑体'],fields:['字号','字重','加边相对字号','每位数字相对宽度'],tokens:type,colors:{ink,cocoa}})
 json('source/components.json',definitions)
}
module.exports={base,root,fs,path,assert,r,canvas,save,scaled,disk,json,files,im,ink,cocoa,palette,definitions,load,pieces,rect,ellipse,fade,put,center,label,shade,block,panel,nine,type}

