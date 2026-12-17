'use strict'
// B38 只导出上窗底景、小型活动件与透明色片。画面合成、时钟和触控均留在 Cocos。
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const ref=path.resolve(__dirname,'../docs/美术预览/v0.0.2/分批制作预览/B38/r01')
const {dir,atlasPath}=require('./clay-paths.cjs')
const art=path.resolve(__dirname,'../art-review')
const tones={
 region:['#efaf5308','#b06e3614','#ffe3980c','#bdecad16'],
 promo:['#f8922630','#bc502622','#ffe59617','#ffaa4c36'],
 fresh:['#399aaf28','#396e7e2a','#b9fcf31e','#24baa627'],
 night:['#2a285c78','#3f285658','#ffcf7416','#3c32765c'],
 mega:['#35639747','#234f783d','#fff8ca12','#598bbc45']
}
// 让柜内接触影和其上方的商品走同一张纹理。复用 B30 的原尺寸，写入商品行下方留白。
// 直接覆盖像素而不重复叠加透明层，重复导出保持一致。
async function bakeShadows(frames,packed){
 const part=await sharp(art+'/B01/v0.0.1/png/parts/box_shadow.png').resize(152,54,{fit:'inside'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 const {width:w,height:h}=part.info
 const x=650,y=130
 for(const theme of Object.keys(tones)){
  const table=frames[theme],file=atlasPath(theme)
  const {data,info}=await sharp(packed?packed.get(theme):file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  for(const [key,[a,b,c,d]] of Object.entries(table)){
   if(key!=='rack_shadow'&&x+w+4>a&&a+c+4>x&&y+h+4>b&&b+d+4>y)throw Error('Shadow overlap '+theme+'/'+key)
  }
  if(x+w>info.width-2||y+h>info.height-2)throw Error('Shadow outside '+theme)
  for(let i=0;i<h;i++)part.data.copy(data,((y+i)*info.width+x)*4,i*w*4,(i+1)*w*4)
  table.rack_shadow=[x,y,w,h,0,0]
  const png=await sharp(data,{raw:info}).png({compressionLevel:9}).toBuffer()
  if(packed)packed.set(theme,png)
  else fs.writeFileSync(file,png)
 }
}
async function build(frames,packed){
 await bakeShadows(frames,packed)
 require(ref+'/data.js')
 const im={},parts=[]
 for(const key of 'leaves van street flowers stack reels lamp0 lamp1 tote clamp picker promoView promoShade freshSky freshShade freshDisplay nightSky wheel nightShade megaSky baskets'.split(' ')){
  im[key]=await loadImage(path.resolve(ref,B38.files[key]))
 }
 function paint(name,w,h,render){
  const canvas=createCanvas(w,h),g=canvas.getContext('2d')
  render(g,w,h)
  parts.push({name,w,h,input:canvas.toBuffer('image/png')})
 }
 function wash(g,x,y,w,h,colors,x2=x,y2=y+h){
  const grad=g.createLinearGradient(x,y,x2,y2)
  for(const [i,c] of colors.entries()){
   if(typeof c==='string')grad.addColorStop(i/(colors.length-1),c)
   else grad.addColorStop(...c)
  }
  g.fillStyle=grad;g.fillRect(x,y,w,h)
 }
 for(const [key,c] of Object.entries(tones)){
  const badge=await loadImage(art+'/B06/v0.0.1/modes/badges/mobile/'+key+'.png')
  paint(key+'Badge',72,72,g=>g.drawImage(badge,0,0,72,72))
  paint(key+'Desk',128,8,(g,w,h)=>wash(g,0,0,w,h,[c[3],[.25,'#ffdf9900'],[.7,'#ffc88100'],c[0]],w,0))
  paint(key+'Rim',96,80,(g,w,h)=>{
   g.beginPath();g.roundRect(0,0,w,h,5);g.clip()
   wash(g,0,0,w,h,[c[2],[.72,c[3]],c[0]],w*.95,h*.6)
  })
  paint(key+'Cell',64,64,(g,w,h)=>wash(g,0,0,w,h,[c[0],[.63,c[1]],c[2]],w*.23,h))
 }
 // 定稿的上窗坐标为 390 × 55。切换画幅时只调整此层高度，不拉长货架。
 const W=390,H=55
 function sky(key,render){
  paint(key+'Sky',2*W,2*H,g=>{
   g.scale(2,2)
   function draw(k,x,y,w,h=w*im[k].height/im[k].width){g.drawImage(im[k],x,y,w,h)}
   function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
   render(g,draw,box)
  })
 }
 sky('region',(g,draw,box)=>{
  draw('street',0,-H*.76,W,H*2.75)
  wash(g,0,0,W,H,['#c3edff42','#fff3c929'])
  draw('van',W*.76,H-H*.99*.93,H*.99)
  box(.315*W,0,7,H,'#b77746');box(.315*W+1,0,4,H,'#ffdaa1')
  draw('leaves',-6,-8,H*1.9);draw('leaves',W-30,-9,H)
 })
 // B39 的两道夜题只给窗外远景换色，保留前景箱件、篷布和动件。
 for(const key of ['promoView','freshSky']){
  const a=im[key],c=createCanvas(a.width,a.height),g=c.getContext('2d')
  g.drawImage(a,0,0)
  wash(g,0,0,a.width,a.height,['#181f54f7',[.6,'#483378d5'],'#9a517ac9'])
  im[key+'Evening']=c
 }
 for(const suffix of ['','Evening']){
 sky('promo'+suffix,(g,draw,box)=>{
  draw('promoView'+suffix,0,-H*.9,W,H*3.1);box(0,0,W,H,'#ffb04435')
  for(const x of [W*.35,W*.51,W*.67]){
   g.fillStyle='#a54f262b';g.beginPath();g.moveTo(x,0);g.lineTo(x+31,0);g.lineTo(x+7,H);g.lineTo(x-24,H);g.fill()
  }
  draw('promoShade',-4,-6,W*.426,H*.72)
  draw('stack',W*.57,H*.095,H*1.69);draw('reels',W*.81,H*.426,H*.96)
 })
 sky('fresh'+suffix,(g,draw,box)=>{
  draw('freshSky'+suffix,0,-H*.28,W,H*1.58);box(0,0,W,H,'#c8f7f033')
  const a=im.freshShade
  for(const [l,len] of [[0,.36],[.54,.46]])g.drawImage(a,l*a.width,0,len*a.width,a.height,l*W,-4,len*W+.15,H*.55)
  draw('freshDisplay',W*.66,H*.24,H*1.63);draw('flowers',13,H*.39,H*.77)
 })
 }
 const crown=art+'/B05/v0.0.1/crown/'
 for(const name of ['bell','arrows','van','wheels','service']){
  const a=await loadImage(crown+'parts/'+name+'.png'),w=name==='van'||name==='wheels'?96:68
  paint('event_'+name,w,Math.round(a.height*w/a.width),(g,w,h)=>g.drawImage(a,0,0,w,h))
 }
 for(let i=0;i<2;i++)paint('hem'+i,86,64,(g,w,h)=>{
  const a=im.freshShade
  g.drawImage(a,(.36+i*.09)*a.width,0,.09*a.width,a.height,0,0,w,h)
 })
 sky('night',(g,draw)=>{
  draw('nightSky',0,-H*.1,W,H*1.18);draw('wheel',W*.744,H*.08,H*1.22)
  draw('nightShade',-3,H*.76,W+6,H*.42)
  const cord=x=>H*(.04+.24*Math.sin((x-.11)*Math.PI*1.59))
  g.beginPath();for(let i=0;i<=80;i++)g.lineTo(W*i/80,cord(i/80))
  g.lineWidth=1.65;g.strokeStyle='#231729';g.stroke()
  for(let i=0;i<8;i++){
   if(i===2||i===3)continue
   const f=.147+i*.083,r=H*.77
   draw('lamp'+i%2,W*f-r/2,cord(f)-r*.255,r,r)
  }
 })
 sky('mega',(g,draw)=>{
  draw('megaSky',0,0,W,H);draw('baskets',-4,H*.37,W+8,H*.65)
  g.save();g.translate(W*.565,0);g.scale(H/256,H/256)
  g.beginPath();g.rect(0,0,256,169);g.rect(0,169,135,87);g.clip()
  draw('picker',0,0,256,256);g.restore()
 })
 for(const name of ['lamp0','lamp1','clamp','tote']){
  const h=name.startsWith('lamp')?96:64
  paint(name,96,h,g=>g.drawImage(im[name],0,0,96,h))
 }
 paint('sill',8,18,(g,w,h)=>wash(g,0,0,w,h,['#ffe6b6','#ca824c','#864e32']))
 paint('glint',72,72,g=>{
  const v=g.createRadialGradient(36,36,0,36,36,36)
  v.addColorStop(0,'#fff5b6');v.addColorStop(.47,'#ffeda182');v.addColorStop(1,'#ffeda100')
  g.fillStyle=v;g.fillRect(0,0,72,72)
 })
 paint('blade',88,48,g=>{
  g.scale(4,4);g.translate(11,6)
  g.strokeStyle='#817545';g.lineWidth=.83;g.beginPath();g.moveTo(-10.9,1.3);g.quadraticCurveTo(-9,.6,-6.6,-.5);g.stroke()
  g.beginPath();g.moveTo(-7.5,0);g.bezierCurveTo(-6.2,-5.3,1.1,-7.2,9.6,-1.2)
  g.quadraticCurveTo(8.9,-.8,8,.4);g.bezierCurveTo(2.7,6.8,-3.3,5.4,-7.5,0)
  g.save();g.clip();wash(g,-11,-6,22,12,['#b4c565','#88a755','#607f4c'],-5,6);g.restore()
  g.beginPath();g.moveTo(-7.4,0);g.quadraticCurveTo(.4,-2.1,8.2,-1.2)
  g.strokeStyle='#d5d992';g.lineWidth=.78;g.stroke()
 })
 const width=896,table=frames.daylight={},strips=[],pieces=[]
 let bottom=2
 for(const {name,w,h,input} of parts.sort((a,b)=>b.h-a.h)){
  let strip=strips.find(row=>row.h>=h&&row.x+w<=width-2)
  if(!strip){strip={x:2,y:bottom,h};strips.push(strip);bottom+=h+4}
  table[name]=[strip.x,strip.y,w,h,0,0]
  pieces.push({input,left:strip.x,top:strip.y});strip.x+=w+4
 }
 const create={width,height:bottom-2,channels:4,background:'#00000000'}
 await sharp({create}).composite(pieces).png({compressionLevel:9}).toFile(atlasPath('daylight'))
}
module.exports=build
if(require.main===module){
 const file=path.join(dir,'frames.json'),frames=JSON.parse(fs.readFileSync(file,'utf8'))
 build(frames).then(()=>fs.writeFileSync(file,JSON.stringify(frames,null,1)+'\n')).then(()=>require('./build-batch-tiles.cjs')())
}
