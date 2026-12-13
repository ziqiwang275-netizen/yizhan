'use strict'
// The two flaps share a real die-cut, not a perforation painted over the text.
const {out,json,assert,loadImage,createCanvas,c}=require('./base.cjs'),Zip=require('jszip'),sharp=require('sharp')
const layouts=require('./layout.cjs')
const {extrude}=require('../../../../shared/v0.0.1/atlas.cjs')
const {block,rect,fade,center,im}=c
const skin={
 passed:['#a45c30','#e9aa6a','#fffef4','#fff2d8','#fae5bb','#be8b55'],
 current:['#a04a18','#f79430','#fff3ab','#ffe57b','#ffd065','#bb6720'],
 level:['#3e6262','#829c9c','#e4efea','#c6dcd9','#acccc9','#749897'],
 chapter:['#455b66','#869cad','#dee8f0','#c7d5df','#b7c6d4','#758e9c'],
 finale:['#9f4b1f','#ea8c23','#fff6b9','#ffdd77','#ffbf4c','#b6661a']
}
function ticket(w,h,state,wide){
 const color=skin[wide&&['current','passed'].includes(state)?'finale':state]
 const [heel,edge,light,fill,tip,dash]=color
 const seam=w-(wide?77:60),r=h*.148,b=h-4.4,active=state==='current'
 function path(g,y,height,d=0){
  g.beginPath();g.roundRect(d,y+d,w-2*d,height-2*d,r-d)
  for(const cy of [y,y+height]){
   g.moveTo(seam+3.5+d,cy);g.arc(seam,cy,3.5+d,0,Math.PI*2)
  }
 }
 function body(g,y,height,d,paint){
  g.save()
  // A second outline clips the outside half of both punches.
  g.beginPath();g.roundRect(d,y+d,w-2*d,height-2*d,r-d);g.clip()
  path(g,y,height,d);g.fillStyle=paint;g.fill('evenodd');g.restore()
 }
 function clip(g){path(g,0,b,1.2);g.clip('evenodd')}
 return {
  '陶坯底沿'(g){
   body(g,3.8,h-3.8,0,heel)
   body(g,2.8,h-4.1,0,fade(g,0,h,light,edge,heel,edge))
   body(g,1.3,h-4,0,edge)
  },
  '面单正面'(g){
   body(g,0,b,0,fade(g,0,b,'#fffef5',light,edge))
   body(g,0,b,1.4,fade(g,0,b,light,fill))
  },
  '回执联'(g){
   g.save();clip(g)
   rect(g,seam,1.4,w-seam-1.4,b-2.8,0,fade(g,1,b,light,tip))
   g.restore()
  },
  '压痕与细齿'(g){
   g.save();clip(g)
   const count=Math.max(6,Math.round((b-12)/6))
   for(let i=0;i<count;i++){
    const y=7.5+(b-15)*i/(count-1)
    rect(g,seam-.6,y-.8,1.5,3.2,.72,'#fffefa95')
    rect(g,seam-.75,y-1.7,1.3,3.3,.62,dash)
   }
   if(active){
    g.strokeStyle='#f27822';g.lineWidth=2.15
    g.beginPath();g.roundRect(2.15,2.15,w-4.3,b-4.3,r-1.6);g.stroke()
   }
   const glow=g.createLinearGradient(0,0,0,b)
   for(const [z,q]of [[0,'#fff9de7c'],[.085,'#fff9de1a'],[.33,'#fff6de00'],[.86,'#80502000'],[1,'#582b1214']])glow.addColorStop(z,q)
   // Keep the oblique light on the turned corner. Leave the flat, printed face clean.
   const lightEdge=g.createLinearGradient(0,0,12,10)
   lightEdge.addColorStop(0,'#fff9de38');lightEdge.addColorStop(1,'#fff9de00')
   rect(g,0,0,w,b,r,lightEdge)
   rect(g,0,0,w,b,r,glow);g.restore()
  }
 }
}
function component(name,w,h){
 if(name==='station')return {
  '榉木挂牌':g=>block(g,0,0,w,h,16,'wood',5.5,true),
  '奶油陶嵌板':g=>block(g,4.5,3.8,w-9,h-12,12,'paper',1.8),
  '黄铜铆钉':g=>{for(const x of [10,w-10])for(const y of [10,h-16])center(g,im.rivet,x,y,6.7,6.7)}
 }
 if(name==='status')return {'门槛提示纸':g=>block(g,0,0,w,h,12,'paper',3.4)}
 const mint=name==='nav'||name==='back'
 return {
  '底座':g=>block(g,0,0,w,h,name==='back'?23:17,mint?'mint':'grey',mint?5:2.8),
  '左上柔光':g=>{
   if(!mint){rect(g,6,6,w-12,h-15,11,'#d8cdbb41');return}
   const light=g.createLinearGradient(0,0,w*.48,h*.67)
   light.addColorStop(0,'#fff7d96a');light.addColorStop(.54,'#fff7d911');light.addColorStop(1,'#fff7d900')
   rect(g,1,1,w-2,h-7,name==='back'?21:16,light)
  }
 }
}
function merge(layers,w,h,k){
 const W=Math.round(w*k),H=Math.round(h*k),image=createCanvas(W,H),arr=[]
 const ctx=image.getContext('2d');ctx.imageSmoothingEnabled=false
 for(const [name,paint]of Object.entries(layers)){
  const page=createCanvas(W,H),g=page.getContext('2d')
  g.scale(W/w,H/h);paint(g);ctx.drawImage(page,0,0)
  arr.push([name,page])
 }
 return {arr,image}
}
async function archive(key,{arr,image}){
 const {width:w,height:h}=image,zip=new Zip(),xml=[]
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 for(const [i,[name,page]]of arr.entries()){
  zip.file('data/'+i+'.png',page.toBuffer('image/png'))
  xml.unshift('<layer name="'+name+'" src="data/'+i+'.png" x="0" y="0" visibility="visible" opacity="1.0" composite-op="svg:src-over"/>')
 }
 zip.file('stack.xml','<image name="'+key+'" w="'+w+'" h="'+h+'" version="0.0.3"><stack>'+xml.join('')+'</stack></image>')
 zip.file('mergedimage.png',image.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',c.scaled(image,Math.min(160,w)).toBuffer('image/png'))
 out('source/masters/'+key+'.ora',await zip.generateAsync({type:'nodebuffer'}))
}
async function main(){
 await c.load()
 const atlas={}
 for(const o of layouts){
  const rects={},entries=[],shapes={station:o.title,nav:o.next,off:o.prev,back:o.back,status:o.status}
  for(const name of ['passed','current','level','chapter']){
   shapes[name]=o.positions[0];shapes['wide_'+name]=o.wide
  }
  const factor=2,border=4,width=2*Math.ceil(o.wide[2]*factor)+16
  let x=border,y=border,row=0
  for(const [key,[,,W,H]]of Object.entries(shapes)){
   const wide=key.startsWith('wide_'),name=key.replace('wide_',''),w=W/o.s,h=H/o.s
   const layers=skin[name]?ticket(w,h,name,wide):component(key,w,h)
   const {image}=merge(layers,w,h,factor*o.s)
   if(o.W===390)await archive(key,merge(layers,w,h,3*o.s))
   if(x+image.width+border>width){x=border;y+=row+border*2;row=0}
   rects[key]=[x,y,image.width,image.height]
   entries.push([image,x,y]);x+=image.width+border*2;row=Math.max(row,image.height)
  }
  const page=createCanvas(width,y+row+border),g=page.getContext('2d')
  g.imageSmoothingEnabled=false
  for(const entry of entries)g.drawImage(...entry)
  assert(Math.max(page.width,page.height)<=2048)
  const extruded=2
  extrude(page,Object.values(rects),extruded)
  const webp=await sharp(page.toBuffer('image/png')).webp({lossless:true}).toBuffer()
  out('mobile/'+o.id+'.webp',webp)
  atlas[o.id]={rects,width:page.width,height:page.height,bytes:webp.length,padding:border,extrude:extruded}
  console.log(o.id,page.width,page.height,webp.length)
 }
 json('source/atlas.json',atlas)
}
main().catch(e=>{console.error(e);process.exitCode=1})

