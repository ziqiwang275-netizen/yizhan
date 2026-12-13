'use strict'
// ENV-02. Original foreground light and delivery display on the existing B03 shop shell.
const {c,bench,image,loadImage,out}=require('./base.cjs')
const {canvas,block,rect,ellipse,fade,shade,put,im,img}=c
const Zip=require('jszip')
const props={}
async function load(){
 if(!c.img.street)await c.load()
 for(const key of ['cooler','posy','rider'])props[key]=await image('signs/mobile/'+key+'.png')
}
function positions(o){
 const {W,s,hud,short}=o,y=hud.y-11*s,k=short?.92:1
 return {posy:[W*.238,y-50*k*s,49*k*s],cooler:[W*.353,y-51*k*s,53*k*s],rider:[W*.541,y-38*k*s,39*k*s]}
}
function garden(g,o,lighting){
 const {W,s,hud,work,sy,twin}=o,a=hud.y+hud.h*.35,b=sy-22*s
 // Shop interior beyond the high pane stays cool. Amber shelf wood is unaffected.
 g.save();g.beginPath();g.rect(0,a,W,b-a+4);g.clip()
 const street=c.scaled(img.street,Math.round(W*(twin?.49:.64)))
 const horizon=work+(sy-work)*(twin?.361:.274)
 put(g,street,0,horizon-W*.739,W)
 rect(g,0,a,W,b-a,0,fade(g,a,b-a,'#c6ffe9a1','#c3f2db52','#fff8c63d'))
 lighting?.street?.(g,o,a,b)
 g.restore()
 for(const [x,w]of [[-5,21],[.235*W,6],[W-16,23]])shade(g,3,2,()=>block(g,x,a,w,b-a,3,'wood',3,true),'#573a1955')
 block(g,0,b-6*s,W,23*s,3*s,'wood',5*s,true)
 if(!twin)c.stand(g,'flowers',.055*W,b-7*s,34*s,47*s)
 shade(g,2,1,()=>put(g,img.vine,-17*s,a-14*s,61*s),'#57302225')
}
function delivery(g,o,lighting){
 const {W,s,hud}=o,y=hud.y-12*s
 g.save();g.beginPath();g.rect(0,0,W,hud.y-4*s);g.clip()
 // The high pane shows the service lane. The parked scooter stays behind the ledge.
 const street=c.scaled(img.street,Math.round(W*.83))
 put(g,street,0,y-.79*W,W)
 rect(g,0,0,W,y,0,fade(g,0,y,'#9dedd4a6','#dbfcea4d','#fdf2c563'))
 for(let i=0;i<12;i++){
  const x=W*i/11
  if(x>.39*W&&x<.78*W)continue
  const h=(12+5*Math.cos(i*16))*s
  ellipse(g,x,y-10*s,25*s,h,fade(g,y-10*s-h,2*h,'#adcf67','#499776','#316751'))
 }
 lighting?.transom?.(g,o,0,y-6*s)
 rect(g,0,y-6*s,W,13*s,0,fade(g,y-7*s,14*s,'#f4daa9','#eec991','#ceae74'))
 const [x,t,w]=positions(o).rider
 put(g,im.contact,x-3*s,t+w*.806,w+9*s,w*.18)
 put(g,props.rider,x,t,w)
 for(const xi of [W*.2,W*.68])shade(g,1.5,1,()=>block(g,xi,0,6*s,y,2,'wood',2,true))
 put(g,im.counter,-1,y-3*s,W+2,12*s)
 g.restore()
}
function canopy(g,o){
 const {W,s}=o
 g.save();g.scale(s,s)
 const colors=[['#d9f8e7','#7bdcc3','#3cac96','#237266'],['#ffffed','#cbf1d2','#9ddfc0','#45a184']]
 for(let i=-1;i<=11;i++){
  const x=31*i+7,h=14+Math.abs(i-5)*1.46,sk=(i-5)*.81
  const fill=colors[(i+2)%2]
  g.save();g.translate(x,0)
  g.beginPath();g.moveTo(sk,-3);g.lineTo(32+sk,-3);g.lineTo(32,h-6)
  g.bezierCurveTo(32,h+8,0,h+9,0,h-6);g.closePath()
  g.shadowOffsetY=2;g.shadowBlur=1.8;g.shadowColor='#324c4366'
  g.fillStyle=fade(g,-5,h+10,...fill);g.fill()
  g.shadowColor='transparent';g.lineCap='round';g.strokeStyle='#edfff581';g.lineWidth=1.1
  g.beginPath();g.moveTo(2+sk,0);g.lineTo(2,h-6);g.quadraticCurveTo(2,h+2,13,h+2);g.stroke()
  g.restore()
 }
 shade(g,3,1,()=>put(g,img.leaves,-13,-32,95),'#512e2641')
 g.restore()
}
function stock(g,o){
 const p=positions(o)
 for(const k of ['posy','cooler']){
  const [x,y,w]=p[k]
  put(g,im.contact,x-w*.08,y+w*(k==='posy'?.828:.803),w*1.18,w*.14)
  shade(g,1.8*o.s,1.2*o.s,()=>put(g,props[k],x,y,w),'#4625194a',o.s)
 }
}
const layers={木柜:bench.wall,社区街道:garden,配送窗:delivery,薄荷篷:canopy,花束与保温箱:stock}
function draw(g,o){g.save();for(const fn of Object.values(layers))fn(g,o);g.restore()}
async function archive(){
 const o=c.config([360,780,42,26],42),zip=new Zip()
 zip.file('mimetype','image/openraster',{compression:'STORE'})
 const entries=[]
 const drawLayer=fn=>canvas(1080,2340,g=>{g.scale(3,3);fn(g,o)})
 const board=canvas(1080,2340)
 board.getContext('2d').imageSmoothingEnabled=false
 for(const [i,[name,fn]]of Object.entries(layers).entries()){
  const layer=drawLayer(fn).toBuffer('image/png')
  zip.file('data/'+i+'.png',layer)
  board.getContext('2d').drawImage(await loadImage(layer),0,0)
  entries.unshift('<layer name="'+name+'" x="0" y="0" src="data/'+i+'.png" opacity="1.0" visibility="visible" composite-op="svg:src-over"/>')
 }
 zip.file('stack.xml','<image name="同城鲜活" w="1080" h="2340" version="0.0.3"><stack>'+entries.join('')+'</stack></image>')
 zip.file('mergedimage.png',board.toBuffer('image/png'))
 zip.file('Thumbnails/thumbnail.png',c.scaled(board,118).toBuffer('image/png'))
 out('source/window.ora',await zip.generateAsync({type:'nodebuffer'}))
}
module.exports={load,draw,positions,layers,archive}
if(require.main===module)load().then(archive).catch(e=>{console.error(e);process.exitCode=1})
