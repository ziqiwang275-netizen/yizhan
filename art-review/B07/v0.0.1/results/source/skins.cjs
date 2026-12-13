'use strict'
const {fs,path,src,out,png,createCanvas,loadImage,screens,sharp,assert}=require('./base.cjs')
const room=require('../../levels/room/source/build.cjs'),Zip=require('jszip')
const pathTo=n=>src('../../../B01/v0.0.1/foundation/png/'+n+'.png')
const paint=(w,h,draw)=>{const c=createCanvas(w,h);draw(c.getContext('2d'));return c}
function block(g,x,y,w,h,r,col){
 g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=col;g.fill()
}
function fill(g,h,...stops){
 const p=g.createLinearGradient(0,0,0,h)
 stops.forEach((c,i)=>p.addColorStop(i/(stops.length-1),c))
 return p
}
async function master(name,w,h,k,layers,exportPath){
 const W=w*k,H=h*k,zip=new Zip(),c=createCanvas(W,H),g=c.getContext('2d'),xml=[]
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 for(const [i,[label,draw]]of Object.entries(layers).entries()){
  const a=paint(W,H,t=>{t.scale(k,k);draw(t)})
  const file='data/'+i+'.png'
  zip.file(file,a.toBuffer('image/png'));xml.unshift('<layer name="'+label+'" src="'+file+'" x="0" y="0" opacity="1" visibility="visible" composite-op="svg:src-over"/>')
  g.drawImage(a,0,0)
 }
 zip.file('stack.xml','<?xml version="1.0" encoding="UTF-8"?><image w="'+W+'" h="'+H+'" version="0.0.3"><stack>'+xml.join('')+'</stack></image>')
 zip.file('mergedimage.png',c.toBuffer('image/png'))
 const file='source/masters/'+name+'.ora'
 out(file,await zip.generateAsync({type:'nodebuffer'}))
 const z=await Zip.loadAsync(fs.readFileSync(src(file)),{checkCRC32:true})
 const test=createCanvas(W,H)
 for(let i=0;i<xml.length;i++)test.getContext('2d').drawImage(await loadImage(await z.file('data/'+i+'.png').async('nodebuffer')),0,0)
 assert(Buffer.from(test.data()).equals(Buffer.from(c.data())))
 png(exportPath,c)
}
async function skins(){
 const [paper,paw,rivet]=await Promise.all(['paper','paw_stamp','rivet'].map(n=>loadImage(pathTo(n))))
 const w=332,h=486
 function body(g,y,b,ink){
  g.save();g.fillStyle=ink
  g.beginPath();g.roundRect(0,y,w,b,14);g.clip()
  g.beginPath();g.roundRect(0,y,w,b,14)
  for(const x of [0,w])for(const py of [112,390]){g.moveTo(x+6,py);g.arc(x,py,6,0,Math.PI*2)}
  g.fill('evenodd');g.restore()
 }
 await master('slip',w,h,3,{
  '叠纸底沿':g=>{body(g,4,h-4,'#a95d35');body(g,2,h-4.2,'#efb870')},
  '上沿受光':g=>body(g,0,h-5,fill(g,h,'#fffdf0','#fffae8','#fff4dc','#ffebc8')),
  '纸纤维':g=>{
   g.save();g.globalAlpha=.4
   g.beginPath();g.roundRect(7,5,w-14,h-16,9);g.clip()
   for(let y=0;y<h;y+=128)g.drawImage(paper,paper.width*.18,paper.height*.25,paper.width*.64,paper.height*.48,0,y,w,128)
   g.restore()
  },
  '手工轧孔':g=>{for(const x of [7.1,w-10.5])for(let y=23;y<h-20;y+=13){
   block(g,x,y,3.25,5.2,1.55,'#fffeeb');block(g,x,y-.8,3.25,4.9,1.55,'#dda87175')
   block(g,x+.6,y+.1,2,2.8,1,'#c1875491')
  }},
  '黄铜铆钉':g=>{for(const x of [8,w-17])g.drawImage(rivet,x,7,9,9)}
 },'mobile/slip')
 await master('dispatch',156,182,2,{
  '压边纸张':g=>{block(g,8,12,140,162,13,'#bc5f2c');block(g,8,8,140,162,13,fill(g,172,'#fffdf5','#ffe59e'))},
  '铅印横线':g=>{
   for(const [i,n]of [68,102,98,85].entries())block(g,22,28+i*20,n,i?7:10,3,i?'#a37753':'#176958')
   for(const [x,b]of [[22,4],[31,9],[44,4],[51,3],[58,6]])block(g,x,127,b,26,1,'#5f4130')
  },
  '爪印签收':g=>{g.translate(103,131);g.rotate(-.27);g.drawImage(paw,-34,-34,68,68)}
 },'actor/slip')
 const face=await loadImage(src('../../../B04/v0.0.1/actor/parts/face.png'))
 const capPath=g=>{
  g.beginPath();g.moveTo(117,230);g.bezierCurveTo(137,252,195,234,248,207)
  g.bezierCurveTo(365,151,431,161,519,191);g.quadraticCurveTo(555,204,560,188)
  g.lineTo(560,10);g.lineTo(116,10);g.closePath()
 }
 const cap=paint(458,250,g=>{g.translate(-110,0);capPath(g);g.clip();g.drawImage(face,0,0,699,629)})
 png('actor/cap',cap)
 const skull=paint(699,629,g=>{
  g.save();g.beginPath();g.ellipse(336,231,200,134,-.11,0,Math.PI*2);g.clip()
  g.drawImage(face,287,246,117,68,113,71,473,200);g.restore()
  g.drawImage(face,0,0,699,629)
  g.save();g.globalCompositeOperation='destination-out';capPath(g);g.fill();g.restore()
  g.save();g.globalCompositeOperation='destination-over'
  g.beginPath();g.ellipse(337,232,223,139,-.117,0,Math.PI*2);g.clip()
  const p=g.createLinearGradient(0,70,0,250)
  p.addColorStop(0,'#dd7829');p.addColorStop(.74,'#a0440e');p.addColorStop(1,'#f79d47')
  g.fillStyle=p;g.fillRect(0,70,690,240);g.restore()
 })
 png('actor/head',skull)
 const box=await loadImage(src('../../../B02/v0.0.1/actor/parts/parcel.png'))
 const width=360,height=Math.round(width*box.height/box.width)
 png('actor/parcel',paint(width,height,g=>g.drawImage(box,0,0,width,height)))
}
async function plates(){
 await room.load()
 for(const d of screens){
  const o={...d,gridY:d.inset+49,gridEnd:d.H-d.bottom-126*d.s}
  for(const theme of ['region','promo','night','mega']){
   const c=paint(o.W*2,o.H*2,g=>{
    g.scale(2,2)
    for(const k of ['wood','windowView','frame','rail','cushion'])room.draw(g,o,theme,k)
   })
   const file='plates/'+theme+'_'+o.id+'.webp'
   out(file,await sharp(c.toBuffer('image/png')).webp({quality:94,smartSubsample:true}).toBuffer())
  }
 }
}
if(require.main===module)(async()=>{await skins();if(!process.argv.includes('--props'))await plates()})().catch(e=>{console.error(e);process.exitCode=1})
